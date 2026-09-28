# Plan: status-current-state

Direct synthesis. Debate off. Brief plus design plus live code only.

## Read-first

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts`
- `.claude/skills/cast-satellite-status-report/data/network-state.schema.json`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `learnings/LESSONS.md`

## Needed interfaces

- Local `Ledger` in `gather-network-state.ts`: `network_id`, `current_state: NetworkLifecycleState`, `sites[]`, `phase_log[]`.
- `phase_log_item` in `ledger.schema.json`: `phase: string`, `site_id: string | null`, `status: started | completed | failed | skipped`, `error: string | null`.
- `NetworkLifecycleState`, `SiteLifecycleState`, `SiteState`, `StatusHandoff` in `state-types.ts`.
- `nextAction` is a pure string function owned by `gather-network-state.ts`. No other caller.

## Decisions

- D1: Fold halt by latest entry per site and phase. For one `site_id`, walk `phase_log` in ledger order, keep the last entry per `phase` string, ignore entries with `site_id null`. A phase halts only when its latest entry has `status failed`. If no phase halts, halt is null. If several phases halt, show the `error` of the failed latest entry that appears last in ledger order. A failed entry with null or empty `error` yields null, same as current `|| null`.
- D2: Extend `nextAction` to `(siteState, haltReason, auditStatus, networkId, networkState)`. `gatherSite` passes `ledger.network_id` and `ledger.current_state`. Types come from `state-types.ts`. No domain input.
- D3: Keep failure precedence first. Order: halt or site halted or aborted gives `Resolve halt reason`; audit fail or blocked gives `Review audit failure`; then gate branches D4; then `domain_ready` gives `Deploy site`; then handed_off or live gives `Monitor maintenance cadence`; else `Continue build sequence` for pre-audit states only.
- D4: Gate branches apply only when audit passes, defined as `auditStatus === 'pass'`. Site `audited` plus pass plus network not in post-approval set gives `Await operator approval: /admin-satellite-approve <network_id>` with the ledger network id. Site `audited` plus pass plus network in post-approval set gives `Proceed to domain purchase and deploy`. Post-approval set is `approved`, `deploying`, `live`. Every other network state, including `awaiting_approval` and `audited`, takes the approval path. Site states `awaiting_approval` and `approved` map the same as `audited` if they ever occur. Rejected: reusing `Deploy site` for post-approval hides the domain step; domain-aware branching adds an input for no criterion gain.
- D5: Fixture `phase_log` entries use phase string `08-audit` verbatim. Production render uses `site-render`, but folding compares exact strings so behavior is identical and the criterion stays grep-verifiable in its named file.
- D6: Fixtures assert on the `gatherNetworkState` object for `halt_reason` and `next_recommended_action`, plus `runDryRun` HTML includes for the two gate strings to prove render. Ledger mutations use the existing `updateLedger` and `writeJson` helpers. Each case sets site state, audit artifact, network state, and `phase_log` explicitly.
- D7: No schema or version bump. `network-state.schema.json` stays `1.0.0`, `next_recommended_action` stays a free string, no ledger change, no new files.

## Acceptance criteria

- AC1: Failed then completed entries for one site and phase show no halt. A completed entry in one phase never clears a failed latest entry in another phase.
- AC2: Audited plus pass plus network not approved shows the exact approval string with the ledger network id. Same site plus network approved shows the exact post-approval string. Any halt or audit fail keeps its existing action. No audited passing site at the gate shows `Continue build sequence`.
- AC3: `run-fixtures.ts` holds five cases: repaired audit shows no halt; audited passing shows approval; approved network plus audited passing shows post-approval without the approval string; failed audit plus unrelated completed phase still shows the halt; latest audit failed shows its halt code.
- AC4: `bun run test:cast-satellite-status-report` passes and the report records command plus exit code.
- AC5: `bun run hooks:parity && bun run contracts:verify` passes.

## Checklist

1. `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`: replace first-failed find with D1 fold; thread network id and state into `nextAction` per D2; implement D3 and D4 order and strings. Covers AC1, AC2.
2. `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: add the five AC3 cases per D5 and D6 through the real gatherer and real render. Covers AC3 and the end-to-end part of AC4.

No agent or human doc is affected: SKILL.md, prep/gather-network-state.md, and kit/quickref.md state no halt-fold or next-action strings.

## Open limitation

L1: `halt_reason` holds one string, so when two phases both fail only the most recent failed phase shows until it is repaired.

## Dependencies

None. No ordering required.

## Credentials

None. All proof runs offline on fixtures.

## Verification

- `bun run test:cast-satellite-status-report`; record exit code.
- `bun run hooks:parity && bun run contracts:verify`; record exit code.
- Grep the new `08-audit` cases in `run-fixtures.ts` and the two gate strings in `gather-network-state.ts` before finishing.

## Concrete scenario checked

Site `site-3` with `phase_log` entries `08-audit failed LIGHTHOUSE_RUN_FAILED` then `08-audit completed`: D1 keeps only the completed latest, halt null. Same site with `08-audit failed` then `site-render completed`: D1 keeps both latests, halt stays `LIGHTHOUSE_RUN_FAILED`. Site `audited` plus audit pass in network `building`: D4 gives the approval string. Same site in network `approved`: D4 gives the post-approval string.
