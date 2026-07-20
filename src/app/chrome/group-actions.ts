import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import type {
  DockviewApi,
  DockviewGroupPanel,
  DockviewGroupPanelApi,
  DockviewGroupLocation,
  DockviewIDisposable,
} from 'dockview-angular';
import { Icon } from './icon';

/**
 * Right-side group header controls: float ⇄ dock, open in a real browser
 * window, and maximize/restore. Golden Layout ships maximize + popout icons;
 * this is the same affordance with dockview's richer location model.
 * Dockview assigns `api` (group), `containerApi`, `group`, `location`, … onto
 * the instance and keeps them updated.
 */
@Component({
  selector: 'poc-group-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'poc-group-actions' },
  template: `
    @if (locationType() === 'grid') {
      <button type="button" class="poc-icon-btn" title="Float group" (click)="float()">
        <poc-icon name="float" [size]="14" />
      </button>
    } @else {
      <button type="button" class="poc-icon-btn" title="Dock back into the grid" (click)="dock()">
        <poc-icon name="dock" [size]="14" />
      </button>
    }
    @if (locationType() !== 'popout') {
      <button type="button" class="poc-icon-btn" title="Open in new window" (click)="popout()">
        <poc-icon name="popout" [size]="14" />
      </button>
    }
    @if (locationType() === 'grid') {
      @if (isMaximized()) {
        <button type="button" class="poc-icon-btn" title="Restore group" (click)="toggleMaximize()">
          <poc-icon name="restore" [size]="14" />
        </button>
      } @else {
        <button type="button" class="poc-icon-btn" title="Maximize group" (click)="toggleMaximize()">
          <poc-icon name="maximize" [size]="14" />
        </button>
      }
    }
  `,
})
export class GroupActions implements OnInit, OnDestroy {
  api!: DockviewGroupPanelApi;
  containerApi!: DockviewApi;
  group!: DockviewGroupPanel;
  location?: DockviewGroupLocation;

  private readonly subscriptions: DockviewIDisposable[] = [];

  readonly isMaximized = signal(false);
  private readonly locationTypeSignal = signal<DockviewGroupLocation['type']>('grid');

  ngOnInit(): void {
    this.isMaximized.set(this.api.isMaximized());
    this.locationTypeSignal.set(this.api.location.type);
    this.subscriptions.push(
      this.containerApi.onDidMaximizedGroupChange(() => this.isMaximized.set(this.api.isMaximized())),
      this.api.onDidLocationChange(({ location }) => this.locationTypeSignal.set(location.type)),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((subscription) => subscription.dispose());
  }

  locationType(): DockviewGroupLocation['type'] {
    return this.locationTypeSignal();
  }

  float(): void {
    this.containerApi.addFloatingGroup(this.group, { width: 520, height: 380 });
  }

  dock(): void {
    // moveTo without a target creates a fresh grid group and moves this one into it
    this.api.moveTo({});
  }

  popout(): void {
    void this.containerApi.addPopoutGroup(this.group);
  }

  toggleMaximize(): void {
    if (this.api.isMaximized()) {
      this.api.exitMaximized();
    } else {
      this.api.maximize();
    }
  }
}
