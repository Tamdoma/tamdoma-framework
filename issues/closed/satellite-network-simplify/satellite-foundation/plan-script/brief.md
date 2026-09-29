# Brief: plan-script

## What
One fork skill, `arch-plan-satellite-network`, has two thin routes that each run one script.
- **`init`** validates the network config and creates the ledger, the persona seeds and each site's fixed domain name.
- **`plan`** loops every site through persona (generate-persona.ts), sitemap (generate-sitemap.ts), JSON-LD (a new mapper over `arch-discover-page-schema/mapping.json` and its templates), link allocation (a new implementation of `write-network-link-plan/anchor-distribution.md` over frozen citations and the client) and token-independent image slot planning.

(F) This leaf is the only creator of a new-route ledger, so it owns the ledger header. (B) It also owns the one atomic ledger-update primitive, and every satellite ledger writer goes through it: scripts directly, and agent instructions through one script entry. (F) Q33: the domain name is fixed here and never chosen later. (F) The JSON-LD identity hash (#50.1) is emitted here with a pinned preimage.

## Why
Most per-site satellite skills are one script wrapped in a model session, and page schema and link allocation have no code at all:
- `arch-discover-page-schema/scripts/` and `write-network-link-plan/scripts/` are empty.
- A network spends about 5N sessions on deterministic work.
- Sibling forks diverge on the same rules (#50).

Defects in those rules:
- **#46:** a question page's slug and its question text are drawn independently.
- **#50.3:** local_qa cluster templates put `Organization` first while `mapping.json` names `CollectionPage` as top entity.
- **#50.1:** `_identity_binding_hash` has no preimage for sites without entity intake (arch-discover-page-schema/entity-intake.md:38). process.md:57 and kit/quickref.md:43,47 promise a downstream re-derivation that no code runs.

Image slot planning is tied to tokens it does not need (load-model.mjs:22 requires the tokens file, and run-bootstrap.mjs:13-14 generates assets in the same call).

(B) Ledger writes race. The shared helpers read, modify and write the ledger with no lock (satellite-ledger.ts:125-204), as do the audit (audit-io.ts:43-51), decommission (teardown-core.ts:526-529) and the drip cadence (run-drip-cadence.ts:694). Operator scripts write through them (admin-satellite-approve resolve-gate.ts:24-25, admin-satellite-reject resolve-gate.ts, republish.ts:10-11, force-reset.ts:86, orchestrator-wrapper.ts:238, :261, :274). Only deploy is locked (dev-cf-pages-deploy ledger.ts:84-111), and it forces `_schema_version` to 0.3.0 on every write (:9).

(F) The build embeds `site_url` from the ledger domain (orchestrator-wrapper.ts:125-138), while purchase today picks candidates after the human gate, so a different bought name leaves a stale build.

## Done-criteria
1. `init` validates the config against `satellite-network-config.schema.json` and creates the ledger through `createNetworkLedger` with `newLedgerHeader()` (design.md), never a hand-written version. It writes `00-network/persona-seeds.json`. An invalid config halts with a typed error naming the field. A rerun on the same config changes no file, and a rerun with a different config halts with both config hashes.
2. (F) Q33: `init` sets each site's ledger `domain.name` to the effective `domain.preferred_name` (B: `effectiveSiteDomain`, the same merge of `per_site_overrides[].overrides.domain` the purchase route uses) with status `planned`. (B) On a 0.4.0 network a deferred or empty planned domain halts init with `PLANNED_DOMAIN_UNBUILDABLE` naming the site. Tests: a per-site domain override is the planned, built and purchased name, and a deferred site halts init. No later script changes a planned name. The fixture network's build and deploy preflight use that name for `site_url`.
3. (F) `plan` runs every site every time and appends one ledger `phase_log` entry `network-plan`. Its `input_hash` covers the config, the frozen pools, citations and providers. Its `output_hash` covers every file plan wrote. A halt mid-loop appends a `failed` entry naming the site, exits non-zero and reports no completion. Resume is a rerun. Two runs on the same inputs give byte-identical outputs and the same `output_hash`.
4. JSON-LD: every page's payload validates `schema.schema.json` and passes the step-27 purity gate for every site type and page kind. `payload[0]` is the `mapping.json` top entity, and local_qa `topic_cluster` and `geo_cluster` lead with `CollectionPage` (#50.3). No page carries a Review or Person node. Seeded draws use the house encoding `hashIndex` (generate-persona.ts:362-365).
5. (both) #50.1: the `_identity_binding_hash` preimage is pinned in design.md, with canonical JSON `null` as the intake slot when `entity_intake` is absent. process.md:57 and kit/quickref.md:43,47 state that only renderer-contract networks re-derive it and that legacy output is not re-derived. The re-derivation itself is satellite-build's.
6. Link allocation writes `04-content/dilutors.json` and `04-content/link-plan.json`, and both validate their existing schemas. Every page has exactly one primary-client referral, in the footer or the body. Anchor types meet the anchor-distribution.md quotas. Citations come only from the frozen citation input. A citation pool too small for the plan halts with the needed and available counts.
7. (both) local_qa question pages take the slug, the question text and the parent cluster from one `QuestionRecord` of the question pool (fixture-network design.md, "Pool-path module"). Every question page's slug is its own question's slug, and its parent is its group's cluster (#46). A record missing `slug` or `group` halts with a typed error.
8. Slot planning runs with no tokens file present and writes `06-images/slot-plan.json` for every site. It never calls the logo, background or OG-card generators.
9. (B) `updateNetworkLedger` (design.md) is the only ledger write path. The satellite-ledger.ts writers, the audit's `appendPhaseLogEvent`, dev-cf-pages-deploy ledger.ts, teardown-core.ts `updateLedger` and run-drip-cadence.ts call it, and dev-cf-pages-deploy's `withLedgerLock` and `upgradeLedgerForWrite` are removed. A test in `framework:verify:core` fails on any other script write to a `ledger.json` path. A write preserves the recorded `_schema_version`. (B) Instruction-driven writes (domain purchase, existing-zone adoption, decommission ledger update) call `satellite-ledger-cli.ts` (design.md), and a test fails on any SKILL.md or subroutine that tells an agent to Write or Edit a ledger path.
10. (B) Tests: an operator write (`writeNetworkState`) interleaved with a phase append from another process keeps both changes, run 50 times. (B) A `satellite-ledger-cli.ts write-site-domain` call (the purchase and legacy route) interleaved with an operator write keeps both changes, proving those routes take the same lock. A 0.3.0 ledger stays 0.3.0 after a deploy-style write, and a 0.4.0 ledger stays 0.4.0.
11. The ledger schema accepts `_schema_version` 0.3.0 (legacy contract) and 0.4.0 (renderer contract). `newLedgerHeader()` returns 0.4.0. Legacy manual init keeps writing 0.3.0.
12. The skill passes `skills:scan` and `contracts:verify`. Its model and effort follow the approved effort table.
13. In the fixture network the persona, sitemap, schema, link and slot steps run real, and the recorded schema and link outputs are deleted. Every downstream consumer check passes unchanged for all four site types.
14. Negative and edge tests: an unknown archetype in a persona seed, a site whose page mix needs more slugs than its pool holds, a one-site network, and (B) a network spanning two cities and different route keys, planned through `networkPoolPaths`.
15. (D1, D3, D6, G9) `update-cycle.ts` and `deployed-snapshot.ts` exist as in design.md. Tests:
    - `affectedSites` returns every config site with no `update_cycles`, the open sites of the last cycle, and `[]` after the last open site closes.
    - `openUpdateCycle` halts `UPDATE_CYCLE_OPEN` while a site is open. The same `idea_id` under two cycle ids is two ideas.
    - `effectiveIdeas` drops a discarded cycle's ideas and every rejected idea, and keeps a deployed cycle's applied ideas.
    - `closeCycleSite` on a site with no open entry halts `UPDATE_CYCLE_NOT_FOUND`.
    - Snapshot: a second publication keeps the first revision until `current.json` names the second. A crash injected after the directory rename and before the pointer leaves `currentSnapshot` returning the first revision. A corrupted tree file halts `SNAPSHOT_INVALID`. `snapshot.json` never appears inside `tree/`. Publishing a site that holds `09-deploy/deploy_pending.json` leaves that file out of `tree/`.
    - A ledger written with `update_cycles` stays 0.4.0, and a 0.3.0 ledger with the field fails schema validation.
16. (G2, D7) Plan on a cycle. Fixture: a planned and snapshotted two-site network, an open cycle for site-1 holding one `new_article`, one `refresh` and one applied dilutor swap. Plan writes only site-1, and site-2's tree hash is unchanged. site-1's drawn sitemap entries, schema payloads, link-plan and slot-plan entries equal the snapshot, the new page is last, and the swapped dilutor URL is in both link files. Negative and edge cases:
    - A pool file changed so the draw moves one slug halts `PLAN_DRIFT` naming the file and page, with no write.
    - A title whose slug an unrelated page holds rejects the idea `TITLE_COLLISION`. A handed-off site in the open cycle halts `UPDATE_SITE_HANDED_OFF`.
    - Plan run twice before content, and again after the new page's file was assembled, emits the same entry at the same position with the idea still `pending`. In the next cycle, the deployed new page is re-appended at its position with no collision. A rejected idea is not planned.
    - Init on a fully live network with no open cycle halts `NO_UPDATE_TARGET`, and init whose binding names another network halts `NETWORK_BINDING_MISMATCH`.
    - Init on a two-site network with site-1 `live`, site-2 `deploying` and no cycle passes as a no-op.
17. `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
None.
