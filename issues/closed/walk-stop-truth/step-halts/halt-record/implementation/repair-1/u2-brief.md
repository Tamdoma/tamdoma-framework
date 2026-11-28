# Worker brief U2: NO_LOG completion must carry the executable recheck command (check.fix F2)

Leaf: halt-record at /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-stop-truth/step-halts/halt-record

## 1. Scope and owned files

You repair one concrete review defect in your worktree (the path given at spawn). You own exactly:

- `.claude/hooks/posttool/skill-completion.ts`

You write and edit NO test file. The reproduction test is already committed on your base commit; it is RED right now and must turn green through your product edit alone.

## 2. Defect F2 — NO_LOG completion records no recheck command

In `completeDispatch` in `.claude/hooks/posttool/skill-completion.ts` (around line 292), a dispatched skill returning without its declared log records `NO_LOG: returned without its log …` failure evidence, emits the completion notice, and finalizes — it never calls `recordUnattributedFailureProblem`. The recheck hint (`evidence + '; recheck with ' + replayCommand(dispatch)`) lives inside `recordUnattributedFailureProblem` (line ~640). `recordSkippedUnknowns` only offers recovery for configured blocking verification gates, so an ordinary no-gate dispatch leaves the operator with no executable recheck command.

Repair: on the NO_LOG early-return path, record the unattributed failure problem the same way the HALT path already does, so the problem carries `recheck with bun .claude/hooks/scripts/recheck-completion.ts --step …` in its evidence. Look at how the HALT branch (`code === 'HALT'`) does it and mirror that ordering faithfully. Record the problem BEFORE finalizing. Change nothing else in the function or file — the wording of evidence, the notice text, the residue path and every other branch stay exactly as they are.

## 3. Committed reproduction test (RED now, must go green, do not edit it)

`.claude/hooks/tests/dispatch-outcome.test.ts`, test `completeDispatch outcome evaluator > returned without its log records NO_LOG failure_evidence and skips progression` — now asserts a `dispatch-failure` triage problem exists whose evidence contains `recheck with bun .claude/hooks/scripts/recheck-completion.ts`. Currently fails because no such problem is recorded.

## 4. Required work

1. `cd` into your worktree and run `bun install --frozen-lockfile --backend=copyfile` first.
2. Confirm the red: `timeout 300 bun test --isolate ./.claude/hooks/tests/dispatch-outcome.test.ts` — expect 1 fail (the NO_LOG test) out of 22.
3. Make the repair in the one owned file only.
4. Rerun until 22/22 pass.
5. Also run these consumer suites, all must pass unchanged:
   - `timeout 400 bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts`
   - `timeout 400 bun test --isolate ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts`
6. Run `bun run hooks:typecheck` — must pass.
7. Keep every test output through `akrogon run-check --name <label> -- <cmd>` run from the worktree root, and cite the printed `check <label>: <exit> <path>` lines.
8. Commit your product edit in exactly ONE commit with a message naming F2. Commit nothing else.
9. Reread section 8 and fill its report before returning.

## 5. Boundaries

- Edit only the one owned file. Never touch dispatch-outcome.test.ts or any other test.
- Never kill processes by command-line pattern.
- The reproduction test must pass through the product edit alone. If you believe the expectation is wrong, return it as a mismatch with evidence — do not edit the test.

## 6. Report (fill before returning)

- Commit ID and full diff stat of your commit
- Every `check <label>: <exit> <path>` line, with one-line meaning of each
- Confirmation the reproduction flipped red→green and the consumer suites pass
- Changed files and the reason for the change
- Known limitations or unverified parts
