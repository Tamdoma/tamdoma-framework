# Plan: objective-coverage-line

Debate ran at chart level (`issues/chart/handoff-contract-gaps/`); the locked design already integrates B's findings F8/F9/F10 (tagged `(B)`). Synthesized from brief, design, and live surfaces.

## Decisions

- D1 — Contract text in `skill-shape-contract.md`: add one sentence to Local Planning Bounds (`:118`) stating that when the resolved route carries entries, `handoff.objective` is scoping context and creates no execution obligation. Add a new `### Execution Log Coverage Line` section after `### Execution Log Route Line` (`:166-175`) with a frozen anchor `<a id="execution-log-coverage-line"></a>` appended to the Citation Anchors list (`:210`). The section states: every log carrying a `Route:` line ends its `## Summary` section with exactly one `Coverage:` line as the last non-empty line, `Coverage: complete` or `Coverage: residue: <obligation>[; <obligation>]` naming each objective obligation the route did not execute; the returned summary ends with the same line; a residue log carries `status: partial` and `result: PARTIAL`, is not DONE evidence, and does not advance the phase (reconciliation stays with the dispatching layer). The exact-route-execution wording at `:90` is not touched (criterion 6).
- D2 — Contract text in `invoke-contract.md`: extend the route-selection paragraph (`:50`) with the objective-status sentence, and extend Step 7 (`:184-190`) with the Coverage line shape, the PARTIAL representation, and that a residue run returns `PARTIAL` and does not advance the phase.
- D3 — New shared module `.claude/hooks/infrastructure/log-coverage.ts` exports `logSummaryRegion(content: string): string | null` (body via `removeFrontmatter` from `frontmatter-utils`; region = text after the `## Summary` heading up to the next `^## ` heading or end; `null` when no `## Summary` heading) and `logHasResidueCoverage(content: string): boolean` (true when the Summary region contains a `^Coverage:\s*residue:\s*\S` line). Consumers pass raw file content; the helper owns frontmatter stripping and region bounds so validator and consumers cannot disagree.
- D4 — `validate-log-route.ts`: after the Route check passes, run the Coverage check on `logSummaryRegion(body)` and return its result in place of each current `return { allowed: true }` inside `validateLogRoute` (named-route, local-plan, whole-skill paths). Early returns for non-log paths and empty content stay unconditional. Blocks: `log-coverage-missing` (no `## Summary` heading or zero `Coverage:` lines in the region), `log-coverage-shape` (more than one `Coverage:` line, empty value, or value not matching `complete`/`residue: <non-empty>`), `log-coverage-not-last` (a non-empty line follows the `Coverage:` line inside the region). Case-sensitive `^Coverage:` matching, same convention as `ROUTE_LINE_PATTERN`.
- D5 — `validate-phase-sequence.ts`: in `currentPhaseDoneLogPath` (`:328-375`), reuse the existing `readFileSync` for both frontmatter and the residue check; skip the log when `DONE_LOG_STATUSES.has(status)` is true but `logHasResidueCoverage(content)` is also true. Status-independent: a `status: success` log carrying residue is incoherent and must not advance the phase either.
- D6 — `posttool-skill.ts`: after `resolveExistingSkillLogPath` returns a real on-disk `logPath`, compute `hasResidueCoverage` by reading that file once. Fold it into the existing early-exit flag (`hasHaltOrFailedEarly || hasResidueCoverage`): residue skips `runVerificationGates` and `processVerifiedSkillCompletion` exactly as HALT does. `recordSkillLog` still sets `pending_log_read` (the orchestrator must read the residue log); `recordSkillHalt` is unchanged (residue is not a halt). The log file is the detection source, not `toolOutput`: it is the authoritative artifact and the validator guarantees the line exists in it.
- D7 — Template/procedure files: `skill-log-template.md` gets `Coverage: complete | residue: <obligation>[; <obligation>]` as the last line of its `## Summary` section plus a frontmatter comment tying residue to `status: partial`/`result: PARTIAL`; `execution-log.md` gets a `## Required Coverage Line` block after `## Required Route Line` (`:39`) and a one-line addition to the Summary section description; `common-boilerplate.md` gets a `**Required Coverage Line (end of ## Summary):**` block after the Route block (`:187`), a checklist item under Log (`:221`), and a clause on the `result` field (`:181`) that residue ⇒ `PARTIAL`; `_template/SKILL.md` extends the Return Format block (`:298-306`) so the returned summary's final line is `Coverage: <value>` matching the log, and a residue run returns `PARTIAL` instead of `DONE`.
- D8 — Tests: `validate-log-route.test.ts` `logContent` gains a `coverage` parameter (default `'Coverage: complete'` inside `## Summary`) and adds cases: missing Coverage blocks; `Coverage: complete` allows; empty `Coverage:` blocks; two Coverage lines block; `Coverage: bogus` blocks; Coverage not last in Summary blocks; `Coverage: residue: header checks` allows. `validate-phase-sequence.test.ts` `writeLog` gains a `body` parameter and adds: `status: partial` + `Coverage: residue: header checks` blocks (not DONE); `status: partial` + `Coverage: complete` still allows. `posttool-skill.test.ts` `writeLog` gains a `body` parameter and adds: residue log (`status: partial`, `result: PARTIAL`, `Coverage: residue: header checks`) leaves `git_queue` empty via `peekGitQueue()` while still setting `pending_log_read`; the existing normal-completion test asserts `git_queue` non-empty after the run (signals persist in the non-git temp root).
- D9 — Fixture migration: `fixtures/inject-context/write-batch-sample-log.md` gains a `## Summary` section ending with `Coverage: complete`. Minimal test logs without a `Route:` line are out of the guard's scope and unchanged. After all hook `.ts` edits, regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` (browser-core-launch convention).

## Read-first

- `issues/open/objective-route-coverage/objective-coverage-line/brief.md`, `design.md` — scope and locked decisions.
- `.claude/workflow/skill-shape-contract.md:85-120,160-212` — dispatch rule, Local Planning Bounds, Route line section, Citation Anchors.
- `.claude/workflow/orchestrator/invoke-contract.md:45-55,180-195` — route selection paragraph, Step 7.
- `.claude/hooks/validation/validate-log-route.ts` — Route check; Summary-region split at `:98`.
- `.claude/hooks/validation/validate-phase-sequence.ts:320-375` — `DONE_LOG_STATUSES`, `currentPhaseDoneLogPath`.
- `.claude/hooks/posttool/posttool-skill.ts:427-515` — `resolveExistingSkillLogPath`, `hasHaltOrFailedEarly`, completion gate.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `removeFrontmatter`, `splitFrontmatter`.
- `.claude/hooks/tests/validate-log-route.test.ts`, `validate-phase-sequence.test.ts:315-450`, `posttool-skill.test.ts` — fixture helpers to extend.
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md:30-60`, `.claude/skills/_shared/common-boilerplate.md:155-225`, `.claude/skills/_template/SKILL.md:290-310` — the four template/procedure surfaces.
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — leaf artifacts live in the registered checkout, never the worktree.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test` needs `./` prefix to run a file.

## Interfaces

- `logSummaryRegion(content: string): string | null` and `logHasResidueCoverage(content: string): boolean` in `.claude/hooks/infrastructure/log-coverage.ts`.
- Coverage line grammar: `^Coverage:\s*(.+)$` where the value is `complete` or `residue: <non-empty>`; exactly one line; last non-empty line of the `## Summary` region.
- Returned summary: `<DONE|PARTIAL>\nLog: <path>\nCoverage: <same value>` — Coverage is the final line.
- Block codes: `log-coverage-missing`, `log-coverage-shape`, `log-coverage-not-last`.

## Ordered checklist

1. Add `.claude/hooks/infrastructure/log-coverage.ts` (D3).
2. Extend `validate-log-route.ts` with the Coverage check (D4).
3. Extend `validate-phase-sequence.ts` DONE-evidence exclusion (D5).
4. Extend `posttool-skill.ts` residue skip (D6).
5. Extend the three test files (D8) and migrate `write-batch-sample-log.md` (D9).
6. Amend `skill-shape-contract.md` (D1) and `invoke-contract.md` (D2).
7. Update the four template/procedure files (D7).
8. Regenerate `.claude/hooks/checksums.json` (D9).
9. Run verification V1-V6; write the implementation report in the registered checkout leaf dir including the two summary/log pairs (criterion 5); attempt the phase transition.

## Verification

- V1: `bun test ./.claude/hooks/tests/validate-log-route.test.ts` — new Coverage cases pass.
- V2: `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` and `bun test ./.claude/hooks/tests/posttool-skill.test.ts` — residue exclusion and completion-skip cases pass.
- V3: `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
- V4: `bun run contracts:verify` and `bun run skills:scan` exit 0.
- V5: `git diff $AKROGON_BASE..HEAD -- .claude/workflow/skill-shape-contract.md` shows no change to the exact-route-execution paragraph (`:90` region).
- V6: report pairs two real returned summaries with their logs — one `Coverage: complete`/`status: success`/`result: DONE`, one `Coverage: residue: header checks`/`status: partial`/`result: PARTIAL` — reviewed for coherence between summary, Coverage line, and frontmatter.

## Open limitation

`pretool-skill.ts:21-22,60-77` treats `status: partial`/`result: PARTIAL` at a declared `log_path` as DONE for log-collision purposes and is unchanged: a residue log still blocks re-dispatch to the same `log_path`, so reconciliation requires a new handoff with a fresh `log_path`. Consistent with reconciliation living in the dispatching layer; recorded for review.

## Note for review

None. Brief and design agree; no conflicts found.
