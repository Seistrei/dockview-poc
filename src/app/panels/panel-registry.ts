import { Type } from '@angular/core';
import { AboutPanel } from './about-panel';
import { ActivityLogPanel } from './activity-log-panel';
import { ChartPanel } from './chart-panel';
import { OrderTicketPanel } from './order-ticket-panel';
import { PositionsPanel } from './positions-panel';
import { WatchlistPanel } from './watchlist-panel';

export type PanelKindId = 'watchlist' | 'chart' | 'ticket' | 'positions' | 'log' | 'about';

export interface PanelKind {
  id: PanelKindId;
  title: string;
  description: string;
  icon: string;
  /** identity color used for tab icons and palette chips */
  color: string;
  component: Type<unknown>;
}

/**
 * The registry is the Golden Layout `registerComponent` equivalent: dockview
 * resolves the `component` string in a layout (including a deserialized one)
 * through this map, so panel kinds are addressable by name.
 */
export const PANEL_KINDS: PanelKind[] = [
  {
    id: 'watchlist',
    title: 'Watchlist',
    description: 'Live quotes — click a row to drive other panels',
    icon: 'list',
    color: 'var(--poc-kind-watchlist)',
    component: WatchlistPanel,
  },
  {
    id: 'chart',
    title: 'Price Chart',
    description: 'Streaming chart for the selected symbol',
    icon: 'chart',
    color: 'var(--poc-kind-chart)',
    component: ChartPanel,
  },
  {
    id: 'ticket',
    title: 'Order Ticket',
    description: 'Paper-trade the selected symbol',
    icon: 'ticket',
    color: 'var(--poc-kind-ticket)',
    component: OrderTicketPanel,
  },
  {
    id: 'positions',
    title: 'Positions',
    description: 'Open positions with live P&L',
    icon: 'briefcase',
    color: 'var(--poc-kind-positions)',
    component: PositionsPanel,
  },
  {
    id: 'log',
    title: 'Activity Log',
    description: 'Layout events and trade fills as they happen',
    icon: 'terminal',
    color: 'var(--poc-kind-log)',
    component: ActivityLogPanel,
  },
  {
    id: 'about',
    title: 'Why Dockview?',
    description: 'The migration case, feature by feature',
    icon: 'info',
    color: 'var(--poc-kind-about)',
    component: AboutPanel,
  },
];

export function panelKind(id: string | undefined): PanelKind | undefined {
  return PANEL_KINDS.find((kind) => kind.id === id);
}

/** Component map handed to `<dv-dockview [components]>`. */
export const PANEL_COMPONENTS: Record<string, Type<unknown>> = Object.fromEntries(
  PANEL_KINDS.map((kind) => [kind.id, kind.component]),
);
