# Brief 3 (U3): post-write consumers on the reader

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/log-facts-reader-u3`

## 1. Goal

Move the two post-write consumers and the batch-lane gate-log check onto `readLogFacts`/`contextFromHandoff` (plan D5, N3): `skill-completion.ts` residue read, `validate-phase-sequence.ts` done scan, `batch-lane.ts` gate-log residue check. Existing in-test old-format logs keep working through the conversion boundary; only assertions pinning retired form rules change.

## 2. Numbered acceptance criteria

1. `skill-completion.ts:156` region: `hasResidueCoverage` computed as `readLogFacts(resolvedPath, context).coverage.kind === 'residue'`, where `context = handoff ? contextFromHandoff(handoff, skillName) : null`. An `UnresolvedLogFacts` thrown by the reader is caught narrowly (`catch (e) { if (!(e instanceof UnresolvedLogFacts)) throw e; … }`) and treated as the residue/failure class: `failureEvidence` carries the repair message (`log-facts unresolved: <message>`), so a bad-facts log is never treated as complete.
2. `validate-phase-sequence.ts` `currentPhaseDoneLogPath` (≈:321-375): the `DONE_LOG_STATUSES`/`logHasResidueCoverage` combination is replaced inside the existing try by `const facts = readLogFacts(logPath, contextFromHandoff(handoff, effectiveSkillOrHandoffSkill))` where the DONE predicate is `facts.outcome !== 'FAILED' && facts.coverage.kind !== 'residue'` — preserving current semantics (`status: success|partial` ⇒ `result` DONE|PARTIAL). `UnresolvedLogFacts` or an error frontmatter ⇒ `continue` (unparseable files are skipped, unchanged behavior). Drop the `extractSharedFrontmatter`+`isFrontmatterError`+`DONE_LOG_STATUSES` code on that log path only; keep everything else.
3. `.claude/skills/_shared/scripts/batch-lane.ts:370`: `logHasResidueCoverage(gateLog)` → `parseLogFacts(gateLog, null).coverage.kind === 'residue'` (import `parseLogFacts` from `log-facts`); an `UnresolvedLogFacts` here means an unparsable gate log — let it throw (batch-lane `fail` wraps errors; simplest is to let it propagate, matching `readFileSync` failure behavior).
4. `git grep -n "log-coverage\|logHasResidueCoverage\|logSummaryRegion" .claude/` returns nothing after your diff.
5. `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/effort-failures.test.ts ./.claude/hooks/tests/step-commit-disposition.test.ts ./.claude/hooks/tests/posttool-read.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/validation-profile.test.ts` pass. The old-format in-test logs (e.g. `subagent-stop-completion.test.ts:136,143`, `validate-phase-sequence.test.ts:530`) must convert and behave identically — residue log still registers residue, complete log still completes.
6. `posttool-read.test.ts` batch-logs fixture assertions: drop the `summaryLastNonEmpty` Coverage-last pin and the `Route: whole-skill` index check if they only restate retired rules — replace with a `parseLogFacts(content, null)` round-trip assertion that still proves the fixtures parse. Keep the frontmatter key and `readCoversLogFrontmatter` assertions unchanged.
7. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/infrastructure/log-facts.ts` (new module; if absent in your worktree, wait for A — land after U1)
- `.claude/hooks/posttool/skill-completion.ts:130-170` (`recordSkillLog`, `hasResidueCoverage` read; the parsed `handoff` is already in scope)
- `.claude/hooks/validation/validate-phase-sequence.ts:315-380` (`currentPhaseDoneLogPath`; handoff is already parsed per iteration — feed it to `contextFromHandoff`)
- `.claude/skills/_shared/scripts/batch-lane.ts:360-375`
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/subagent-stop-completion.test.ts:130-145` (in-test log writers)
- `.claude/hooks/tests/posttool-read.test.ts:90-110,205-240` (fixture-shape assertions)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Imports to swap:
- `skill-completion.ts`: `logHasResidueCoverage` → `readLogFacts`, `contextFromHandoff`, `UnresolvedLogFacts` from `../infrastructure/log-facts`; keep `fs.readFileSync` out — `readLogFacts` owns the read (pass the resolved repo-relative path; `readLogFacts` resolves internally).
- `validate-phase-sequence.ts`: drop `extractSharedFrontmatter`/`isFrontmatterError` imports if unused elsewhere in the file (check before removing), drop `logHasResidueCoverage`; add `readLogFacts`, `contextFromHandoff`.
- `batch-lane.ts`: `logHasResidueCoverage` → `parseLogFacts` from `log-facts`.

Do not rename fields or restructure functions beyond the call-site swaps. Keep the "first qualifying handoff wins" semantics of the done scan.

## 5. Do-not, reasons and exceptions

- Do NOT touch `validate-log-route.ts`, `index.ts`, `context-build.ts`, `log-facts.ts`, templates or SKILL.md — other units own them.
- Do NOT weaken the completion failure classes: residue, HALT, failed status — all must still fire. The reader replaces only the Coverage detection mechanism.
- Do NOT add window-opening shims into tests: completion already has the handoff; phase-sequence has it in the loop.
- An existing test that fails only because its fixture log now needs facts: first check whether it parses through the conversion boundary (old format converts — it should pass unchanged); if a test's log lacks BOTH formats, update the fixture to carry `coverage` in frontmatter and note it in the report.
- If `contextFromHandoff` semantics don't fit a call site, return a mismatch — do not bypass the reader with raw frontmatter reads of `coverage:`.

Reasons restated: one reader, no second parser, failure classes preserved.

## 6. Ordered steps

1. Confirm `log-facts.ts` exists in the worktree (A lands U1 first).
2. `skill-completion.ts` swap; run `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/effort-failures.test.ts ./.claude/hooks/tests/step-commit-disposition.test.ts ./.claude/hooks/tests/posttool-skill.test.ts` and repair narrowly (only your call-site area).
3. `validate-phase-sequence.ts` swap; run `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts`.
4. `batch-lane.ts` swap; run `bun test ./.claude/hooks/tests/batch-scripts.test.ts` and `./.claude/hooks/tests/check-batch-lane-trace.test.ts` if present.
5. `posttool-read.test.ts` per criterion 6; run it.
6. `bun run hooks:typecheck`, `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`.
7. Commit: `log-facts-reader U3: completion and phase-sequence read facts through the shared reader`. Test files that changed carry `Test-Change:` trailers: `posttool-read.test.ts` if edited (reason: Coverage-last/Route assertions pin retired form rules per design "Deleting tests" — the reader proves the same fact presence).

Advisory size: ~5 files, under 40 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/effort-failures.test.ts ./.claude/hooks/tests/step-commit-disposition.test.ts ./.claude/hooks/tests/posttool-read.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/validation-profile.test.ts
bun run hooks:typecheck
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify
```

`bun install --frozen-lockfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
