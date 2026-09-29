# Plan: plan-script (synthesis, debate off)

Direct synthesis from `brief.md` + `design.md`. No positions or rebuttals exist (`debate: no` in `state.yaml`).

## Brief vs design conflicts

None substantive. Design wins where cites drifted: several brief/design line numbers predate the
stacked base (notably `hashIndex` at generate-persona.ts:362-365, live :425-436; sitemap draw lines;
`adopt-existing-zone.md:40`). Implementation cites live locations by content. One claim verified
at origin: local_qa `mapping.json` cells name `top_entity: CollectionPage` while listing
`Organization` first in `entities`, confirming #50.3 as stated.

## Read-first

1. `issues/open/satellite-network-simplify/satellite-foundation/plan-script/{brief,design}.md`
2. `docs/reference-index.md`, `.claude/skills/AREA.md`
3. `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`hashIndex` :425-436, `assignPersonaCell`, `generatePersona`)
4. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`buildPages`, `resolveParentUrl`, `SLUG_POOL_TOO_SMALL`)
5. `.claude/skills/arch-differentiate-satellite-anatomy/data/{page-mix-tables,parent-child-rules}.json`
6. `.claude/skills/arch-discover-page-schema/{mapping.json,process.md,entity-intake.md,slots.md,schema.schema.json,kit/quickref.md}`
7. `.claude/skills/write-network-link-plan/{anchor-distribution.md,process.md,link-plan.schema.json,dilutors.schema.json}`
8. `.claude/workspaces/seo/satellite-network/lib/{network-paths,pool-paths,site-state}.ts`
9. `.claude/workspaces/seo/satellite-network/scripts/{satellite-ledger,orchestrator-wrapper}.ts`
10. `.claude/workspaces/seo/satellite-network/schemas/{ledger,satellite-network-config}.schema.json`
11. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/{ledger,atomic-write}.ts`
12. `.claude/skills/design-bootstrap-image-slots/scripts/{load-model,run-bootstrap}.mjs`, `libraries/build-image-model.mjs`
13. `.claude/skills/dev-cf-domain-purchase/{libraries/domain-purchase-core.ts,subroutines/phases/per-network.md,subroutines/prep/adopt-existing-zone.md,subroutines/validation/post-purchase.md}`
14. `.claude/skills/admin-satellite-network-decommission/subroutines/finalize/update-ledger.md`
15. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (schema + link steps to flip)
16. `learnings/LESSONS.md` — applicable: `./` prefix for `bun test <path>`; no `as unknown` on fixtures
    against contract types; grep every claim describing a changed surface; artifacts to the authoritative
    checkout's `issues/` tree; surgical checksum updates on drifted base.

## Decisions

- D1 Skill shape. New `.claude/skills/arch-plan-satellite-network/` with `SKILL.md` (fork context,
  routes `init` and `plan` as thin wrappers over `scripts/init.ts` and `scripts/network-plan.ts`) plus
  modules `schema-mapper.ts`, `link-allocator.ts`, `slot-planner.ts` and `test/`. Model/effort pins match
  the sibling arch producers (`claude-opus-5-5`, `low`); the cited effort-table file is absent from this
  checkout (gap, not invented content), so `skills:scan` + `contracts:verify` judge criterion 12.
- D2 Init semantics. `init.ts --config --control-root --artifact-root [--now] [--handoff-network-id]`
  reads and schema-validates the config through a new exported `assertValidSatelliteConfig` (typed halt
  naming `instancePath`), hashes `sha256(stableJsonForHash(parsed))`, then: ledger absent creates it via
  `createNetworkLedger` with `newLedgerHeader()`; ledger present with equal `config_hash` exits with zero
  writes; ledger present with different hash halts naming both hashes. Writes
  `00-network/persona-seeds.json` as `{seed: <configHash>, sites: [<site_id> in config order]}` (existing
  shape kept; no production reader exists outside tests). Per-site seed is `${seed}|${siteId}` via exported
  pure `siteSeed()`, so same-type same-city sites do not collide. Planned domains come from
  `effectiveSiteDomain` with status `planned`; deferred/empty on a 0.4.0 network halts
  `PLANNED_DOMAIN_UNBUILDABLE` naming the site. Guards `NO_UPDATE_TARGET` and `NETWORK_BINDING_MISMATCH`
  per design. One `network-init` ledger entry (`site_id: null`, `input_hash` = config hash).
- D3 Plan loop. `network-plan.ts` with the same path flags loops config-order sites through
  persona, sitemap, schema, link, slots. Each step writes temp files renamed into place; outputs keep
  today's site-root paths and schemas. A site halt appends one `failed` `network-plan` entry naming the
  site and exits non-zero; resume is a rerun. `input_hash`/`output_hash` exactly per design (pools hashed
  by bytes keyed on relative path; `now` is a stamping input, excluded from `input_hash`). All ledger
  timestamps and `generated_at` fields use the explicit `now` input (default: current time); the fixture
  passes frozen time. No other wall-clock, randomness, or pid/hostname may reach a written file.
- D4 #46 fix. `generate-sitemap.ts` draws whole `QuestionRecord`s (not mapped question strings) with
  unchanged draw order and counts. `question_detail` takes `slug`, `question_text`, and parent from its
  record: parent is the `topic_cluster` page whose `topic_slug` equals `slugify(record.group)` (the kind
  `parent-child-rules.json` assigns to `question_detail`). A record missing `slug`/`group` halts naming
  the record index; a group with no drawn cluster halts `QUESTION_GROUP_CLUSTER_MISSING` naming
  site and group. Non-local_qa output bytes are unchanged.
- D5 Schema mapper. `schema-mapper.ts` walks `mapping.json` cells, renders each page from its
  `template_id` with flat token substitution, and emits `payload[0]` as the cell's `top_entity` (#50.3).
  It enforces the process.md purity gate inline: positive top-entity match and negative refusal on
  `Review`/`Person` anywhere in any payload. `identityBindingHash` and its null-intake preimage are
  exactly the design block. Seeded draws import the house `hashIndex`, newly exported from
  `generate-persona.ts`; no second copy.
- D6 Link allocator. `link-allocator.ts` implements production-mode `anchor-distribution.md`:
  largest-remainder quotas over `planned_network_client_link_total`, per-page dilutor counts
  `sha256(slug|seed) mod range`, body/footer selection including the local_qa `qa_client_cta` rule,
  exactly one primary-client referral per page, `cross_links: []` (deferred; Leaf 17 post-populates).
  Citations come only from `00-network/citations.json` (the research-pools layout contract; path
  overridable by flag) validated inline as `{url: valid URI, title: non-empty}[]` — no import of the
  unlanded research-pools schema, so no execution wait. A short pool halts naming needed and available
  counts. No change to either link schema (`source: "fresh"` kept). `applyDilutorSwaps` is the design
  block verbatim.
- D7 Slot planner. `slot-planner.ts` moves slot derivation out of the image bootstrap: it reads persona,
  page schema, geography, and slot rules only, and writes `06-images/slot-plan.json` with no tokens file
  present. `load-model.mjs` is mechanically changed to read the slot plan instead of deriving slots;
  `run-bootstrap.mjs` keeps its CLI and still emits SVGs, manifest, helper prompt, and page folders from
  slot plan plus tokens. A test pins identical manifest bytes for identical inputs across the move.
- D8 Ledger core. `satellite-ledger.ts` gains `LedgerSchemaVersion`, `newLedgerHeader`,
  `createNetworkLedger` (schema-validate, atomic write, refuse overwrite), and `updateNetworkLedger`
  with the lock moved verbatim from deploy `ledger.ts` (mkdir `${path}.lock`, bounded retries); a mutate
  that changes `_schema_version` throws `LEDGER_VERSION_CHANGED`. All existing helpers in that file keep
  their mutations and halt codes but run inside the primitive. `ledger.schema.json` accepts `0.3.0`
  and `0.4.0`, adds the `update_cycles` field with an `if/then` that fails a 0.3.0 ledger carrying it,
  and `newLedgerHeader()` returns `0.4.0`. Legacy manual init keeps writing 0.3.0.
- D9 Writer migration. Direct ledger-path writers move to the primitive: `audit-io.ts`
  `appendPhaseLogEvent`, deploy `ledger.ts` (deleting `withLedgerLock` and `upgradeLedgerForWrite`),
  `teardown-core.ts` `updateLedger`, `run-drip-cadence.ts` ledger patch. Operator scripts that already
  call satellite-ledger helpers (`resolve-gate`, republish, force-reset, orchestrator-wrapper) need no
  edits and inherit the lock. A version-preservation test covers 0.3.0 and 0.4.0 deploy-style writes.
- D10 Ledger CLI and instructions. `satellite-ledger-cli.ts` beside `satellite-ledger.ts` with the
  design's seven commands, each calling the named helper. Every instruction that mutates a ledger is
  rewritten to call it (checklist below). Two static tests: no script source outside
  `satellite-ledger.ts` writes a `ledger.json` path; no SKILL.md or subroutine instructs Write/Edit to a
  ledger path.
- D11 Effective domain. `effectiveSiteDomain(config, siteId)` lives in `domain-purchase-core.ts` as the
  pure merge of site `domain` with the matching `per_site_overrides[].overrides.domain`. Init uses it;
  purchase `per-network.md:36` and `adopt-existing-zone.md:33` cite it instead of restating the merge.
  Purchase behavior stays blueprint-route's.
- D12 Update cycle and snapshot. `lib/update-cycle.ts` and `lib/deployed-snapshot.ts` are the design
  blocks verbatim, including publication order and the `deploy_pending.json` exclusion. Plan gates on
  `affectedSites`, skips peers entirely, halts `UPDATE_SITE_HANDED_OFF` on handed-off targets, appends
  `new_article` ideas after drawn pages, records slugs via `setPlannedSlug` before any write (reusing a
  set `planned_slug` at its position; collisions reject `TITLE_COLLISION`), applies `applied` dilutor
  outcomes in memory before writing, and halts `PLAN_DRIFT` naming file and page before any rename when
  a snapshot-covered page differs beyond recorded swaps. Plan only reads snapshots; publishing stays
  blueprint-route's.
- D13 Fixture swap. The runner's schema and link steps go real, their recorded outputs are deleted, and
  every downstream consumer check passes unchanged for all four site types. Fixture build and deploy
  preflight take `site_url` from the ledger planned domain name.
- D14 Test layout. Skill tests under `arch-plan-satellite-network/test/`, lib tests beside
  `update-cycle.ts`/`deployed-snapshot.ts`, ledger tests beside `satellite-ledger.ts`. Every brief
  criterion maps to at least one test file (checklist). Interleave tests run 50 iterations with real
  processes; determinism runs plan twice with fixed `--now` and diffs bytes plus `output_hash`.

## Needed interfaces

```ts
// init.ts / network-plan.ts CLI (both)
interface PlanCli { config: string; controlRoot: string; artifactRoot: string; now?: string }
interface InitCli extends PlanCli { handoffNetworkId?: string }
export function siteSeed(networkSeed: string, siteId: string): string;  // `${networkSeed}|${siteId}`
export function assertValidSatelliteConfig(config: unknown, configPath: string): asserts config is PlanConfig;
// throws HALT: SATELLITE_CONFIG_INVALID: <path>: <instancePath>: <message>
```

```ts
// satellite-ledger.ts additions (design verbatim, plus D2 validator)
export type LedgerSchemaVersion = '0.3.0' | '0.4.0';
export function newLedgerHeader(): { _schema_version: '0.4.0' };
export async function createNetworkLedger(networkId: string, ledger: NetworkLedger): Promise<void>;
export async function updateNetworkLedger(ledgerPath: string, mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger>;
```

```ts
// schema-mapper.ts
export function identityBindingHash(intake: EntityIntake | null, personaId: string, geography: SiteGeography, seedHex: string): string;
export function renderSiteSchema(args: { siteType: SiteType; sitemap: Sitemap; persona: Persona; intake: EntityIntake | null; geography: SiteGeography; seedHex: string; siteBaseUrl: string }): SiteSchema;
// link-allocator.ts (applyDilutorSwaps verbatim from design)
export function allocateSiteLinks(args: { sitemap: Sitemap; citations: FrozenCitation[]; clientUrl: string; seed: string; anchorDistribution: AnchorDistribution; dilutorRange: { min: number; max: number }; plannedNetworkClientLinkTotal: number; networkAnchorUsedSoFar: AnchorSummary }): { linkPlan: LinkPlanFile; dilutors: DilutorsFile };
// slot-planner.ts
export function planImageSlots(args: { persona: Persona; pageSchema: SiteSchema; geography: string }): SlotPlan;
```

```ts
// satellite-ledger-cli.ts
// bun satellite-ledger-cli.ts <command> --network <id> [--site <id>] <args>
// write-site-domain | write-site-state | write-halt-reason | write-network-state | append-phase-log | write-teardown
```

`update-cycle.ts`, `deployed-snapshot.ts`, and the ledger schema's `update_cycles` shape follow the
design blocks verbatim and are not duplicated here. `PlanConfig` is init's boundary view of the
validated config (network_id, client, sites with domain/entity_intake, per_site_overrides, link payload
fields); the schema is the contract.

## Acceptance criteria

- A1 Init validates, creates via `createNetworkLedger` + `newLedgerHeader()`, writes seeds; invalid
  config halts naming the field; same-config rerun writes nothing; changed-config rerun halts with both
  hashes. (brief 1)
- A2 Planned domains equal `effectiveSiteDomain` names with status `planned`; override and deferred
  cases tested; build/deploy preflight use the planned name; no later script renames. (brief 2)
- A3 Plan runs every site every time, appends one `network-plan` entry with design hashes; mid-loop halt
  appends `failed`, exits non-zero, claims nothing; rerun resumes; same inputs give byte-identical
  outputs and `output_hash`. (brief 3)
- A4 Every payload validates `schema.schema.json` and passes the purity gate; `payload[0]` is the
  mapping top entity with CollectionPage-leading local_qa clusters; no Review/Person; seeded draws use
  `hashIndex`. (brief 4)
- A5 Identity preimage pinned with canonical-JSON `null` for absent intake; the three doc pages state
  renderer-contract-only re-derivation. (brief 5)
- A6 Link outputs validate their schemas; one primary-client referral per page in footer or body; quotas
  met; frozen-only citations; short pool halts with needed/available counts. (brief 6)
- A7 Question pages take slug, text, and parent cluster from one `QuestionRecord`; missing fields halt
  typed. (brief 7)
- A8 Slot planning runs with no tokens file, writes every site's slot plan, never calls generators. (brief 8)
- A9 `updateNetworkLedger` is the only script write path with both grep tests green; version preserved;
  instruction writes go through the CLI. (brief 9)
- A10 Both 50x interleave tests keep both changes; version-preservation cases pass. (brief 10)
- A11 Schema accepts 0.3.0 and 0.4.0; `newLedgerHeader()` returns 0.4.0; legacy manual init still writes
  0.3.0. (brief 11)
- A12 `skills:scan` and `contracts:verify` pass; pins per D1. (brief 12)
- A13 Fixture persona/sitemap/schema/link/slot steps run real with recorded schema/link outputs deleted;
  downstream checks unchanged on all four types. (brief 13)
- A14 Unknown archetype, pool-too-small, one-site, and two-city two-route-key cases planned through
  `networkPoolPaths`. (brief 14)
- A15 `update-cycle.ts`/`deployed-snapshot.ts` behaviors per design, including all five `affectedSites`/
  mutator cases and all six snapshot cases; version-gated schema field. (brief 15)
- A16 Cycle plan writes only affected sites with snapshot-equal drawn entries, appended new page last,
  swapped dilutor in both files; all drift/collision/handed-off/rerun/reject/binding/no-target cases. (brief 16)
- A17 `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, `bun run framework:verify`
  pass. (brief 17)

## Implementation notes (2026-09-26)

- Plan D10 and brief-1 say "seven" CLI commands; the design block lists six
  (`write-site-domain`, `write-site-state`, `write-halt-reason`, `write-network-state`,
  `append-phase-log`, `write-teardown`). Six is correct; the design block is authoritative.
- The 0.3.0 `update_cycles` exclusion is implemented as
  `then: {properties: {update_cycles: false}}` rather than `then: {not: {required: ...}}`
  because Ajv `strictRequired` rejects the latter; exclusion semantics are identical.
- Plan D1 pinned `low`; the approved effort table
  (`issues/chart/opus-effort-tiers/forks/effort-table.md`, closed W2-A/S-A low lists, W4-A
  paired-check rule, enforced by `skill-effort-pins.test.ts` default-medium) requires `medium`
  for this new skill until a paired check passes. SKILL.md ships `medium`; the brief-10
  `paired_check` oracle entry and `effort-check.md` were reverted as unauthorised.
- Repair round 1 (2026-09-27, briefs 13-14): D7 refined — `load-model.mjs` derives the slot
  plan in-memory when the file is absent (legacy v1 path), reads it when present. D6
  clarified — link-plan/dilutors `site_id` is the config id. D3 clarified — drift checks for
  all sites precede all renames. D2 clarified — `NO_UPDATE_TARGET` is 0.4.0-gated,
  control-root divergence halts, seeds are written before ledger create. None of these
  change a locked decision; all honor cited design lines.

## Ordered file/criterion checklist

1. `schemas/ledger.schema.json`: version enum + `update_cycles` field with 0.3.0 exclusion. (A11, A15)
2. `scripts/satellite-ledger.ts`: D8 additions; existing writers moved inside the primitive;
   `assertValidSatelliteConfig` export. (A1, A9, A10, A11)
3. `scripts/satellite-ledger-cli.ts`: seven commands per D10. (A9, A10)
4. `dev-cf-pages-deploy/scripts/libraries/ledger.ts`: delete lock + upgrade, call the primitive. (A9, A10)
5. `test-audit-satellite-network/scripts/audit-io.ts`: `appendPhaseLogEvent` via primitive. (A9)
6. `admin-satellite-network-decommission/scripts/teardown-core.ts`: `updateLedger` via primitive. (A9)
7. `write-satellite-publish-cadence/scripts/run-drip-cadence.ts`: ledger patch via primitive. (A9)
8. Ledger tests: write-path grep test (wired into `framework:verify:core`), instruction grep test,
   50x interleave tests, version-preservation tests. (A9, A10)
9. `dev-cf-domain-purchase/libraries/domain-purchase-core.ts`: `effectiveSiteDomain`. (A2)
10. `arch-define-entity/scripts/generate-persona.ts`: export `hashIndex` only. (A4)
11. `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: D4 record draw + parent + halts;
    non-local_qa byte-freeze test. (A7)
12. `arch-plan-satellite-network/scripts/schema-mapper.ts` + tests: D5, all site types and page kinds. (A4, A5)
13. `arch-plan-satellite-network/scripts/link-allocator.ts` + tests: D6, quotas, frozen-only, short-pool
    halt, `applyDilutorSwaps` unit tests. (A6)
14. `arch-plan-satellite-network/scripts/slot-planner.ts` + tests: D7, no-tokens run, no-generator-call
    assertion. (A8)
15. `design-bootstrap-image-slots/scripts/load-model.mjs`: read slot plan; manifest-byte parity test. (A8)
16. `arch-plan-satellite-network/scripts/init.ts` + tests: D2, all A1/A2 cases. (A1, A2)
17. `lib/update-cycle.ts` + `lib/deployed-snapshot.ts` + tests: D12 pure-function and crash/CORRUPT/pending
    cases. (A15)
18. `arch-plan-satellite-network/scripts/network-plan.ts` + tests: D3 loop, hashes, temp+rename, failed
    entry, determinism (fixed `--now` twice), negatives (unknown archetype, pool-too-small, one-site,
    two-city two-route-keys), cycle plan (D12 integration, all A16 cases). (A3, A14, A16)
19. `arch-plan-satellite-network/SKILL.md` + tests: routes, pins, handoff wiring. (A12)
20. Fixture runner: schema + link steps real, recorded outputs deleted, planned-name `site_url` in build
    and deploy preflight. (A13)
21. Full verification per A17.

Agent docs, one line each:

- `arch-plan-satellite-network/SKILL.md` (new): documents the `init` and `plan` routes and their handoffs.
- `arch-discover-page-schema/entity-intake.md`: null-intake preimage rule plus renderer-contract-only re-derivation.
- `arch-discover-page-schema/process.md`: downstream contract states only renderer-contract networks re-derive the hash.
- `arch-discover-page-schema/kit/quickref.md`: both identity-hash claims updated to the same wording.
- `dev-cf-domain-purchase/subroutines/phases/per-network.md`: step 4 cites `effectiveSiteDomain` instead of restating the merge.
- `dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md`: cites the merge and performs ledger writes via the CLI.
- `dev-cf-domain-purchase/subroutines/validation/post-purchase.md`: confirmation follows the CLI-written ledger state.
- `admin-satellite-network-decommission/subroutines/finalize/update-ledger.md`: field writes go through the CLI `write-teardown` command.
- `design-bootstrap-image-slots` skill docs: any claim describing slot derivation now names the slot-plan file (grep decides which pages).
- Every other SKILL.md or subroutine caught by the D10 instruction grep is rewritten to call the CLI; the implementation report lists each file.

Human docs, one line: `.claude/workspaces/seo/satellite-network/README.md` version line is updated
from 0.3.0-only to 0.3.0/0.4.0; no other human-facing doc carries a changed claim (runbook describes the
legacy wrapper phases, which keep working unchanged).

## Verification

- `bun run test:satellite-fixture-network` — A13 plus fixture determinism.
- `bun run hooks:typecheck` — no new type errors.
- `bun run skills:scan`, `bun run contracts:verify` — A12.
- `bun test ./<new test files>` — each checklist test file by path with `./` prefix.
- `bun run framework:verify` — A17 final gate.
- Manual determinism probe: run `network-plan.ts` twice with the same `--now` on the fixture network
  and `diff -r` the site outputs plus compare `output_hash`.

## Open limitation

Concurrent plan runs against one network are not fenced: each run appends its own ledger entry and site
files are last-writer-wins. The operator must not run two plans on the same network at once; the skill
doc states this once.

## Credentials

The design names no credential variable (standing design: no auth, no secret; operator constraint:
subscription only, no paid API). No env presence check applies.

## Dependency

fixture-network is satisfied at this checkout's base (worktree stacked on its merged head 409eb0264):
no execution wait, merge order handled by the harness. research-pools needs no wait by D6 (fixed
`00-network/citations.json` path contract plus inline shape validation).
