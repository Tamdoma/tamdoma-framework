# Repair shape

## Question

1. Which capture steps get the viewport-first order?
   - 1a (recommended) Every capture step that loads a page and then resizes (`page-measure.mjs:1346,1451,1543,1566,1614,1631`), through one open helper that sets the viewport on the blank tab before navigating, as `captureAnchor` already does (`:1593-1596`).
   - 1b `measureOnce` only (`:1346`), the step that produced the reds.
2. Does this leaf also fix the cascade, where a timed-out test's late cleanup resets process-wide env under the next test?
   - 2a (recommended) No. Record it as a seed. The leaf adds the 30 s suite floor and child stderr on the reject-branch exit-code asserts.
   - 2b Yes. Make `createTempProjectRoot` cleanup safe when it runs out of order (`temp-project-root.ts:28-45`), proven by an interleaved create A, create B, cleanup A, cleanup B test.

### Carries

Operator goal (INTAKE.md): "make these tests pass reliably under parallel load, not loosen them". Taken 2a and 5a and the Foreclosed line of `issues/chart/merge-gate/forks/load-flakes.md` (2026-10-10). Signposts `forks/signposts.md`.

## Findings

- measured (D, 2026-11-18) · probe with a 2 s server delay on `gallery-640w.png`: load-then-resize reads `currentSrc ""`, `complete false`, `naturalWidth 0`, the red values. Viewport first: one fetch of `gallery-640w.png`, complete at the load event, `innerWidth 360` held across navigation (`/tmp/verify-load-flakes-d/probe-reorder.mjs`). C saw the same with 200 ms delays (`/tmp/verify-load-flakes-c/probe-capture.mjs`).
- measured (C) · red reproduced line for line on the unmodified test by preempting Chrome's network process. CPU load alone gave 0 of 12 (D).
- measured (C) · 2 of 8 logged reds were the lazy image loading inside Chrome's preload margin, because the gallery image above it has no size (`product.html:17,29`). D saw it in its reorder probe.
- better-than-training · the navigate-then-resize order sits in six capture functions (`page-measure.mjs:1346,1451,1543,1566,1614,1631`); `:1485` resizes then reloads, so it is safe (E). No red outside `measureOnce` is tied to the order: the nav-group red 6b7beabb was a CDP timeout at `:1189` (C self-correction).
- measured (B traced, C reproduced) · after a timeout bun starts the next case while the old `finally` still runs; `cleanup()` restores env under the new case, `publishSnapshot` writes into the wrong root, the CLI exits 1 `UPDATE_BASELINE_MISSING`.
- measured (D) · the cascade needs a timeout first, so it only adds a second failure to a run already red. 384 loaded runs without a timeout gave no exit 1. `createTempProjectRoot` has 120 importing files (A, D, E grep).
- better-than-training · `rootSpecDir()` takes no path (`network-paths.ts:4-6`), so B's owned-roots option changes production signatures or adds setup children (C).
- measured (C,D,E) · `runReject` child: 0.2-1 s idle, max 5.1 s at load average 280. 30 s floor per Taken 2a; bunfig timeout not honored.

### Slot positions after rebuttal

- 1: 1a D, E. 1b B, C (C withdrew its nav-group witness).
- 2: 2a D (seed), B prefers owned roots in the discard fixture. 2b C, E.
- Agreed by all: no image wait in `settlePage`; `toLocal('')` record only; no prebuilt fixture template; alias check in cheap is a separate seed; no lane cap; one leaf; proof bar Taken 5a.

## Taken

## Charting observations
