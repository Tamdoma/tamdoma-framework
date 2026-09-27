# Satellite network simplification (Fable reviewer, HEAD 58f525efb)

## 1. Core (must stay)

C1 Business identity is operator-supplied, never invented: `satellite-network.md:93,97`, `runbook.md:7`, `arch-discover-page-schema/SKILL.md:65`.
C2 Real providers from one frozen file, client strictly first, prose reviews with no `Review`/`Person` markup: locks `provider-source.md`, `review-markup.md`; `runbook.md:34`.
C3 Per-site artifact tree `01-persona .. 09-maintenance` and one ledger as state authority: `per-site-template/`, `lib/site-state.ts:17-31`, `satellite-ledger.ts`.
C4 What each site must have before it ships: persona, sitemap, JSON-LD schema, link plan (client referral + authority citations + dilutors), written pages, built static output with no shared network fingerprint, per-site audit that passes (link payload, dilutor liveness, LLM-tic scan, contrast, Lighthouse, schema, sitemap/robots, provenance): `audit-core.ts` 12 checks; `satellite-network.md:102`.
C5 One human gate after a network-wide readiness rollup, resolved by `/satellite-approve|reject`: `satellite-network.md:72-75,111`; `runbook.md:125`.
C6 Deploy fails closed on the recorded output hash: PCC-SAT-027 `satellite-network.md:148`; provenance-gate lock accepted the residual risk.
C7 MPA-only static output: `route-model.md:18`.
C8 Operator command set and site/network state machines: `runbook.md:19-27,55-67`.
C9 Audit's byte-identical structural check stays: `layout-plan-fate.md:13`.

Everything else (phase count, which skill owns which step, schemas, the anonymizer as a separate pass, the impeccable audits, the operator design system, the wrapper CLI) is negotiable.

## 2. Complexity inventory

- Phases: 19 (`satellite-network.md:10-88`); 2 manual, 17 skill; 14 run once per site.
- Agent dispatches for N sites: 1 (providers) + 14N (per-site) + 2 (status) + 2 `admin-bootstrap-operator-ds` pre-invokes (`runbook.md:121`) = 14N+5. N=10: 145 dispatches, before reruns. Each loads a SKILL.md of 97-493 lines plus subroutines; `dev-build-astro` alone is 644 files, 13.8k markdown lines, 14.9k code lines, loaded per site.
- Of the 14 per-site skills, 8 are already deterministic scripts wrapped in an agent: `generate-persona.ts`, `generate-sitemap.ts`, `design-bootstrap-image-slots/scripts` (9), `write-satellite-content/scripts/per-site-dispatch.ts` (calls the Anthropic API directly, `llm/anthropic.ts:9,23`), `dev-anonymize-dom/scripts/run-pipeline.ts`, `test-audit-satellite-network/scripts/audit-core.ts` (1351 lines), `dev-cf-domain-purchase`, `dev-cf-pages-deploy/scripts/run-per-site.ts`. `cast-satellite-status-report` is also script-only. Agent judgment is used in 4: providers (web search), link plan (web discovery, 0 scripts), design system (432-line SKILL to write one `tokens.yaml`), build, plus 2 impeccable audits per site that audit a yaml file and SVG placeholders.
- Handoff plumbing the orchestrator runs by hand per site: 4 wrapper resolvers (`orchestrator-wrapper.ts:292-297`, `runbook.md:41,43,44`), `phase-input-map.json` 14 entries.
- Schemas: 7 in the workspace + 36 `*.schema.json` across the 13 satellite skills = 43.
- Contract rows: 33 blocking (`satellite-network.md:131-163`); 26 are `validate-handoff-schema`, which checks that an input path exists (`validate-handoff-schema.ts:777-780`), not that producer output matches consumer expectation. The fixture runner stubs the builder, purchaser and deployer (`test-satellite-network-blueprint.ts:16,463-470`) and reads `audit-core.ts` as text (`:382`); no generator output ever flows into the next script.
- Duplicated vocabularies: page kinds hard-coded in 16 files (`grep question_detail`); brand archetypes in 2 disjoint lists (#40.1); `site_id` in 2 forms (#61); voice seed shape in 2 (#64); surface token keys in 2 (#59).
- Hooks in the path: `validate-handoff-schema`, `validate-parallel-execution`, `posttool-core` + `hook-state-checkpoint` (phase advance), `phase-precondition` (input hashing), the bash guard (#56). Only one hook file mentions "satellite" (`scan-section-shape-alignment.ts`); the orchestrator docs contain no "per-site" instruction (grep empty). The blueprint runs on hooks that assume one completion per phase (`hook-state-checkpoint.ts:316-352`, `posttool-core.ts:392`).
- Cost drivers, in order: (1) 14N agent dispatches around scripts; (2) `dev-build-astro` per site; (3) reruns from counter drift (#48) and halts at contract seams (#42, #65, #59, #60); (4) 2N impeccable audits; (5) two status renders each preceded by an undispatchable bootstrap (#62).

## 3. Is it systemic? Yes.

17 of 21 satellite reports trace to four framework-level causes; only #46, #47, #49, #58 are local.

RC1 Per-site blueprint on a per-phase framework. Hooks advance the phase on every completion (`posttool-core.ts:392`, `hook-state-checkpoint.ts:336-352`), forks share a scratchpad, and the orchestrator hand-runs the wrapper CLI per site. Symptoms: #48, #51, #62, and the agent-by-agent walk that produced #58.
RC2 Contracts declared, never executed. 33 rows, existence checks only, a fixture runner with stubs. Every producer/consumer mismatch shipped: #40.1, #42.1, #42.3, #52, #53, #59, #60A, #61, #64, #65.
RC3 Vocabulary copied per skill (RC2's most common instance): #40.1, #50.3, #59, #61, #64.
RC4 Build and anonymize are two skills fighting each other. The generic website builder emits Astro fingerprints, `_assets`, scoped-style attributes, a fixed 404, one layout; the anonymizer then strips, renames, re-salts, permutes (9 scripts, 2977 lines) and breaks what it touches: #41, #42.3, #44, #53, #60A, #63, #65.
RC5 One vertical of data (hvac/phoenix) presented as general: #39, #40.3, #46, #47.

## 4. Simplified process

Principle: one dispatch per phase, the loop over sites lives inside the phase's script. This restores the framework's own assumption instead of patching the hook.

| # | Phase | Actor | Replaces | Output |
|---|---|---|---|---|
| 1 | `network-init` | manual + script | foundation-init | config, ledger |
| 2 | `network-providers` | agent (web search), once | network-provider-discovery | `00-network/providers.json`, plus niche pools (F3) |
| 3 | `network-plan` | script | per-site-persona, -ia, -design-system, -impeccable-audit, -schema-discovery, -image-bootstrap, -image-impeccable-audit | per site: persona, sitemap, schema.json, tokens.yaml, 06-images |
| 4 | `network-links` | agent, once, loops sites | per-site-authority-links | per site: link-plan.json |
| 5 | `network-content` | script (existing API path) | per-site-content-weave | per site: 04-content/pages |
| 6 | `network-build` | script | per-site-build, -dom-anonymize, -audit, network-preapproval-status | per site: dist, deploy-readiness; STATUS.html |
| 7 | `network-gate` | human | network-human-gate | approve/reject |
| 8 | `network-deploy` | script | per-site-domain-purchase, per-site-deploy, network-status-and-drip | live sites, STATUS.html |

Details:
- Phase 3 is one `plan-network.ts` calling `generate-persona.ts`, `generate-sitemap.ts`, a schema mapper over `mapping.json` (the skill claims determinism at `SKILL.md:65` and has 0 scripts), a tokens generator seeded from persona (the satellite route only writes `tokens.yaml` + `design-system.md`, `design-create-design-system/SKILL.md:357`), and the image-slot scripts. Per-site state and phase log written by the loop.
- Phase 6 renders, fingerprints-free by construction, then audits the final bytes in the same process and serves `dist` over a local static server for Lighthouse (#49). Order build -> audit, no separate anonymize pass (F1).
- Status: `cast-satellite-status-report` scripts called directly at the end of phases 6 and 8 with tokens shipped inside the skill. `StatusDebouncer` (`orchestrator-wrapper.ts:60-83`) goes; there is no transition stream to debounce.

Single sources of truth:
- `satellite-network/lib/vocabulary.ts`: site types, page kinds, archetypes, site_id format, voice seed, surface keys. Every satellite script imports it; `framework:verify` asserts each schema enum equals it.
- `satellite-network-config.json` + `ledger.json` (as today). `dev-anonymize-dom/schemas/network-config.schema.json` and its coordination file are deleted.
- One 3-site fixture network (one per site type, `local_qa` included) run end to end through phases 3, 5 (replay cache, `llm/replay.ts:28`), 6 in `framework:verify:core`. This is the contract enforcement; the 33 rows shrink to 7 phase edges kept as documentation of the same run.

Deleted: 11 phases; `test-audit-design-impeccable` from this blueprint; `admin-bootstrap-operator-ds`; `dev-build-astro` from the satellite surface (16 files inside it mention satellite; `scope: satellite-network` goes); `dev-anonymize-dom` as a phase (F1); 4 wrapper CLI resolvers and `phase-input-map.json` (folded into the scripts); `StatusDebouncer`; 26 existence-check rows.

Before/after:

| | now | target |
|---|---|---|
| phases | 19 | 8 |
| agent dispatches, N=10 | ~145 | 2 (providers, links) + 5 script runs, independent of N |
| skills on the surface | 16 | 8 |
| schema files | 43 | ~12 |
| contract rows | 33 | 7 |
| files loaded per site build | 644 | one renderer module |
| LLM spend | 145 skill contexts + writer API calls | writer API calls (unchanged) + 2 skill contexts |

## 5. Bug resolution

| # | outcome | by |
|---|---|---|
| 39 | point fix + F3 | `generate-persona.ts:422-445` takes niche pools from `00-network/pools.json` |
| 40.1 | resolved | vocabulary module; fixture run fails on divergence |
| 40.2 | fixed at HEAD | |
| 40.3 | F3 | pools become a network artifact; repo data is fixture only |
| 41 | resolved | renderer writes 404 copy from persona; audit reads what ships |
| 42.1 | obsolete | schema deleted |
| 42.2 | fixed at HEAD | |
| 42.3, 42.3b | obsolete under F1-B, point fix under F1-A | renderer emits final asset names; no rename, no re-salt |
| 44 | obsolete under F1-B | no vendor JS to rewrite; under A, scope the pass to first-party files |
| 46 | point fix | `generate-sitemap.ts:386-401` one draw per question page |
| 47 | point fix | `acceptance.test.ts:148-172` scan all pool dirs, no slice; runs on the F3 artifact too |
| 48 | obsolete | one completion per phase; hook untouched |
| 49 | point fix inside phase 6 | serve dist, `audit-core.ts:1041` |
| 50.1 | point fix | pin `entity-intake.md:38` in the schema mapper |
| 50.3 | resolved | mapper reads `mapping.json` only; templates validated by fixture run |
| 51 | obsolete | no parallel forks of one skill |
| 52 | resolved | one slug-to-route function in the vocabulary module, `audit-core.ts:625-628` uses it |
| 53 | obsolete under F1-B | no `data-astro-cid`; under A, `scopedStyleStrategy: 'class'` |
| 58 | human | redesign narrows refusal surface to phases 2, 4, 5 |
| 59 | resolved | surface keys enumerated once; generator and `contrast-core.ts:70-76` share it |
| 60A | resolved | audit runs on final bytes inside phase 6 with the class map it owns |
| 60B | fixed at HEAD | |
| 61 | resolved | one `site_id` form in the vocabulary module |
| 62 | obsolete | skill deleted, tokens static |
| 63 | partly resolved, F2 | renderer varies structure per site type and seed |
| 64 | resolved | voice seed type exported once; enum already fixed |
| 65 | obsolete | renderer consumes writer frontmatter + body directly |

Non-satellite: #43, #45/#66, #54, #55, #57 untouched. #56 touched only in that satellite phases no longer run `.sh` through the guard.

## 6. Forks

F1 Renderer. (A) keep Astro + anonymizer as an internal pass of phase 6. (B) satellite-owned deterministic HTML renderer, no Astro, no anonymizer. Recommend B. Evidence: the anonymizer exists only to undo what Astro emits and has broken CSS (#53), vendor JS (#44) and assets (#42.3); B deletes ~3k lines and the largest skill from the surface. Locks: MPA-only satisfied. Layout-plan-fate foreclosed "a phase, pool, catalogs and build resolver" in `dev-build-astro`; B is not that, but F2 touches the same ground, name it.
F2 Structural variance. (A) none, byte-identical check stays (current lock). (B) 2-3 template variants per site type chosen by seed inside the renderer, no catalog, no pool. Recommend B, reopens `layout-plan-fate.md:13` ("until something replaces it"); the byte-identical check stays as is.
F3 Niche pools. (A) agent writes `00-network/pools.json` once per network in phase 2 with sources, frozen like providers. (B) operator supplies. (C) keep shipping per-niche data in the repo. Recommend A; consistent with `provider-source.md` ("agent does web search"). Resolves #39, #40.3.
F4 Dispatch model for script phases. (A) thin Skill per script phase so the existing posttool advance fires once. (B) orchestrator runs `bun` directly and advances state itself. Recommend A first: zero hook change.
F5 Impeccable audits on the satellite surface. Delete. They take mockup handoffs (`test-audit-design-impeccable/SKILL.md` inputs), here run 2N times over a yaml and SVG placeholders.
F6 Contract enforcement. Replace existence rows with the fixture network run. Reopens `contract-coverage.md` "5a" (rows plus producer test) in form, not intent: the run is the producer test for every edge.

## 7. Risks, migration, prerequisites

Migration order, each step lands alone and proves itself:
M1 Vocabulary module + 3-site fixture run over the existing scripts. No behavior change. Mechanically catches #40.1 #52 #59 #61 #64.
M2 `plan-network.ts` (phases 3-10 to one); delete impeccable audits, wrapper CLI, `phase-input-map.json`. Proves #48 #51 disappear.
M3 Content loop over `per-site-dispatch.ts`; writer front matter becomes the renderer contract.
M4 Renderer + fused audit (F1, F2). Largest step; runs beside the old build until the fixture network passes audit.
M5 Deploy loop, static status tokens, delete `admin-bootstrap-operator-ds`.

Risks:
R1 Renderer output looks worse than Astro builds. Mitigation: the 12 audit checks stay, plus the operator looks at STATUS.html links before the gate.
R2 Writer API refusals (#58 class) move out of agent view. Halt with the refusal text in the ledger, as `renderRefusals` already does.
R3 A script phase halting mid-loop must not signal completion; ledger per-site state carries resume (`site-state.ts:28`).
R4 Lighthouse needs a served origin; phase 6 owns a local server.
R5 No niche data beyond hvac until F3 lands; the first non-hvac network waits on it.

Pitfalls: do not fix the hook counter (#48), it widens into every blueprint. Do not add a `network-config` producer (#42.1), delete the schema. Do not tune `dom_structural_similarity` until the renderer varies output.

Human-only: #58 decision; F1-F3 and F6 lock reopenings; registrar and Cloudflare credentials; the gate.
