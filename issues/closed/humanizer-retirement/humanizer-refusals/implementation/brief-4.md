# Brief 4: capped session argv, cost on failure, capture receipt (U4)

## 1. Goal

A skill session launch can carry `--max-budget-usd`, a failed or timed-out session hands its known or unknown cost to the caller, and the backlink capture script drops the pass-1 files, launches with a 1.50 budget and writes a receipt for every run. Plan decisions D12, D13 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/humanizer-retirement/humanizer-refusals/plan.md`, read D12-D13 and Criterion 4 in full).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/workflow/scripts/session-trace-argv.test.ts` passes (all cases, including the planned "buildArgv budget" and "launchSkillSessionAsync non-zero exit" cases already committed by A).
2. The capture typechecks: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` exits 0.
3. `capture-analysis-validation.ts` contains no `validation-pass-1` text. Proof: the retirement test case "the completion gate and the capture name no pass-1 result file" passes for the capture file (the `check-analysis-completion.ts` half belongs to unit U3 and may stay red in your worktree).
4. The capture is not run with a real `claude`. It must never be launched in this unit (a paid session is A's, under a one-run grant).

## 3. Read-first list

- `.claude/workflow/scripts/lib/session-trace.ts` and `.claude/workflow/scripts/session-trace-argv.test.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`
- A verified reference implementation of D12 for `session-trace.ts`, written by A at planning and passing all 8 planned cases: `/home/ivan/Work/infra/tamdoma/framework/issues/open/humanizer-retirement/humanizer-refusals/implementation/st.sketch`. It is a full copy of `session-trace.ts`. Diff it against the file and apply it, checking it still matches HEAD's surrounding code.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `session-trace.ts` (D12): `SkillLaunch.maxBudgetUsd?: string`; `buildArgv` pushes `--max-budget-usd <value>` after the prompt only when set; export `type SessionCost = { known: true; subtype: string; total_cost_usd: number } | { known: false }`, `class SessionExitError extends Error` with `exitCode: number`, `timedOut: boolean`, `cost: SessionCost`; export pure `sessionExitError(run: { stdout: string; stderr: string; exitCode: number; timedOut: boolean }): SessionExitError`; the done path replaces both throws with one `if (timedOut || exitCode !== 0) throw sessionExitError(...)`; one shared JSON parse helper (whole stdout, then last non-empty line) used by both `parseSessionId` and the cost read. No result file on failure.
- `capture-analysis-validation.ts` (D13): `LAUNCH` gains `maxBudgetUsd: '1.50'`; remove the pass-1 files from `ARTIFACTS`, the `verifyArtifacts` stem loop and the prompt ("all four analysis JSON" becomes the two `source-citation-{team,client}.json` files); the prompt line naming `humanizer-contract/INDEX.md` calls it advisory reading for the notes; header comment and `meta.json` `launch` add the budget. Compute `const argv = buildArgv({ consumer: CONSUMER, prompt, ...LAUNCH })` once (same input as the launch). Wrap launch and verification in `try/finally`; the `finally` writes the receipt before `consumer.dispose()` to `<ROOT>/.temp/capture-analysis-validation/receipt-<iso>.json` with fields `argv`, `launched` (boolean, whether `launchSkillSession` was called), `outcome` (`completed` | `cap-stop` | `failed`; `cap-stop` when the error is a `SessionExitError` whose known `subtype` is `error_max_budget_usd`), `subtype` and `total_cost_usd` (from `SessionExitError.cost` when known, on success from `<CONSUMER>/.temp/hook-capture/result-<session>.json`, otherwise the string `"unknown"`), `artifact_check` (`pass` | `fail: <message>` | `not-run`), `error` (message or null). Print `capture: receipt <path>`. The recording is overwritten only after `verifyArtifacts` passes, as today. Errors still propagate after the receipt is written (no swallowing). No other prompt change: the grant forbids prompt edits beyond the text change.
- Owned paths: those two source files only. No shared test resource. No prerequisite.

## 5. Do-not, reasons and exceptions

- Do not run the capture script, and do not invoke `claude` in any form. Reason: the paid session is bound to one run by an operator grant, and A owns it.
- Do not edit any test file (`session-trace-argv.test.ts`, `humanizer-retirement.test.ts`). Reason: tests are locked after planning. A red planned test is a mismatch you return with evidence.
- Do not change `LAUNCH` model, effort or any other launch value, and do not change the prompt beyond the listed text. Reason: the grant `stop_line`.
- Do not touch other files (U1-U3 own them). Exception to all of these: a revised brief from A. Otherwise return a mismatch with evidence.

## 6. Ordered steps

1. Apply D12 to `session-trace.ts` (use the reference sketch); run the session-trace test (criterion 1).
2. Apply D13 to the capture; run the typecheck (criterion 2) and the retirement test (criterion 3).
3. Commit once with no `Co-Authored-By` and no `Test-Change` trailer.

Advisory size: 2 files, under 20 turns.

## 7. Commands

Install first in the worktree: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u4-session-trace -- bun test --isolate ./.claude/workflow/scripts/session-trace-argv.test.ts`
- `akrogon run-check --name u4-capture-tsc -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`
- `akrogon run-check --name u4-retirement -- bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts` (judge only the capture half of criterion 3)

## 8. Done-when, evidence and report

All criteria shown with the `check <label>: <exit> <path>` lines cited. One commit; return its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
