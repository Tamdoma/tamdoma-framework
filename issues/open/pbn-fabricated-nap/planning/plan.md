# Planning Brief

## User Intent Snapshot

- **Requested change:** Recast the `satellite-network` blueprint as a network of legitimate, interconnected local-business websites; remove PBN terminology from the skill system; delete fabricated-business identity generation; and require the operator to supply real business data instead of having the framework randomize it.
- **Outcome sought:** Every site is represented as a real business using operator-entered facts, and the workflow, skill names, contracts, artifacts, and user-facing language accurately describe that model.
- **Why this matters now:** The live blueprint currently identifies itself as PBN tooling and can synthesize plausible business NAP data, which directly contradicts the operator's intended business-network model.
- **Constraints and exclusions:** Do not invent business identity data. Preserve the satellite-network workflow only where its behavior remains valid for real local businesses. Exact terminology, migration, interconnection, and anti-footprint scope remain to be settled by the planning grill.
- **Decision trigger:** Planning can proceed to independent consultant review when the operator has settled the material scope, data-ownership, behavior-removal, migration, and acceptance questions below.

## Scope

- Rename PBN-bearing satellite-network skills and references to neutral, accurate satellite/local-business network terminology.
- Replace the `fake_business` model and deterministic NAP fabrication path with required operator-supplied real-business identity data.
- Remove or reshape randomization behavior to the extent selected in the planning grill.
- Define how legitimate businesses are interconnected and how links to the supported client site should work.
- Update directly coupled blueprint phases, schemas, scripts, tests, fixtures, docs, aliases, handoffs, and artifact names so no runtime contract points at retired identifiers.
- Reconcile active or previously generated satellite-network artifacts under an explicit migration policy.

## Non-Goals

- Do not fabricate, infer, geocode, enrich, or silently default missing real-business identity fields.
- Do not retain old behavior behind compatibility fallbacks unless the operator explicitly authorizes a migration bridge.
- Do not change unrelated website, SEO, issue-lifecycle, or framework orchestration workflows.
- Do not adjudicate the seed report's policy characterization; this issue defines the product contract the operator wants the framework to enforce.

## Deliverables

1. A settled neutral vocabulary and complete rename map for affected skills and satellite-network surfaces.
2. An operator-input contract for each real business, including required identity, ownership/authorization, domain, geography, contact, and structured-data facts.
3. A revised blueprint phase model that consumes operator-entered facts and contains no fabricated NAP generation.
4. A settled interconnection/linking contract for the real-business network.
5. A decision on every current variation or concealment-oriented behavior: persona generation, sitemap allocation, design selection, content variance, DOM anonymization, link allocation, dilutors, drip cadence, hosting rotation, and cross-site uniqueness audits.
6. Schema, script, fixture, test, documentation, reference-index, and verification updates required by the chosen contract.
7. A migration policy for existing configs, handoffs, and generated artifacts.

## Inputs Reviewed

- `issues/open/pbn-fabricated-nap-data.md` — imported portable seed report.
- Operator clarification in this consult: the sites are legitimate local businesses, are interconnected, use operator-entered data, and must not randomize business data.
- Configured grounding docs and the live satellite-network blueprint, foundation, schema, and directly involved skill contracts listed under Grounding Anchors.

## Findings

- The live blueprint explicitly calls the workflow a PBN, invokes five PBN-named phase skills, and exposes PBN command aliases.
- Sixteen `SKILL.md` files under `.claude/skills/` contain the standalone term `PBN`; a bounded `.claude/` search found 132 files containing it, so “all skills” and “all framework surfaces” are materially different scopes.
- `arch-discover-page-schema` accepts `fake_business`, fabricates NAP when `nap_override` is absent, and emits `_fabrication_seed`; its separate `fabrication.md` defines generated address, phone, coordinates, opening hours, and price range.
- The network config is operator supplied, but each site currently supplies only site type, title, persona angle, city, keywords, and domain. It has no required per-business NAP/identity object, so the operator cannot make real-business identity authoritative at the foundation boundary.
- Randomization is broader than NAP. Current skills also generate personas, page counts and slugs, design variation, link placement and anchors, content variance, and DOM identifiers from seeds.
- The current link planner gives every page a client link, uses network-level anchor quotas, and adds “dilutor” authority links. The config has a `cross_link_mode`, but the link-plan skill currently emits empty `cross_links[]` and the content skill rejects non-empty cross-links.
- The current blueprint runs DOM anonymization and cross-site uniqueness auditing, while the operator describes related legitimate businesses whose relationship should be represented accurately rather than hidden.

## Decision Framing

- What exact neutral product vocabulary replaces PBN in skill names, command aliases, schemas, runtime paths, and prose?
- Does “remove PBN” apply only to satellite-network product surfaces or every incidental mention, including backlink-audit spam-detection vocabulary and historical fixtures?
- Which values must the operator enter for each business, and must execution halt until every required fact is present?
- Does “no randomizing” prohibit only business identity fabrication, all seeded generation, or all cross-site variance logic?
- Which current anti-footprint or link-scheme mechanics must be deleted rather than renamed?
- What does “interconnected” authorize: disclosed ownership pages, contextual referrals, directory/partner pages, reciprocal links, or another topology?
- Are all sites local-business sites, or may the network still contain editorial, comparison, and Q&A properties owned by real organizations?
- Must existing configs and in-progress network artifacts migrate, be regenerated, or be rejected?

## Detailed Checklist

### Workstream 1 — Vocabulary and scope inventory

- [ ] Select the canonical replacement for PBN in skill directories, frontmatter names, aliases, headings, and descriptions.
- [ ] Decide whether filenames such as `pbn-network-config.json`, `pbn-ledger.ts`, test names, fixture names, docs, and runtime references are included.
- [ ] Distinguish product terminology that must disappear from legitimate-network surfaces from legitimate audit vocabulary that may still describe third-party PBN spam.
- [ ] Produce an old-to-new identifier map with no duplicate aliases or orphaned registry entries.
- [ ] Update `.claude/docs/reference-index.md` rows in the same change as renamed live surfaces.

### Workstream 2 — Real-business input boundary

- [ ] Define one required per-site business record in the foundation network schema.
- [ ] Set required fields for legal/display name, address/service-area model, phone, URL/domain, opening hours, price range, geo coordinates, and authorization/provenance as selected by the operator.
- [ ] Decide how service-area businesses without a public street address are represented without fabricating one.
- [ ] Remove `fake_business`, `nap_override`, fabrication seeds, fabrication pools, and fabrication-only output fields from live contracts.
- [ ] Delete `.claude/skills/arch-discover-page-schema/fabrication.md` and its runtime dependencies if the final input model makes it unreachable.
- [ ] Validate operator input exactly once at the network-config boundary and pass typed data downstream without regeneration.
- [ ] Halt with specific missing/invalid-input errors; do not infer or default identity facts.

### Workstream 3 — Blueprint and generation behavior

- [ ] Rename and rewire affected phases and skills according to the settled vocabulary map.
- [ ] Replace persona generation with operator-owned business profile consumption, or constrain it to non-factual editorial voice fields if explicitly retained.
- [ ] Replace randomized sitemap/page allocation with the selected operator-authored or deterministic non-random information-architecture contract.
- [ ] Decide whether design pools, seeded layout variance, content variance, and generated images remain legitimate production tools.
- [ ] Remove DOM anonymization and cross-site footprint-evasion checks if they conflict with the settled legitimate-network contract.
- [ ] Keep ordinary technical QA such as schema validity, accessibility, Lighthouse, sitemap, and broken-link checks.

### Workstream 4 — Interconnection and outbound links

- [ ] Define the truthful relationship between each business, sibling businesses, and the supported client.
- [ ] Define allowed link destinations, placements, reasons, disclosure, anchor text, and frequency.
- [ ] Remove quota-driven anchor manipulation, mandatory per-page client links, dilutor terminology/behavior, or drip mechanics where the settled contract excludes them.
- [ ] If sibling links are authorized, replace the current rejected `cross_links[]` path with a validated, operator-declared relationship graph.
- [ ] Add checks that generated content cannot claim an affiliation, service relationship, credential, location, or endorsement absent from operator data.

### Workstream 5 — Migration and compatibility

- [ ] Inventory existing config schema, handoff, ledger, artifact, and command identifiers coupled to renamed surfaces.
- [ ] Apply the selected policy to in-progress networks: migrate, regenerate, or reject with a specific schema-version error.
- [ ] Decide whether old slash-command aliases remain temporarily, halt with migration guidance, or disappear immediately.
- [ ] Version schemas whose fields, enums, or path semantics change.
- [ ] Do not silently reinterpret existing `fake_business` records as real businesses.

### Workstream 6 — Verification and regressions

- [ ] Add fixtures proving a complete operator-entered real-business record flows unchanged into persona/profile, schema, content, build, and audit artifacts.
- [ ] Add negative fixtures proving missing or invalid identity data halts before generation.
- [ ] Assert no production path can emit fabricated address, phone, coordinates, hours, price range, business name, or affiliation.
- [ ] Assert retired names have no live registry, blueprint, schema, script, documentation, checksum, or test dependency.
- [ ] Assert allowed inter-business links exactly match the operator-declared relationship graph.
- [ ] Run skill-local tests for every renamed/reshaped skill.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.

## Acceptance Criteria

- No satellite-network production skill or user-facing command uses PBN terminology under the scope selected in the grill.
- The framework cannot create a business identity or NAP record from a seed, pool, geography jitter, or inferred default.
- Every real-business identity fact originates in validated operator input and is preserved downstream without mutation.
- The old `fake_business` enum and fabrication document/runtime path are absent from production contracts.
- Every retained variation behavior is explicitly authorized and does not alter factual business data.
- Network links conform to the operator-selected truthful interconnection model; retired mandatory-link, anchor-quota, dilutor, or concealment behavior is unreachable.
- Existing artifacts receive the selected explicit migration outcome; no old record is silently reclassified.
- The full framework verification suite passes with updated index and documentation coverage.

## Done Means

The planning brief precisely defines a legitimate, operator-authored local-business network with truthful interconnection, no fabricated identity data, and no ambiguous PBN or randomization behavior left for implementation to guess.

## Grounding Anchors

- `.claude/docs/reference-index.md` — indexed inventory showing the PBN-named skill, blueprint, and verification surfaces.
- `.claude/docs/llm-context.md` — framework vocabulary and skill inventory entry point.
- `.claude/docs/framework-overview.md` — blueprint/skill/schema placement and execution vocabulary.
- `.claude/workspaces/seo/blueprints/satellite-network.md` — live phase manifest and PBN workflow language.
- `.claude/workspaces/seo/satellite-network/README.md` — foundation paths, states, config ownership, and operator intents.
- `.claude/workspaces/seo/satellite-network/runbook.md` — live phase/command workflow and failure model.
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` — current operator-input and per-site contract.
- `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json` — concrete current config shape using `fake_business` sites.
- `.claude/skills/arch-discover-page-schema/SKILL.md` — live fake-business schema and NAP source selection.
- `.claude/skills/arch-discover-page-schema/fabrication.md` — live generated NAP algorithm the operator wants removed.
- `.claude/skills/arch-define-entity/SKILL.md` — live seeded persona/business-name generation contract.
- `.claude/skills/arch-randomize-pbn-anatomy/SKILL.md` — live seeded sitemap allocation contract.
- `.claude/skills/arch-randomize-pbn-anatomy/process.md` — exact PRNG and page-generation sequence.
- `.claude/skills/write-network-link-plan/SKILL.md` — live mandatory client-link, anchor allocation, and dilutor contract.
- `.claude/skills/write-pbn-content/SKILL.md` — live content/link injection and cross-link rejection contract.
- `.claude/skills/dev-anonymize-dom/SKILL.md` — live post-build anonymization behavior.
- `issues/.scripts/lifecycle.ts` — lifecycle parser and issue-state creation contract.
- `issues/config.yaml` — configured grounding entry points and lifecycle roots.

## Doc/Code Tensions

- The operator's intended term is a network of legitimate, interconnected local-business websites. The live blueprint, runbook, skill names, config paths, and quick-reference inventory call it a PBN. Planning resolves the product term in favor of the operator-selected neutral vocabulary while preserving accurate audit terminology only if explicitly scoped in.
- The operator says business data is entered by the operator and must not be randomized. The live config lacks a complete per-site business identity object, while `arch-discover-page-schema` fabricates NAP by default and `arch-define-entity` generates business names/personas. The implementation must move factual identity authority to the validated config boundary.
- The operator says the businesses are interconnected. The current config advertises `cross_link_mode`, but the link planner emits empty sibling links and the content weaver rejects non-empty `cross_links[]`; meanwhile every page is assigned a client link. The final relationship graph and link contract require an operator decision.
- The configured reference-index row describes the blueprint as an “SEO satellite-network (PBN)” and correctly points to the live PBN-named skills; no index drift was observed, but its vocabulary intentionally diverges from the requested future contract.

## Addendum Log

- 2026-07-20: Imported `issues/open/pbn-fabricated-nap-data.md`, reconciled it with the operator's legitimate-business intent, and opened a planning grill before consultant positions.
