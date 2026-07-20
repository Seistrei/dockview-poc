import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import {
  ContextMenuItem,
  DockviewAngularComponent,
  DockviewDidDropEvent,
  DockviewReadyEvent,
  GetTabContextMenuItemsParams,
} from 'dockview-angular';
import { GroupActions } from './chrome/group-actions';
import { GroupAddButton } from './chrome/group-add-button';
import { PanelTab } from './chrome/panel-tab';
import { StatusBar } from './chrome/status-bar';
import { Toolbar } from './chrome/toolbar';
import { Watermark } from './chrome/watermark';
import { WorkspaceService } from './core/workspace.service';
import { PANEL_COMPONENTS } from './panels/panel-registry';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DockviewAngularComponent, Toolbar, StatusBar],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly workspace = inject(WorkspaceService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly components = PANEL_COMPONENTS;
  protected readonly tabComponent = PanelTab;
  protected readonly watermarkComponent = Watermark;
  protected readonly groupActionsComponent = GroupActions;
  protected readonly groupAddComponent = GroupAddButton;

  onReady(event: DockviewReadyEvent): void {
    // Dockview learns its size from a ResizeObserver, which only reports on
    // the next rendered frame — one frame after `ready`. Building the initial
    // layout into a 0×0 grid skews the panel proportions, so measure the dock
    // element now and size it before any panels are added. (Queried off the
    // host because `ready` fires mid view-creation, before view queries
    // resolve.)
    const dockElement = this.host.nativeElement.querySelector('dv-dockview');
    const rect = dockElement?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      event.api.layout(rect.width, rect.height, true);
    }
    this.workspace.attach(event.api);
  }

  onDidDrop(event: DockviewDidDropEvent): void {
    this.workspace.handleExternalDrop(event);
  }

  /**
   * Right-click menu on every tab — dockview built-ins plus workspace actions.
   * Golden Layout needed custom header hacks for this.
   */
  protected readonly tabMenuItems = (
    params: GetTabContextMenuItemsParams,
  ): ContextMenuItem[] => [
    'close',
    'closeOthers',
    'closeAll',
    'separator',
    { label: 'Float panel', action: () => this.workspace.floatPanel(params.panel.id) },
    { label: 'Open in new window', action: () => this.workspace.popoutPanel(params.panel.id) },
    {
      label: params.group.api.isMaximized() ? 'Restore group' : 'Maximize group',
      action: () =>
        params.group.api.isMaximized()
          ? params.group.api.exitMaximized()
          : params.group.api.maximize(),
    },
  ];
}
