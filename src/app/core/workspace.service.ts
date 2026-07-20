import { effect, inject, Injectable, signal } from '@angular/core';
import {
  DockviewApi,
  DockviewGroupPanel,
  DockviewDidDropEvent,
  DockviewTheme,
  positionToDirection,
  SerializedDockview,
  themeAbyssSpaced,
  themeCatppuccinMochaSpaced,
  themeDracula,
  themeGithubDarkSpaced,
  themeGithubLightSpaced,
  themeLightSpaced,
  themeMonokai,
  themeNordSpaced,
  themeVisualStudio,
} from 'dockview-angular';
import { panelKind, PanelKindId } from '../panels/panel-registry';
import { ActivityLogService } from './activity-log.service';

export const PANEL_DRAG_MIME = 'application/x-poc-panel';

const LAYOUT_STORAGE_KEY = 'dockview-poc.layout.v1';
const THEME_STORAGE_KEY = 'dockview-poc.theme.v1';

export interface ThemeChoice {
  theme: DockviewTheme;
  label: string;
  /** representative surface color for the picker swatch */
  swatch: string;
}

export const THEME_CHOICES: ThemeChoice[] = [
  { theme: themeAbyssSpaced, label: 'Abyss Spaced', swatch: '#0e1723' },
  { theme: themeNordSpaced, label: 'Nord Spaced', swatch: '#2e3440' },
  { theme: themeGithubDarkSpaced, label: 'GitHub Dark Spaced', swatch: '#0d1117' },
  { theme: themeCatppuccinMochaSpaced, label: 'Catppuccin Mocha', swatch: '#1e1e2e' },
  { theme: themeDracula, label: 'Dracula', swatch: '#282a36' },
  { theme: themeMonokai, label: 'Monokai', swatch: '#272822' },
  { theme: themeLightSpaced, label: 'Light Spaced', swatch: '#f3f3f3' },
  { theme: themeGithubLightSpaced, label: 'GitHub Light Spaced', swatch: '#ffffff' },
  { theme: themeVisualStudio, label: 'Visual Studio', swatch: '#e8e8e8' },
];

/**
 * Owns the DockviewApi for the session: builds the default layout, persists /
 * restores layout state (Golden Layout's `toConfig` / `stateChanged` parity),
 * relays dockview events into the activity log, and provides the actions the
 * chrome (toolbar, header buttons, watermark, context menus) calls into.
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly activityLog = inject(ActivityLogService);

  private api?: DockviewApi;
  private saveTimer?: ReturnType<typeof setTimeout>;
  private panelCounter = 0;

  readonly theme = signal<DockviewTheme>(this.restoreTheme());
  readonly panelCount = signal(0);
  readonly groupCount = signal(0);
  readonly activePanelTitle = signal<string | undefined>(undefined);
  readonly lastSavedAt = signal<Date | undefined>(undefined);
  readonly hasMaximizedGroup = signal(false);

  constructor() {
    // keep the app chrome's light/dark tokens in step with the dockview theme
    effect(() => {
      document.body.classList.toggle('scheme-light', this.theme().colorScheme === 'light');
    });
  }

  // ------------------------------------------------------------------ setup

  attach(api: DockviewApi): void {
    this.api = api;

    // Options not exposed as wrapper inputs can still be set through the api.
    api.updateOptions({ keyboardNavigation: true });

    api.onDidLayoutChange(() => {
      this.refreshCounters();
      this.scheduleSave();
    });
    api.onDidAddPanel((panel) => this.activityLog.log('layout', `Panel opened: ${panel.title ?? panel.id}`));
    api.onDidRemovePanel((panel) => this.activityLog.log('layout', `Panel closed: ${panel.title ?? panel.id}`));
    api.onDidMovePanel(({ panel }) => this.activityLog.log('layout', `Panel moved: ${panel.title ?? panel.id}`));
    api.onDidActivePanelChange(({ panel }) => this.activePanelTitle.set(panel?.title ?? panel?.id));
    api.onDidMaximizedGroupChange(({ isMaximized, group }) => {
      this.hasMaximizedGroup.set(isMaximized);
      this.activityLog.log(
        'layout',
        `${isMaximized ? 'Maximized' : 'Restored'} group (${group.panels.length} panel${group.panels.length === 1 ? '' : 's'})`,
      );
    });
    api.onDidAddPopoutGroup(({ group }) =>
      this.activityLog.log('layout', `Group moved to its own window (${group.panels.length} panels)`),
    );
    api.onDidRemovePopoutGroup(() => this.activityLog.log('layout', 'Popout window closed'));
    api.onDidOpenPopoutWindowFail(() =>
      this.activityLog.log('system', 'Popout window was blocked — allow popups for this site'),
    );

    // Accept drags coming from the toolbar palette (Golden Layout's
    // `createDragSource` equivalent). Internal dockview drags never carry
    // our MIME type, so this only reacts to the palette chips.
    api.onUnhandledDragOver((event) => {
      if (event.nativeEvent instanceof DragEvent &&
          event.nativeEvent.dataTransfer?.types.includes(PANEL_DRAG_MIME)) {
        event.accept();
      }
    });

    if (!this.restoreLayout()) {
      this.buildDefaultLayout();
    }
    this.refreshCounters();
    this.activityLog.log('system', 'Workspace ready — dockview 7 / Angular 22');
  }

  /** Create a panel for a palette chip dropped somewhere on the dock. */
  handleExternalDrop(event: DockviewDidDropEvent): void {
    const native = event.nativeEvent;
    if (!(native instanceof DragEvent)) {
      return;
    }
    const kindId = native.dataTransfer?.getData(PANEL_DRAG_MIME) as PanelKindId | '';
    if (!kindId || !panelKind(kindId)) {
      return;
    }
    if (event.group) {
      this.addPanel(kindId, {
        referenceGroup: event.group,
        direction: positionToDirection(event.position),
      });
    } else {
      const direction = positionToDirection(event.position);
      this.addPanel(kindId, direction === 'within' ? undefined : { direction });
    }
  }

  // ---------------------------------------------------------------- actions

  addPanel(
    kindId: PanelKindId,
    position?: {
      direction?: 'left' | 'right' | 'above' | 'below' | 'within';
      referenceGroup?: DockviewGroupPanel | string;
    },
  ): void {
    const api = this.api;
    const kind = panelKind(kindId);
    if (!api || !kind) {
      return;
    }
    api.addPanel({
      id: this.nextPanelId(kindId),
      component: kind.id,
      title: kind.title,
      params: { kind: kind.id },
      position: position
        ? position.referenceGroup !== undefined
          ? { referenceGroup: position.referenceGroup as never, direction: position.direction }
          : { direction: position.direction ?? 'right' }
        : undefined,
    });
  }

  floatPanel(panelId: string): void {
    const panel = this.api?.getPanel(panelId);
    if (panel) {
      this.api?.addFloatingGroup(panel, { width: 520, height: 380 });
    }
  }

  popoutPanel(panelId: string): void {
    const panel = this.api?.getPanel(panelId);
    if (panel) {
      void this.api?.addPopoutGroup(panel);
    }
  }

  resetLayout(): void {
    const api = this.api;
    if (!api) {
      return;
    }
    api.clear();
    this.buildDefaultLayout();
    this.activityLog.log('system', 'Workspace reset to the default layout');
  }

  saveNow(): void {
    const api = this.api;
    if (!api) {
      return;
    }
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(api.toJSON()));
    this.lastSavedAt.set(new Date());
  }

  setTheme(choice: ThemeChoice): void {
    this.theme.set(choice.theme);
    localStorage.setItem(THEME_STORAGE_KEY, choice.theme.name);
    this.activityLog.log('system', `Theme switched to ${choice.label}`);
  }

  // ------------------------------------------------------------ persistence

  private scheduleSave(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), 400);
  }

  private restoreLayout(): boolean {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw || !this.api) {
      return false;
    }
    try {
      const layout = JSON.parse(raw) as SerializedDockview;
      this.api.fromJSON(layout);
      this.panelCounter = this.api.panels.length;
      this.activityLog.log('system', 'Workspace restored from your last session');
      return true;
    } catch (error) {
      console.warn('dockview-poc: discarding unreadable saved layout', error);
      localStorage.removeItem(LAYOUT_STORAGE_KEY);
      // fromJSON leaves the component empty if it failed mid-restore
      this.api.clear();
      return false;
    }
  }

  private restoreTheme(): DockviewTheme {
    const name = localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_CHOICES.find((choice) => choice.theme.name === name)?.theme ?? THEME_CHOICES[0].theme;
  }

  // ---------------------------------------------------------------- layout

  private buildDefaultLayout(): void {
    const api = this.api;
    if (!api) {
      return;
    }

    const add = (
      kindId: PanelKindId,
      options: Partial<Parameters<DockviewApi['addPanel']>[0]> = {},
    ) => {
      const kind = panelKind(kindId)!;
      return api.addPanel({
        id: this.nextPanelId(kindId),
        component: kind.id,
        title: kind.title,
        params: { kind: kind.id },
        ...options,
      });
    };

    const chart = add('chart');
    add('about', {
      position: { referencePanel: chart, direction: 'within' },
      inactive: true,
    });
    add('watchlist', {
      position: { referencePanel: chart, direction: 'left' },
      initialWidth: 320,
    });
    const ticket = add('ticket', {
      position: { referencePanel: chart, direction: 'right' },
      initialWidth: 300,
    });
    add('positions', {
      position: { referencePanel: ticket, direction: 'below' },
    });
    add('log', {
      position: { referencePanel: chart, direction: 'below' },
      initialHeight: 190,
    });
    chart.api.setActive();
  }

  private nextPanelId(kindId: string): string {
    return `${kindId}-${++this.panelCounter}-${Date.now().toString(36)}`;
  }

  private refreshCounters(): void {
    if (this.api) {
      this.panelCount.set(this.api.totalPanels);
      this.groupCount.set(this.api.size);
    }
  }
}
