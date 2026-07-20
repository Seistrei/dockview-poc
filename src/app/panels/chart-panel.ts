import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { fmtPct, fmtPrice, fmtSigned, fmtTime } from '../core/format';
import { MarketDataService } from '../core/market-data.service';
import { WorkspaceService } from '../core/workspace.service';

const TICK_MS = 1000;

/**
 * Streaming canvas chart for the selected symbol. Redraw is a single `effect`
 * tracking market data, selection, hover and theme; a ResizeObserver bumps a
 * signal so dockview-driven pane resizes repaint too. Colors are read from
 * the CSS custom properties, so the chart restyles itself when the dockview
 * theme (and therefore the app scheme) changes.
 */
@Component({
  selector: 'poc-chart-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'poc-panel' },
  styles: `
    .head {
      display: flex;
      align-items: baseline;
      gap: 10px;
      padding: 10px 14px 6px;
      flex: none;
    }
    .sym {
      font-size: 15px;
      font-weight: 700;
    }
    .name {
      color: var(--poc-ink-muted);
      font-size: 11px;
    }
    .last {
      margin-left: auto;
      font-family: var(--poc-mono);
      font-size: 16px;
    }
    .chg {
      font-family: var(--poc-mono);
      font-size: 12px;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .chg.poc-up {
      background: color-mix(in srgb, var(--poc-up) 14%, transparent);
    }
    .chg.poc-down {
      background: color-mix(in srgb, var(--poc-down) 14%, transparent);
    }
    .canvas-wrap {
      flex: 1;
      min-height: 0;
      position: relative;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
  `,
  template: `
    @let quote = market.selectedQuote();
    @if (quote) {
      <div class="head">
        <span class="sym">{{ quote.symbol }}</span>
        <span class="name">{{ quote.name }}</span>
        <span class="last">{{ fmtPrice(quote.price) }}</span>
        <span class="chg" [class.poc-up]="quote.change >= 0" [class.poc-down]="quote.change < 0">
          {{ fmtSigned(quote.change) }} ({{ fmtPct(quote.changePct) }})
        </span>
      </div>
      <div
        class="canvas-wrap"
        (pointermove)="onPointerMove($event)"
        (pointerleave)="hoverX.set(undefined)"
      >
        <canvas #canvas></canvas>
      </div>
    }
  `,
})
export class ChartPanel implements OnDestroy {
  protected readonly market = inject(MarketDataService);
  private readonly workspace = inject(WorkspaceService);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly fmtPrice = fmtPrice;
  protected readonly fmtPct = fmtPct;
  protected readonly fmtSigned = fmtSigned;

  protected readonly hoverX = signal<number | undefined>(undefined);
  private readonly resizeTick = signal(0);
  private resizeObserver?: ResizeObserver;
  private observedCanvas?: HTMLCanvasElement;

  constructor() {
    effect(() => {
      this.workspace.theme(); // repaint when the theme switches
      this.resizeTick();
      const canvas = this.canvasRef()?.nativeElement;
      const quote = this.market.selectedQuote();
      if (!canvas || !quote) {
        return;
      }
      this.observeOnce(canvas);
      this.draw(canvas, quote.history, this.hoverX());
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  onPointerMove(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.hoverX.set(event.clientX - rect.left);
  }

  private observeOnce(canvas: HTMLCanvasElement): void {
    if (this.observedCanvas === canvas) {
      return;
    }
    this.resizeObserver?.disconnect();
    this.observedCanvas = canvas;
    this.resizeObserver = new ResizeObserver(() => this.resizeTick.update((n) => n + 1));
    this.resizeObserver.observe(canvas);
  }

  private draw(canvas: HTMLCanvasElement, history: number[], hoverX: number | undefined): void {
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 10 || height < 10) {
      return;
    }
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(canvas);
    const accent = styles.getPropertyValue('--poc-accent').trim();
    const gridColor = styles.getPropertyValue('--poc-grid').trim();
    const mutedInk = styles.getPropertyValue('--poc-ink-muted').trim();
    const ink = styles.getPropertyValue('--poc-ink').trim();
    const surface = styles.getPropertyValue('--poc-surface-raised').trim();

    const pad = { top: 12, right: 56, bottom: 22, left: 10 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    if (plotW < 20 || plotH < 20) {
      return;
    }

    const min = Math.min(...history);
    const max = Math.max(...history);
    const span = (max - min || max * 0.001 || 1) * 1.08;
    const mid = (max + min) / 2;
    const yOf = (value: number) => pad.top + plotH / 2 - ((value - mid) / span) * plotH;
    const xOf = (i: number) => pad.left + (i / (history.length - 1)) * plotW;

    ctx.font = '10px ' + styles.getPropertyValue('--poc-mono');

    // recessive horizontal grid + right-side price labels
    const gridRows = 4;
    for (let row = 0; row <= gridRows; row++) {
      const value = mid + span / 2 - (row / gridRows) * span;
      const y = yOf(value);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
      ctx.fillStyle = mutedInk;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtPrice(value), pad.left + plotW + 6, y);
    }

    // sparse time labels: the window is one tick per second
    const seconds = (history.length - 1) * (TICK_MS / 1000);
    ctx.fillStyle = mutedInk;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(`-${Math.round(seconds)}s`, pad.left, pad.top + plotH + 6);
    ctx.textAlign = 'right';
    ctx.fillText('now', pad.left + plotW, pad.top + plotH + 6);

    // area fill + 2px line
    ctx.beginPath();
    history.forEach((value, i) => {
      i === 0 ? ctx.moveTo(xOf(i), yOf(value)) : ctx.lineTo(xOf(i), yOf(value));
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
    gradient.addColorStop(0, this.withAlpha(accent, 0.16));
    gradient.addColorStop(1, this.withAlpha(accent, 0));
    ctx.fillStyle = gradient;
    ctx.fill();

    // last-price marker
    const last = history[history.length - 1];
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = this.withAlpha(accent, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, yOf(last));
    ctx.lineTo(pad.left + plotW, yOf(last));
    ctx.stroke();
    ctx.setLineDash([]);

    // crosshair + tooltip
    if (hoverX !== undefined && hoverX >= pad.left && hoverX <= pad.left + plotW) {
      const index = Math.round(((hoverX - pad.left) / plotW) * (history.length - 1));
      const value = history[index];
      const x = xOf(index);
      const y = yOf(value);

      ctx.strokeStyle = this.withAlpha(mutedInk, 0.5);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = surface;
      ctx.lineWidth = 2;
      ctx.stroke();

      const ago = (history.length - 1 - index) * (TICK_MS / 1000);
      const when = new Date(Date.now() - ago * 1000);
      const label = `${fmtPrice(value)}  ·  ${fmtTime(when)}`;
      const metrics = ctx.measureText(label);
      const boxW = metrics.width + 16;
      const boxH = 22;
      const boxX = Math.min(Math.max(x - boxW / 2, pad.left), pad.left + plotW - boxW);
      const boxY = pad.top + 4;
      ctx.fillStyle = surface;
      ctx.strokeStyle = this.withAlpha(mutedInk, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, boxX + boxW / 2, boxY + boxH / 2 + 0.5);
    }
  }

  /** Accepts hex (#rrggbb) or rgb()/color() strings from computed styles. */
  private withAlpha(color: string, alpha: number): string {
    if (color.startsWith('#') && color.length === 7) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
  }
}
