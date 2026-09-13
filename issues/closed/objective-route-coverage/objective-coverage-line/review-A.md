# Review A: objective-coverage-line

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: b2205b3e5 (objective-coverage-line: Coverage line contract, validator, and consumers)
Debate artifacts: none at leaf level (debate ran at chart level; plan integrates B findings F8/F9/F10).

## Scope checked

15 files: new `infrastructure/log-coverage.ts`; `validate-log-route.ts`, `validate-phase-sequence.ts`, `posttool-skill.ts`; three test files; `write-batch-sample-log.md` fixture; `checksums.json`; `skill-shape-contract.md`, `invoke-contract.md`, `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`. No AREA.md files in diff.

## Criteria verification

- C1 contracts: `skill-shape-contract.md` gains the scoping-context sentence in Local Planning Bounds and a new `### Execution Log Coverage Line` section with frozen anchor `#execution-log-coverage-line` appended to Citation Anchors; `invoke-contract.md` gains the objective-status sentence in route selection and the Coverage/PARTIAL paragraph inside Step 7. `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only); `bun run skills:scan` → compliant=79 failures=0.
- C2 validator: `coverageResult` runs on all three post-Route allow paths; requires exactly one `Coverage:` line as last non-empty line of the `## Summary` region; shape `complete` or `residue: <non-empty>`; codes `log-coverage-missing/-shape/-not-last`. `bun test ./.claude/hooks/tests/validate-log-route.test.ts` → 20 pass / 0 fail, covering missing, complete, empty, duplicate, bogus, not-last, residue, outside-Summary.
- C3 consumers: `currentPhaseDoneLogPath` reuses one read and excludes residue logs regardless of status; `posttool-skill.ts` reads the on-disk log once after `resolveExistingSkillLogPath` (which guarantees existence) and folds residue into the HALT early-exit, still setting `pending_log_read`. `bun test` on both test files → 20 pass / 0 fail; residue case asserts empty `git_queue` + pending entry; `status: partial` + `Coverage: complete` still counts as DONE (preserved semantics).
- C4 templates/fixture: all four template/procedure files carry the line; fixture `write-batch-sample-log.md` carries `Route: whole-skill` so the added `## Summary` + `Coverage: complete` is required and passes the guard.
- C5 report pairs: report pairs a `DONE`/`Coverage: complete`/`status: success` run with a `PARTIAL`/`Coverage: residue: header checks`/`status: partial`+`result: PARTIAL` run, both exercised through the real hook in posttool-skill tests; coherent.
- C6: `git diff $AKROGON_BASE..HEAD -- skill-shape-contract.md` shows no hunk touching the exact-route-execution paragraph (`:90` region); verified by inspection.
- C7: `bun run hooks:selftest` → 1340 pass / 0 fail; `bun run hooks:typecheck` → exit 0. `bun run hooks:parity` → 13 pass / 0 fail.

## Notes (non-blocking)

- `checksums.json` diff includes hash corrections for files outside this diff (`index.ts`, `browser-policy.ts`, `git-ops.ts`, `hook-logger.ts`, `enforcement/engine.ts`, new `activate-before-scaffold.test.ts`); verified each hash now matches actual file content at HEAD — the base checksums were stale, regeneration corrected them.
- `logSummaryRegion` requires exactly `## Summary` while the Route check's region bound is a looser substring match; a `## Summary notes` heading blocks as `log-coverage-missing`. Disclosed in the report; consistent with the contract naming the section `## Summary`.
- `pretool-skill.ts` log-collision unchanged per plan's open limitation: residue log still blocks re-dispatch to the same `log_path`; reconciliation needs a fresh handoff. Recorded for review by the plan itself.

## Findings

None.

## Verdict

ready

## Merge evidence (slot A)

Rebased onto `origin/main` `014c1ae2c` (sibling leaves `skill-response-cost-log`, `forward-path-exemption` landed). Conflicts resolved: `posttool-skill.ts` import line kept both `captureSkillResponse` and `logHasResidueCoverage`; `checksums.json` regenerated post-rebase (commit `4c78c7074`); `learnings/LESSONS.md` same-line index conflict kept both entries.

Post-rebase checks (AKROGON_BASE=014c1ae2c7044ac99076f29ed41874975ec5f714):
- `bun run hooks:parity` — 13 pass / 0 fail
- `bun run contracts:verify` — contracts: ok
- `bun run hooks:selftest` — 1345 pass / 0 fail (91 files)
