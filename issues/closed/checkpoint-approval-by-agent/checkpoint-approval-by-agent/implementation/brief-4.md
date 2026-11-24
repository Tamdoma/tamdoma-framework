# Brief 4 — U4a: replay tests (plan D11, criterion 6)

## 1. Goal

The replay drivers that fed `APPROVE` to the UserPromptSubmit hook now run the approve script at that step; same end state, recording unpatched.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/phase-advance-replays.test.ts`: `approveCheckpoint()` (~line 451) sends the operator prompt (it now only stamps) then runs `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` and asserts exit 0. The `race: two concurrent checkpoint approvals advance once` test (~line 711): send the APPROVE prompt to stamp, then run the script twice — one resolves, assert final state (phase `a4`, index 3, no gate) exactly as today.
2. `.claude/hooks/tests/session-lease-replay.test.ts` (~line 900): same prompt-then-script step, same asserted end state.
3. `.claude/hooks/tests/promotion-recheck.test.ts`: find any `resolveCheckpointGate({ action: 'approve' })` or `APPROVE`-prompt approval step and update it to the new contract (script step or `{ action: 'approve', phase, owner: 'approve-checkpoint' }`); keep assertions.
4. All three files pass.

## 3. Read-first list

`.claude/hooks/tests/phase-advance-replays.test.ts` (`approveCheckpoint`, the gate pair test ~727, the race test ~711), `.claude/hooks/tests/session-lease-replay.test.ts` (~line 900), `.claude/hooks/tests/promotion-recheck.test.ts` (search `approve`/`APPROVE`/`resolveCheckpointGate`), `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` (runApproveScript pattern — spawn `bun [APPROVE_SCRIPT, '--phase', phase]` with `cwd: TEMP_ROOT`, `env: childEnv()`), `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Script under test: `.claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` — absolute path `path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts')`. It resolves only a gate that holds `prompt_stamp`, so every driver must send the operator prompt FIRST (that stamps), THEN run the script. The prompt can stay `APPROVE` — any text stamps; keeping it documents that the recording is unpatched.

Owned paths: the three test files only.

Prerequisite: U1 (script must exist for tests to pass — write the changes now; tests go green once U1 lands). Shared resource: temp project roots only.

## 5. Do-not, reasons and exceptions

- Do NOT alter the recorded steps, fixtures or asserted end states — only the approval driver step changes.
- Do NOT edit any product file.
- Do NOT `git stash` — commit WIP and `git reset --soft <creation commit>` before returning, then commit once.
- A red that remains only because U1's script is absent is expected: report it as "blocked on U1" with the failing output, do not work around it.
- Restated: mismatch → return it with evidence; only a revised brief authorizes scope change; never stash; edits confined to the three owned files.

## 6. Ordered steps

1. Update `approveCheckpoint()` in phase-advance-replays (add script run + exit-0 assert; keep the `continue` drain prompt). 2. Update the race test (prompt stamps once; script runs twice; assert exit difference and final state). 3. session-lease-replay line ~900 same. 4. promotion-recheck sweep. 5. Run the three files; expect failures only where the script is missing.
Size: 3 files, ~20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/session-lease-replay.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts`

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

AC1–4; if U1 hasn't landed, report the script-absence failures verbatim as blocked-on-U1. Commit ends with `Test-Change:` trailers for each file, e.g. `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts approval driver step now sends the prompt then runs approve-checkpoint.ts under checkpoint-approval-by-agent`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
