# Dockview Workspace — a Golden Layout replacement PoC

A proof of concept that [dockview](https://dockview.dev) can take over everything we use
[golden-layout](https://github.com/golden-layout/golden-layout) for — and what we'd gain by
switching instead of forking a library that last shipped four years ago.

Built with **Angular 22** (zoneless, signals) and **dockview-angular 7** — dockview's
first-party Angular bindings, released in lockstep with `dockview-core`.

**Live demo:** <https://seistrei.github.io/dockview-poc/> — allow popups for the site if you
want to try the popout windows.

The demo is a small trading-desk workspace (Golden Layout's home turf): a watchlist,
streaming chart, order ticket, positions and an activity feed, all living inside a dockview
grid. The panels talk to each other through plain Angular services and signals — including
when they're floating or popped out into a separate OS window.

## Run it

```bash
npm install
npm start        # http://localhost:4200
```

To try popout windows, allow popups for `localhost:4200` when the browser asks.

Pushes to `main` deploy automatically to GitHub Pages via
[.github/workflows/deploy.yml](.github/workflows/deploy.yml) (an `ng build` with
`--base-href=/dockview-poc/`, uploaded as a Pages artifact).

## What to try

- **Drag any tab** onto another panel's edges to split, onto its middle to stack, onto the tab
  strip to reorder. Watch the Activity Log narrate every move through dockview's event API.
- **Drag a chip** from the toolbar palette ("Drag into layout") anywhere into the grid — this is
  Golden Layout's `createDragSource`, rebuilt on dockview's external drag events.
- **Right-click a tab**: Close Others / Close All / Float / Open in new window / Maximize —
  dockview v7 has first-class tab context menus (built-in items + custom actions).
- **Float a group** (⧉ header button), drag it around by its title bar, then dock it back.
  Golden Layout never had in-page floating windows — only full popouts.
- **Pop a group out** (↗ header button) into a real browser window. The order ticket keeps
  trading and the chart keeps streaming there, because the Angular components still run in the
  opener's context — no `EventHub`, no state serialization across windows.
- **Maximize** a group (⤢), **switch themes** live (9 bundled dockview themes, light and dark),
  and **reload the page** — the exact layout comes back from `localStorage`.
- **Close every panel** to meet the watermark (a friendly empty state), then restore the
  default workspace.
- **Keyboard**: `Ctrl+]` / `Ctrl+[` switch tabs, `F6` cycles groups, and `Ctrl+M` starts a
  keyboard-driven panel move with a live drop preview and screen-reader narration.

## Golden Layout → dockview mapping

| Golden Layout | Dockview equivalent (shown in this PoC) |
| --- | --- |
| `registerComponent(name, component)` | `components` map on `<dv-dockview>` — see [panel-registry.ts](src/app/panels/panel-registry.ts) |
| Stacks / rows / columns + drag to rearrange | Groups & grid with built-in drag-and-drop (nothing to write) |
| `createDragSource` (drag from a toolbar) | Palette chips + `onUnhandledDragOver` / `didDrop` — see [toolbar.ts](src/app/chrome/toolbar.ts) and [workspace.service.ts](src/app/core/workspace.service.ts) |
| `BrowserPopout` / `openPopout` | `api.addPopoutGroup(...)` + a blank same-origin [popout.html](public/popout.html) |
| Maximise toggle | `groupApi.maximize()` / `exitMaximized()` + `onDidMaximizedGroupChange` |
| `toConfig()` / `stateChanged` | `api.toJSON()` / `onDidLayoutChange` (autosaved to `localStorage` here) |
| `LayoutManager` events (`itemCreated`, …) | Typed events: `onDidAddPanel`, `onDidRemovePanel`, `onDidMovePanel`, … (piped into the Activity Log) |
| `EventHub` for cross-component/window messaging | Not needed — panels share Angular services/signals, even in popout windows |
| Header controls | `leftHeaderActionsComponent` / `rightHeaderActionsComponent` (the ＋ / float / popout / maximize buttons) |
| Custom tab rendering | `defaultTabComponent` — see [panel-tab.ts](src/app/chrome/panel-tab.ts) |
| `componentState` | `params` on `addPanel` (serialized into the layout, delivered to the component) |

### What dockview adds that Golden Layout doesn't have

- **In-page floating groups** with drag handles and viewport bounds (GL only had full popouts).
- **Tab context menus** with built-in items (`close`, `closeOthers`, `closeAll`) plus custom entries.
- **Keyboard docking & navigation** and screen-reader announcements of layout changes (a11y
  story GL never had; note the ARIA regions/tabs in the DOM).
- **Theme objects** — 17 bundled themes including modern "spaced" looks with gaps and rounded
  groups; switchable at runtime via an input binding.
- **Watermark / empty states**, locked groups, panel size constraints, `onWillDrop` veto,
  origin-tagged events (`user` vs `api`) for undo/dirty tracking, edge groups, tab groups…
- **Maintenance**: dockview is on v7 (2026) with an active release cadence, TypeScript-first
  API, MIT license, zero dependencies — and first-party Angular bindings (`dockview-angular`),
  so there is no wrapper of our own to maintain, let alone a fork.

## How the integration works

There are only two integration points:

1. **[panel-registry.ts](src/app/panels/panel-registry.ts)** — maps panel-kind names to Angular
   component classes (plus icon/color metadata for tabs, palette and menus). This map is what
   `fromJSON` resolves against, so layouts are serializable by name, exactly like GL configs.
2. **[workspace.service.ts](src/app/core/workspace.service.ts)** — owns the `DockviewApi`:
   builds the default layout, autosaves/restores, relays dockview events to the log, and hosts
   the actions the chrome calls (add/float/popout/reset/theme).

Everything else is ordinary Angular. `dockview-angular` assigns `api`, `containerApi` and
`params` directly onto each panel component instance and drives OnPush change detection, so
panels are plain components — no base classes, no special lifecycle.

Two implementation notes worth knowing:

- **Initial sizing** — dockview learns its size from a `ResizeObserver`, which reports one
  frame *after* the `ready` event. [app.ts](src/app/app.ts) measures the host element and calls
  `api.layout(w, h)` before building the default layout so the first paint already has correct
  proportions.
- **Zoneless friendly** — the app runs Angular 22's default zoneless change detection; live
  updates are all signal-driven and dockview's wrapper marks views for check itself.

## Caveats to weigh

- **Layout JSON is not GL-compatible.** A one-time converter from our saved GL configs to
  `SerializedDockview` would be needed (both are plain JSON trees of rows/columns/stacks —
  mechanical, not hard).
- **Popouts** need a same-origin `popout.html` and user permission for popups — same
  constraints GL popouts had. Layout state including popouts serializes; blocked popouts fall
  back gracefully (see the Activity Log entry).
- **`dockview-angular` requires Angular ≥ 21.** Older apps would use `dockview-core` directly
  (the wrapper is ~1 small file of glue; this PoC originally validated that path too).
- Bundle cost here: ~136 kB transfer for the whole app (Angular + dockview + styles).

## Project map

```
src/app/
├── app.ts / app.html            # <dv-dockview> wiring: components, theme, context menus, drops
├── core/
│   ├── workspace.service.ts     # DockviewApi owner: layout build/persist, events → log, actions
│   ├── market-data.service.ts   # fake streaming quotes (signals)
│   ├── portfolio.service.ts     # paper positions + computed P&L
│   └── activity-log.service.ts  # event feed
├── panels/                      # the six demo panels + the registry
└── chrome/                      # toolbar (palette drag sources), status bar, tab renderer,
                                 # group header actions, watermark, menu
```
