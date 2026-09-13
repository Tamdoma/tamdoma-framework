# Implementation report: objective-coverage-line

## What landed

The Coverage line contract: every skill execution log carrying a `Route:` line ends its `## Summary` section with exactly one `Coverage:` line (`complete` or `residue: <obligation>[; <obligation>]`), enforced at write time; residue marks the run `status: partial`/`result: PARTIAL`, is excluded from DONE evidence, and skips completion processing exactly as HALT. Contract docs and all four template/procedure files carry the rule.

## Changed files and reasons

- `.claude/hooks/infrastructure/log-coverage.ts` (new) — `logSummaryRegion`/`logHasResidueCoverage`; single owner of Summary-region bounds so validator and consumers cannot disagree (plan D3).
- `.claude/hooks/validation/validate-log-route.ts` — `coverageResult` + `COVERAGE_LINE_PATTERN` wired into all three post-Route allow paths; block codes `log-coverage-missing`, `log-coverage-shape`, `log-coverage-not-last` (D4).
- `.claude/hooks/validation/validate-phase-sequence.ts` — `currentPhaseDoneLogPath` reuses one read for frontmatter + residue; residue logs never count as DONE regardless of status (D5).
- `.claude/hooks/posttool/posttool-skill.ts` — reads the on-disk log once; residue folds into the early-exit flag, skipping verification gates and `processVerifiedSkillCompletion`; `pending_log_read` still set (D6).
- `.claude/hooks/tests/validate-log-route.test.ts` — `logContent` coverage param; 8 new cases (missing/complete/empty/duplicate/bogus/not-last/residue/outside-Summary).
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — `writeLog` body param; residue-partial blocks, complete-partial allows.
- `.claude/hooks/tests/posttool-skill.test.ts` — `writeLog` body param; residue case asserts empty `git_queue` + pending entry set; normal-completion asserts queue non-empty.
- `.claude/hooks/tests/fixtures/inject-context/write-batch-sample-log.md` — `## Summary` + `Coverage: complete` so it passes the new guard.
- `.claude/hooks/checksums.json` — regenerated (201 files).
- `.claude/workflow/skill-shape-contract.md` — scoping-context sentence in Local Planning Bounds; new `### Execution Log Coverage Line` section + frozen anchor in Citation Anchors (D1).
- `.claude/workflow/orchestrator/invoke-contract.md` — objective-status sentence in route selection; Coverage/PARTIAL rules in Step 7 (D2).
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/_template/SKILL.md` — Coverage line in template Summary, required-line blocks, checklist item, `result` residue clause, return-format final line (D7).

## Tests run

Red first (unmodified source): log-route 14 pass/6 fail; phase-sequence 15 pass/1 fail; posttool-skill 3 pass/1 fail — all new cases failing as expected.

Green after:
- `bun test ./.claude/hooks/tests/validate-log-route.test.ts` — 20 pass / 0 fail
- `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` — 16 pass / 0 fail
- `bun test ./.claude/hooks/tests/posttool-skill.test.ts` — 4 pass / 0 fail
- `bun run hooks:selftest` — 1340 pass / 0 fail (91 files)
- `bun run hooks:typecheck` — exit 0
- `bun run hooks:parity` — 13 pass / 0 fail
- `bun run contracts:verify` — exit 0 (`contracts: ok`; pre-existing test-audit-backlink-portfolio warnings only)
- `bun run skills:scan` — exit 0 (compliant=79, failures=0)
- `git diff $AKROGON_BASE..HEAD -- .claude/workflow/skill-shape-contract.md` — no hunk touches the exact-route-execution paragraph (criterion 6)

## Summary/log pairs (criterion 5)

Complete run — returned summary `DONE\nLog: /.spec/testing/logs/test-pending-log/run.md\nCoverage: complete` pairs with log frontmatter `status: success` and Summary ending `Coverage: complete`: coherent (posttool-skill.test.ts normal-completion case).

Residue run — returned summary `PARTIAL\nLog: /.spec/testing/logs/test-pending-log/run.md\nCoverage: residue: header checks` pairs with log frontmatter `status: partial`/`result: PARTIAL` and Summary ending `Coverage: residue: header checks`: coherent; the hook skipped progression (empty `git_queue`) while still recording the pending log read (posttool-skill.test.ts residue case).

## Known limitations

- `logSummaryRegion` requires the heading to be exactly `## Summary`; the Route check uses a looser substring match, so a `## Summary notes` heading bounds the Route region but blocks as `log-coverage-missing`.
- `pretool-skill.ts` log-collision unchanged: a residue log still blocks re-dispatch to the same `log_path`; reconciliation needs a fresh `log_path` (plan's open limitation).
- `ponytail.md` referenced in the read-first list does not exist in the leaf folder or worktree.

## Unverified criteria

None.
