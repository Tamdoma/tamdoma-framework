# review-A — preflight-transition

Base `630ddf37a`, reviewed head `4ab374fe9` (leaf branch `preflight-transition`).

## Evidence

- `akrogon verify` on `10b89fa23` (the verified head; `4ab374fe9` is a docs-only trailer commit on top): `verify leaf 10b89fa2: green`, receipt `check-cheap-1792293684666-287626.log`.
- Diff read in full: `git diff 630ddf37a..4ab374fe9` (32 files, +149/-104).
- Targeted suite runs during implement: `check w1-u1-tests: 0` (32 pass), `check w1-u2-tests: 0` (350 pass), `check w1-u3-tests: 0` (6 pass), `check c3-docs: 0`.

## Judgment against plan D1–D7

- D1: `runLaunchPreflight` write block deleted; evidence `runtime: config.worker.runtime ?? "static"`, `reviewMode: config.review.mode` conditional; `dumpYaml` import and docstring updated. Correct — an already-emdash config rerun still reports `"emdash"` as required.
- D2/D3: `projectConfigFromPrep` gates on the computed `emdash` const, spreads preserved review with `mode: "off"`, absent stays absent, inside the single `writeYamlAtomic` write. Matches design's EmDash-branch scope.
- D4: `review.writers` gains `"prep"`, owner unchanged.
- D5: `UPLOAD_SCOPE_UNSUPPORTED` names "a previous emdash prep" as the writer; the two stale `toContain("launch-preflight")` assertions were corrected with a cited `Test-Change` trailer (brief's real product output).
- D6: `WORKER_UPLOADS` fix text in code and `convert.md` keeps the static runtime until old upload links keep working; the `FORMS_DECLARED` fix is untouched.
- D7: no rollback write added anywhere in the diff.
- Baseline repairs (fixture hero consistency, `--composition-maps` completeness, `build-origin.cjs` resync, crawl-compare mirror contract, href-gate `allowReturnOutsideFunction`, crawl-pass fixture file shape, 17-gate count) are the same missed-contract family from `2b99aa172`/`65368452c`; each is cited in its commit and verified green.

## Docs checked live

- `launch-preflight.md:49` now states `preflight.json` only, config untouched — true against `launch-core.ts:229-253`.
- `SKILL.md:284` and `emit-deploy-config.md:120` state emdash prep writes `worker.runtime: emdash` and turns preserved `review.mode` off — true against `deploy-core.ts:497-501` (written inside the one `writeYamlAtomic` at `:2222`).
- `convert.md:83` matches `convert-fit.ts:630` verbatim.
- No other doc claims launch-preflight writes deploy config (grep over skills and docs). `review-deploy.md`'s "Review-off belongs exclusively to confirmed `phases/go-live`" describes the workers-deploy action surface, not the config default; EmDash's `review.mode: off` at conversion is a config write, not the review-deploy action — no contradiction.
- No `AREA.md` in the diff.

## Known-red judgment

`spine.test.ts` failed in the leaf worktree on `script-execution` (`open_tab: legacy-runtime-unmigrated`, stale `render-*` runtimes under `~/.tamdoma/browser-core/runtime`) — no touched file plausibly causes it. One retry stayed red; `akrogon verify --known-red` ran the full check set on a fresh checkout at `10b89fa23` and is green. Judgment agrees: the failure is the host browser runtime, inconsistent with the diff; verify green at the head is the record.

## Fixes

None.

## Nits

None held.

## Verdict

`ready` — criteria 1–5 proven green on the reviewed head; no defect found.
