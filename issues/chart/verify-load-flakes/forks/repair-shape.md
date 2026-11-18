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

2026-11-18, operator: "1a | 2a"

Binding decisions:
- 1a: every capture function that navigates then resizes (`page-measure.mjs:1346,1451,1543,1566,1614,1631`) opens through one helper that sets the viewport on the blank tab before navigating, as `captureAnchor` does (`:1593-1596`). `:1485` (resize then reload) is unchanged. `capturePage(...,0)` still rejects with `set_viewport failed` and closes its tab (`page-measure-lifecycle.test.ts:27`). Blepsis op counts pinned by `storefront-evidence.test.ts:344-365` stay equal. The leaf lists every recorded capture output whose bytes change.
- Fixture: the storefront gallery `<img>` gets `width` and `height`, and the lazy image sits beyond Chrome's largest lazy preload distance at 360x800 (`product.html:17,29`). The lazy-state assertion stays.
- No image wait in `settlePage`. No change to `toLocal`.
- 2a: `test:satellite-update-discard` gets `--timeout=30000` (Taken 2a of merge-gate load-flakes). `reject-branch.test.ts` exit-code asserts carry the child's stderr as the message. `temp-project-root.ts` unchanged; the out-of-order cleanup cascade is filed as a seed.
- Proof (Taken 5a): the storefront red reproduced first on the old order by a delayed srcset image, then passing on the new order; the reject timeout reproduced under a cgroup CPU quota on the probe alone, then passing with the floor; one full parallel `framework:verify` recording Bun revision, /proc/loadavg and /proc/pressure. No synthetic load on the shared host outside a cgroup quota.

Rejected: 1b (leaves five copies of the order), 2b (120-file helper change for a failure that never turns a green run red). Standing dissent: 1 B, C; 2 C, E, and B for owned roots.

## Charting observations
- viewport set on a blank tab holds across navigate (leaf verify-load-flakes): command `bun /tmp/verify-load-flakes-d/probe-reorder.mjs 2000`; identity door A local shell (t1xr); target storefront-capture fixture dist over Bun.serve, gallery-640w.png delayed 2000 ms; version framework 3b790a7d9c, bun 1.4.4; date 2026-11-18; result requests /product, hero-1600.png, gallery-640w.png, lazy-below.png, no gallery-320w.png; currentSrc gallery-640w.png, complete true, naturalWidth 360 at load and 3.5 s later; cleanup browser closed, runtime removed, server stopped; limits lazy-below.png loaded too (fixture change needed), measureOnce open path only.
- 30 s floor under CPU quota (leaf verify-load-flakes): command `systemd-run --user --scope -q -p CPUQuota=15% bun test --isolate [--timeout=30000] ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`; identity door A local shell (t1xr); target framework main checkout; version 3b790a7d9c, bun 1.4.4; date 2026-11-18; result without flag 9 pass 5 fail (3 timeouts) in 62.0 s, with flag 14 pass in 64.8 s; cleanup none; limits command-line flag, reject-branch file only.
