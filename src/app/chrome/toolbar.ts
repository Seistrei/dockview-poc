import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PANEL_DRAG_MIME, THEME_CHOICES, WorkspaceService } from '../core/workspace.service';
import { PANEL_KINDS, PanelKindId } from '../panels/panel-registry';
import { Icon } from './icon';
import { KindMenu, KindMenuItem } from './kind-menu';

/**
 * Workspace chrome: add-panel menu, the drag-source palette (Golden Layout's
 * `createDragSource` story — drag a chip anywhere into the dock), theme
 * switcher and reset.
 */
@Component({
  selector: 'poc-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, KindMenu],
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--poc-border);
      background: var(--poc-surface);
      flex: none;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      margin-right: 6px;
    }
    .brand poc-icon {
      color: var(--poc-accent);
    }
    .brand small {
      font-weight: 400;
      color: var(--poc-ink-muted);
    }
    .palette {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px;
      border: 1px dashed color-mix(in srgb, var(--poc-border) 80%, var(--poc-ink-muted));
      border-radius: 8px;
      margin-left: 6px;
    }
    .palette__label {
      font-size: 11px;
      color: var(--poc-ink-muted);
      margin-right: 2px;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border: 1px solid var(--poc-border);
      border-radius: 999px;
      background: var(--poc-surface-raised);
      font-size: 12px;
      cursor: grab;
      user-select: none;
    }
    .chip:hover {
      border-color: var(--poc-accent);
    }
    .chip:active {
      cursor: grabbing;
    }
    .spacer {
      flex: 1;
    }
  `,
  template: `
    <span class="brand">
      <poc-icon name="layout" [size]="18" />
      Dockview Workspace
      <small>Golden Layout replacement PoC</small>
    </span>

    <button type="button" class="poc-btn poc-btn--primary" (click)="toggleMenu($event, 'add')">
      <poc-icon name="plus" [size]="13" />
      Add panel
      <poc-icon name="chevron-down" [size]="12" />
    </button>

    <span class="palette" title="Drag a chip anywhere into the layout — Golden Layout's createDragSource, rebuilt">
      <poc-icon name="grip" [size]="13" class="palette__label" />
      <span class="palette__label">Drag into layout:</span>
      @for (kind of kinds; track kind.id) {
        <span
          class="chip"
          draggable="true"
          [style.color]="kind.color"
          (dragstart)="onChipDragStart($event, kind.id)"
          (click)="workspace.addPanel(kind.id)"
          [title]="kind.description"
        >
          <poc-icon [name]="kind.icon" [size]="12" />
          <span style="color: var(--poc-ink)">{{ kind.title }}</span>
        </span>
      }
    </span>

    <span class="spacer"></span>

    <button type="button" class="poc-btn" (click)="toggleMenu($event, 'theme')">
      <poc-icon name="palette" [size]="14" />
      Theme
      <poc-icon name="chevron-down" [size]="12" />
    </button>

    <button type="button" class="poc-btn" title="Rebuild the default layout" (click)="workspace.resetLayout()">
      <poc-icon name="reset" [size]="14" />
      Reset layout
    </button>

    @if (openMenu() === 'add') {
      <poc-menu
        [items]="addMenuItems"
        [x]="menuX()"
        [y]="menuY()"
        (pick)="addPanel($event)"
        (dismiss)="openMenu.set(undefined)"
      />
    }
    @if (openMenu() === 'theme') {
      <poc-menu
        [items]="themeMenuItems()"
        [x]="menuX()"
        [y]="menuY()"
        (pick)="setTheme($event)"
        (dismiss)="openMenu.set(undefined)"
      />
    }
  `,
})
export class Toolbar {
  protected readonly workspace = inject(WorkspaceService);

  protected readonly kinds = PANEL_KINDS;
  protected readonly openMenu = signal<'add' | 'theme' | undefined>(undefined);
  protected readonly menuX = signal(0);
  protected readonly menuY = signal(0);

  protected readonly addMenuItems: KindMenuItem[] = PANEL_KINDS.map((kind) => ({
    id: kind.id,
    label: kind.title,
    hint: kind.description,
    icon: kind.icon,
    iconColor: kind.color,
  }));

  protected readonly themeMenuItems = computed<KindMenuItem[]>(() =>
    THEME_CHOICES.map((choice) => ({
      id: choice.theme.name,
      label: choice.label,
      hint: choice.theme.colorScheme === 'light' ? 'Light' : 'Dark',
      swatch: choice.swatch,
      checked: this.workspace.theme().name === choice.theme.name,
    })),
  );

  toggleMenu(event: MouseEvent, menu: 'add' | 'theme'): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuX.set(rect.left);
    this.menuY.set(rect.bottom + 6);
    this.openMenu.update((open) => (open === menu ? undefined : menu));
  }

  addPanel(kindId: string): void {
    this.openMenu.set(undefined);
    this.workspace.addPanel(kindId as PanelKindId);
  }

  setTheme(themeName: string): void {
    this.openMenu.set(undefined);
    const choice = THEME_CHOICES.find((entry) => entry.theme.name === themeName);
    if (choice) {
      this.workspace.setTheme(choice);
    }
  }

  onChipDragStart(event: DragEvent, kindId: PanelKindId): void {
    event.dataTransfer?.setData(PANEL_DRAG_MIME, kindId);
    event.dataTransfer!.effectAllowed = 'copy';
  }
}
