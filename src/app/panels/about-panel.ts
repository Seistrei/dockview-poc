import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Icon } from '../chrome/icon';

interface MappingRow {
  goldenLayout: string;
  dockview: string;
}

const MAPPING: MappingRow[] = [
  { goldenLayout: 'registerComponent(name, …)', dockview: 'components map — panel kinds resolved by name (see panel-registry.ts)' },
  { goldenLayout: 'Stacks, rows & columns + drag-and-drop', dockview: 'Groups & grid — drag any tab to split, stack or reorder (built in)' },
  { goldenLayout: 'createDragSource (drag from a toolbar)', dockview: 'Palette chips → onUnhandledDragOver + didDrop' },
  { goldenLayout: 'BrowserPopout (open in new window)', dockview: 'addPopoutGroup — the ⧉ header button or the tab context menu' },
  { goldenLayout: 'Maximise control', dockview: 'maximizeGroup / exitMaximizedGroup — the header button' },
  { goldenLayout: 'toConfig() / stateChanged', dockview: 'toJSON() / onDidLayoutChange — this app autosaves to localStorage' },
  { goldenLayout: 'EventEmitter hub between components', dockview: 'Not needed — panels share Angular services & signals, even in popouts' },
  { goldenLayout: 'Header controls', dockview: 'Left/right header action components (the + and window buttons above)' },
];

const EXTRAS: string[] = [
  'Floating groups inside the page — drag them by the title bar (Golden Layout only had full popouts)',
  'Right-click a tab: close others / close all, float, maximize — built-in context menu support',
  'Keyboard docking: focus a panel, press Ctrl+M, move it with arrows, Enter to drop',
  'Ctrl+] / Ctrl+[ switch tabs, F6 cycles groups — plus screen-reader announcements',
  'Theme objects incl. modern “spaced” looks — switch live from the toolbar',
  'Actively maintained (v7, 2026) with first-party Angular bindings: dockview-angular',
];

const TRY_IT: string[] = [
  'Drag the Watchlist tab onto the middle of the chart, then back to the left edge',
  'Drag a palette chip from the toolbar into any edge of the layout',
  'Float the Order Ticket (⧉), then pop it out into a real window (↗) — it keeps trading live',
  'Maximize the chart, click a few watchlist rows, restore',
  'Close every panel to meet the watermark, then restore the default layout',
  'Reload the page — the exact layout comes back (autosaved)',
];

@Component({
  selector: 'poc-about-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'poc-panel' },
  styles: `
    .body {
      padding: 16px 18px 24px;
      overflow: auto;
      line-height: 1.5;
    }
    h1 {
      font-size: 16px;
      margin: 0 0 4px;
    }
    .lede {
      color: var(--poc-ink-secondary);
      margin: 0 0 16px;
      max-width: 68ch;
    }
    h2 {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--poc-ink-muted);
      margin: 18px 0 8px;
    }
    table {
      width: 100%;
      max-width: 860px;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    th, td {
      text-align: left;
      padding: 6px 10px;
      border-bottom: 1px solid color-mix(in srgb, var(--poc-border) 60%, transparent);
      vertical-align: top;
    }
    th {
      color: var(--poc-ink-muted);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    td:first-child {
      font-family: var(--poc-mono);
      font-size: 11.5px;
      color: var(--poc-ink-secondary);
      white-space: nowrap;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
      max-width: 78ch;
      display: grid;
      gap: 5px;
    }
    li {
      display: flex;
      gap: 8px;
      align-items: baseline;
    }
    li poc-icon {
      flex: none;
      color: var(--poc-up);
      transform: translateY(2px);
    }
  `,
  template: `
    <div class="body">
      <h1>Golden Layout → Dockview, side by side</h1>
      <p class="lede">
        This workspace is the proof of concept: every headline Golden Layout capability our app
        relies on, rebuilt on dockview 7 with Angular 22 — plus the things a maintained library
        adds on top. The whole integration is ~1 registry + 1 service; there is no fork to babysit.
      </p>

      <h2>Feature mapping</h2>
      <table>
        <thead>
          <tr>
            <th>Golden Layout</th>
            <th>Here, with dockview</th>
          </tr>
        </thead>
        <tbody>
          @for (row of mapping; track row.goldenLayout) {
            <tr>
              <td>{{ row.goldenLayout }}</td>
              <td>{{ row.dockview }}</td>
            </tr>
          }
        </tbody>
      </table>

      <h2>Beyond Golden Layout</h2>
      <ul>
        @for (item of extras; track item) {
          <li><poc-icon name="check" [size]="13" />{{ item }}</li>
        }
      </ul>

      <h2>Try it</h2>
      <ul>
        @for (item of tryIt; track item) {
          <li><poc-icon name="chevron-down" [size]="13" style="transform: rotate(-90deg) translateX(-2px)" />{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
export class AboutPanel {
  protected readonly mapping = MAPPING;
  protected readonly extras = EXTRAS;
  protected readonly tryIt = TRY_IT;
}
