# Review A: controlled-probe-visibility

Base `472a63edb`, reviewed head `3eb4073a9` (2 commits). Blind review; B's review not read.

## Scope checked

Diff vs plan D1–D10: `ensureDocVisible` exported with `read_state` default eval (D1); verify after toggle open and modal close in `probeControls` and per-click + pre-snapshot in `loadState` (D2, D3); `__mpAnimating` gates only the stable-geometry stop on finite running/pending animations on the element or ancestors (D4 — per-node `getAnimations()` covers the design's target+ancestors set; `{subtree:true}` would also cover descendants, beyond it); `loads.*_reason` siblings (D3); `runMotionProbe(..., read_state)` seam (D6); fixture+spec+runner (D7); visibility test file (D8); review-doc coverage-gap bullet (D9). `loads.initial`, the scrolled activation, `page-measure.mjs`, and the status vocabulary untouched (exclusions held). `playback-probe.mjs` imports only `POLL_HELPER`/`WAIT_DEADLINE_MS`/`assertMapBinding` — unchanged.

Docs: `rendered-variant-review.md` updated (the only doc describing the changed behavior); `check-review-summary.ts` binds record names not statuses; no `contracts.md`/`quickref.md` probe-status claims exist; no AREA.md in diff. No documented behavior left stale.

Evidence: `check crit16-runner: 0` (5 pages match, was red `MISMATCH fade/fade-panel`), `check crit2345-visibility: 0` (4 cases), `check crit2-variant-review: 0`, `akrogon verify` green — paths in `implementation/report.md`.

## Findings

N1 — The hidden-branch controls entry records `effect:false` as a placeholder: a consumer judging `control_no_effect` from `controls[]` alone, without the `unknown` status, could misread it. Deferred: `status`/`status_reason` is the authoritative channel the review agent is directed to; promotes to a Fix if a consumer is shown reading `controls[].effect` without `status`.

N2 — The criterion-3 leg's "hidden at click" precondition inside a real probe run is unobservable deterministically (a page cannot hide its own document and the probe owns its tab); proven instead by the dedicated covered-tab case plus the forced-hidden record path. Deferred per the design's sanctioned seam; promotes if a deterministic way to keep the probe's own tab hidden through activation exists.

## Verdict

nits
