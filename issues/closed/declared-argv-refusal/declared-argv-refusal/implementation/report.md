# Implementation report: declared-argv-refusal

Serial-solo run (every plan wave held one unit; `implement: subagents` but U1 and U2 are serial per plan.md). Base `7f223c5351`, head `951f730cc8`.

## Commits

- `20087a954b` test: declared-argv refusal criterion proofs (fail-first) — planning pass, `Test-Change:` trailers.
- `fecbd0431b` feat: replay refuses a declaration that does not match its recording — U1.
- `951f730cc8` docs: retire cases-json argv drift lesson — U2, Applied line names `fecbd0431b`.

## Changed files and reasons

- `.claude/skills/_shared/scripts/recording-replay.ts` — added `refuseDrifted` (throws `recording-declaration-mismatch` naming case, declared and recorded argv); called on named selection before the argv match, on the single inferred selection, and on a zero-match call that hits a recorded argv on a drifted case. Exported `patternMatches` for the all-declarations drift check (one matcher, no second copy). Header `Failures:` comment names the new error. 27 insertions, 5 deletions.
- `.claude/skills/_shared/scripts/recording-replay.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` — criterion-1 proofs (committed at planning).
- `learnings/LESSONS.md` — removed the 2026-10-16 argv-drift line (criterion 3); `merge=union` noted for the merge seat.
- `learnings/history/2026-10-16-cases-json-argv-drift.md` — appended `Applied 2026-11-18 by fecbd0431b: replay refuses a declaration that does not match its recording`.

No wrapper changes: `wrangler-replay.ts` retry tests `message.includes("ambiguous")`; the refusal tag cannot match, so D1's distinct-error-identity correction holds with zero code change there.

## Refresh record

- Opening refresh: fetched origin, `git rebase origin/main` — already up to date; base `7f223c5351`, head before implement `20087a954b`.
- No further refresh moved the branch.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 (recording refusal) | `akrogon run-check --name crit1-recording -- bun test --isolate --timeout=30000 ./.claude/skills/_shared/scripts/recording-replay.test.ts` | `fecbd0431b` | `check crit1-recording: 0 .../check-crit1-recording-1795002942983-26468.log` — 10 pass. Red at `20087a954b` (plan log `check-crit1-recording-1795002870371-4150525.log`): drifted declaration replayed the never-recorded call with no throw. |
| 1 (wrapper propagation) | `akrogon run-check --name crit1-wrapper -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` | `fecbd0431b` | `check crit1-wrapper: 0 .../check-crit1-wrapper-1795002945392-30384.log` — 9 pass. Red at `20087a954b` (plan log `check-crit1-wrapper-1795002872728-4151300.log`): `wranglerAnswer` resolved instead of rejecting. |
| 2 (recording-replay suite) | `akrogon run-check --name rec-replay -- bun run test:recording-replay` | `951f730cc8` | `check rec-replay: 0 .../check-rec-replay-1795002960617-52603.log` — 17 pass. |
| 2 (workers suite) | `akrogon run-check --name workers-deploy -- bun run test:cf-workers-deploy` | `951f730cc8` | `check workers-deploy: 0 .../check-workers-deploy-1795003169165-56214.log` — 624 pass, 206.7 s. |
| 2 (pages suite) | `akrogon run-check --name pages-deploy -- bun run test:cf-pages-deploy` | `951f730cc8` | First run `check pages-deploy: 1 .../check-pages-deploy-1795003228233-100105.log`: `recorded-id first publication reconciles ... foreign recorded id halts UNRESOLVED` timed out at 5 s (exit 143 on `runNetworkDeploy`). Same-command retry `check pages-deploy-retry: 0 .../check-pages-deploy-retry-1795003286244-176629.log` — 229 pass, 48.7 s. Marked **inconsistent** (green retry); no cause in the leaf's diff (diff touches only the replay reader's drift path, a no-op for undrifted declarations). |
| 2 (static drift check) | `akrogon run-check --name drift-scan -- bun -e '<Glob over .claude/skills/**/cases.json under data/recordings; patternMatches(declared, recorded); count>'` | `951f730cc8` | `check drift-scan: 0 .../check-drift-scan-1795003291573-230710.log` — `drift=0` across all three committed `cases.json` roots; no committed declaration refused. |
| 3 (lesson retired) | `git diff` on `learnings/` | `951f730cc8` | Active line removed; `Applied ...` line appended naming `fecbd0431b`. |
| all | `akrogon verify` (fresh-checkout receipt for check.review) | `951f730cc8` | `verify leaf 951f730cc8fc69126b469b740068cf9cdc1fc9fa: green` |

## Count lines

No grants, no paid or live launches; the leaf is fully offline. `grants[]` empty in readiness.yaml.

## Known limitations

- Literal broadened into a `{slot}` still matches its recording (design's stated limit B R5) — by design.
- The pages-deploy timeout was retried green and recorded inconsistent; if it recurs on base it is a flake outside this leaf.

## Unverified criteria

None. All three done-criteria proven on the committed head.
