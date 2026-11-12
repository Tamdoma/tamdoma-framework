# Review A — content-prep-forecast

Base: `1a3c6108f2` (merge-base with origin/main after mid-run refresh)
Reviewed head: `2655f06ab`

## What was judged

- `prepare-briefs.ts` refactor: compute/apply split (`planRun` vs apply tail in `main`), `pruneTargets` extraction, `planFile` resolver, `smellFailures` returning a list, `windowsDoc` returned unstamped.
- `unit-outcomes.ts`: `bytesFor` resolver, `readOutcomes` projected-request arm, `unfinishedUnits` `opts.inputBytes`.
- `forecast-content.ts`: read-only entry, forecast shape, CLI.
- Test additions and the `content-run-baseline` fixture.

## Trace (spot-checks against the diff)

- **Write order in apply tail:** `windowsDoc` → ledger ops → prune → `unfinishedUnits` → brief writes → `storeRequest` → manifest+handoffs → `unitStatus` → `markOutcome` — identical to base; only sources changed (plan fields). `generated_at` stamped at write time, so byte-identity over frozen inputs holds (baseline test).
- **`firstBuild` semantics:** `covered.set(siteId, cycle === null || firstBuild)`; the `continue` for non-affected/empty sites preserves the original `siteIdeas === []` behavior (post-continue block is a no-op for empty `siteIdeas`, so the moved condition is equivalent).
- **`revisionsMatch`/`liveRequestIds`:** projected request counts as live via `live.add(projectedId)`; index for the projected id comes from the in-memory manifest (not disk); `bytesFor` = `inputBytes.get(declared) ?? fileBytes(declared)` — disk fallback correct for unwritten inputs; artifacts always `fileBytes` inside `revisionsMatch` (correct: bodies/pages live on disk).
- **`unfinishedUnits` id consistency:** `requestManifestFor` strips unit `status`; `plan.requestUnits` carry `status:'pending'` but `requestIdFor` recomputes on the rendered manifest — `unfinished` request id == `plan.requestId` == the id `main` recorded. `request_manifest_path` absent both in the forecast's manifest arg and in the recorded request — consistent.
- **Refusal:** `smellFailures.length > 0` → `covered:false`, nulls, `refusal` listed; `request_id` is `''` there (plan bails before stamping). Design's refusal shape doesn't specify `request_id`; acceptable.
- **`forecast` emit/delete:** emit = `requestUnits` ∩ unfinished, filtered by `unit.group === siteId`; delete = `pruneTargets` relativized. For an uncovered site, `planRoot` would project a different keep-set than `main` would use — but uncovered sites emit `delete:null`, so no divergence escapes.
- **CLI:** `forecast-content.ts <id> [--plan-root dir]`; exits 0/1/2; prints JSON only.
- **`context: fork` fixture fix** (`2588a9caa`): literal change inside test + recorded input; suite re-run green on head (below).
- **`writeEvidence` seed** (`ad0280b56d`): fixes the fixture to match the documented five-file delete set; expectation unchanged.
- **Baseline fixture:** recorded at base `5450d748cf` in a detached worktree on `/var/tmp/akrogon-content-run-baseline-repo` under flock; `<REPO>` normalization; `.spec/` files force-added. Fixture is input + expected output of one run, not a mock of the unit.
- **`Test-Change:` trailers:** present for the test file, the fixture dir, and the re-recorded `.spec`/`unit-outcomes.json` paths (`2655f06ab`).

## Verification evidence

- `akrogon verify` green on `2588a9caa` (receipt in leaf folder).
- `check review-a-suite` on head `2655f06ab`: `check-review-a-suite-1794412306874-1823315.log` — 59 pass, 0 fail. This covers the `context: fork` fixture-literal change landing after the previous suite run.
- Earlier: `impl-suite` 59/0, `rebase-suite` 59/0 on `3fb364bec5`.
- No AREA.md in this diff (the diff touches `.claude/skills/write-satellite-content/` and `.claude/skills/_shared/scripts/`; `.claude/skills/AREA.md` is unchanged and its pointers were not judged for deletion).

## Docs check

`SKILL.md`, `reference-index.md`, and workspace `content-prep.md` unchanged; behavior documented in those pages (request-id fingerprinting, unit-outcomes store, pruning) is not contradicted by the refactor. `prepare-briefs.ts`'s public behavior is unchanged; the new `forecast-content.ts` isn't referenced by a doc page requiring an entry. One line: no documented behavior changed.

## Findings

No Fixes. Two Nits held:

- **Nit — `request_id: ''` on refusal.** Concern: a consumer reading `request_id` before checking `refusal` could misread an empty id. Deferred because the shape documents `refusal` as the stop signal and no consumer exists yet. Promoted if a consumer relies on `request_id` unconditionally.
- **Nit — `--plan-root` swallows a flag-shaped value** (`--plan-root --other` passes `args[2] !== ''` and silently uses the real root because the override path won't exist). Deferred: only reachable by operator misuse of a read-only diagnostic CLI; a wrong `planRoot` also leaves the network untouched. Promoted if a caller pipes untrusted argv or a wrapper forwards flags.

Neither names a realistic source with a consequence today, so neither opens repair.

## Verdict

`ready` — all five done-criteria have green proofs on the committed head; the diff is a faithful compute/apply split; the shared-store change preserves existing callers (`run-fixtures` 248/248, `prepare-rendered-review`, `advance-phase` all green via verify).
