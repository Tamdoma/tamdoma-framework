# Brief 1: network-comparison halt log

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/comparison-log-u1`
Skill folder for `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue`

## 1. Goal

Every halt raised inside `runNetworkComparison` writes a failed log to `outputs.log_path` and rethrows the same halt. Plan decisions D1-D6.

## 2. Numbered acceptance criteria

- C1: A network comparison halting on a link-plan violation (`QA_BODY_LINK_PLAN_VIOLATION` via `runLocalQaNetwork({falseMarkedBody: true})`) leaves a log with `status failed`, `mode network-comparison`, `halt_code QA_BODY_LINK_PLAN_VIOLATION`, non-empty `error`, and the rethrown halt has the same code.
- C2: A network comparison with empty `payload_paths` (preflight `MISSING_INPUTS` before comparison starts) leaves a log with `status failed`, `mode network-comparison`, `halt_code MISSING_INPUTS`, and rethrows the same halt.
- C3: A passing comparison writes the same log as today (full-object assertion on the success log, not just `status`).
- C4: `bun run test:audit-satellite-network` passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/comparison-log-u1/.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `runNetworkComparison` (~595-648), `failPerSite` (452-496), `failureConfig` (498-504), `preflight` (327-360).
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/comparison-log-u1/.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`: `writeJson`, `resolveRepoPathField`, `sha256`, `stableJson`.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/comparison-log-u1/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: `networkHandoff`, `runPassingNetwork`, `runLocalQaNetwork`, `expectHalt`.
- Copy this pattern: `runPerSite`/`runPerSiteStrict` split (`audit-core.ts:393-400`) — try wrapper, strict inner, `failPerSite` on `AuditHalt`.
- This skill folder's `ponytail.md`. Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

This unit owns both files; no prerequisites; single wave.

- `scripts/audit-core.ts`: rename current `runNetworkComparison` body to `runNetworkComparisonStrict` (keep it exported or not as today — today `runNetworkComparison` is exported and imported by `run-fixtures.ts` and `runCli`; keep the export on the wrapper). New exported wrapper:
  `export async function runNetworkComparison(handoff: AuditHandoff): Promise<object> { try { return await runNetworkComparisonStrict(handoff); } catch (error) { if (error instanceof AuditHalt) return failNetworkComparison(handoff, error); throw error; } }`
  Add `failNetworkComparison(handoff, halt)`: compute `config = failureConfig(handoff)`, `networkId = handoff.inputs.network_id ?? config.network_id ?? 'network'`, `auditInputHash = sha256(stableJson({inputs: handoff.inputs, config}))`, `auditRunId = sha256('network-comparison|' + networkId + '|' + auditInputHash + '|failed')`; `writeJson(resolveRepoPathField(handoff.outputs.log_path), {status: 'failed', mode: 'network-comparison', audit_run_id: auditRunId, halt_code: halt.code, error: halt.message})`; then `throw halt`. Success path inside the strict function is byte-untouched.
- `test/run-fixtures.ts`: add case (a) link-plan violation log assertion, case (b) missing-input log assertion (`networkHandoff([], 'missing-inputs')`), and extend a passing-network case with a full success-log object assertion. `networkHandoff` suffixes must stay unique per case (log path is `network-<suffix>.log.json`); reuse `runLocalQaNetwork`'s fixed `local-qa` suffix carefully — write a local variant if you need the handoff after the throw.
- Needed shapes: `AuditHalt` has `.code`/`.message`; `AuditHandoff.outputs.log_path: string`; `failPerSite` log precedent at `audit-core.ts:478`.

## 5. Do-not, reasons and exceptions

- Do not touch the success-path logic or its `audit_run_id` formula: criterion C3 requires the passing log unchanged. Exception: none.
- Do not write comparison/readiness artifacts, phase-log events, or rename dirs on failure: the plan scopes the failure path to the log write only (D4). Exception: a revised brief from B.
- Do not catch non-`AuditHalt` errors: bugs must still propagate loud, matching per-site. Exception: none.
- Do not edit docs (`SKILL.md`, subroutines): D6 found no stale claim. Exception: you find a claim your diff actually falsifies — then return a mismatch with the quoted line instead of editing.
- Do not change scope or an interface on your own: return a mismatch with evidence (conflicting requirement, actual code, smallest brief correction). Exception: a revised brief from B authorizing the change.
- Restated: success path untouched, log-only failure write, `AuditHalt`-only catch, no doc edits, mismatches come back to B; only a revised brief from B authorizes a deviation.

## 6. Ordered steps

1. In `test/run-fixtures.ts`, add cases (a) and (b) plus the C3 full-log assertion (C1, C2, C3). Run them to demonstrate red: the halt cases fail because no failed log is written.
2. In `scripts/audit-core.ts`, apply the D1-D4 split (C1, C2, C3). Keep the diff minimal; reuse `failureConfig`, `writeJson`, `resolveRepoPathField`, `sha256`, `stableJson`.
3. Run the section 7 commands to demonstrate green (C4).
4. Commit only this unit's two files with message `comparison-log: failed log on network halt`.

Advisory size: 2 files, under 8 turns (each file costs a read, an edit, and a test run). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root. Install dependencies there first if the suite needs it (`bun install`).

- Changed-test gate: `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run test:audit-satellite-network`
- Config gate: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625` exported.

## 8. Done-when, evidence and report

Done when C1-C4 hold, both commands in section 7 pass, and the unit is committed. Paste command results. Reread this section and fill its report before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
