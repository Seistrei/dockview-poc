import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { fmtMoney, fmtPrice } from '../core/format';
import { MarketDataService } from '../core/market-data.service';
import { OrderSide, PortfolioService } from '../core/portfolio.service';

/**
 * Paper-trading ticket. Follows the watchlist selection (a `linkedSignal`,
 * still overridable locally) and writes fills into the shared portfolio.
 */
@Component({
  selector: 'poc-order-ticket-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  host: { class: 'poc-panel' },
  styles: `
    .body {
      padding: 12px;
      display: grid;
      gap: 10px;
      align-content: start;
      overflow: auto;
    }
    label {
      display: grid;
      gap: 4px;
      font-size: 11px;
      color: var(--poc-ink-secondary);
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .quote-line {
      display: flex;
      justify-content: space-between;
      font-family: var(--poc-mono);
      font-size: 12px;
      color: var(--poc-ink-secondary);
    }
    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .poc-btn.buy {
      background: var(--poc-up);
      border-color: var(--poc-up);
      color: #fff;
      justify-content: center;
      font-weight: 600;
    }
    .poc-btn.sell {
      background: var(--poc-down);
      border-color: var(--poc-down);
      color: #fff;
      justify-content: center;
      font-weight: 600;
    }
    .fill-note {
      font-size: 11px;
      color: var(--poc-up);
      min-height: 14px;
    }
  `,
  template: `
    <div class="body">
      <div class="row">
        <label>
          Symbol
          <select class="poc-select" [ngModel]="symbol()" (ngModelChange)="symbol.set($event)">
            @for (quote of market.quotes(); track quote.symbol) {
              <option [value]="quote.symbol">{{ quote.symbol }}</option>
            }
          </select>
        </label>
        <label>
          Quantity
          <input
            class="poc-input"
            type="number"
            min="1"
            step="1"
            [ngModel]="qty()"
            (ngModelChange)="qty.set($event)"
          />
        </label>
      </div>

      <div class="quote-line">
        <span>Last</span>
        <span>{{ lastPrice() }}</span>
      </div>
      <div class="quote-line">
        <span>Est. value</span>
        <span>{{ estValue() }}</span>
      </div>
      <div class="quote-line">
        <span>Position</span>
        <span>{{ positionLabel() }}</span>
      </div>

      <div class="actions">
        <button type="button" class="poc-btn buy" (click)="submit('buy')">Buy</button>
        <button type="button" class="poc-btn sell" (click)="submit('sell')">Sell</button>
      </div>
      <div class="fill-note">{{ fillNote() }}</div>
    </div>
  `,
})
export class OrderTicketPanel {
  protected readonly market = inject(MarketDataService);
  private readonly portfolio = inject(PortfolioService);

  protected readonly symbol = linkedSignal(() => this.market.selectedSymbol());
  protected readonly qty = signal(100);
  protected readonly fillNote = signal('');

  protected readonly lastPrice = computed(() => {
    const quote = this.market.quote(this.symbol());
    return quote ? fmtPrice(quote.price) : '—';
  });

  protected readonly estValue = computed(() => {
    const quote = this.market.quote(this.symbol());
    return quote ? fmtMoney(quote.price * this.qty()).replace('+', '') : '—';
  });

  protected readonly positionLabel = computed(() => {
    const position = this.portfolio.rows().find((row) => row.symbol === this.symbol());
    return position ? `${position.qty} @ ${fmtPrice(position.avgPrice)}` : 'flat';
  });

  submit(side: OrderSide): void {
    const qty = Math.floor(this.qty());
    if (qty > 0) {
      this.portfolio.trade(this.symbol(), side, qty);
      this.fillNote.set(`Filled: ${side} ${qty} ${this.symbol()}`);
      setTimeout(() => this.fillNote.set(''), 2500);
    }
  }
}
