# Sub-brief 2: gate-timeout failure line (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/first-paint-parallel-pairs-u2` (detached at `f09366d1c2`, the commit A created it at). Install deps there first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

In `.claude/hooks/infrastructure/verification-gates.ts` `executeVerificationGates`, the script-gate failure branch appends one line naming the gate and its `timeout_ms` when `result.error.code` is `ETIMEDOUT`, kept with the captured stderr and stdout. Plan decision D4.

## 2. Acceptance criteria

1. When `spawnSync` kills a gate child at `timeout` (`result.status === null`, `result.error.code === 'ETIMEDOUT'`), the recorded `{kind:'failed', output}` contains the child's captured stderr+stdout plus one line naming the gate id and the timeout value (form: `Gate "<gateId>" killed at its timeout_ms of <timeout>` — equivalent wording accepted by content).
2. A gate exiting non-zero on its own records no timeout line (`result.error` is set only on spawn error, not non-zero exit).
3. No other branch changes: missing script, evidence gates, and `status === 0` paths untouched.
4. Planned test passes: `bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts`.

## 3. Read-first list

- `.claude/hooks/infrastructure/verification-gates.ts` — `spawnSync` at ~line 789; the `result.status !== 0` branch builds `output` from stderr+stdout then `recordGateFailure(output, argsBuild)`.
- `.claude/hooks/tests/gate-timeout-failure.test.ts` — the planned test; never edit.
- `.claude/skills/implement-issue/ponytail.md` — style rules.

## 4. Change list and needed interfaces

- `verification-gates.ts` only: in the `if (result.status !== 0)` block, compute `output` as today, and when `result.error` carries `code === 'ETIMEDOUT'` append `'\nGate "' + <gate id> + '" killed at its timeout_ms of ' + timeout` before `recordGateFailure`. Gate id is `gateId` (nullable) / `gate.id`; `timeout` is already in scope. TypeScript: `result.error` may need a safe narrowing — check the installed `spawnSync` result type; do not loosen existing types.
- No other files.

## 5. Do-not, reasons and exceptions

- Do not edit the test file or `run.js` — tests are locked; a red planned test returns a mismatch to A.
- Do not add the line on ordinary non-zero exits — criterion 2 forbids it.
- Do not run `git stash` — one shared stash across worktrees; WIP commit + `git reset --soft f09366d1c2` instead.
- Do not kill processes by name/pattern; use `akrogon stop-run <run-id>`.
- Do not change the GateRun shape, emit calls, or argument resolution; return a mismatch with evidence instead.
- A worker commits only its chunk; return the commit ID.

## 6. Ordered steps

1. Install deps (command above).
2. Edit `verification-gates.ts` per section 4.
3. Run `bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts` through `akrogon run-check --name u2-hook -- ...` in your worktree.
4. Typecheck: `bun run hooks:typecheck` through `akrogon run-check --name u2-typecheck -- ...`.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-hook -- bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

The edit committed in one commit on your detached HEAD; test exit 0 and typecheck exit 0 cited via their `check ...:` lines. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
