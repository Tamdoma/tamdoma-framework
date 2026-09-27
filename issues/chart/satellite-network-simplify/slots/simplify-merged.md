# Satellite simplification: merged (A, B, Fable) at HEAD 58f525efb

Tags: (A), (B), (F) Fable, (all).

## Core kept (all)
K1 Operator-supplied identity only; real providers from a frozen file, client first, no Review/Person markup (satellite-network.md:93,97; provider-source.md:16; review-markup.md:17).
K2 N individually built static MPA sites per network with persona, pages, schema, client links, citations (route-model.md:19).
K3 Audit of the final shipped bytes gates deploy; deploy fails closed on the recorded output hash (PCC-SAT-024/025/027).
K4 One human gate after a network readiness rollup; domain purchase approvals, partial-success resume, status and drip (runbook.md:49-67,125).
K5 Per-site artifact tree and ledger as state authority (site-state.ts:17-31).
K6 Audit byte-identical structural check stays unless reopened (layout-plan-fate.md:13).

## Verdict (all)
Systemic. 17 of 21 satellite reports come from framework-level causes, not one-off bugs.

## Root causes (merged)
RC1 Deterministic scripts wrapped in per-site agent dispatches (14N+5 sessions, N=10 about 145). 8 of 14 per-site skills are already scripts (F): generate-persona.ts, generate-sitemap.ts, image-slot scripts, write-satellite-content per-site-dispatch.ts (calls the Anthropic API itself, llm/anthropic.ts:15, replay cache llm/replay.ts:28), anonymizer run-pipeline.ts, audit-core.ts, domain, deploy. Two more (page-schema, link allocation) describe deterministic rules but have no code (A,F). #48 #51 #62, cost.
RC2 Contracts declared, never executed: 26 of 33 rows check path existence (validate-handoff-schema.ts:777-780); fixture runner stubs builder/deployer (test-satellite-network-blueprint.ts:16,463-470) (all). #40.1 #42.1 #42.3 #52 #53 #59 #60A #61 #64v #65.
RC3 One vocabulary copied per skill: page kinds in 16 files, archetypes x2, site_id x2, voice seed x2, surface keys x2 (all). #40.1 #50.3 #59 #61 #64v.
RC4 Generic website builder emits Astro fingerprints, then an anonymizer (9 scripts, ~3k lines) strips and renames them and breaks CSS/assets (F,A). B: writer/build interface mismatch; agent becomes an undocumented converter (dev-build-astro/SKILL.md:35,48 vs per-site-dispatch.ts:123,165). #41 #42.3 #44 #53 #60A #63 #65.
RC5 Vertical data is hvac/phoenix only (all). #39 #40.3 #46 #47.

## Agreed changes (all)
T1 One vocabulary module `satellite-network/lib/vocabulary.ts` (site types, page kinds, archetypes, site_id, voice seed, surface keys, slug-to-route). Every satellite script imports it; framework:verify asserts schema enums equal it. No single giant mutable network JSON (B; A drops its network-plan.json).
T2 One `network-plan` script loops all sites: persona, sitemap, JSON-LD schema (mapper over mapping.json), link allocation, image slots. Deletes the per-site dispatches for phases 3,4,7,8,9 and the wrapper CLI resolvers and phase-input-map.json (F,A; B keeps a small typed step list for input hashing).
T3 Niche/geography pools become a frozen, sourced network artifact written once by the research agent, like providers. HVAC/phoenix stays as test fixture (B,F; A had operator packs and concedes: no new operator burden).
T4 Status report renders with styling shipped inside the skill; admin-bootstrap-operator-ds leaves the satellite route (#62 obsolete) (all).
T5 A fixture network in framework:verify:core runs real producers into real consumers: every site type, a non-hvac geography, depth-2 pages, recorded API/agent outputs (all). B: also one labelled real-agent replay before switching, and a real build.
T6 Build output complete before anything transforms it; audit reads final bytes over a local HTTP server (#49) (all).
T7 Migrate step by step behind the fixture: vocabulary+fixture first, then plan, then content, then build, then deploy loop. Existing networks finish on their recorded contract (B M4, F M1-M5, A).

## Disagreements (operator forks)
G1 Build. (F,A) satellite-owned renderer, seeded template variants, no Astro fingerprints so no anonymizer pass. (B) one agent per site designs and builds in Astro through a direct satellite adapter, anonymizer kept and repaired. B: renderer limits variety and is new code to maintain; removing the anonymizer changes the hash/baseline guarantee (agreed-mechanisms.md:9-18). F/A: the hash guarantee holds on renderer output; ~3k anonymizer lines and a 644-file skill leave the surface.
G2 Design tokens. (F,A) script generates tokens from persona seed with contrast satisfied by construction. (B) agent inside the build step.
G3 Content. (F) script phase: loop per-site-dispatch.ts over sites, it already calls the API. (A,B) agent per site. A moves to F on the evidence above. Open for B.
G4 Review. (F,A) delete both impeccable audits (they review a yaml and SVG placeholders). (B) replace with one independent rendered-page review per site that sees peer sites.
G5 Structural variance. (F,A) seeded variants inside the renderer, reopens layout-plan-fate.md:13 "until something replaces it"; byte-identical check stays. (B) keep the digest, use the rendered review for variety.
G6 Phase advance. (F) one thin skill per network phase, so the existing hook advances once; do not touch the hook. (B) supervisor owns aggregate completion; fix completion correlation and scratch isolation anyway for remaining per-site agents.
G7 Authority citation sourcing. (A) inside research. (F) separate links agent once per network. (B) research + script allocation.

## Target shapes
F: 8 phases, 2 agent runs + 5 script runs, independent of N.
A (merged recommendation): 7 phases. init (script) -> research (agent, once: providers, niche pools, citations) -> plan (script) -> content (script, API) -> build (script: render, audit, status) -> gate (human) -> deploy (script: domain, deploy, status). One agent run per network. Optional per-site rendered review if G4 = B.
B: 10 phases, 3N+2 agent runs (N=10: 32).
Today: 19 phases, about 14N+5 (N=10: ~145).

## Bug disposition (merged)
Resolved by redesign: #39 (T3), #40.1 (T1), #40.3 (T3), #46 (plan script, one record per question page, point fix inside it), #50.3 (T2 mapper), #52 (T1 route function), #59 (T1 + G2), #61 (T1), #64v (T1).
Obsolete if G1 = renderer: #42.1, #42.3, #42.3b, #44r, #53 (satellite path), #60A, #65. Under B they become point fixes.
Obsolete by T4: #62.
Obsolete if G6 = one dispatch per phase and G3 = script: #48, #51. Under B they stay point fixes.
Point fixes inside the new phases: #41 (operational pages out of editorial overlap, B; plus per-persona 404), #47 (smell test scans all pools), #49 (T6 HTTP), #50.1 (pin entity-intake field).
Operator: #63 (G5).
Delivered: #40.2, #42.2, #58, #60B, #64 enum, #50.2.
Untouched: #43, #45/#66, #54, #55, #57. #56 only loses its satellite caller. #53 generic anonymizer bug still exists for other Astro sites (B).

## Pitfalls
- Same threshold on a different similarity metric means nothing; calibrate on known examples (B).
- A script phase halting mid-loop must not report completion; per-site ledger state carries resume (F).
- Domain changes invalidate site_url, build and audit (B R3).
- Do not grow this into a general workflow engine (B R4).
