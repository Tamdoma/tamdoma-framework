# Sub-brief 1: Coverage line — code, tests, fixture, checksums

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/objective-coverage-line`. All paths below are relative to it.

## 1. Goal

Implement the machine side of the Coverage line (plan D3-D6, D8, D9): a shared Summary-region helper, the validator extension, the DONE-evidence exclusion, the post-hook completion skip, tests, the sample-log fixture, and regenerated hook checksums.

## 2. Numbered acceptance criteria

1. `infrastructure/log-coverage.ts` exports `logSummaryRegion(content: string): string | null` and `logHasResidueCoverage(content: string): boolean`. `logSummaryRegion` strips frontmatter via `removeFrontmatter` from `frontmatter-utils`, finds the `## Summary` heading, and returns the text after it up to the next `^## ` heading or end of body; `null` when no `## Summary` heading exists. `logHasResidueCoverage` is true when the region contains a line matching `^Coverage:\s*residue:\s*\S` (case-sensitive).
2. `validate-log-route.ts`: after the Route check passes, the Coverage check runs on the Summary region and replaces each `return { allowed: true }` inside `validateLogRoute` (named-route, local-plan, whole-skill paths). Early returns for non-log paths and empty content stay unconditional. Blocks: `log-coverage-missing` (no `## Summary` heading or zero `Coverage:` lines in the region), `log-coverage-shape` (more than one `Coverage:` line, empty value, or value not `complete`/`residue: <non-empty>`), `log-coverage-not-last` (a non-empty line follows the `Coverage:` line inside the region). `^Coverage:` matching is case-sensitive like `ROUTE_LINE_PATTERN`.
3. `validate-phase-sequence.ts` `currentPhaseDoneLogPath` (`:328-375`): reuse the existing `readFileSync` content for both frontmatter and the residue check; skip the log when `DONE_LOG_STATUSES.has(status)` and `logHasResidueCoverage(content)` are both true. Status-independent: `status: success` + residue also skips.
4. `posttool-skill.ts`: after `resolveExistingSkillLogPath` returns an on-disk `logPath`, read that file once and compute `hasResidueCoverage`; fold it into the early-exit flag (`hasHaltOrFailedEarly || hasResidueCoverage`) so residue skips `runVerificationGates` and `processVerifiedSkillCompletion` exactly as HALT. `recordSkillLog` still sets `pending_log_read`; `recordSkillHalt` unchanged.
5. Tests (red before code, green after):
   - `validate-log-route.test.ts`: `logContent` gains a `coverage` parameter (default `'Coverage: complete'` as the last line inside `## Summary`). New cases: missing Coverage blocks `log-coverage-missing`; `Coverage: complete` allows; empty `Coverage:` blocks `log-coverage-shape`; two Coverage lines block `log-coverage-shape`; `Coverage: bogus` blocks `log-coverage-shape`; a non-empty line after Coverage inside Summary blocks `log-coverage-not-last`; `Coverage: residue: header checks` allows; a Coverage line outside the Summary region (e.g. before `## Summary`) blocks `log-coverage-missing`.
   - `validate-phase-sequence.test.ts`: `writeLog` gains a `body` parameter (default `'log body'`). New cases: `status: partial` + body containing `## Summary` + `Coverage: residue: header checks` blocks (not DONE); `status: partial` + `Coverage: complete` still allows.
   - `posttool-skill.test.ts`: `writeLog` gains a `body` parameter (default `'# Execution Log\n'`). New case: residue log (`status: partial`, `result: PARTIAL`, body with `## Summary` + `Coverage: residue: header checks`) with `tool_output` `PARTIAL\nLog: /<log>\nCoverage: residue: header checks` leaves `peekGitQueue()` empty while still setting `pending_log_read`; extend the existing normal-completion test to assert `peekGitQueue()` is non-empty after the run (signals persist in the non-git temp root). Import `peekGitQueue` from `../infrastructure/git-signals`.
6. `fixtures/inject-context/write-batch-sample-log.md` gains a `## Summary` section ending with `Coverage: complete` so it passes the new guard.
7. After all `.ts` edits: `bun .claude/hooks/scripts/generate-checksums.ts` regenerates `.claude/hooks/checksums.json`.

## 3. Read-first list

- `issues/open/objective-route-coverage/objective-coverage-line/plan.md` in the registered checkout `/home/ivan/Work/infra/tamdoma/framework` — D3-D6, D8, D9.
- `.claude/hooks/validation/validate-log-route.ts` — whole file; the Summary split is at `:98`.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `removeFrontmatter`, `splitFrontmatter`.
- `.claude/hooks/validation/validate-phase-sequence.ts:315-375` — `DONE_LOG_STATUSES`, `currentPhaseDoneLogPath`.
- `.claude/hooks/posttool/posttool-skill.ts:427-515` — `resolveExistingSkillLogPath`, `hasHaltOrFailedEarly`, the completion gate.
- `.claude/hooks/tests/validate-log-route.test.ts` — copy its fixture pattern.
- `.claude/hooks/tests/validate-phase-sequence.test.ts:315-450` and `.claude/hooks/tests/posttool-skill.test.ts` — `writeLog` helpers and spawn harness.
- `.claude/hooks/infrastructure/git-signals.ts:102` — `peekGitQueue`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- NEW `.claude/hooks/infrastructure/log-coverage.ts` — the two functions above.
- `.claude/hooks/validation/validate-log-route.ts` — import the helper; add `COVERAGE_LINE_PATTERN = /^Coverage:\s*(.*)$/gm`; add a `coverageResult(body)` helper returning `LogRouteResult`; call it at each post-Route `allowed` return.
- `.claude/hooks/validation/validate-phase-sequence.ts` — import `logHasResidueCoverage`; one added condition in `currentPhaseDoneLogPath`.
- `.claude/hooks/posttool/posttool-skill.ts` — import `logHasResidueCoverage`; read `logPath` once; extend the early-exit flag.
- `.claude/hooks/tests/validate-log-route.test.ts`, `validate-phase-sequence.test.ts`, `posttool-skill.test.ts` — per criterion 5.
- `.claude/hooks/tests/fixtures/inject-context/write-batch-sample-log.md` — per criterion 6.
- `.claude/hooks/checksums.json` — regenerated.

## 5. Do-not, reasons and exceptions

- Do not change route resolution, `inject-context.ts`, or any contract/template markdown — docs are unit 2's scope; exception: none.
- Do not add objective-length or content heuristics — foreclosed by the operator decision; exception: none.
- Do not touch `pretool-skill.ts` (log-collision stays) or `test-verify/SKILL.md` — out of scope; exception: none.
- Do not weaken `status: partial` + `Coverage: complete` DONE treatment — preserved behavior; exception: none.
- Do not require `status: partial` for residue in the validator — the validator checks presence/shape only; consumers enforce the outcome; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: unit boundaries, foreclosed heuristics, sibling-leaf ownership, preserved DONE semantics, shape-only validation; the only exception is a revised brief from B.

## 6. Ordered steps

1. Write the new test cases first (all three files) and run them red against unmodified source — paste the red output.
2. Add `infrastructure/log-coverage.ts`.
3. Extend `validate-log-route.ts`; run its test file green.
4. Extend `validate-phase-sequence.ts`; run its test file green.
5. Extend `posttool-skill.ts`; run its test file green.
6. Migrate `write-batch-sample-log.md`.
7. Regenerate `checksums.json`.
8. Run the section-7 commands.

Advisory size: about 9 files, under 40 turns.

## 7. Commands

```bash
export AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec
bun test ./.claude/hooks/tests/validate-log-route.test.ts
bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts
bun test ./.claude/hooks/tests/posttool-skill.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`bun test` needs the `./` prefix; run from the worktree root.

## 8. Done-when, evidence and report

All criteria green with pasted command output; red-then-green evidence for the new tests; checksums regenerated. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
