import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { Icon } from './icon';

export interface KindMenuItem {
  id: string;
  label: string;
  hint?: string;
  icon?: string;
  iconColor?: string;
  swatch?: string;
  checked?: boolean;
}

/**
 * Minimal floating menu anchored at a fixed viewport position. Rendered
 * conditionally by whoever owns the trigger button; dismisses on outside
 * pointerdown or Escape.
 */
@Component({
  selector: 'poc-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(document:keydown.escape)': 'dismiss.emit()',
  },
  template: `
    <div class="poc-menu" role="menu" [style.left.px]="clampedX()" [style.top.px]="y()">
      @for (item of items(); track item.id) {
        <button type="button" class="poc-menu__item" role="menuitem" (click)="pick.emit(item.id)">
          @if (item.swatch) {
            <span class="poc-menu__swatch" [style.background]="item.swatch"></span>
          } @else if (item.icon) {
            <poc-icon [name]="item.icon" [style.color]="item.iconColor ?? 'inherit'" />
          }
          <span class="poc-menu__body">
            <span class="poc-menu__label">{{ item.label }}</span>
            @if (item.hint) {
              <span class="poc-menu__hint">{{ item.hint }}</span>
            }
          </span>
          @if (item.checked) {
            <poc-icon name="check" class="poc-menu__check" [size]="14" />
          }
        </button>
      }
    </div>
  `,
})
export class KindMenu {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly items = input.required<KindMenuItem[]>();
  readonly x = input(0);
  readonly y = input(0);

  readonly pick = output<string>();
  readonly dismiss = output<void>();

  clampedX(): number {
    return Math.min(this.x(), window.innerWidth - 310);
  }

  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.dismiss.emit();
    }
  }
}
