import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { fmtTime } from '../core/format';
import { WorkspaceService } from '../core/workspace.service';

@Component({
  selector: 'poc-status-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 4px 12px;
      border-top: 1px solid var(--poc-border);
      background: var(--poc-surface);
      color: var(--poc-ink-muted);
      font-size: 11px;
      flex: none;
      white-space: nowrap;
      overflow: hidden;
    }
    .save-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--poc-up);
      margin-right: 5px;
    }
    .hints {
      margin-left: auto;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    kbd {
      font-family: var(--poc-mono);
      font-size: 10px;
      border: 1px solid var(--poc-border);
      border-bottom-width: 2px;
      border-radius: 4px;
      padding: 0 4px;
      background: var(--poc-surface-raised);
    }
  `,
  template: `
    <span>
      @if (workspace.lastSavedAt(); as savedAt) {
        <span class="save-dot"></span>Autosaved {{ savedLabel() }}
      } @else {
        Layout not saved yet
      }
    </span>
    <span>{{ workspace.panelCount() }} panels · {{ workspace.groupCount() }} groups</span>
    @if (workspace.activePanelTitle(); as active) {
      <span>Active: {{ active }}</span>
    }
    <span class="hints">
      Drag tabs to split · Right-click a tab for its menu · <kbd>Ctrl</kbd>+<kbd>M</kbd> docks with the keyboard
    </span>
  `,
})
export class StatusBar {
  protected readonly workspace = inject(WorkspaceService);

  protected readonly savedLabel = computed(() => {
    const savedAt = this.workspace.lastSavedAt();
    return savedAt ? fmtTime(savedAt) : '';
  });
}
