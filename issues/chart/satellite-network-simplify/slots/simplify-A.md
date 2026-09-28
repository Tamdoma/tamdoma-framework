# Simplify satellite buildout: slot A view (HEAD 58f525efb)

## 1. Core (keep)
- Operator-supplied identity only, never invented (blueprint body :100; arch-discover-page-schema SKILL.md:65).
- Real providers from a frozen, source-cited file; client strictly first (arch-discover-providers SKILL.md:3; review-lane-provenance lock).
- N differentiated sites per network, each with its own persona/voice, pages, design, links to the client (phase list :13-60).
- Audit of the shipped (anonymized) output gates deploy (PCC-SAT-024/025).
- One human gate, then domain purchase, deploy, status/drip (:77-94, runbook :125).
- MPA only (astro-mpa-default lock).

## 2. Complexity inventory
- 19 phases, 14 of them per-site (runbook :35-50). Every phase is a skill dispatch, so one network of N sites costs about 14N + 5 agent sessions. N=10: ~145 sessions before reruns.
- 35 contract rows in the blueprint table (satellite-network.md:112-146), mostly shape/existence checks by validate-handoff-schema.
- 7 schemas under satellite-network/schemas plus per-skill schemas (sitemap.schema.json in anatomy skill, schema.schema.json in page-schema skill).
- Agent phases doing deterministic work: arch-discover-page-schema has 0 lines of code and describes itself as "deterministic" (SKILL.md:65). write-network-link-plan has 0 lines of code and does "deterministic deficit/quota with seeded shuffle" (SKILL.md:3). An agent performs seeded math by prose.
- Two design-smell agent audits per site (phases 6 and 10, test-audit-design-impeccable, 133 lines of code).
- dev-build-astro: 644 files, ~13.5k code lines, ~13.8k doc lines, with no satellite route (whole-skill-default.md:328, "authored-in-build").
- Existing fixture walk (test-satellite-network-blueprint.ts:16,481) replaces producers with stubs (fixture-astro-builder), so real producer/consumer mismatches pass it.

## 3. Is it systemic
Yes. 17 of the 21 satellite reports are one phase's real output not matching the next phase's real input, or a copied vocabulary drifting. Root causes:
- R1 Deterministic work is spread across many agent dispatches, each re-deriving shared facts (archetypes, page kinds, site ids, voice seed) from its own copy. #40.1 #61 #64v #50.
- R2 No test runs real producers into real consumers. #42.1 #42.3 #46 #52 #53 #59 #62 #65.
- R3 The build is a general-purpose agent skill with no satellite contract, then a separate anonymizer scrubs the fingerprints that build introduced. #41 #44r #53 #60A #63 #65 #42.3b.
- R4 Vertical data exists only for hvac/phoenix. #39 #40.3 #46 #47.
- R5 Per-site N dispatches vs one-completion-one-phase counter. #48 #51.

## 4. Simplified process
Principle: scripts do everything deterministic, in one network-wide run. Agents only do judgment: web research, design direction, prose.

| # | Phase | Kind | Replaces |
|---|---|---|---|
| 1 | network-init | script | foundation-init + config validation + frozen vocabulary (niche, geography, archetypes, page kinds) validated once |
| 2 | network-research | agent, 1 dispatch | arch-discover-providers + authority citation sourcing from write-network-link-plan |
| 3 | network-plan | script, 1 run for all sites | persona, IA/sitemap, JSON-LD schema, link allocation, image slots (phases 3,4,7,8,9) |
| 4 | per-site-design | agent per site (or script, see F3) | design-system + both impeccable audits (5,6,10) |
| 5 | per-site-content | agent per site | content-weave, prose only into a fixed page-data file |
| 6 | network-render | script, 1 run | build + anonymize (12,13): own templates, seeded variants, no Astro fingerprints emitted, so nothing to strip |
| 7 | network-audit | script, 1 run | per-site-audit (14) |
| 8-12 | status, gate, domain, deploy, status | unchanged | 15-19 |

Counts: 19 -> 12 phases. Agent sessions for N sites: ~14N+5 -> 2N+6 (N=10: ~145 -> ~26). With F3 script design: N+6.
One source of truth: a single `network-plan.json` (per site: persona, voice seed, archetype, page list with kinds and slugs, schema, link slots, image slots, template variant choices) written by phase 3 and read by 4-7. Its schema is the only vocabulary. Delete archetype-route-keys.json, the duplicated page-kind lists, the 35-row contract table (replaced by one schema + the fixture below), and per-phase handoff artifacts.
Proof: one checked-in fixture network (4 site types, non-hvac geography) runs phases 1,3,6,7 for real in framework:verify:core, with recorded outputs for 2,4,5.

## 5. Bug resolution
| Report | Result | By |
|---|---|---|
| #39 names ignore niche | resolved | network-plan reads niche from the frozen vocabulary, name pools keyed by niche |
| #40.1 archetype key mismatch | resolved | one vocabulary |
| #40.3 hvac/phoenix only data | resolved if F2=operator packs | vocabulary input |
| #41 404 overlap | resolved | renderer 404 per persona variant plus operational pages excluded from editorial overlap |
| #42.1 no handoff producer | obsolete | phase and handoff deleted |
| #42.3/#42.3b asset dir, re-salt | obsolete | renderer names assets itself, no rewrite pass |
| #44 residual vendor JS halt | obsolete for satellites | renderer ships no vendor JS |
| #46 depth/parent slugs | resolved | network-plan sitemap + fixture depth-2 case |
| #47 acceptance test hvac-bound | resolved | fixture uses 4 site types |
| #48 counter per-site | shrinks to 2 phases, still needs point fix | C2 |
| #49 file:// transport | point fix | audit transport (serve dist over http) |
| #50.1 entity-intake field | resolved | one schema |
| #50.3 schema order vs templates | resolved | schema written by the same script as templates' page data |
| #51 scratch collision | unrelated to satellites | C2/harness |
| #52 audit resolves wrong paths | resolved | audit reads network-plan.json paths |
| #53 anonymizer strips cid | obsolete for satellites; generic anonymizer still has the bug for other Astro sites | point fix outside |
| #59 contrast keys | resolved if F3 script design generates only the closed role set | else point fix |
| #60A carrier class | obsolete | renderer emits carrier classes |
| #61 dilutor provenance | resolved | one vocabulary |
| #62 operator-ds undispatchable | point fix | status report only |
| #63 identical chrome | resolved | seeded template variants, audit structural check (reopens L2) |
| #64 voice_seed shape | resolved | one schema |
| #65 no section markers | obsolete | no agent build |
Non-satellite #43 #45 #54 #55 #56 #57 #66: not touched.

## 6. Forks for the operator
- F1 Accept "scripts for deterministic, agents for judgment" and the one network-plan file. Rec yes.
- F2 Vertical data: operator-supplied niche/geography pack validated at init vs ship more verticals. Rec operator pack, hvac/phoenix stays as the fixture.
- F3 Design: agent per site vs seeded script from token pools with contrast guaranteed by construction. Rec script, deletes two agent audits and the contrast failures, but loses bespoke design judgment.
- F4 Build: own satellite renderer (no Astro) vs Astro with fixed satellite templates. Rec own renderer or Astro with templates, decided on fingerprint cost. Reopens L2 only for the audit structural check.
- F5 Migration: big switch vs phase-by-phase behind the fixture. Rec phase-by-phase, fixture first.

## 7. Risks and order
- Risk: script-generated persona/plans look templated across networks. Seeds and pools must be large enough.
- Risk: one big network-plan file is a single point of failure. Mitigated by schema validation at write.
- Order: fixture (real producers) -> network-plan script -> renderer+audit -> merge research -> design choice.
- Human prerequisite: operator supplies non-hvac vertical data if F2 = pack.
