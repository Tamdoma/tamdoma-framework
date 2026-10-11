# Flake rebuttal, slot C, 2026-10-11

One disagreement, with C's own Q2 count. B's two additions are right.

R1 Q2 count: 22 in 6 files (C) is wrong on both lines B added.
- `motion-probe.mjs:325` is a plain fixed sleep, not a bound: `loadState` evaluates `new Promise((r) => setTimeout(() => r('null'), SETTLE_MS))` on its own after each control click (:319-327), with no race around it. motion-probe.mjs has 5 fixed sleeps, not 4.
- `migrate-to-baseline.js:891` runs in verify. `test:version-migration` (package.json:187, lane rest-b) runs the engine on fixtures that carry analytics components (`version-migration/origin-astro5/src/components/Analytics.astro`, `origin-astro6`, `origin-half-upgraded`). The engine builds a dist (:756), captures baseline and candidate (:1074, :1107), and `observeAnalytics` launches Chromium and waits a fixed 1200 ms per route after load (:883-891). That is a real-browser fixed wait gating merge.
Corrected total: 24 fixed sleeps in 7 files. B's 25 would need one more line; the only candidates I excluded on purpose are `deploy-core.test.ts:7380` (0 ms flush, no browser wait) and `verify-variant-parity.ts:143` (fixture-supplied length). O6's scope does not change: 17 of the 24 are in the two shared libs, and the migrate wait is an observation window of the kind the merged notes already exclude from mechanical replacement.

No other disagreement with attribution, facts, options or costs.
