import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { fmtMoney, fmtPct, fmtPrice } from '../core/format';
import { MarketDataService } from '../core/market-data.service';
import { PortfolioService } from '../core/portfolio.service';

/** Open positions with live P&L — a `computed` join of portfolio × prices. */
@Component({
  selector: 'poc-positions-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'poc-panel' },
  styles: `
    .totals {
      margin-left: auto;
      font-family: var(--poc-mono);
      font-size: 12px;
    }
    .title {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--poc-ink-muted);
    }
    .close-btn {
      font-size: 11px;
      padding: 2px 8px;
    }
  `,
  template: `
    <div class="poc-panel__toolbar">
      <span class="title">Open positions</span>
      <span class="totals">
        Unrealized
        <span [class.poc-up]="portfolio.totalUnrealized() >= 0" [class.poc-down]="portfolio.totalUnrealized() < 0">
          {{ money(portfolio.totalUnrealized()) }}
        </span>
        · Realized
        <span [class.poc-up]="portfolio.realizedPnl() >= 0" [class.poc-down]="portfolio.realizedPnl() < 0">
          {{ money(portfolio.realizedPnl()) }}
        </span>
      </span>
    </div>
    <div class="poc-panel__scroll">
      @if (portfolio.rows().length === 0) {
        <div class="poc-empty">
          No positions yet.<br />
          Use the Order Ticket to paper-trade — fills land here with live P&amp;L.
        </div>
      } @else {
        <table class="poc-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th class="num">Qty</th>
              <th class="num">Avg</th>
              <th class="num">Last</th>
              <th class="num">P&amp;L</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (row of portfolio.rows(); track row.symbol) {
              <tr (click)="market.select(row.symbol)">
                <td>{{ row.symbol }}</td>
                <td class="num">{{ row.qty }}</td>
                <td class="num">{{ price(row.avgPrice) }}</td>
                <td class="num">{{ price(row.last) }}</td>
                <td class="num" [class.poc-up]="row.unrealizedPnl >= 0" [class.poc-down]="row.unrealizedPnl < 0">
                  {{ money(row.unrealizedPnl) }} ({{ pct(row.unrealizedPct) }})
                </td>
                <td class="num">
                  <button
                    type="button"
                    class="poc-btn poc-btn--ghost close-btn"
                    (click)="close(row.symbol, $event)"
                  >
                    Close
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
})
export class PositionsPanel {
  protected readonly portfolio = inject(PortfolioService);
  protected readonly market = inject(MarketDataService);

  price(value: number): string {
    return fmtPrice(value);
  }

  money(value: number): string {
    return fmtMoney(value);
  }

  pct(value: number): string {
    return fmtPct(value);
  }

  close(symbol: string, event: MouseEvent): void {
    event.stopPropagation();
    this.portfolio.closePosition(symbol);
  }
}
