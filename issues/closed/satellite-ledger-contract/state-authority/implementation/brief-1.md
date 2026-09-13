# Brief 1: producer-side site state (state-authority)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/state-authority`

## 1. Goal

Plan decisions D1–D4, D8: create the shared site-state transition table, add `writeSiteState` to satellite-ledger, add `recordPhaseCompletion` to the orchestrator wrapper, route force-reset's refusal through the table, cover with hooks tests, cite the table in the runbook.

## 2. Acceptance criteria

1. `.claude/workspaces/seo/satellite-network/lib/site-state.ts` exports `SiteState`, `SITE_STATE_TRANSITIONS`, `canTransitionSiteState(from, to)`, `canForceResetSiteState(state)`; every `site_state` enum value in `schemas/ledger.schema.json` is a table key and vice versa (asserted by test).
2. `satellite-ledger.ts` exports `writeSiteState(networkId, siteId, state, nowIso?)`: validates `from -> to` against the table (throws `HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [from -> to] network_id=<id> site_id=<id>`), no-ops on self-write, sets `current_state` + `last_updated_at` + root `updated_at`; unknown site throws `HALT: SATELLITE_SITE_NOT_FOUND`. `writeHaltReasons` validates each `→ halted` edge; `writeHandoffState` validates `live → handed_off`.
3. `SatelliteNetworkOrchestratorWrapper.recordPhaseCompletion(networkId, siteId, phase, entry, nowIso?)` appends a `completed` phase-log entry, calls `writeSiteState` when `siteId` is set and `PHASE_COMPLETION_SITE_STATE[phase]` exists (`per-site-build→built`, `per-site-audit→audited`, `per-site-domain-purchase→domain_ready`), then `recordLedgerTransition`.
4. `force-reset.ts` refusal uses `canForceResetSiteState(site.current_state)` instead of the `live`/`handed_off` literals; the `handed_off === true` flag check stays. Note: `tearing_down`/`archived`/`aborted` become refused (no `→ building` edge) — deliberate per plan D3.
5. `runbook.md` State Machine section cites `lib/site-state.ts` as the site-state authority and notes `domain_ready` precedes `deploying`.

## 3. Read-first

- `issues/open/satellite-ledger-contract/state-authority/plan.md` (registered checkout `/home/ivan/Work/infra/tamdoma/framework`) — D1 edge list is authoritative.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `$defs.site_state` enum.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — writer conventions (`readJson`/`writeJson`/`stableJsonForHash`, `HALT:` errors).
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — class + `appendPhaseLog` usage.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` :77.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`, `force-reset.test.ts`, `harness/temp-project-root.ts` — fixture patterns (`createTempProjectRoot`, `networkLedgerPath`, `writeJson` via `stableJsonForHash`).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `validatePhaseWalk` :481-510.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

```ts
// lib/site-state.ts (new)
export type SiteState = "planned" | "building" | "built" | "audited" | "awaiting_approval"
  | "approved" | "domain_ready" | "deploying" | "live" | "handed_off"
  | "halted" | "tearing_down" | "archived" | "aborted";
export const SITE_STATE_TRANSITIONS: Record<SiteState, readonly SiteState[]>;
export const canTransitionSiteState: (from: string, to: string) => boolean;
export const canForceResetSiteState: (state: string) => boolean; // canTransitionSiteState(state, "building")
```

Edges (plan D1): `planned→[building,built,audited,domain_ready,halted]`; `building→[built,halted]`; `built→[audited,building,halted]`; `audited→[awaiting_approval,domain_ready,building,halted]`; `awaiting_approval→[approved,building,halted]`; `approved→[domain_ready,building,halted]`; `domain_ready→[deploying,building,halted]`; `deploying→[live,domain_ready,building,halted]`; `live→[handed_off,tearing_down,halted]`; `handed_off→[tearing_down,halted]`; `halted→[building,built,audited,domain_ready]`; `tearing_down→[archived,aborted,halted]`; `archived→[]`; `aborted→[]`.

```ts
// satellite-ledger.ts
export async function writeSiteState(networkId: string, siteId: string, state: SiteState, nowIso = new Date().toISOString()): Promise<void>

// orchestrator-wrapper.ts
const PHASE_COMPLETION_SITE_STATE: Record<string, SiteState> = {
  "per-site-build": "built", "per-site-audit": "audited", "per-site-domain-purchase": "domain_ready",
};
// method on SatelliteNetworkOrchestratorWrapper:
async recordPhaseCompletion(networkId: string, siteId: string | null, phase: string,
  entry: { inputHash: string; outputHash: string; deliverables: string[] },
  nowIso = new Date().toISOString()): Promise<void>
```

Files: `lib/site-state.ts` (new), `scripts/satellite-ledger.ts`, `scripts/orchestrator-wrapper.ts`, `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`, `.claude/hooks/tests/site-state.test.ts` (new), `.claude/hooks/tests/orchestrator-wrapper.test.ts`, `.claude/hooks/tests/force-reset.test.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/workspaces/seo/satellite-network/runbook.md`.

## 5. Do-not

- No `live → built` edge and no republish `event_type` (sibling leaf republish-route).
- No force-reset phase-allowlist changes (republish-route owns reconciliation).
- No `siteArtifactRoot` derivation or CLI-arg removal in the wrapper (consumer-path-and-docs).
- Do not touch `dev-cf-pages-deploy` files — brief-2 owns them.
- Do not write under `issues/` in the worktree.
- The `building` state is never written by the wrapper (completion-only recording); do not add a start marker.
- Mismatch → return evidence to B, do not re-scope. Restating: exclusions exist because sibling leaves own those surfaces and the plan fixes scope; the only exception is a revised brief from B.

## 6. Ordered steps

1. Write `.claude/hooks/tests/site-state.test.ts` first (red): enum↔table parity, `canTransitionSiteState` spot checks (`domain_ready→deploying` true, `built→deploying` false, `live→built` false), `writeSiteState` valid/invalid/self-write/unknown-site using `createTempProjectRoot` + `networkLedgerPath`.
2. `lib/site-state.ts` — table + helpers (green).
3. `satellite-ledger.ts` — `writeSiteState`; validate `writeHaltReasons`/`writeHandoffState` through `canTransitionSiteState`.
4. `orchestrator-wrapper.ts` — `PHASE_COMPLETION_SITE_STATE` + `recordPhaseCompletion`.
5. `force-reset.ts` — refusal via `canForceResetSiteState`.
6. Extend `orchestrator-wrapper.test.ts` (recordPhaseCompletion: mapped phase advances state, unmapped phase does not, null siteId skips state write) and `force-reset.test.ts` (archived refusal).
7. `test-satellite-network-blueprint.ts` `validatePhaseWalk`: replace its per-site `appendPhaseLog` calls with `wrapper.recordPhaseCompletion` (keep network/foundation phases on `appendPhaseLog` with `site_id: null`), assert site-1 ends at `domain_ready`.
8. `runbook.md` — cite `lib/site-state.ts` for the site machine; `domain_ready` precedes `deploying`.

Advisory size: ~9 files, under 45 turns.

## 7. Commands

```bash
AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity && bun run contracts:verify
bun test .claude/hooks/tests/site-state.test.ts .claude/hooks/tests/orchestrator-wrapper.test.ts .claude/hooks/tests/force-reset.test.ts
bun run test:satellite-network-blueprint
```

## 8. Done-when, evidence and report

All criteria green under the commands above; `validatePhaseWalk` asserts `domain_ready`; runbook cites the table. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
