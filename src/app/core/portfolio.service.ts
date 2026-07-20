import { computed, inject, Injectable, signal } from '@angular/core';
import { ActivityLogService } from './activity-log.service';
import { MarketDataService } from './market-data.service';

export type OrderSide = 'buy' | 'sell';

interface Position {
  symbol: string;
  qty: number;
  avgPrice: number;
}

export interface PositionRow extends Position {
  last: number;
  marketValue: number;
  unrealizedPnl: number;
  unrealizedPct: number;
}

/**
 * Paper-trading portfolio. Positions are signals; P&L is a `computed` joining
 * positions with live market prices, so every panel showing it stays in sync.
 */
@Injectable({ providedIn: 'root' })
export class PortfolioService {
  private readonly market = inject(MarketDataService);
  private readonly activityLog = inject(ActivityLogService);

  private readonly positionsMap = signal<ReadonlyMap<string, Position>>(new Map());

  readonly realizedPnl = signal(0);

  readonly rows = computed<PositionRow[]>(() => {
    const rows: PositionRow[] = [];
    for (const position of this.positionsMap().values()) {
      const last = this.market.quote(position.symbol)?.price ?? position.avgPrice;
      const unrealizedPnl = (last - position.avgPrice) * position.qty;
      rows.push({
        ...position,
        last,
        marketValue: last * position.qty,
        unrealizedPnl,
        unrealizedPct: (unrealizedPnl / (position.avgPrice * Math.abs(position.qty))) * 100,
      });
    }
    return rows.sort((a, b) => a.symbol.localeCompare(b.symbol));
  });

  readonly totalUnrealized = computed(() =>
    this.rows().reduce((sum, row) => sum + row.unrealizedPnl, 0),
  );

  position(symbol: string): Position | undefined {
    return this.positionsMap().get(symbol);
  }

  trade(symbol: string, side: OrderSide, qty: number): void {
    const quote = this.market.quote(symbol);
    if (!quote || qty <= 0) {
      return;
    }
    const price = quote.price;
    const signedQty = side === 'buy' ? qty : -qty;

    this.positionsMap.update((map) => {
      const next = new Map(map);
      const existing = next.get(symbol);
      if (!existing) {
        next.set(symbol, { symbol, qty: signedQty, avgPrice: price });
        return next;
      }

      const sameDirection = Math.sign(existing.qty) === Math.sign(signedQty) || existing.qty === 0;
      if (sameDirection) {
        const totalQty = existing.qty + signedQty;
        const avgPrice =
          (existing.avgPrice * Math.abs(existing.qty) + price * Math.abs(signedQty)) /
          Math.abs(totalQty);
        next.set(symbol, { symbol, qty: totalQty, avgPrice });
      } else {
        // reducing/closing/flipping: realize P&L on the covered quantity
        const covered = Math.min(Math.abs(existing.qty), Math.abs(signedQty));
        const direction = Math.sign(existing.qty);
        this.realizedPnl.update((pnl) => pnl + (price - existing.avgPrice) * covered * direction);
        const totalQty = existing.qty + signedQty;
        if (totalQty === 0) {
          next.delete(symbol);
        } else {
          const flipped = Math.sign(totalQty) !== Math.sign(existing.qty);
          next.set(symbol, {
            symbol,
            qty: totalQty,
            avgPrice: flipped ? price : existing.avgPrice,
          });
        }
      }
      return next;
    });

    this.activityLog.log(
      'trade',
      `${side === 'buy' ? 'Bought' : 'Sold'} ${qty} ${symbol} @ ${price.toFixed(2)}`,
    );
  }

  closePosition(symbol: string): void {
    const position = this.positionsMap().get(symbol);
    if (position) {
      this.trade(symbol, position.qty > 0 ? 'sell' : 'buy', Math.abs(position.qty));
    }
  }
}
