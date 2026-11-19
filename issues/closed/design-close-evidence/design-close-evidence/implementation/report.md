# Implementation report — design-close-evidence

Mode: subagents (config `implement: subagents`); wave 1 one worker, wave 2 two workers (plan waves). Base: `513133c1e0` (origin/main at final refresh). Committed head: `8af27f007`.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — `WorkIdentity` gains optional `handoff_id`, `worker_skill`, `mode`, `route`, `manifest_path`, `unit_dispatch`, `step_outputs`; `mode` is the new-shape marker (D1).
- `.claude/hooks/pretool/declared-output-window.ts` — `workIdentityFor` writes all seven; `resolveStepOutputs` imported from `step-baseline`; 2-line `isUnitDispatch` predicate replicated (no unit-outcomes import into the pretool graph).
- `.claude/hooks/infrastructure/step-commit.ts` — `sameIdentity` compares only the seven ownership fields (D2); a pre-change attempt record still matches a post-change retry.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — non-blueprint replacement literal in `bindDispatchAgentInState` copies `work_identity` (D7).
- `.claude/workflow/scripts/advance-phase.ts` — `HandoffView` + `viewFor` (stored work identity first, parsed file fallback, else null), `handoffRecords` replacing `blueprintPhaseRecords` (old-shape identity members join with null view), all close readers consume `viewOf(entry)` (lazy so exported rules accept literal PhaseRecords), `unresolvableTiedRecords` named refusal in `decide` before manifest/gate rules, `checkGateRule` degrades naming `handoff_id` on gone file, commit loop reads `viewOf(entry)?.step_outputs`, header comment updated (D3, D4, D8).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `renderManifest` `inventory_generation` argument; `owedUnits` collects emitted + deferred (`needs_display_copy`, `needs_photo_gate`) sites in config order, blocked excluded; first site round writes generation 1, frozen set writes nothing on equal ids, new owed ids stage `<manifest>.next` + `transferInventory` + rename; `displayCopyHandoff` drops `inputs.manifest_path` + its `verified_inputs` entry (D5, D6).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — four criterion cases (committed red-first `189bf0a26`); seed fix `3ac43fd90` (strict-owned `skill_dispatches` must be mutated inside `mutateHookStateStrict`, not `writeHookState`).

## Worker returns (folded)

- U1 worker `725e7b9ce` → cherry-picked `c5feae208`: typecheck 0, 100 pass (`u1-typecheck`, `u1-tracking` logs below).
- U2 worker `5b316777` → cherry-picked `2f5af8279`: typecheck 0, 206 pass.
- U3 worker `7e3fcf866` → cherry-picked `642aeceab`: typecheck 0, 63+5 pass.
- A repair on lane `8af27f007` (`e6e86b46e` pre-rebase): `unit-outcome-spine` builds literal PhaseRecords without `view`; `viewOf` derives lazily via the same `viewFor` path. Red before (`TypeError: undefined is not an object` at `isRepairRecord`), green after — check `u2-spine` and `hooks-batch2`.

## Commands run (all `akrogon run-check`, logs under this folder)

- `check u1-typecheck: 0 .../check-u1-typecheck-1795031573869-1458288.log`
- `check u1-tracking: 0 .../check-u1-tracking-1795031591155-1466089.log` (100 pass)
- `check u1-changed-tests: 0 .../check-u1-changed-tests-1795031650785-1484596.log` (306 pass, ~37s)
- `check u2-typecheck: 0 .../check-u2-typecheck-1795032355810-1892123.log`
- `check u2-decisions: 0 .../check-u2-decisions-1795032378779-1896175.log` (206 pass)
- `check u2-changed-tests: 1 .../check-u2-changed-tests-1795032480466-1938366.log` and retry `check u2-changed-tests-retry: 1 .../check-u2-changed-tests-retry-1795032552101-1947955.log` — two declared-output-window tests fail only when the file runs after `phase-advance-decisions`/`phase-advance-replays` (their `process.chdir`/repo-root override leaks across files). Pre-existing order sensitivity, not in this diff: same failing pair reproduces in that file order; the U1-order run `check u2-changed-u1order: 0 .../check-u2-changed-u1order-1795032590150-1960969.log` is green on the same head (306 pass). All later batches use the passing order.
- `check u3-typecheck: 0 .../check-u3-typecheck-1795031893538-1575124.log`; `check u3-prep: 0 .../check-u3-prep-1795031919507-1578402.log` (63 pass); `check u3-transfer: 0 .../check-u3-transfer-1795031922085-1584885.log` (5 pass)
- `check u2-spine: 0 .../check-u2-spine-1795032953524-2289865.log` (49 pass; spine + transfer after the viewOf repair)
- `check hooks-batch2: 0 .../check-hooks-batch2-1795032995053-2291881.log` (355 pass, ~37s, pre-rebase head `e6e86b46e`)
- `check hooks-typecheck: 0 .../check-hooks-typecheck-1795032838733-2208511.log`

## Done-criterion proofs (head `8af27f007` unless noted; all minutes-size)

- C1 `check c1-plan-site-repair-close: 0 .../check-c1-plan-site-repair-close-1795032600619-1972947.log` — full entry: plan, two site designs, repair round, zero-unit prep, `.spec` handoff copies deleted, close prints `network-homepage-design -> network-build` (ran on `e6e86b46e`; re-green in the whole-file rebased run below).
- C2 `check c2-site-only-close: 0 .../check-c2-site-only-close-1795032604403-1974431.log`
- C3 `check c3-missing-site-refusal: 0 .../check-c3-missing-site-refusal-1795032605759-1974873.log` — refusal names `site-1` with display copy completed and no outcome written for it.
- C4 `check c4-legacy-record-refusal: 0 .../check-c4-legacy-record-refusal-1795032668672-1993988.log` — tied old-shape and no-identity records named with the `enter-blueprint.ts … --at network-build` recovery; untied record skipped. (On this head, pre-seed-fix run `check c4-legacy-record-refusal: 1` was the test's own seed bug, fixed in `3ac43fd90`.)
- C1–C4 + C5 (whole file incl. pruning cases) on rebased head `8af27f007`: `check design-prep-rebased: 0 .../check-design-prep-rebased-1795033101915-2352298.log` — 67 pass, ~30s.
- Whole-file greens on `e6e86b46e`: `check design-prep-final: 0 .../check-design-prep-final-1795033030757-2310812.log` (67 pass, ~34s); earlier `check design-prep-full: 0 .../check-design-prep-full-1795032729754-2008392.log` (~51s).
- `test:homepage-design` suite: `check homepage-design-suite: 0 .../check-homepage-design-suite-1795032823911-2080867.log` — 243 pass across 15 files, ~92s.
- Hooks batch on rebased head: `check hooks-batch-rebased: 0 .../check-hooks-batch-rebased-1795033137483-2364222.log` — 355 pass, ~33s.
- `akrogon verify` on `e6e86b46e`: `verify leaf e6e86b46e8a5c24c34fb3710d95a7198be18c6b3: green`; on rebased `8af27f007`: `verify leaf 8af27f007d99707ac93425dcf049a7245143598d: green` (minutes).

## Refreshes

- Pass start: `c16a8faeb` → `7204a58dfc` (test commit replayed `0123c45ed` → `70777aed3`).
- Post-implementation: `7204a58dfc` → `513133c1e0` (head `e6e86b46e` → `8af27f007`; new main's hook-state-core/tracking diffs are crashed-child-stop notice work, no overlap).

## Known limitations / unverified criteria

- The `advance-phase`+`declared-output-window` file-order sensitivity above is pre-existing test-isolation behavior, unchanged by this leaf; recorded for review, not repaired (out of scope).
- `checkGateRule` keeps file reads for gate-only fields by design (gate handoffs are never pruned); a gone gate file refuses naming `handoff_id`, `'unknown'` when even that is absent.
- The new-owed-site `transferInventory` leg is covered by the unit-outcome transfer tests plus c1's freeze assertions; no criterion test exercises a mid-entry owed-set growth (none was planned).
- Grants: none configured; no paid sessions used (pi subagents only).
