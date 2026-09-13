# Plan: republish-route

Debate off (`debate: "no"`); synthesized directly from brief + locked design (republish 1a, mech 6a M1). Dependency `state-authority` is merged — the shared table, `writeSiteState`, and the `domain_ready` deploy gate all exist live. No brief/design conflict found.

## Decisions

- **D1 — `live → built` edge in `SITE_STATE_TRANSITIONS`.** `lib/site-state.ts`: `live` gains `built` alongside `handed_off`, `tearing_down`, `halted`. No other edge changes. `canForceResetSiteState('live')` stays false — the edge targets `built`, not `building`, so force-reset still refuses live sites and republish is the only route back. `site-state.test.ts`: the `live -> built must be refused` assertion flips to allowed; the `live` force-reset refusal stays.
- **D2 — `event_type` passthrough in deploy `libraries/ledger.ts`.** `appendPhaseLog` (:44-75) gains optional `event_type?: string` on the entry param and writes it into the appended record via conditional spread (`...(entry.event_type !== undefined ? { event_type: entry.event_type } : {})`), keeping stored entries clean. The satellite-ledger `appendPhaseLog` already accepts the field; this fixes the brief's "ledger.ts drops the field" defect and keeps both writers schema-identical.
- **D3 — Schema enum gains `"republish"`.** `ledger.schema.json` `$defs.phase_log_item.properties.event_type.enum` becomes `["force_reset", "status_refresh", "teardown_transition", "handoff_marked", "republish"]`.
- **D4 — New skill `admin-satellite-republish` with `scripts/republish.ts`.** Script exports `republishSite(networkId, siteId, nowIso = new Date().toISOString())`: read ledger via `readNetworkLedger`; unknown site throws `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]` (satellite-ledger convention); `current_state !== 'live'` throws `HALT: SATELLITE_REPUBLISH_REFUSED: [<state> -> built] network_id=<id> site_id=<id>` — the explicit live check is required because `writeSiteState` no-ops on self-write, which would silently accept a `built` site; then `writeSiteState(networkId, siteId, 'built', nowIso)`; then `appendPhaseLog` with `{ phase: 'republish', site_id, started_at: nowIso, completed_at: nowIso, status: 'completed', input_hash: 'republish', output_hash: '', deliverables: [], error: null, event_type: 'republish' }`. CLI: `bun republish.ts <network-id> <site-id> --confirm`; missing args throw `MISSING_INPUT: <name>`; missing `--confirm` throws `MISSING_CONFIRM` (decommission convention). SKILL.md modeled on `admin-satellite-resume`: alias `satellite-republish` only (no deprecated `pbn-*` aliases — nothing to migrate), `intent_id: republish`, `tools: Read, Write, Bash`, `user-invocable: true`, `context: fork`, `workspace: admin`. Process: require `--confirm`, run the script, regenerate STATUS.html through the satellite-network wrapper. Must Not: republish non-live sites, edit the ledger by hand.
- **D5 — force-reset allowlist reconciliation.** Remove `per-site-domain-purchase` and `per-site-deploy` from `allowedForceResetPhases`. Mechanism: force-reset archives `08-audit/` — the deploy-readiness evidence the deploy lane depends on — so a reset targeted at either post-audit phase leaves the site unable to complete that phase (deploy preflight requires `domain_ready`; purchase post-validation confirms `domain_ready` advancement). Recovery for `domain_ready`/`deploying` sites remains via `per-site-audit` or earlier targets, so no recovery path is lost. Guards unchanged: `canForceResetSiteState` plus the `handed_off === true` flag check. `force-reset.test.ts` gains a `SATELLITE_FORCE_RESET_PHASE_UNKNOWN` case for `per-site-deploy`.
- **D6 — Teardown deployer wiring.** `teardown-core.ts`: add `const defaultDeployerEntryPoint = path.join(repoRoot, ".claude", "skills", "dev-cf-pages-deploy", "scripts", "run-per-site.ts")` beside `defaultBrowserCoreEntryPoint` (:260); both `requiredEntryPoint("TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT")` call sites (:732, :874) become `path.resolve(process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT ?? defaultDeployerEntryPoint)` — the browser-core pattern (:708). Correction from implementation: `deploy-core.ts` is a library with no CLI dispatch (exits 0 silently); `run-per-site.ts` is the real entrypoint and halts `INVALID_HANDOFF` on the link-removal handoff, yielding the intended `CONNECTOR_FAILED` shape. The env var survives only as an optional fixture seam; the *required* placeholder is removed. Other connectors keep `requiredEntryPoint` — their peer leaves are still pending. `subroutines/connectors/deploy-link-removed.md`: the `deployer_entrypoint` row names the resolved `run-per-site.ts` default. `run-fixtures.ts`: replace the "missing stage 1 deployer override" case with a default-entrypoint proof — delete the env var, run stage_1, expect `CONNECTOR_FAILED` whose context `entrypoint` ends with `dev-cf-pages-deploy/scripts/run-per-site.ts`, and assert the ledger reached `stage_1_running` (failure now happens at invocation, not preflight).
- **D7 — Docs.** `runbook.md`: Commands table gains `| /satellite-republish | republish | Site live, --confirm | current_state: built, republish phase-log event |`; the Resume And Force Reset section gains one line — live sites return to `built` through `/satellite-republish`, not force-reset. `admin-satellite-help/SKILL.md` command list gains `/satellite-republish`. `docs/reference-index.md` skill count 70 → 71 (leaving it stale repeats the sibling-doc-claim lesson). `context-loading-coverage.md` regenerates via `bun run hooks:verify-libraries` — the scanner rewrites the file and the new skill lands as a `no_libraries` row.
- **D8 — Tests.** New `.claude/hooks/tests/republish.test.ts` (picked up by `hooks:selftest`), using `createTempProjectRoot` and a schema-complete fixture ledger shaped like `site-fixture.ts`'s (required because `updateLedgerAtomic` validates the whole ledger):
  1. `republishSite` on `live` → `current_state: built`, phase_log entry with `phase: 'republish'`, `event_type: 'republish'`; the written ledger validates against `ledger.schema.json` via ajv.
  2. Non-live states (`built`, `halted`, `handed_off`, `archived`) → `SATELLITE_REPUBLISH_REFUSED`, ledger unchanged.
  3. Unknown site → `SATELLITE_SITE_NOT_FOUND`.
  4. CLI without `--confirm` exits nonzero with `MISSING_CONFIRM` (spawn pattern from `force-reset.test.ts`).
  5. Round-trip: `live` → republish → `built` → `writeSiteState` chain `audited → awaiting_approval → approved → domain_ready` → deploy-side `updateLedgerAtomic(ledgerPath, transitionSite(…, 'deploying'))` → `transitionSite(…, 'live')` → final state `live`. Inside the same case, call deploy's `appendPhaseLog` with `event_type: 'republish'` and assert it persists after `updateLedgerAtomic` — covers the D2 passthrough.
  Edits: `site-state.test.ts` (D1 flip), `force-reset.test.ts` (D5 case), `run-fixtures.ts` (D6).
- **D9 — Exclusions held.** No `deploy_mode: update` (foreclosed by the locked design). No ledger hand-edit route. No `link-removal-only`/`restore-link` implementation in `deploy-core.ts` (not in owned scope — see Open limitation). No `pbn-*` aliases. No changes to other teardown connectors' env requirements. No `handed_off` flag clearing — unreachable: the flag is only set with `handed_off` state, which fails the live check first.

## Read-first

- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` — transition table, `canForceResetSiteState`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState`, `appendPhaseLog`, `PhaseLogEntry`, `HALT:` error conventions.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `phase_log_item` (`event_type` enum :473-481), `site_ledger` required fields, root required fields.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` — allowlist :6-18, guard :77, CLI pattern.
- `.claude/skills/admin-satellite-resume/SKILL.md` — sibling skill shape to mirror.
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` — `requiredEntryPoint` :338, deployer call sites :732/:874, `defaultBrowserCoreEntryPoint` :260, `repoRoot` :257.
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — env setup :137, missing-override case :226-246.
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md` — `deployer_entrypoint` doc row.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` — `appendPhaseLog` :44-75, `updateLedgerAtomic`, `transitionSite`.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — schema-complete ledger shape for tests.
- `.claude/hooks/tests/{site-state,force-reset}.test.ts`, `.claude/hooks/tests/harness/temp-project-root.ts` — test harness patterns.
- `.claude/workspaces/seo/satellite-network/runbook.md` — commands table :55-65, force-reset section :96-100.
- `.claude/skills/admin-satellite-help/SKILL.md` — command list.
- `docs/reference-index.md` :5 — skill count.
- `.claude/hooks/tests/scan-context-loading.ts` — coverage file regeneration.

## Interfaces

```ts
// lib/site-state.ts — one edge added
live: ['handed_off', 'tearing_down', 'built', 'halted']

// admin-satellite-republish/scripts/republish.ts (new)
export async function republishSite(
  networkId: string, siteId: string, nowIso?: string
): Promise<void>;
// CLI: bun republish.ts <network-id> <site-id> --confirm
// Errors: MISSING_INPUT: <name> | MISSING_CONFIRM |
//   HALT: SATELLITE_SITE_NOT_FOUND: [siteId] |
//   HALT: SATELLITE_REPUBLISH_REFUSED: [<state> -> built] network_id=<id> site_id=<id>

// dev-cf-pages-deploy/scripts/libraries/ledger.ts — entry param gains:
event_type?: string;

// teardown-core.ts
const defaultDeployerEntryPoint = path.join(repoRoot, ".claude", "skills", "dev-cf-pages-deploy", "scripts", "run-per-site.ts");
// both deployer call sites:
path.resolve(process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT ?? defaultDeployerEntryPoint)
```

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `lib/site-state.ts` | `live` gains `built` edge (D1) | 1 |
| 2 | `schemas/ledger.schema.json` | `event_type` enum += `republish` (D3) | 1 |
| 3 | `dev-cf-pages-deploy/scripts/libraries/ledger.ts` | `event_type` passthrough (D2) | 1 |
| 4 | `admin-satellite-republish/SKILL.md`, `scripts/republish.ts` (new) | Skill + script per D4 | 1, 2 |
| 5 | `admin-satellite-resume/scripts/force-reset.ts` | Drop `per-site-domain-purchase`, `per-site-deploy` (D5) | 3 |
| 6 | `admin-satellite-network-decommission/scripts/teardown-core.ts` | Default deployer entrypoint, optional env seam (D6) | 4 |
| 7 | `admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md` | Entrypoint doc row (D6) | 4 |
| 8 | `runbook.md`, `admin-satellite-help/SKILL.md`, `docs/reference-index.md` | Command listed, count fixed (D7) | 2 |
| 9 | `.claude/hooks/tests/republish.test.ts` (new); edits to `site-state.test.ts`, `force-reset.test.ts`, `run-fixtures.ts` | D8 | 5 |
| 10 | `.claude/hooks/tests/context-loading-coverage.md` | Regenerate via `bun run hooks:verify-libraries` (D7) | 2 |

## Verification

- `bun test ./.claude/hooks/tests/republish.test.ts ./.claude/hooks/tests/site-state.test.ts ./.claude/hooks/tests/force-reset.test.ts` — `./` prefix required (lesson: bare paths are name filters).
- `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — teardown suite incl. the new default-entrypoint proof.
- `bun run hooks:verify-libraries` — regenerates `context-loading-coverage.md` with the new skill row.
- `bun run hooks:typecheck`
- `bun run hooks:parity && bun run contracts:verify` — the configured `test` check.
- End-to-end artifact: the republish CLI test spawns the real script against a fixture ledger; the ledger's `republish` phase-log entry is the artifact.

## Open limitation

`deploy-core.ts` does not implement the `link-removal-only`/`restore-link` handoff modes — `parseHandoff` requires `deploy_mode: satellite|pitch`. After this leaf, teardown stage-1 and abort-restore invoke the real entrypoint (`run-per-site.ts`), which halts `INVALID_HANDOFF` until the deploy skill grows those modes. The fixture proves invocation shape through the env-override mock seam. The brief requires wiring plus fixture proof only; the missing peer mode is flagged for review, not silently absorbed into scope.
