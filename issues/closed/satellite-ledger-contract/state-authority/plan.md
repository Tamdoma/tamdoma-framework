# Plan: state-authority

Debate off (`debate: "no"`); synthesized directly from brief + locked design (M1, flag 6a). No brief/design conflict found.

## Decisions

- **D1 — One table module at `.claude/workspaces/seo/satellite-network/lib/site-state.ts`.** Exports `SiteState` (union of the 14 `$defs.site_state` enum values), `SITE_STATE_TRANSITIONS: Record<SiteState, readonly SiteState[]>`, `canTransitionSiteState(from: string, to: string): boolean`, and `canForceResetSiteState(state: string): boolean` (= `canTransitionSiteState(state, "building")`). Edges:
  - `planned → building, built, audited, domain_ready` — catch-up edges for live ledgers whose phases completed while no writer existed (the bug being fixed); without them a rerun on a legacy `planned` site halts.
  - `building → built`, `built → audited`.
  - `audited → awaiting_approval, domain_ready` — network approval mode leaves sites `audited` (approve script writes network state only; blueprint fixture asserts sites stay `audited` through the gate), so the domain phase must accept `audited`.
  - `awaiting_approval → approved`, `approved → domain_ready` — declared site-mode approval path; no current writer emits these states.
  - `domain_ready → deploying`, `deploying → live`, `deploying → domain_ready` — failure rollback lands on the state preflight accepts, replacing today's `deploying → built`.
  - `deploying → building` — force-reset/rework re-entry, preserves today's allow-all-but-delivered reset behavior.
  - `live → handed_off, tearing_down`; `handed_off → tearing_down`; `tearing_down → archived, aborted`; `archived → []`, `aborted → []`.
  - Every state except `archived`/`aborted` also lists `halted` (operator `reject_or_halt` intent).
  - `live → built` is NOT added: sibling leaf `republish-route` owns that edge.
- **D2 — `writeSiteState(networkId, siteId, state: SiteState, nowIso = new Date().toISOString())` in `satellite-ledger.ts`.** Reads the ledger via `networkLedgerPath`, throws `HALT: SATELLITE_ILLEGAL_SITE_TRANSITION: [from -> to] network_id=<id> site_id=<id>` on a non-edge (matching the file's `HALT:` error convention), no-ops on self-write (re-attestation after rerun is not a transition), otherwise sets `current_state`, `last_updated_at`, and root `updated_at`. Unknown site throws `HALT: SATELLITE_SITE_NOT_FOUND` (same code the wrapper already uses).
- **D3 — Existing site-state writers route through the table.** `writeHaltReasons` validates each `→ halted` edge; `writeHandoffState` validates `live → handed_off` (currently unvalidated — a non-live site could be marked handed off). `force-reset.ts` replaces its private `live`/`handed_off` literal check with `canForceResetSiteState(site.current_state)`; the `handed_off === true` flag check stays. Behavior note for review: `tearing_down`/`archived`/`aborted` become refused (they have no `→ building` edge); today only `live`/`handed_off` are refused. Force-reset still writes no site state — it archives evidence and logs the event only.
- **D4 — Wrapper records completion and advances mapped phases.** `SatelliteNetworkOrchestratorWrapper` gains `recordPhaseCompletion(networkId, siteId: string | null, phase, entry: { inputHash, outputHash, deliverables }, nowIso = new Date().toISOString())`: appends a `completed` phase-log entry, then when `siteId` is set and `PHASE_COMPLETION_SITE_STATE[phase]` exists calls `writeSiteState`, then `recordLedgerTransition`. Map (module const in orchestrator-wrapper.ts): `{ "per-site-build": "built", "per-site-audit": "audited", "per-site-domain-purchase": "domain_ready" }`. `per-site-deploy` is unmapped — the deploy skill writes `deploying`/`live` itself through `transitionSite`. `building` is never written by the wrapper (see Open limitation).
- **D5 — Deploy consumes the table and the real pre-deploy state.** `ledger.ts` deletes the private 3-edge `Set`; `assertTransition` delegates to `canTransitionSiteState`; `transitionSite`'s `to` widens to `SiteState`. `preflight/index.ts` requires `site.current_state === "domain_ready"`, else `halt("LEDGER_STATE_CONTRACT_VIOLATION", ..., { expected_state: "domain_ready", actual_state: site.current_state })`. `post-deploy/index.ts` `recordDeployFailure` rollback target becomes `domain_ready`. `halt-codes.ts`: remove `LEDGER_STATE_NOT_BUILT`, add `LEDGER_STATE_CONTRACT_VIOLATION`; regenerate `data/deploy-error.schema.json` via `bun run skills:generate-schemas`; swap the code in `kit/quickref.md`. `existingSkippedDeployLog` (deploying + LIVENESS_SKIPPED path) unchanged.
- **D6 — Deploy fixtures rebuilt producer-side.** `site-fixture.ts` sets `process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, ".spec")` per fixture, writes the ledger at `networkLedgerPath(networkId)` (per-fixture spec root, no cross-test collision), points `ledger_path` at it, and advances the site by calling the real `writeSiteState` through `planned → built → audited → domain_ready` (stopping at `options.state` when given, e.g. `deploying`). `network_id` stays `test-network-2026-q2` — worker-name assertions depend on it. `specBaseDir()` reads the env per call and `networkLedgerPath` never touches cached `repoRoot()`, so this is safe; `CLAUDE_PROJECT_DIR` is not touched.
- **D7 — Tests.** New `.claude/hooks/tests/site-state.test.ts` (picked up by `hooks:selftest`): every schema `site_state` enum value is a table key and vice versa; `canTransitionSiteState` spot checks incl. `domain_ready → deploying` allowed and `built → deploying` refused; `writeSiteState` valid/invalid/self-write against a temp-spec-root ledger. `orchestrator-wrapper.test.ts` gains `recordPhaseCompletion` coverage for the three mapped phases plus an unmapped phase. `deploy-core.test.ts`: three `LEDGER_STATE_NOT_BUILT` expectations → `LEDGER_STATE_CONTRACT_VIOLATION`; two `current_state === "built"` expectations (dry-run :62, pitch :141) → `domain_ready`; `assertTransition("built","live")` still throws, unchanged; the concurrent-update test needs no edit (fixture now starts `domain_ready`, `domain_ready → deploying` is legal). `test-satellite-network-blueprint.ts` `validatePhaseWalk` switches its per-site `appendPhaseLog` calls to `wrapper.recordPhaseCompletion` and asserts site-1 ends the walk at `domain_ready`. `force-reset.test.ts` gains one `archived`-refusal case covering the new predicate.
- **D8 — Runbook cites the table.** `runbook.md` State Machine section: keep the network machine, replace the site line with a citation of `lib/site-state.ts` as the site-state authority and note `domain_ready` precedes `deploying`. No other doc edits.
- **D9 — Exclusions held.** No `live → built` edge, no republish event_type, no force-reset allowlist reconciliation (republish-route). No `siteArtifactRoot` derivation in the wrapper, no `artifact_root` consumer fixes, no audit dist-path change (consumer-path-and-docs). No treeHash/headers/liveness changes (satellite-deploy-gates). `post-purchase.md`'s "confirm ledger advancement to `domain_ready`" stays as written — the wrapper's post-phase write is what it confirms.

## Read-first

- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `$defs.site_state` enum (:143-160), `site_ledger` required fields.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkLedgerPath`, `siteArtifactRoot`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — writer conventions, `SiteLedger`/`NetworkLedger` types.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `SatelliteNetworkOrchestratorWrapper`, `appendPhaseLog` usage.
- `.claude/workspaces/seo/satellite-network/README.md` :90-107 — declared site-state producers.
- `.claude/workspaces/seo/satellite-network/runbook.md` :18-26 — state machine text being corrected.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` — private allow-set :16, `transitionSite`, `updateLedgerAtomic`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` :119 — `built` check; `post-deploy/index.ts` `recordDeployFailure` rollback.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `kit/quickref.md` — halt-code surfaces.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` and `test/deploy-core.test.ts` — fixture + expectations.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` :77 — refusal check.
- `.claude/hooks/tests/{orchestrator-wrapper,force-reset}.test.ts`, `.claude/hooks/tests/harness/temp-project-root.ts` — test harness patterns.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `validatePhaseWalk` :481-510.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` `specBaseDir` — `TAMDOMA_TEST_SPEC_ROOT` mechanics.

## Interfaces

```ts
// lib/site-state.ts
export type SiteState = "planned" | "building" | "built" | "audited" | "awaiting_approval"
  | "approved" | "domain_ready" | "deploying" | "live" | "handed_off"
  | "halted" | "tearing_down" | "archived" | "aborted";
export const SITE_STATE_TRANSITIONS: Record<SiteState, readonly SiteState[]>;
export const canTransitionSiteState: (from: string, to: string) => boolean;
export const canForceResetSiteState: (state: string) => boolean;

// scripts/satellite-ledger.ts
export async function writeSiteState(
  networkId: string, siteId: string, state: SiteState, nowIso?: string
): Promise<void>;

// scripts/orchestrator-wrapper.ts
const PHASE_COMPLETION_SITE_STATE: Record<string, SiteState>; // build→built, audit→audited, domain→domain_ready
// on SatelliteNetworkOrchestratorWrapper:
recordPhaseCompletion(
  networkId: string, siteId: string | null, phase: string,
  entry: { inputHash: string; outputHash: string; deliverables: string[] },
  nowIso?: string
): Promise<void>;

// dev-cf-pages-deploy/scripts/libraries/ledger.ts
export const transitionSite: (ledger: Ledger, siteId: string, to: SiteState, now: string) => Ledger;
// halt-codes.ts: - "LEDGER_STATE_NOT_BUILT" + "LEDGER_STATE_CONTRACT_VIOLATION"
```

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `lib/site-state.ts` (new) | Table, `SiteState`, `canTransitionSiteState`, `canForceResetSiteState` per D1 | 1 |
| 2 | `scripts/satellite-ledger.ts` | `writeSiteState`; `writeHaltReasons`/`writeHandoffState` validate via table | 1, 2 |
| 3 | `scripts/orchestrator-wrapper.ts` | `PHASE_COMPLETION_SITE_STATE` + `recordPhaseCompletion` | 2 |
| 4 | `admin-satellite-resume/scripts/force-reset.ts` | Refusal via `canForceResetSiteState` | 1 |
| 5 | `dev-cf-pages-deploy/scripts/libraries/ledger.ts` | Delete private Set; `assertTransition`→`canTransitionSiteState`; `to: SiteState` | 1 |
| 6 | `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` | −`LEDGER_STATE_NOT_BUILT` +`LEDGER_STATE_CONTRACT_VIOLATION` | 3 |
| 7 | `subroutines/validation/preflight/index.ts` | Require `domain_ready`, new halt code w/ expected+actual | 3 |
| 8 | `subroutines/validation/post-deploy/index.ts` | Rollback target `domain_ready` | 3 |
| 9 | `data/deploy-error.schema.json` | Regenerate via `bun run skills:generate-schemas` | 3 |
| 10 | `kit/quickref.md` | Swap halt code | 3 |
| 11 | `test/_helpers/site-fixture.ts` | Producer-side ledger via `writeSiteState` + per-fixture spec root | 4 |
| 12 | `test/deploy-core.test.ts` | Code + state expectation updates per D7 | 3, 4 |
| 13 | `.claude/hooks/tests/site-state.test.ts` (new) | Enum↔table coverage, writer + transition tests | 1, 2 |
| 14 | `.claude/hooks/tests/orchestrator-wrapper.test.ts` | `recordPhaseCompletion` cases | 2 |
| 15 | `.claude/hooks/tests/force-reset.test.ts` | `archived` refusal case | 1 |
| 16 | `.claude/workflow/scripts/test-satellite-network-blueprint.ts` | `validatePhaseWalk` via `recordPhaseCompletion`, end-state assertion | 2 |
| 17 | `runbook.md` | Site machine cites `lib/site-state.ts` | 3 |

## Acceptance criteria

1. `site-state.ts` exports the table covering every `site_state` enum value; `ledger.ts`, `force-reset.ts`, `satellite-ledger.ts` import it and hold no private copy; a schema test asserts enum↔table parity.
2. `writeSiteState` validates against the table; `recordPhaseCompletion` advances `built`/`audited`/`domain_ready` after the three named phases.
3. Preflight accepts exactly `domain_ready` and halts `LEDGER_STATE_CONTRACT_VIOLATION` naming expected and actual; `LEDGER_STATE_NOT_BUILT` appears nowhere; runbook cites the table.
4. A fixture site advanced through build/audit/domain by the real writer deploys; a `planned` site halts with the contract code.
5. `bun run hooks:verify`, `bun run test:satellite-network-blueprint`, and `bun test .claude/skills/dev-cf-pages-deploy/test/` pass.

## Verification

- `bun test .claude/skills/dev-cf-pages-deploy/test/` — all green, incl. new contract-code and producer-side fixture paths.
- `bun run test:satellite-network-blueprint` — phase walk ends site-1 at `domain_ready`.
- `bun run hooks:verify` — typecheck, selftest (new site-state suite), parity.
- `bun run test:migrate-deploy-workers:typecheck` — covers deploy-core/preflight/post-deploy.
- `bun run skills:generate-schemas` then `git diff data/deploy-error.schema.json` — enum diff is exactly the code swap.
- `grep -rn LEDGER_STATE_NOT_BUILT .` — zero hits.

## Open limitation

Sites in pre-fix ledgers stuck at `planned` with all phases already `completed` get no automatic backfill: catch-up edges only fire when a phase actually reruns, and no ledger migration is in scope. Relatedly, `building`, `awaiting_approval`, and `approved` are declared site states with no current writer — `building` has no per-site start marker in the wrapper (only completion is recorded), and the two approval states exist for `approval_mode: "site"`, which the gate scripts do not yet emit.
