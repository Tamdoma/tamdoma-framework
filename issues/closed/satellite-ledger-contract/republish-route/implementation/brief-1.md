# Sub-brief 1: republish edge, schema, ledger passthrough, republish skill + tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/republish-route` — edit only here.

## 1. Goal

Implement plan.md D1–D4 and D8's new test file: the `live → built` table edge, the `republish` schema enum value, deploy-ledger `event_type` passthrough, the `admin-satellite-republish` skill with `scripts/republish.ts`, and `.claude/hooks/tests/republish.test.ts` plus the `site-state.test.ts` flip.

## 2. Acceptance criteria

1. `SITE_STATE_TRANSITIONS.live` in `.claude/workspaces/seo/satellite-network/lib/site-state.ts` includes `'built'` (order: `['handed_off', 'tearing_down', 'built', 'halted']`). `canForceResetSiteState('live')` remains false — verify by reading the function, no edit needed.
2. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `$defs.phase_log_item.properties.event_type.enum` gains `"republish"` (append after `"handoff_marked"`).
3. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` `appendPhaseLog` (:44-75): entry param gains `event_type?: string`; the appended record includes it via `...(entry.event_type !== undefined ? { event_type: entry.event_type } : {})` placed after `error`.
4. New `.claude/skills/admin-satellite-republish/SKILL.md` modeled on `admin-satellite-resume/SKILL.md`: name `admin-satellite-republish`, aliases `[satellite-republish]` only, `intent_id: republish`, `tools: Read, Write, Bash`, `allowed-tools: [Read, Write, Bash]`, `user-invocable: true`, `context: fork`, `workspace: admin`, `output-type: log`, `version: "1.0.0"`, `_schema_version: "3.0.1"`, `model: claude-opus-4-8`, `effort: medium`. Keep the two `!` boilerplate lines verbatim with the skill name swapped. Body: Input `network_id`, `site_id`, required `--confirm`; Process: require `--confirm`, run `scripts/republish.ts`, regenerate STATUS.html through the satellite-network wrapper; Must Not: republish non-live sites, edit the ledger by hand.
5. New `.claude/skills/admin-satellite-republish/scripts/republish.ts`:
   - imports `appendPhaseLog, readNetworkLedger, writeSiteState` from `../../../workspaces/seo/satellite-network/scripts/satellite-ledger` (same relative depth as force-reset.ts).
   - `export async function republishSite(networkId: string, siteId: string, nowIso = new Date().toISOString()): Promise<void>`: find site in `ledger.sites`; missing → `throw new Error(\`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]\`)`; `site.current_state !== 'live'` → `throw new Error(\`HALT: SATELLITE_REPUBLISH_REFUSED: [${site.current_state} -> built] network_id=${networkId} site_id=${siteId}\`)`; then `await writeSiteState(networkId, siteId, 'built', nowIso)`; then `await appendPhaseLog(networkId, { phase: 'republish', site_id: siteId, started_at: nowIso, completed_at: nowIso, status: 'completed', input_hash: 'republish', output_hash: '', deliverables: [], error: null, event_type: 'republish' })`.
   - CLI block (`require.main === module`, same shape as force-reset.ts): `const [, , networkId, siteId, confirm] = process.argv;` missing `networkId`/`siteId` → `MISSING_INPUT: network_id` / `MISSING_INPUT: site_id`; `confirm !== '--confirm'` → `throw new Error('MISSING_CONFIRM: --confirm')`; on success `process.stdout.write(\`republished ${siteId} -> built\n\`)`.
6. New `.claude/hooks/tests/republish.test.ts` (bun:test, `createTempProjectRoot`, `networkControlRoot`/`networkLedgerPath` from network-paths, `stableJsonForHash` for writes — copy the fixture mechanics from `force-reset.test.ts`):
   - Fixture ledger must be schema-complete (root `_schema_version: "0.3.0"`, `config_hash`, `created_at`, `updated_at`, `drip_history: []`, `teardown: null`, `indexing: []`, `operator_intents: []`; site rows with `site_type`, `artifact_root`, `domain`, `drip_state`, `drip_last_run_ts`, `last_updated_at`) — copy the shape from `dev-cf-pages-deploy/test/_helpers/site-fixture.ts` :101-140, because `updateLedgerAtomic` validates the whole ledger.
   - Test A: `republishSite` on a `live` site → `current_state === 'built'`; last phase_log entry has `phase === 'republish'` and `event_type === 'republish'`; the written ledger validates against `ledger.schema.json` via `Ajv2020` + `ajv-formats` (same imports as `satellite-ledger.ts`).
   - Test B: `republishSite` on `built`, `halted`, `handed_off`, `archived` sites each throws `SATELLITE_REPUBLISH_REFUSED` and leaves `current_state` and `phase_log` unchanged.
   - Test C: unknown site throws `SATELLITE_SITE_NOT_FOUND`.
   - Test D: CLI spawn without `--confirm` exits nonzero and stderr contains `MISSING_CONFIRM` (spawn pattern from `force-reset.test.ts` `runForceResetCli`).
   - Test E (round-trip + passthrough): `live` site → `republishSite` → `built`; then `writeSiteState` chain `audited → awaiting_approval → approved → domain_ready`; then deploy-side `updateLedgerAtomic(ledgerPath, (l) => transitionSite(l, siteId, 'deploying', now))` then `transitionSite(l, siteId, 'live', now)` (imports from `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger`); assert final `current_state === 'live'`. In the same test call deploy's `appendPhaseLog` inside `updateLedgerAtomic` with `event_type: 'republish'` and assert the stored entry keeps it — covers criterion 3's passthrough.
7. `.claude/hooks/tests/site-state.test.ts`: the `live -> built must be refused` assertion becomes allowed (`expect(canTransitionSiteState('live', 'built'), 'live -> built must be allowed').toBe(true)`); the `canForceResetSiteState('live')` refusal stays.

## 3. Read-first

- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` — CLI + import pattern.
- `.claude/skills/admin-satellite-resume/SKILL.md` — frontmatter + boilerplate to copy.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState`, `appendPhaseLog`, `PhaseLogEntry`, HALT conventions.
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` — the table.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` — `appendPhaseLog`, `transitionSite`, `updateLedgerAtomic`.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` :101-140 — schema-complete ledger shape.
- `.claude/hooks/tests/force-reset.test.ts` + `harness/temp-project-root.ts` — fixture + spawn patterns.
- `.claude/hooks/tests/site-state.test.ts` — the assertion to flip.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Files: `lib/site-state.ts` (one edge), `schemas/ledger.schema.json` (one enum value), `dev-cf-pages-deploy/scripts/libraries/ledger.ts` (param + spread), `admin-satellite-republish/SKILL.md` + `scripts/republish.ts` (new), `.claude/hooks/tests/republish.test.ts` (new), `.claude/hooks/tests/site-state.test.ts` (one assertion).

Interfaces (already live): `writeSiteState(networkId, siteId, state: SiteState, nowIso?)`, `appendPhaseLog(networkId, entry: PhaseLogEntry)` where `PhaseLogEntry.event_type?: string`, `canTransitionSiteState(from, to)`, `updateLedgerAtomic(ledgerPath, mutate)`, `transitionSite(ledger, siteId, to: SiteState, now)`.

## 5. Do-not, reasons and exceptions

- Do not add `pbn-*` aliases — deprecated migration aliases; a new command has no legacy invocations.
- Do not implement `link-removal-only`/`restore-link` in `deploy-core.ts` — out of scope, recorded as the plan's open limitation.
- Do not clear `handed_off` — unreachable (flag only co-occurs with `handed_off` state, which the live check refuses first).
- Do not add locking to `republishSite` — satellite-ledger writers are unlocked read-modify-write by convention; force-reset's lock exists for its event-index archive naming, not state writes.
- Do not change `canForceResetSiteState` — `live → built` is not `live → building`; the refusal is already correct.
- Do not write anything under `issues/` in the worktree — issue artifacts live only in the registered checkout.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: the exclusions above exist to keep the diff minimal and inside owned scope; the only exception is a revised brief from B.

## 6. Ordered steps

1. Write `republish.test.ts` first (tests derive from criteria 6); run `bun test ./.claude/hooks/tests/republish.test.ts` — expect red (missing module/edge). Note: `bun test` needs the `./` prefix or it name-filters to zero tests.
2. `site-state.ts` edge + `site-state.test.ts` flip; `ledger.schema.json` enum; deploy `ledger.ts` passthrough.
3. `republish.ts` + `SKILL.md`.
4. `bun test ./.claude/hooks/tests/republish.test.ts ./.claude/hooks/tests/site-state.test.ts` — green.
5. `bun run hooks:typecheck` — clean for touched files.

Advisory size: ~7 files, under 30 turns.

## 7. Commands

`AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833` then `bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Criteria 1–7 verified; targeted tests red then green; commands in section 7 pass; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
