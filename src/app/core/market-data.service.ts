import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  dayHigh: number;
  dayLow: number;
  /** rolling window of recent prices, one entry per tick */
  history: number[];
}

interface SymbolSeed {
  symbol: string;
  name: string;
  base: number;
  /** per-tick volatility as a fraction of price */
  vol: number;
}

const SEEDS: SymbolSeed[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', base: 227.4, vol: 0.0009 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', base: 512.8, vol: 0.0008 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', base: 181.2, vol: 0.0016 },
  { symbol: 'TSLA', name: 'Tesla Inc.', base: 322.6, vol: 0.002 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', base: 231.5, vol: 0.001 },
  { symbol: 'BTC-USD', name: 'Bitcoin / USD', base: 118_450, vol: 0.0013 },
  { symbol: 'EUR-USD', name: 'Euro / USD', base: 1.0872, vol: 0.0003 },
];

const HISTORY_LENGTH = 180;
const TICK_MS = 1000;

/**
 * Fake streaming market data: a random walk per symbol, ticking once a second.
 * Everything is exposed as signals so panels — including panels living in
 * floating groups or popped-out browser windows — update live without any
 * message-passing plumbing (the Golden Layout EventHub has no job here).
 */
@Injectable({ providedIn: 'root' })
export class MarketDataService {
  private readonly quotesMap = signal<ReadonlyMap<string, Quote>>(this.seed());

  readonly selectedSymbol = signal<string>(SEEDS[0].symbol);

  readonly quotes = computed(() => [...this.quotesMap().values()]);
  readonly selectedQuote = computed(() => this.quotesMap().get(this.selectedSymbol()));

  constructor() {
    const timer = setInterval(() => this.tick(), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  quote(symbol: string): Quote | undefined {
    return this.quotesMap().get(symbol);
  }

  select(symbol: string): void {
    this.selectedSymbol.set(symbol);
  }

  private seed(): Map<string, Quote> {
    const map = new Map<string, Quote>();
    for (const seed of SEEDS) {
      let price = seed.base;
      const history: number[] = [];
      for (let i = 0; i < HISTORY_LENGTH; i++) {
        price = this.step(price, seed.vol);
        history.push(price);
      }
      const prevClose = seed.base;
      map.set(seed.symbol, {
        symbol: seed.symbol,
        name: seed.name,
        price,
        prevClose,
        change: price - prevClose,
        changePct: ((price - prevClose) / prevClose) * 100,
        dayHigh: Math.max(...history),
        dayLow: Math.min(...history),
        history,
      });
    }
    return map;
  }

  private tick(): void {
    const next = new Map<string, Quote>();
    for (const [symbol, quote] of this.quotesMap()) {
      const seed = SEEDS.find((s) => s.symbol === symbol)!;
      const price = this.step(quote.price, seed.vol);
      const history = [...quote.history.slice(-(HISTORY_LENGTH - 1)), price];
      next.set(symbol, {
        ...quote,
        price,
        change: price - quote.prevClose,
        changePct: ((price - quote.prevClose) / quote.prevClose) * 100,
        dayHigh: Math.max(quote.dayHigh, price),
        dayLow: Math.min(quote.dayLow, price),
        history,
      });
    }
    this.quotesMap.set(next);
  }

  private step(price: number, vol: number): number {
    // random walk with a slight mean-reverting drift so prices stay plausible
    const noise = (Math.random() * 2 - 1) * vol;
    return price * (1 + noise);
  }
}
