# Brief 3 — U2: satellite scripts + live-replay (plan D9, D13)

## 1. Goal

Wire both satellite resolve-gate scripts to the new `resolveCheckpointGate` call contract (phase + owner, fail on non-`resolved`) and drop deleted statuses from `run-satellite-live-replay.ts`.

## 2. Numbered acceptance criteria

1. `admin-satellite-approve/scripts/resolve-gate.ts`: every `resolveCheckpointGate({ action: 'approve' })` becomes `{ action: 'approve', phase: 'network-human-gate', owner: 'admin-satellite-approve' }`; a non-`resolved` result throws before `writeNetworkState`.
2. `admin-satellite-reject/scripts/resolve-gate.ts`: the 0.3.0 approve branch passes `phase: 'network-human-gate', owner: 'admin-satellite-reject'`; both `stop` branches pass `owner: 'admin-satellite-reject'`; a non-`resolved` result throws before network state is written.
3. `run-satellite-live-replay.ts`: `PENDING_GATE_STATUSES` = `['awaiting_user']`.
4. Owned tests updated and green: `resolve-gate.test.ts`, `admin-satellite-discard/test/intent-approve.test.ts`, `test-audit-live-site/test/blueprint-checkpoint.test.ts` — `intent-approve.test.ts` line ~219-226 seeds `reviewing`; swap that seed to a still-pending status (`awaiting_user`) and keep the assertion meaning identical; fix any assertion reading a deleted status.

## 3. Read-first list

`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (its `resolveCheckpointGate` at ~line 213 and the `--from-recorded-intent` path), `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` (lines ~38, ~117), `.claude/workflow/scripts/run-satellite-live-replay.ts` (~line 1969), `.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`, `.claude/hooks/tests/resolve-gate.test.ts`, `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

New contract (lands with U1 — code against it as written): `resolveCheckpointGate({ action: 'approve', phase: string, owner: string })` → `CheckpointResolutionResult` = `{ status: 'resolved', ... } | { status: 'invalid-gate', message } | invalid-selection shapes`. Refusals carry `message`; non-`resolved` must throw an Error naming it before any ledger/network write. `stopped` status and the `stop` action stay; `reviewing`/`changes_requested` are gone.

Owned paths: the two `resolve-gate.ts` scripts, `run-satellite-live-replay.ts`, `resolve-gate.test.ts`, `intent-approve.test.ts`, `blueprint-checkpoint.test.ts`.

Prerequisite: U1 (contract). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT change the checked transition itself — guards live in hook-state-checkpoint (U1's file).
- Do NOT weaken satellite prechecks (readiness, review envelope, caps) — only the resolve call and its result handling change.
- Do NOT `git stash` — commit WIP and `git reset --soft <creation commit>` before returning, then commit once.
- Restated: mismatch → return it with evidence; only a revised brief authorizes scope/interface change; never stash; test edits only in the three owned test files.

## 6. Ordered steps

1. approve script: update the call + non-resolved throw. 2. reject script: same for approve/stop branches. 3. `PENDING_GATE_STATUSES`. 4. Update the three test files. 5. `bun run hooks:typecheck` (scripts are TS).
Size: 6 files, ~25 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts ./.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts`
- `bun run hooks:typecheck`

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

AC1–4 green with pasted `check` lines. Commits touching existing test files end with `Test-Change: <path> <reason: resolveCheckpointGate call contract gained phase/owner; reviewing seed removed with the deleted statuses>` trailers, one per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
