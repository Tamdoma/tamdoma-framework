# Brief-1: current-halt fold and approval next actions

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/status-current-state-u1`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-approval-gate/status-current-state/implementation/brief-1.md`.

## 1. Goal

Implement plan checklist item 1 (D1, D2, D3, D4, D7): fold `phase_log` to the latest entry per site and phase for the halt, and thread network id plus network state into `nextAction` so audited passing sites show the approval step.

## 2. Numbered acceptance criteria

- AC1: Halt shows only when the latest `phase_log` entry for that site and phase failed. Entries with `site_id null` are ignored. A completed entry in one phase never clears a failed latest entry in another phase. When several phases halt, the shown code is the failed latest entry last in ledger order. A failed entry with null or empty `error` yields null. Verification: existing suite stays green (no regression); behavior proof lands as unit 2's committed cases run against this commit.
- AC2: `nextAction` returns exactly `Await operator approval: /admin-satellite-approve <network_id>` for an audited passing site while the network is outside the post-approval set, and exactly `Proceed to domain purchase and deploy` once the network is `approved`, `deploying`, or `live`. Passing means `auditStatus === 'pass'` only. Precedence stays: halt or halted or aborted first, audit fail or blocked second. Site states `awaiting_approval` and `approved` map the same as `audited`. No other string changes. Verification: same split as AC1.
- AC3: `bun run test:cast-satellite-status-report` passes after the change and the section-7 command passes.

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` lines 24-42 (`Ledger`), 204 (halt), 218 (call site), 289-294 (`nextAction`).
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` (`NetworkLifecycleState`, already imported in the gather script).
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `recordedRenderHash` (pattern to copy: filter then `.at(-1)` for latest-entry selection).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

This unit owns exactly `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`. No prerequisite chunk. No shared test resource (unit 2 owns the test file).

Current code to replace (verbatim):

```ts
const halt = ledger.phase_log.find((entry) => entry.site_id === site.site_id && entry.status === 'failed')?.error || null;
```

```ts
next_recommended_action: nextAction(site.current_state, halt, audit?.overall_status || null),
```

```ts
function nextAction(state: string, haltReason: string | null, auditStatus: string | null): string {
  if (haltReason !== null || state === 'halted' || state === 'aborted') return 'Resolve halt reason';
  if (auditStatus === 'fail' || auditStatus === 'blocked') return 'Review audit failure';
  if (state === 'domain_ready') return 'Deploy site';
  if (state === 'handed_off' || state === 'live') return 'Monitor maintenance cadence';
  return 'Continue build sequence';
}
```

Needed shapes: `Ledger['phase_log']` items are `{ site_id: string | null; error: string | null; phase: string; status: string }`; `ledger.network_id: string`; `ledger.current_state: NetworkLifecycleState`. New signature: `nextAction(siteState: string, haltReason: string | null, auditStatus: string | null, networkId: string, networkState: NetworkLifecycleState)`. `gatherSite` passes `ledger.network_id` and `ledger.current_state`. Insert the gate branches after the two failure checks, before the `domain_ready` check.

## 5. Do-not, reasons and exceptions

- Do not touch `run-fixtures.ts` or any test file (unit 2 owns them; D6). No exception.
- Do not change any schema, version constant, or `Ledger` interface shape (D7: no bump). No exception.
- Do not add a domain input to `nextAction` (D4 rejected domain-aware branching as scope). Exception: a revised brief from B.
- Do not reuse `Deploy site` for the post-approval case (it hides the domain step; D4). No exception.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: one script file only, no schema or version edits, the two gate strings verbatim, no domain input. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Install deps in the worktree: `bun install --frozen-lockfile`.
2. Run the targeted suite for a green baseline: `bun run test:cast-satellite-status-report` (AC3 before).
3. Replace the halt line with the D1 fold and extend `nextAction` plus its call site per section 4 (AC1, AC2).
4. Rerun the targeted suite green; grep the two new strings in the edited file.
5. Run the section-7 command. Commit only this unit's file. Paste all results in the report.

Advisory size: 1 file, under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun run test:cast-satellite-status-report` from steps 2 and 4 for baseline and regression evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC3 hold with pasted baseline plus post-change suite output and the section-7 result, and the commit holds only the gather script. New-behavior proof arrives with unit 2's cases; limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
