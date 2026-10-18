# Brief 5: U-HALT pending-halt removal

## 1. Goal
A failed step has one failure path: the failed dispatch record. This unit deletes the `pending-halt` gate, its state field and setter, its advance refusal and its docs. It also removes the temporary `haltProblemId` id bridge that U-FAIL added. This is plan decision D14, and it follows design admission 3.2. U-FAIL's close cases pass on the head, so admission 3.3's ordering holds.

## 2. Numbered acceptance criteria
1. Deleted:
   - `.claude/hooks/infrastructure/enforcement/rules/pending-halt.ts` and its priority entry in `engine.ts` (about :27);
   - `setPendingHalt`, `getPendingHalt`, `clearPendingHalt` and `PENDING_HALT_TTL_MS` (`hook-state-gates.ts`), plus their re-exports in `hook-state.ts`;
   - `PendingHaltState` and the `pending_halt` field (`hook-state-core.ts`, about 63-69 and 445);
   - the `pending_halt` gate type and `pending_halt_ttl_ms` (`gates.ts` 9, 16, 30, 32; `types/index.ts` 109, 174);
   - the setter call in `recordSkillHalt` (`skill-completion.ts` about 958-976). It still returns the missing-input list for the notice;
   - the refusal in `advance-phase.ts` (about 600-602) and the import at :56;
   - the pending-halt branch of `select-mockup.ts` `migrateRetiredSignals` (about 248-256).
2. Old state that still carries `pending_halt` loads, and the key is ignored. The state reader does not validate unknown keys, so this unit adds no migration.
3. U-FAIL's id bridge goes. In `skill-completion.ts` `recordUnattributedFailureProblem`, a HALT's problem id no longer reuses `haltProblemId(skill)` for pending-halt clearing; it uses the normal dispatch-keyed id. Keep `haltProblemId` only if another live caller still needs it.
4. Docs: in each of the following, drop the pending-halt gate, the `halted_task` text and the "until it clears" text. State once, in `orchestrator/halt.md`, that a HALT is failure evidence on the dispatch record, and that the record blocks phase close until a later same-skill dispatch supersedes it or the operator accepts it.
   - `.claude/workflow/orchestrator/halt.md` (18, 170, 179)
   - `state-and-modes.md:37`
   - `interaction-checkpoints.md:64`
   - `invoke-contract.md:77`
   - `.claude/workflow/spec.md:21`
   - `.claude/docs/architecture.md:113`
   - `.claude/docs/validation.md:37`
   - `.claude/docs/troubleshooting.md:144`

   Find any other doc mention with `grep -rn "pending.halt\|pending_halt\|halted_task" .claude --include=*.md`.
5. The planned test `.claude/hooks/tests/failure-path-close.test.ts` is fully green, including C13 (14 cases).
6. `bun run hooks:typecheck` is green.
7. The harness fixture `posttool-skill-baseline.json:21` (`skill_halt_sets_pending_halt`) counts as a test file. Do not edit it.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D13, D14, IN-4)
- `.claude/hooks/tests/failure-path-close.test.ts` (read only)
- every source hit of `grep -rn "pending_halt\|PendingHalt\|pendingHalt\|pending-halt" .claude --include=*.ts | grep -v /tests/`
- `.claude/hooks/posttool/skill-completion.ts` `recordSkillHalt` and `recordUnattributedFailureProblem`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths: every product path in criterion 1, `skill-completion.ts` (the halt and failure-problem functions only), and the docs in criterion 4.
- Prerequisites: U-FAIL, which has landed.
- Shared test resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit or delete any test file or harness fixture. Removing pending-halt deletes the tests that assert it, and those deletions are A's work, done with trailers. Return the list of red cases instead (see section 8).
- Do not touch `write-satellite-content/**`. U-CHROME is editing it in this wave.
- Do not touch `validate-handoff-schema.ts` or the satellite loaders.
- Do not add a migration for old `pending_halt` state. D14 Open says old state loads as-is.
- Keep `HALT:` text as failure evidence (`skill-completion.ts:271`). Design 3.2 keeps it.

## 6. Ordered steps
1. Remove the product code (criterion 1).
2. Remove the id bridge (criterion 3).
3. Run `hooks:typecheck`, then T2.
4. Edit the docs (criterion 4).
5. Run the hooks test files listed in section 7, one file per command. Collect every red case caused by the removal.
6. Commit.

Advisory size: about 15 files, under 40 turns.

## 7. Commands
Run each command through `akrogon run-check --name <label> -- <cmd>` from the worktree root:
- `bun run hooks:typecheck`
- `bun test ./.claude/hooks/tests/failure-path-close.test.ts`
- One file per command, because hooks test files share process environment at load: `engine`, `gates`, `hook-syntax`, `hook-state`, `phase-close-obligations`, `phase-advance-decisions`, `retirement-signals`, `residue-disposition-branches`, `rule-pipeline-order`, `dispatch-outcome`, `subagent-stop-handler`, `browser-policy-hooks`, `residue-gate-runner`, `phase-advance-replays`. Each path is `./.claude/hooks/tests/<name>.test.ts`.
- `bun run hooks:selftest` (the harness baseline)

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report
Done when criteria 1 to 6 hold with cited check lines, and your commits sit on the detached HEAD. Report every red test case left by the removal as a mismatch: file, case name, the assertion and what it asserted about pending-halt. A deletes those cases. Any red not caused by pending-halt removal is a defect you fix in product code, or report as a mismatch if you cannot.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
