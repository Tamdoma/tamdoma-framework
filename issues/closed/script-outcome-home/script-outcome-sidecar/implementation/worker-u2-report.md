# Worker U2 report — hook consumers (completion, validate-log-route, pretool-skill)

Commit: 94142f33749e71f92237fbe24555556acef8be6f (one commit on the worker worktree, on top of creation commit fe4db3513f)

Changed files and reasons:
- `.claude/hooks/posttool/skill-completion.ts` — D6: `isStaleLog` also compares the sidecar mtime (via `sidecarPathFor`) against `openedAt` under the same 100 ms tolerance; either file predating the dispatch open makes the log unproven. No other completion flow change.
- `.claude/hooks/validation/validate-log-route.ts` — D8: when `validSidecarFacts(filePath, context)` returns non-null the draft schema pass, the `local_plans` file check, and the context-bound pass are skipped; the context route-entry file check and the whole-skill check (both judge the dispatch, not the bytes) stay. A null or a throw (malformed/id-mismatched sidecar) falls through to today's full body-facts path unchanged.
- `.claude/hooks/pretool/pretool-skill.ts` — D9: collision guard reads the outcome through `readLogFacts(resolvedLogPath, null)`; outcome DONE or PARTIAL counts as done; on ANY throw it falls back to the raw-frontmatter `status`/`result` check, so legacy partial/success logs without parseable coverage collide exactly as before. Owner lookup, blocked-completion fallthrough, replay hint unchanged.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — D5 tail only: the hand-built `LogFactsContext` in `evaluateUnits` gains `handoff_id` populated from the same `handoff.id` it computes as the attempt id (conditional on a non-empty string, mirroring `contextFromHandoff`). No other behavior change in that file.

No test file touched — no `Test-Change` trailer needed.

Tests run (all through `akrogon run-check`):
- `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "sidecar"` — 3 pass, 0 fail. check u2-completion-sidecar: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-completion-sidecar-1795647962455-1750547.log
- `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts -t "script-outcome-sidecar"` — 4 pass, 0 fail. check u2-logroute-sidecar: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-logroute-sidecar-1795647966730-1751007.log
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t "sidecar"` — 3 pass, 0 fail. check u2-pretool-sidecar: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-pretool-sidecar-1795647968851-1751562.log
- `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts` (full) — 52 pass, 0 fail. check u2-completion-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-completion-full-1795647973438-1752934.log
- `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts` (full) — 24 pass, 0 fail. check u2-logroute-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-logroute-full-1795647975681-1753757.log
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` (full) — 55 pass, 0 fail. check u2-pretool-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-pretool-full-1795647981800-1755174.log
- `bun run hooks:typecheck` — exit 2, error set byte-identical to U1's recorded baseline (only U4-owned writers missing writeLogFacts' new 4th arg: dev-cf-workers-deploy/deploy-core.ts, prepare-rendered-review.ts, verify-rendered-review.ts). Zero errors in any U2-owned file. check u2-typecheck: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/implementation/check-u2-typecheck-1795647955068-1746703.log

Known limitations: none known.

Unverified criteria: none. Criterion 7's typecheck carries pre-existing failures in U4-owned files (present identically in U1's baseline, D11's expected pre-U4 state); all U2-owned files typecheck clean, which is what the criterion pins.
