# Brief-2: gate fixture cases in run-fixtures.ts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/status-current-state-u2`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-approval-gate/status-current-state/implementation/brief-2.md`.

## 1. Goal

Implement plan checklist item 2 (D5, D6): add the five AC3 fixture cases to `run-fixtures.ts`, proving the halt fold and the two gate actions through the real gatherer and real render.

## 2. Numbered acceptance criteria

- AC1: Five new cases, each starting from `reset()`: repaired audit (failed then completed `08-audit` for site-1) shows null halt and no `Resolve halt reason`; audited plus pass site-1 in a non-approved network shows exactly `Await operator approval: /admin-satellite-approve fixture-network-2026-q2`; same site in network `approved` shows exactly `Proceed to domain purchase and deploy` with no approval string; failed `08-audit` plus unrelated completed phase still shows the halt code; latest audit failed shows its halt code. Object assertions use `gatherNetworkState`, string assertions use `runDryRun` HTML includes.
- AC2: New cases fail against the pre-fix gather script (fail-first): with the base script restored the new cases go red, with the unit-1 script they go green. Paste both runs.
- AC3: Full `bun run test:cast-satellite-status-report` passes and the section-7 command passes.

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: `FixtureLedger` plus `updateLedger`, `reset`, `writeLedger`, `writeSite`, `handoff`, the `FROZEN_NETWORK_NO_REVIEW` block (insertion anchor: new cases go right after it).
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` as fixed by unit 1 (the two gate strings and the fold).
- `.claude/skills/cast-satellite-status-report/scripts/run-dry-run.ts` (pattern to copy: `runDryRun(handoff({ mode: 'dry-run' }))` returns HTML; it runs preflight, so ledger edits must stay schema-valid).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

This unit owns exactly `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`. Prerequisite: unit 1 landed (cases target the new behavior). No shared test resource (unit 1 touches no test file).

Facts: `networkId` is `fixture-network-2026-q2`. `FixtureLedger` is `{ current_state: string; sites: Array<{ current_state: string }> }`; widen it minimally or add one helper so a case can replace `phase_log` wholesale. `writeSite` already gives site-1 (index 1) an audit `pass`. Set site-1 via `ledger.sites[0].current_state = 'audited'` and network via `ledger.current_state`. Default other sites never hit gate branches, so HTML absence checks are safe.

Preflight validates the ledger, so every synthetic `phase_log` entry needs the full shape copied from `writeLedger`: `{ phase, site_id, started_at: '2026-05-10T00:00:00.000Z', completed_at, status, input_hash, output_hash, deliverables: [], error }` with `site_id` matching `^site-[1-9][0-9]*$`. Phase strings use `08-audit` verbatim (D5); the unrelated phase uses `site-render`.

Suggested case names: `REPAIRED_AUDIT_NO_HALT`, `AUDITED_APPROVAL_ACTION`, `APPROVED_NETWORK_POST_ACTION`, `UNRELATED_PHASE_KEEPS_HALT`, `LATEST_AUDIT_FAILED_SHOWS_CODE`.

## 5. Do-not, reasons and exceptions

- Do not touch the gather script or any non-test file (unit 1 owns it). Exception: the temporary base-script restore in step 5, reverted in the same step.
- Do not use `site-render` for the audit entries (D5: criterion says `08-audit` verbatim, grep-verifiable). No exception.
- Do not assert via partial string fragments of the gate actions (exact strings are the contract). No exception.
- Do not leave the base-script restore in place (step 5 ends green on the fixed script). No exception.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: test file only, `08-audit` verbatim, exact-string assertions, worktree ends on the fixed script. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Install deps in the worktree: `bun install --frozen-lockfile`.
2. Widen `FixtureLedger` or add one `phase_log` helper, then add the five cases after the `FROZEN_NETWORK_NO_REVIEW` block (AC1).
3. Run `bun run test:cast-satellite-status-report` green.
4. Confirm the new case names appear in the output.
5. Fail-first proof: `git show AKROGON_BASE:.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts > .claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`, rerun the suite expecting the new cases red, then restore with `git show HEAD:...same path... > ...same path...` and rerun green (AC2). Use the section-7 `AKROGON_BASE` value.
6. Run the section-7 command. Commit only this unit's file. Paste all results in the report.

Advisory size: 1 file, under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun run test:cast-satellite-status-report` from steps 3-5 for green and fail-first evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC3 hold with pasted green output, red fail-first output plus restored green output, and the section-7 result, and the commit holds only `run-fixtures.ts`. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
