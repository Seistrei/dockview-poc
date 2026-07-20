import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Tiny inline SVG icon set (16×16, stroked with currentColor) so the PoC has
 * zero icon-font/CDN dependencies.
 */
@Component({
  selector: 'poc-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  styles: `
    :host {
      display: inline-flex;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
  template: `
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (name()) {
        @case ('list') {
          <path d="M5.5 4h8M5.5 8h8M5.5 12h8" />
          <path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01" stroke-width="2" />
        }
        @case ('chart') {
          <path d="M2 13.5h12" />
          <path d="M2.5 10.5l3.2-4 2.6 2.2 4.2-5.2" />
        }
        @case ('ticket') {
          <path d="M2.5 5.5v-2a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v2a1.8 1.8 0 0 0 0 5v2a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-2a1.8 1.8 0 0 0 0-5z" />
          <path d="M9.5 3v10" stroke-dasharray="1.6 2" />
        }
        @case ('briefcase') {
          <rect x="2" y="5" width="12" height="8.5" rx="1.4" />
          <path d="M5.5 5V3.8A1.3 1.3 0 0 1 6.8 2.5h2.4a1.3 1.3 0 0 1 1.3 1.3V5M2 8.5h12" />
        }
        @case ('terminal') {
          <rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.4" />
          <path d="M4.5 6.2l2.2 2-2.2 2M8.5 10.4h3" />
        }
        @case ('info') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 7.4v3.6M8 5.1v.01" stroke-width="1.8" />
        }
        @case ('plus') {
          <path d="M8 3.2v9.6M3.2 8h9.6" />
        }
        @case ('x') {
          <path d="M4 4l8 8M12 4l-8 8" />
        }
        @case ('float') {
          <rect x="1.8" y="4.4" width="8.6" height="9" rx="1.2" />
          <path d="M5.6 2.4h7.4a1.2 1.2 0 0 1 1.2 1.2v7.2" />
        }
        @case ('dock') {
          <rect x="1.8" y="1.8" width="12.4" height="12.4" rx="1.4" />
          <path d="M1.8 9.4h12.4M8 4.2v2.8M6.6 5.6L8 7l1.4-1.4" />
        }
        @case ('popout') {
          <path d="M13.5 6V3.5a1 1 0 0 0-1-1H10" />
          <path d="M13.3 2.7L8.4 7.6" />
          <path d="M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3" />
        }
        @case ('maximize') {
          <path d="M6 2.5H3.5a1 1 0 0 0-1 1V6M10 2.5h2.5a1 1 0 0 1 1 1V6M6 13.5H3.5a1 1 0 0 1-1-1V10M10 13.5h2.5a1 1 0 0 0 1-1V10" />
        }
        @case ('restore') {
          <path d="M5.4 5.4V3.6a1.1 1.1 0 0 1 1.1-1.1h5.9a1.1 1.1 0 0 1 1.1 1.1v5.9a1.1 1.1 0 0 1-1.1 1.1h-1.8" />
          <rect x="2.5" y="5.4" width="8.1" height="8.1" rx="1.1" />
        }
        @case ('reset') {
          <path d="M3.2 6.4A5.3 5.3 0 1 1 2.8 9" />
          <path d="M3 2.8v3.6h3.6" />
        }
        @case ('palette') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 1.8a6.2 6.2 0 0 0 0 12.4c1 0 1.4-.6 1.4-1.3 0-.9-.7-1.3-.7-2.1 0-.9.7-1.4 1.7-1.4h1.6c1.3 0 2.2-1 2.2-2.2A6.4 6.4 0 0 0 8 1.8z" />
          <path d="M5 6h.01M8 4.5h.01M11 6h.01M4.8 9.2h.01" stroke-width="2" />
        }
        @case ('check') {
          <path d="M3 8.6l3.2 3.2L13 5" />
        }
        @case ('chevron-down') {
          <path d="M4 6.2L8 10l4-3.8" />
        }
        @case ('layout') {
          <rect x="1.8" y="1.8" width="12.4" height="12.4" rx="1.6" />
          <path d="M6.4 1.8v12.4M6.4 8.6h7.8" />
        }
        @case ('grip') {
          <path d="M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01" stroke-width="2" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(16);
}
