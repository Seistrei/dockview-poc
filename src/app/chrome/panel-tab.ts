import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import type { DockviewApi, DockviewIDisposable, DockviewPanelApi } from 'dockview-angular';
import { panelKind } from '../panels/panel-registry';
import { Icon } from './icon';

/**
 * Custom tab renderer used as `defaultTabComponent`: kind icon + live title +
 * close button, with middle-click-to-close. Dockview assigns `api`,
 * `containerApi` and `params` directly onto the instance before first render.
 */
@Component({
  selector: 'poc-panel-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class: 'poc-tab',
    '(auxclick)': 'onAuxClick($event)',
  },
  template: `
    <poc-icon
      class="poc-tab__icon"
      [name]="kindIcon()"
      [size]="13"
      [style.color]="kindColor()"
    />
    <span class="poc-tab__label">{{ title() }}</span>
    <button
      type="button"
      class="poc-tab__close"
      title="Close panel"
      (click)="close($event)"
      (pointerdown)="$event.stopPropagation()"
    >
      <poc-icon name="x" [size]="11" />
    </button>
  `,
})
export class PanelTab implements OnInit, OnDestroy {
  api!: DockviewPanelApi;
  containerApi!: DockviewApi;
  params?: { kind?: string };

  private subscription?: DockviewIDisposable;

  readonly title = signal('');

  ngOnInit(): void {
    this.title.set(this.api.title ?? '');
    this.subscription = this.api.onDidTitleChange(({ title }) => this.title.set(title));
  }

  ngOnDestroy(): void {
    this.subscription?.dispose();
  }

  kindIcon(): string {
    return panelKind(this.params?.kind)?.icon ?? 'layout';
  }

  kindColor(): string {
    return panelKind(this.params?.kind)?.color ?? 'currentColor';
  }

  close(event: MouseEvent): void {
    event.stopPropagation();
    this.api.close();
  }

  onAuxClick(event: MouseEvent): void {
    if (event.button === 1) {
      event.preventDefault();
      this.api.close();
    }
  }
}
