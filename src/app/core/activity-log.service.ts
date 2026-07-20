import { Injectable, signal } from '@angular/core';

export type LogKind = 'layout' | 'trade' | 'system';

export interface LogEntry {
  id: number;
  ts: Date;
  kind: LogKind;
  text: string;
}

const MAX_ENTRIES = 250;

/**
 * Central activity feed. Layout events from the dockview API are logged here,
 * which doubles as a live demonstration of dockview's event system (the
 * counterpart of Golden Layout's `itemCreated` / `stateChanged` / etc.).
 */
@Injectable({ providedIn: 'root' })
export class ActivityLogService {
  private nextId = 1;

  readonly entries = signal<LogEntry[]>([]);

  log(kind: LogKind, text: string): void {
    this.entries.update((entries) => [
      ...entries.slice(-(MAX_ENTRIES - 1)),
      { id: this.nextId++, ts: new Date(), kind, text },
    ]);
  }

  clear(): void {
    this.entries.set([]);
  }
}
