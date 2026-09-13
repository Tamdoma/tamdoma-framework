# Worker 1 report: Coverage line — code, tests, fixture, checksums

## Changed files and reasons

- `.claude/hooks/infrastructure/log-coverage.ts` (new) — `logSummaryRegion` strips frontmatter via `removeFrontmatter`, returns the text after `## Summary` up to the next `^## ` heading or end (`null` when no heading); `logHasResidueCoverage` tests the region for `^Coverage:\s*residue:\s*\S` (criterion 1).
- `.claude/hooks/validation/validate-log-route.ts` — imports `logSummaryRegion`, adds `COVERAGE_LINE_PATTERN` and `coverageResult(body, filePath)`; each post-Route `return { allowed: true }` in `validateLogRoute` (whole-skill, local-plan, named-route) now returns `coverageResult`. Blocks `log-coverage-missing`, `log-coverage-shape`, `log-coverage-not-last` (criterion 2).
- `.claude/hooks/validation/validate-phase-sequence.ts` — `currentPhaseDoneLogPath` reuses one `readFileSync` for frontmatter and `logHasResidueCoverage`; a DONE-status log carrying residue no longer counts as DONE (criterion 3).
- `.claude/hooks/posttool/posttool-skill.ts` — reads the resolved on-disk `logPath` once, computes `hasResidueCoverage`, folds it into `hasHaltOrFailedEarly` so residue skips `runVerificationGates` and `processVerifiedSkillCompletion`; `recordSkillLog`/`recordSkillHalt` unchanged (criterion 4).
- `.claude/hooks/tests/validate-log-route.test.ts` — `logContent` gains `coverage` param (default `'Coverage: complete'` last in `## Summary`); new cases 13-20 (criterion 5).
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — `writeLog` gains `body` param; new cases 13-14 (criterion 5).
- `.claude/hooks/tests/posttool-skill.test.ts` — `writeLog` gains `body` param; new residue case asserts `peekGitQueue()` empty plus `pending_log_read` set; normal-completion test asserts queue non-empty; imports `peekGitQueue` (criterion 5).
- `.claude/hooks/tests/fixtures/inject-context/write-batch-sample-log.md` — added `## Summary` ending with `Coverage: complete` (criterion 6).
- `.claude/hooks/checksums.json` — regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` (201 files, criterion 7).

## Tests run

Red first (unmodified source):
- `bun test ./.claude/hooks/tests/validate-log-route.test.ts` — 14 pass / 6 fail (tests 13, 15, 16, 17, 18, 20 fail as expected; 14 and 19 pass trivially).
- `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` — 15 pass / 1 fail (test 13 residue case).
- `bun test ./.claude/hooks/tests/posttool-skill.test.ts` — 3 pass / 1 fail (residue case: git_queue had 3 signals).

Green after implementation:
- `bun test ./.claude/hooks/tests/validate-log-route.test.ts` — 20 pass / 0 fail.
- `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` — 16 pass / 0 fail.
- `bun test ./.claude/hooks/tests/posttool-skill.test.ts` — 4 pass / 0 fail.
- `bun run hooks:parity` — 13 pass / 0 fail.
- `bun run contracts:verify` — exit 0 (pre-existing warnings only).
- `bun run hooks:typecheck` — exit 0.

## Known limitations

- `logSummaryRegion` requires the heading to be exactly `## Summary` (optional trailing whitespace); the Route check uses a looser `indexOf('## Summary')` substring match, so a heading like `## Summary notes` bounds the Route region but yields `log-coverage-missing`. Consistent with the brief's "the `## Summary` heading" wording.
- `pretool-skill.ts` log-collision behavior on `status: partial` is unchanged per scope; a residue log still blocks re-dispatch to the same `log_path` (plan's open limitation).

## Unverified criteria

None.
