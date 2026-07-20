import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { DockviewApi, DockviewGroupPanel, DockviewGroupPanelApi } from 'dockview-angular';
import { WorkspaceService } from '../core/workspace.service';
import { PANEL_KINDS, PanelKindId } from '../panels/panel-registry';
import { Icon } from './icon';
import { KindMenu, KindMenuItem } from './kind-menu';

/**
 * Left-side group header action: a "+" that opens any panel kind as a new tab
 * in this group — Golden Layout header controls, modernized.
 */
@Component({
  selector: 'poc-group-add',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, KindMenu],
  host: { class: 'poc-group-actions' },
  template: `
    <button type="button" class="poc-icon-btn" title="Add panel to this group" (click)="toggle($event)">
      <poc-icon name="plus" [size]="14" />
    </button>
    @if (menuOpen()) {
      <poc-menu
        [items]="menuItems"
        [x]="menuX()"
        [y]="menuY()"
        (pick)="add($event)"
        (dismiss)="menuOpen.set(false)"
      />
    }
  `,
})
export class GroupAddButton {
  private readonly workspace = inject(WorkspaceService);

  api!: DockviewGroupPanelApi;
  containerApi!: DockviewApi;
  group!: DockviewGroupPanel;

  readonly menuOpen = signal(false);
  readonly menuX = signal(0);
  readonly menuY = signal(0);

  readonly menuItems: KindMenuItem[] = PANEL_KINDS.map((kind) => ({
    id: kind.id,
    label: kind.title,
    icon: kind.icon,
    iconColor: kind.color,
  }));

  toggle(event: MouseEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuX.set(rect.left);
    this.menuY.set(rect.bottom + 4);
    this.menuOpen.update((open) => !open);
  }

  add(kindId: string): void {
    this.menuOpen.set(false);
    this.workspace.addPanel(kindId as PanelKindId, {
      referenceGroup: this.group,
      direction: 'within',
    });
  }
}
