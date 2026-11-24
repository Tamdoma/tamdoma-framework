# Brief 1: U1 — executor skip-on-passed + runner failed-gate report

## 1. Goal

Land plan D1, D2, D7 (brief criteria 1–2): a gate whose current attempt-bound record failed re-executes on the next `run-verification-gates.ts` call, and the runner prints each failed gate's id with its full stored output and exits 1; a current passed record is still skipped; all-pass still exits 0.

## 2. Acceptance criteria

1. In `.claude/hooks/infrastructure/verification-gates.ts` `executeVerificationGates`, the per-gate skip test skips only a current record whose `run.outcome?.kind === 'passed'`; `gateRunCurrent` itself and the `GateRun` shape are unchanged.
2. In `.claude/hooks/scripts/run-verification-gates.ts` `main`, after the existing unrecorded-missing check, the runner prints `run-verification-gates: failed gate <id>: <output>` (or equivalent one line per failed applicable gate carrying its id and full stored `outcome.output`) for every current failed record and exits 1; the missing-check block and its exit stay first.
3. `bun test --timeout=120000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` passes: 24 pass, 0 fail (t11 plus existing).
4. `bun test --timeout=120000 -t 'a different analytics failure' ./.claude/hooks/tests/phase-advance-replays.test.ts` passes with its committed `toBe(1)` expectation.
5. `bun run hooks:typecheck` exits 0.
6. `.claude/hooks/AREA.md` states the failed-record exit beside the consume-contract line (see section 4).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path/plan.md` — D1, D2, D7 and condition-check table.
- `.claude/hooks/infrastructure/verification-gates.ts` — skip test at ~line 545; header comment block at top; `unrecordedGates` lives in the runner, not here.
- `.claude/hooks/scripts/run-verification-gates.ts` — `main` tail (executor call → error → `unrecordedGates` → success line) and the `Exit:` header comment.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `GateRun.outcome` shape; `gateRunKey` at ~line 179 (same-attempt rerun overwrites the key).
- `.claude/hooks/AREA.md` line 33 — the gate contract paragraph to extend.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — t11 (lines ~887-930) is the committed spec; `env(extraEnv)` feeds `FLAKY_GATE_PASS`/`FLAKY_GATE2_PASS`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `executeVerificationGates` (~line 545): the skip `Object.values(...).some((run) => ... && gateRunCurrent(run, input.attempt))` gains `&& run.outcome?.kind === 'passed'`. Update the JSDoc above the function ("a gate already holding a current record bound to this attempt is skipped" → "...a current passed record...") and the file header comment's matching line. Nothing else in the executor changes.
- `run-verification-gates.ts`: extend the record-scan so each applicable enabled blocking gate with a current record whose `outcome.kind === 'failed'` is listed with its stored `output`. Reuse the same filtering `unrecordedGates` already does (applicability → enabled/blocking/id → gateBindingMatches → current run); a second scan or a widened return both work — pick the smaller diff (suggested: rename `unrecordedGates` to a helper returning `{ error } | { missing: string[]; failed: { gateId: string; output: string }[] }`, then `main` reports missing first (unchanged lines), then each failed gate on one printed line, exit 1 when `failed.length > 0`, else the existing success line). Update the `Exit:` header comment to state exit 1 on a failed current record. No other runner branch changes.
- `.claude/hooks/AREA.md` — extend the line-33 contract paragraph with the failed-record exit (one clause; keep the file inside its 40-line, four-section format).
- The commit you return carries these files only; `phase-advance-replays.test.ts` and `gate-runs-outside-hooks.test.ts` are already committed at your worktree's HEAD.
- Creation commit: `5b27f02476` (lane HEAD at wave-1 launch).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: tests are committed; a red planned test is a mismatch returned to A, never a fix in your worktree.
- Do not change `gateRunCurrent`, `recordGateRun`, `gateRunKey`, or the `GateRun`/`GateInput` types — the record shape and currency rules are the consume path's contract.
- Do not change the missing-check lines or their order: `runner-names-unbound-route` owns adjacent `main` edits and merge order depends on the failed report sitting after the missing check, before the success line (plan D7).
- Do not touch any `verification-gates.json`, `subroutines/phases/*.md`, `verify-*.js`, or `run-internal-gate-function-proof.ts` — other units own them.
- Never run `git stash` (shared across all worktrees); to set work aside, commit it and `git reset --soft 5b27f02476` before your final single commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `verification-gates.ts`: add `&& run.outcome?.kind === 'passed'` to the skip test; update its JSDoc and the header comment (criteria 1).
2. Edit `run-verification-gates.ts`: widen the post-execution scan to collect `{gateId, output}` failed current records; print each after the missing check; exit 1 when any; update the `Exit:` header line (criterion 2).
3. Edit `.claude/hooks/AREA.md` line 33 contract paragraph (criterion 6).
4. Run `bun install --frozen-lockfile --backend=copyfile` once (fresh worktree, needed for typecheck/tests), then section-7 commands (criteria 3–5).
5. Commit once with a clear message; return the report.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

Run each through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path --name <label> -- <cmd>` from your worktree root, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --leaf <leaf> --name u1-outside-hooks -- bun test --timeout=120000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`
- `akrogon run-check --leaf <leaf> --name u1-phase-advance -- bun test --timeout=120000 -t 'a different analytics failure' ./.claude/hooks/tests/phase-advance-replays.test.ts`
- `akrogon run-check --leaf <leaf> --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Criteria 1–6 with pasted check lines and the commit id. Fill in below and return the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
