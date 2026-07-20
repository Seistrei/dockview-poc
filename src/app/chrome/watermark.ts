import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { DockviewApi } from 'dockview-angular';
import { WorkspaceService } from '../core/workspace.service';
import { Icon } from './icon';

/**
 * Empty-dock state (`noPanelsOverlay: 'watermark'`) — something Golden Layout
 * never had: a friendly recovery path instead of a blank void.
 */
@Component({
  selector: 'poc-watermark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  styles: `
    :host {
      display: grid;
      place-items: center;
      height: 100%;
      width: 100%;
    }
    .watermark {
      text-align: center;
      color: var(--poc-ink-muted);
      display: grid;
      justify-items: center;
      gap: 10px;
    }
    .watermark poc-icon {
      opacity: 0.5;
    }
    .watermark h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--poc-ink-secondary);
    }
    .watermark p {
      margin: 0 0 6px;
      font-size: 12px;
    }
    .actions {
      display: flex;
      gap: 8px;
    }
  `,
  template: `
    <div class="watermark">
      <poc-icon name="layout" [size]="40" />
      <h2>The workspace is empty</h2>
      <p>Drag a chip from the palette above, or start over.</p>
      <div class="actions">
        <button type="button" class="poc-btn poc-btn--primary" (click)="workspace.resetLayout()">
          Restore default workspace
        </button>
        <button type="button" class="poc-btn" (click)="workspace.addPanel('about')">
          Open “Why Dockview?”
        </button>
      </div>
    </div>
  `,
})
export class Watermark {
  protected readonly workspace = inject(WorkspaceService);

  containerApi?: DockviewApi;
}
