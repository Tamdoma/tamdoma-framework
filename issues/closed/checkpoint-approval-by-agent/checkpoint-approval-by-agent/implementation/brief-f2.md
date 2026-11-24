# Sub-brief UF2: split authorization from provenance on checkpoint approve (F2)

## 1. Goal

Repair review finding F2: the legacy `admin-satellite-reject` approve branch must resolve a gate whose `approval_skill` is `admin-satellite-approve`, while the outcome's `origin` truthfully names the rejecting script. The settled design (plan.md, 2026-11-22 check.fix notes): `owner` is the authorized skill the gate's `approval_skill` is compared against; a new `actor` is the provenance written to `CheckpointOutcome.origin` (default `owner`). The reject script's legacy approve call authorizes through `admin-satellite-approve` and records `admin-satellite-reject`.

## 2. Numbered acceptance criteria

1. `resolveCheckpointGate({ action: 'approve', phase, owner, actor? })`: `actor` optional; `CheckpointOutcome.origin` = `actor ?? owner ?? 'user-command'`. The `approval_skill` guard still compares `opts.owner` only.
2. `rejectSatelliteGate`'s legacy branch (`contract !== 'renderer' || last === null`, the `siteIds.length > 0` arm) calls `resolveCheckpointGate({ action: 'approve', phase: 'network-human-gate', owner: 'admin-satellite-approve', actor: 'admin-satellite-reject', beforeResolve })`. Its two `stop` calls are unchanged (they pass `owner: 'admin-satellite-reject'`, no `actor`, outcome unaffected — stop writes no outcome row).
3. The armed 0.3.0 reject test in `reject-branch.test.ts` ("a 0.3.0 ledger with named sites halts them, resolves approve…") turns green: sites halt, gate clears, outcome `origin` is `admin-satellite-reject`.
4. The new `resolve-gate.test.ts` legacy-reject case turns green: armed `approval_skill: 'admin-satellite-approve'` gate resolves under the reject call, `origin === 'admin-satellite-reject'`; the existing armed approve case still records `origin === 'admin-satellite-approve'`, proving non-delegate callers keep owner-as-origin.
5. All other approve callers pass no `actor`, so `origin` is unchanged for them.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `CheckpointApproval` interface (~line 397), `resolveCheckpointGate` signature (~line 690), `resolveGateTransition` outcome write (`origin: opts?.owner ?? 'user-command'`, ~line 603)
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` lines ~35–55 (legacy branch, the `beforeResolve` staged-halt pattern the previous repair added)
- `.claude/hooks/tests/resolve-gate.test.ts` (new armed cases at the end of the gate-approval-skill section)
- `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` (armed 0.3.0 case)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`. Nothing else.
- In `hook-state-checkpoint.ts`: add `actor?: string` to `CheckpointApproval`; widen `resolveCheckpointGate`'s opts (`actor?: string`); pass it through `approveCheckpoint`; at the outcome write use `opts?.actor ?? opts?.owner ?? 'user-command'`. Keep the field name `actor` (provenance), `owner` (authorization).
- In the reject script: one call-site change — `owner: 'admin-satellite-reject'` becomes `owner: 'admin-satellite-approve', actor: 'admin-satellite-reject'` on the approve arm only. The `requireResolved`/`beforeResolve` staged-halt plumbing stays exactly as it is.
- No type export needed beyond existing ones (`resolveCheckpointGate` opts is an inline type).
- Worktree created at commit `a8e3b5ec59` (lane HEAD with all earlier work).

## 5. Do-not, reasons and exceptions

- Do not touch the `approval_skill` guard — `owner` stays the only compared value; loosening it to `actor` would authorize any caller (the locked guard).
- Do not pass `actor` from `approve-checkpoint.ts` or `admin-satellite-approve`'s resolve-gate — their owner IS the actor; provenance must equal authorization there.
- Do not change the stop branches or any test file — tests are A's; a red planned test is a mismatch.
- Never run `git stash` in a worker worktree (shared stash across worktrees); set work aside as a WIP commit, then `git reset --soft a8e3b5ec59` and make one returned commit.
- Return a mismatch with evidence instead of changing scope, interface, or test expectations; the exception is a revised brief from A.

## 6. Ordered steps

1. `hook-state-checkpoint.ts`: add `actor` to `CheckpointApproval` and to `resolveCheckpointGate`'s opts; thread it into `approveCheckpoint` and the outcome write. (AC 1)
2. Reject script: approve arm passes `owner: 'admin-satellite-approve', actor: 'admin-satellite-reject'`. (AC 2)
3. Run the commands in §7; all green. (AC 3–5)

Advisory size: 2 files, under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` in the worker worktree (deps already installed):

- `akrogon run-check --name uf2-reject -- bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
- `akrogon run-check --name uf2-resolve -- bun test ./.claude/hooks/tests/resolve-gate.test.ts`
- `akrogon run-check --name uf2-contract -- bun test ./.claude/hooks/tests/checkpoint-approval-by-agent.test.ts`
- `akrogon run-check --name uf2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Green runs of all four commands; one commit on top of `a8e3b5ec59`; report below. Existing test files are already committed by A; if the worker's diff touches an existing test-matched file it must not — own product files only.

Changed files and reasons:
- .claude/hooks/infrastructure/hook-state-checkpoint.ts — added `actor?: string` to `CheckpointApproval` and to `resolveCheckpointGate`'s opts, threaded through `approveCheckpoint`; outcome writes now use `opts?.actor ?? opts?.owner ?? 'user-command'` (AC1). Also wrote the outcome row in `clearGate()` (the unavailable-phase-resolution approve path): AC3's armed legacy reject test resolves through that branch and requires a recorded outcome; it recorded none before.
- .claude/skills/admin-satellite-reject/scripts/resolve-gate.ts — legacy approve arm now passes `owner: 'admin-satellite-approve', actor: 'admin-satellite-reject'`; stop calls unchanged (AC2).
Tests run:
- `akrogon run-check --name uf2-reject -- bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` → check uf2-reject: 0 (16 pass, 0 fail)
- `akrogon run-check --name uf2-resolve -- bun test ./.claude/hooks/tests/resolve-gate.test.ts` → check uf2-resolve: 0 (24 pass, 0 fail)
- `akrogon run-check --name uf2-contract -- bun test ./.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` → check uf2-contract: 0 (20 pass, 0 fail)
- `akrogon run-check --name uf2-typecheck -- bun run hooks:typecheck` → check uf2-typecheck: 0
(Each invoked with `--leaf <issue dir>` because the worker worktree suffix `-uf2` does not match run-check's `-uN` leaf pattern; logs under the issue's implementation dir.)
Known limitations: none known.
Unverified criteria: none.
