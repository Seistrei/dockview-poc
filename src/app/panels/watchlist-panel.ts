import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MarketDataService, Quote } from '../core/market-data.service';
import { fmtPct, fmtPrice } from '../core/format';

/**
 * Live quotes. Clicking a row drives the chart and the order ticket through a
 * shared Angular service — no Golden Layout EventHub, no `postMessage`, and it
 * keeps working when either panel floats or pops out into its own window.
 */
@Component({
  selector: 'poc-watchlist-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'poc-panel' },
  styles: `
    .spark {
      display: block;
    }
    tbody tr {
      cursor: pointer;
    }
    .sym {
      font-weight: 600;
    }
    .name {
      font-size: 11px;
      color: var(--poc-ink-muted);
    }
  `,
  template: `
    <div class="poc-panel__scroll">
      <table class="poc-table">
        <thead>
          <tr>
            <th>Symbol</th>
            <th class="num">Last</th>
            <th class="num">Chg %</th>
            <th class="num">Trend</th>
          </tr>
        </thead>
        <tbody>
          @for (quote of market.quotes(); track quote.symbol) {
            <tr
              [class.is-selected]="quote.symbol === market.selectedSymbol()"
              (click)="market.select(quote.symbol)"
            >
              <td>
                <div class="sym">{{ quote.symbol }}</div>
                <div class="name">{{ quote.name }}</div>
              </td>
              <td class="num">{{ price(quote) }}</td>
              <td class="num" [class.poc-up]="quote.change >= 0" [class.poc-down]="quote.change < 0">
                {{ pct(quote) }}
              </td>
              <td class="num">
                <svg class="spark" width="64" height="20" [attr.viewBox]="'0 0 64 20'">
                  <polyline
                    [attr.points]="sparkPoints(quote)"
                    fill="none"
                    [attr.stroke]="quote.change >= 0 ? 'var(--poc-up)' : 'var(--poc-down)'"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                  />
                </svg>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class WatchlistPanel {
  protected readonly market = inject(MarketDataService);

  price(quote: Quote): string {
    return fmtPrice(quote.price);
  }

  pct(quote: Quote): string {
    return fmtPct(quote.changePct);
  }

  sparkPoints(quote: Quote): string {
    const window = quote.history.slice(-48);
    const min = Math.min(...window);
    const max = Math.max(...window);
    const range = max - min || 1;
    return window
      .map((value, i) => {
        const x = (i / (window.length - 1)) * 63 + 0.5;
        const y = 18.5 - ((value - min) / range) * 17;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }
}
