import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivityLogService, LogKind } from '../core/activity-log.service';
import { fmtTime } from '../core/format';

type Filter = 'all' | LogKind;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'layout', label: 'Layout' },
  { id: 'trade', label: 'Trades' },
  { id: 'system', label: 'System' },
];

/**
 * Event feed. Every entry tagged `layout` came out of the dockview event API —
 * watch it while dragging tabs to see the parity with Golden Layout's events.
 */
@Component({
  selector: 'poc-activity-log-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'poc-panel' },
  styles: `
    .filter {
      font-size: 11px;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .filter.is-active {
      background: var(--poc-accent);
      border-color: var(--poc-accent);
      color: var(--poc-accent-ink);
    }
    .clear {
      margin-left: auto;
      font-size: 11px;
    }
    .feed {
      font-family: var(--poc-mono);
      font-size: 11.5px;
      padding: 6px 10px;
      display: grid;
      gap: 3px;
      align-content: start;
    }
    .entry {
      display: flex;
      gap: 8px;
      align-items: baseline;
    }
    .ts {
      color: var(--poc-ink-muted);
      flex: none;
    }
    .dot {
      flex: none;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      align-self: center;
    }
    .dot.layout { background: var(--poc-accent); }
    .dot.trade { background: var(--poc-warn); }
    .dot.system { background: var(--poc-ink-muted); }
  `,
  template: `
    <div class="poc-panel__toolbar">
      @for (filter of filters; track filter.id) {
        <button
          type="button"
          class="poc-btn poc-btn--ghost filter"
          [class.is-active]="activeFilter() === filter.id"
          (click)="activeFilter.set(filter.id)"
        >
          {{ filter.label }}
        </button>
      }
      <button type="button" class="poc-btn poc-btn--ghost clear" (click)="activityLog.clear()">
        Clear
      </button>
    </div>
    <div class="poc-panel__scroll" #scroller>
      <div class="feed">
        @for (entry of visibleEntries(); track entry.id) {
          <div class="entry">
            <span class="dot {{ entry.kind }}"></span>
            <span class="ts">{{ time(entry.ts) }}</span>
            <span>{{ entry.text }}</span>
          </div>
        } @empty {
          <span class="poc-muted">Nothing yet — drag some tabs around.</span>
        }
      </div>
    </div>
  `,
})
export class ActivityLogPanel {
  protected readonly activityLog = inject(ActivityLogService);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  protected readonly filters = FILTERS;
  protected readonly activeFilter = signal<Filter>('all');

  protected readonly visibleEntries = computed(() => {
    const filter = this.activeFilter();
    const entries = this.activityLog.entries();
    return filter === 'all' ? entries : entries.filter((entry) => entry.kind === filter);
  });

  constructor() {
    // keep the feed pinned to the newest entry
    effect(() => {
      this.visibleEntries();
      const el = this.scroller()?.nativeElement;
      if (el) {
        requestAnimationFrame(() => (el.scrollTop = el.scrollHeight));
      }
    });
  }

  time(ts: Date): string {
    return fmtTime(ts);
  }
}
