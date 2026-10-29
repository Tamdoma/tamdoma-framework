# Review A: chain-recording-upkeep

Base: `1520752bf` · Reviewed head: `c3c60c7c9` (7 commits incl. trailer-only `c3c60c7c9`, empty diff). Verdict: **nits**.

## Evidence

- Diff read in full: `chain-evidence.ts`, `capture-chain-evidence.ts`, `run-fixture-network.ts`, `render-sites.ts`, `audit-core.ts`, `package.json`, both test files, README, committed manifest + evidence files.
- Plan D1–D10 vs diff: per-state manifest (D1), shared input map + `versions.chromium_revision` (D2), per-state unit inside full-network render via `audit_evidence_except` (D3), `synthesizeChainInputs` + `planChainCapture` selection (D4), refusal naming capture command (D5), `CHROME_PATH` pin + `assertLighthouseChromium` + per-page `user_agent` (D6), per-state `captured_at` (D7), cheap move (D8), timing gates honored (D9), recorded evidence changed only by the real capture (D10).
- Criteria trace: criterion-1 selection observed on the real runner (`capture plan: live=[site-1] replay=[site-2,site-2-repair]`); criterion-2 red reproduced at plan time (`check-cheap-broken`, `CHAIN_EVIDENCE_MISMATCH` before render) and cheap green post-move (`check-cheap-wall` 14.36 s); criterion-3 wall clock: cheap 14.36 s + core 213.09 s = 227.45 s < 240.6 s and < base; criterion-4 pinned UA `HeadlessChrome/153` in committed `lighthouse.json` vs host Chrome 156; criterion-5 refusal via `versions.chromium` assert + key binding (linked-repo test + all-live on key move); criterion-6 real capture `check-capture3` + per-state `captured_at` + `toolChecksSummary.states`.
- Doc check: `docs/reference-index.md` line unchanged and still accurate; fixture README updated and accurate; `dev-render-satellite/subroutines/phases/run.md` describes unchanged `audit_evidence_dir` behavior — no documented behavior changed. No AREA.md in the diff; no changed file is named by an AREA.md.
- Test-rule check: all test edits cite the plan's manifest restructure (9e7e9beb trailers); criteria-backed by tests that fail without the change (`check-tests-red`); `akrogon verify` green on `4ae42fd8e` — trailer commit `c3c60c7c9` is empty so receipt carries.
- Retry disposition: `check-core-wall` exit 1 (playback-probe + variant-parity load flakes, no cause in diff) retried green as `check-core-wall2` — recorded inconsistent, both logs kept; `cf-workers-deploy` flake on base noted in report, leaf-external.
- Recovery note (reviewer-inflicted, not a leaf defect): my selective-capture probe sent SIGTERM at 120 s; the dying process deleted `v1/site-1/lighthouse.json` after the process had exited (dir mtime 18:36 vs file mtimes 18:13). `akrogon verify` ran before the deletion so the receipt stands; file restored from HEAD, `git status` clean, post-restore `planChainCapture` returns `live=[]` confirming byte-identical state.

## Nits

- **N1** — `assertLighthouseChromium` passes vacuously on an empty `pages` array (loop never enters). Realistic source none today: lighthouse returning zero pages exit-0 is not observed, and `sampledPageFiles`-driven replay checks don't depend on page count. Would promote if lighthouse output with empty pages became plausible.
- **N2** — `planChainCapture` silently ignores manifest states absent from `keyByState` and drops `state.inputs` staleness (only `evidence_key` compared). A hand-edited manifest with a stray state or drifted inputs passes selection; consequence today is nil (manifest is generated, README says do-not-edit).
- **N3** — `capture plan`/`captured`/`all states match` logs are prose for humans; `docs/reference-index.md` still calls the set `audit-evidence/` generically without naming the per-state shape — covered by the README update; docs nuance, not a defect.
- **N4** — `synthesizeChainInputs` re-seeds the whole synth tree once per state (3 tempdirs). O(3×seed) per capture is cheap; no defect.
- **N5** — `v2/site-1` files are copied unconditionally even when `site-1` replayed; writes are byte-identical so git stays clean, but a corrupted committed `v1/site-1` would propagate to v2 silently. Guarded in practice by `assertChainEvidence` presence+key checks on the recorded path.

## Fixes

None.
