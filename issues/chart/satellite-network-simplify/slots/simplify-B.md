# Satellite simplification — slot B

Inspected 2026-09-25 at unchanged HEAD `58f525efbe344374d8804844e1ca75a1a61e0ce3`. Read the named verification inputs and live sources. No other simplification positions or merged map read in this round. Recommendations below are proposed changes, not implemented fixes.

**Yes, the bug stream is systemic. The simplest defensible change is to stop using separate agent dispatches to translate deterministic artifacts. Keep agents for research, writing, design/build and independent visual judgment. Keep the existing state, approval and deployment guarantees.** A universal template renderer or a larger all-purpose agent would simplify the diagram without establishing a simpler, reliable product.

## 1. Core that stays

- **K1 — Real client-connected properties and truthful identity.** Four supported site types, real operator-supplied partner identity, purposeful client links, sourced authority material and publishable content. Blueprint `.claude/workspaces/seo/blueprints/satellite-network.md:93,97`; link and schema stages `:35–51`. Research produces frozen provider facts with source/date, without an extra approval step. No fabricated reviewers or review-rating markup. Preserve `CLIENT_NOT_RANKABLE` and evidence-backed criteria: `issues/closed/review-lane-provenance/chart/forks/provider-source.md:16`, `review-markup.md:17`.
- **K2 — Functional, individually designed static sites with explicit public URLs.** Preserve MPA-only generation, content/schema/link integrity, images, responsive presentation, contrast and final-artifact audits. `issues/closed/astro-mpa-default/chart/forks/route-model.md:19`; blueprint `:129–163`; `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:125–134`. Distinct sites are an intended outcome, but a new graded visual-similarity guarantee is **not** currently locked: layout-plan retirement explicitly accepted its absence.
- **K3 — DOM differentiation and deployment evidence remain until explicitly changed.** Retain final-output inspection, anonymizer baseline hash, required site URL, fresh readiness and mandatory liveness. Preserve the accepted limitation that the hash does not prove reproducibility from source. `issues/chart/satellite-network-operations/forks/agreed-mechanisms.md:9–18`, `provenance-gate.md:12`, `liveness-required-flag.md:12`.
- **K4 — Operator authority and recoverable operations.** Status before the human gate, approval before deployment, account-specific domain purchasing approval, partial success recording, selective resume, republish and cadence. Blueprint `:109–111`; `.claude/workspaces/seo/satellite-network/runbook.md:49–66`; `.claude/skills/dev-cf-domain-purchase/SKILL.md:55–61`. Preserve the shared site-state authority and operator-gated republish edge, not hand-edited ledgers.

## 2. Complexity and cost inventory

| Surface | Current measured structure / consequence |
|---|---|
| Top-level phases | 19: fourteen per-site phases, provider discovery, two status phases, foundation and human gate. Blueprint `:9–88`. |
| Nominal agent dispatches | `14N + 3` for N sites, before nested build batches, retries, repairs and bootstrap. Foundation/human gate excluded. Through preapproval: `12N + 2`. Domain dispatch may already be consolidated in practice, so these are manifest-derived estimates, not telemetry. |
| Handoffs | Approximately one per skill dispatch, each with log/output rules. Scope changes and per-site copies repeat the same data. |
| Artifact map | `phase-input-map.json`: 14 rows, 33 input references, 19 distinct path templates. It is a hash-input map, not an executable producer graph. `orchestrator-wrapper.ts:85–121`. It omits a concrete anonymizer-config producer. |
| Schema surface | Seven JSON schemas under `satellite-network/schemas`, plus 17 `*schema*.json` files across persona, anatomy, page-schema, writer, anonymizer and audit. This is a scoped count, not all reached dependencies. Counts alone do not justify deleting boundary validation. |
| Duplicated authority | Archetypes: persona generator `:12` versus anatomy `data/archetype-route-keys.json:6`. Voice: persona schema `:70` versus network `voice-seed.schema.json:7`. Site identity: writer `scripts/per-site-dispatch.ts:158,167` versus audit `scripts/audit-core.ts:1251`. Routes: sitemap `url_path` versus audit terminal-slug joins `:584–625`. |
| Completion paths | Pretool handoff/output authorization, Skill receipt, SubagentStop correlation, common completion, then phase progression. `.claude/settings.json:126,152`; `.claude/hooks/posttool/skill-completion.ts:5`; `.claude/hooks/posttool/posttool-core.ts:369–405`. Per-dispatch completion is mistaken for phase completion on nonparallel repeated phases. |
| Existing reuse | Ledger input-hash skip/resume already exists, `orchestrator-wrapper.ts:113–121,229–275`. Improve its complete input declarations rather than introducing another cache. |

Largest costs are repeated agent context loading and contract reconstruction, generated Astro/code repair, duplicated design/image reviews, browser/Lighthouse work and rebuilding downstream artifacts after upstream edits. No token/time/currency measurements were supplied. Dispatch reduction is measurable; monetary savings need a same-input replay including repair effort.

## 3. Root causes

- **S1 — Incompatible interfaces with no executed boundary proof.** Writer produces `weave-manifest.json` and Markdown (`write-satellite-content/scripts/per-site-dispatch.ts:123,165`), while generic build describes `manifest.yaml` and composition inputs (`dev-build-astro/SKILL.md:35,48`). The agent becomes an undocumented converter. More schema prose will not repair this.
- **S2 — Sample data masquerades as a general planner.** Niche/geography pools are HVAC/Phoenix; names ignore niche, QA slugs/questions are separately sampled, and parent assignment is positional (`arch-define-entity/scripts/generate-persona.ts:422`; `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:276,358–417`).
- **S3 — Multiple owners modify or interpret the same artifact differently.** Build emits `_assets`, transformer expects `_astro`, scope attributes disappear while CSS still targets them, and audit silently loses nested routes. Different directories and IDs become competing authorities rather than representations of one authority.
- **S4 — Execution topology leaks into correctness.** `posttool-core.ts:392` advances the current snapshot, not necessarily the completing phase. Shared scratch lacks invocation isolation. Fewer dispatches reduces exposure but does not fix either invariant.

## 4. Target process: ten phases, fewer agent boundaries

| Phase | Actor | Work / durable output |
|---|---|---|
| P1 Prepare | Script, once/network | Validate config; initialize existing ledger and per-site roots. Do not change site IDs or fabricate intake. |
| P2 Research | Agent, once/network | Existing frozen provider dossier plus a small frozen niche/geography vocabulary input: legitimate naming options and linked question/topic records. No new operator-authored data-pack requirement. |
| P3 Plan | Script, loop over sites | Persona, sitemap, JSON-LD skeleton and link allocation from validated inputs. Preserve current artifacts initially. Compile currently prose-driven schema/link rules where needed; they are not magically existing functions. |
| P4 Write | Agent, once/site | Produce content against the canonical sitemap and link/schema obligations. Keep factual/provenance checks. Checkpoint completed pages so a large site can resume without rewriting all pages. |
| P5 Design and build | Agent, once/site | One explicit satellite route owns tokens, image-slot orchestration, components and page assembly. Invoke existing image/build tools directly. Consume the actual satellite writer interface; generate Astro source and real build output. No mockup extraction or generic writer-manifest pretence. |
| P6 Verify | Script, loop over sites then network | Build completion → anonymize → final HTTP-served functional/contrast/Lighthouse checks → network comparison → readiness and status. Halt on missing coverage. Record each existing ledger substep separately for selective retries. |
| P7 Rendered review | Independent agent, once/site | Review final rendered pages and imagery, not merely intermediate tokens. Supply peer-site overview for differentiation judgment. Reuse impeccable guidance. Review failures return to the responsible site step and invalidate affected evidence. |
| P8 Approve | Human | Existing fresh readiness/checkpoint gate, with rendered review evidence and status. |
| P9 Domains | Existing agent route, once/network | Use the already declared per-network domain route, account readiness and purchase approvals. Preserve sequential purchasing and per-site repair. |
| P10 Publish | Script, loop over approved sites | Existing deploy core, hash check and mandatory liveness. Preserve partial successes; regenerate status and record cadence/handoff. Do not recreate domain purchasing in a new CLI. |

The supervisor owns aggregate phase advancement. Workers own only their declared site outputs and dispatch-private scratch. Calls within a script phase are ordinary functions/commands, not nested skill dispatches. Keep existing phase-log events for built/audited/domain-ready transitions. Macro phases must not make the network one indivisible retry.

**Count target:** 19 → 10 top-level phases. Nominal agent dispatches `14N+3 → 3N+2`, plus four network script commands (P1/P3/P6/P10) and the human gate. For N=10: 143 → 32 agent dispatches, excluding nested work and repairs in both cases. Before approval: 122 → 31. These are target boundary counts, not a claimed 78% token saving. Large-site page batching can add calls; avoid hiding that cost. P9 already supports per-network mode (`dev-cf-domain-purchase/SKILL.md:25–43`).

### Authority and deletion

- **T1:** Config owns operator facts/site identity; frozen research owns observed facts and vocabulary; sitemap owns route IDs; ledger owns execution state. Import one archetype/voice/page-kind definition at actual consumers. The writer and auditor bind canonical `site_id` and `url_path`, never folder aliases. Keep separate facts, state and artifacts rather than one giant mutable network JSON.
- **T2:** P3 calls deterministic planners directly. Delete satellite dispatch/handoff/context boundaries for persona, IA, schema and link planning, not reusable skill implementations used elsewhere. Remove duplicated voice conversion and archetype lists after consumers migrate. Runtime vocabulary replaces niche pool selection, with HVAC fixtures retained as tests.
- **T3:** Delete satellite reliance on generic mockup extraction and imaginary writer manifests. P5 keeps design freedom and Astro tooling with a literal satellite content adapter, not a catalog of fixed site templates. Do not restore the retired layout plan/pool/catalog/resolver.
- **T4:** Replace two per-site intermediate impeccable dispatches with one final rendered review; retain cheap intermediate schema/token/image checks in scripts. Render STATUS deterministically with shipped operator-tooling styling, removing the satellite bootstrap prerequisite. Do not delete `admin-bootstrap-operator-ds` globally without checking other consumers.
- **T5:** Replace the satellite string input map and separate resolver registry with a small typed list of the actual script steps and their input paths, used by execution and existing input hashing. This is not a new general dependency-graph discovery tool. Keep output schemas where artifacts cross agent/script or persisted-state boundaries. Initial migration keeps directory names and artifacts; deleting every intermediate file is neither necessary nor safe.

## 5. Intake disposition under this proposal

“Resolved by redesign” means covered by a specified target change and acceptance proof, not fixed merely by renaming phases.

| Report | Disposition and required work |
|---|---|
| #39 | Redesign T1/P2: niche-bound naming inputs, real identity overrides preserved. |
| #40 | Wiring already delivered. Remaining vocabulary/coverage resolved by P2/P3 and shared archetypes; missing inputs fail before planning. |
| #41 | Point fix: separate operational 404 evidence from editorial overlap. Unique copy alone does not repair the denominator. |
| #42 | Audit root delivered. P6 owns full anonymizer config. Asset-directory mismatch and substring reference corruption still require concrete transform fixes. |
| #44 | ClientRouter premise delivered. Remaining supported-JS handling needs fixtures and precise unsupported-construct halts, not blanket vendor skipping. |
| #46 | Redesign P2/P3: question/slug/topic is one record, parents follow explicit membership. |
| #47 | Runtime pool-smell gate becomes obsolete when those production pools leave the route. Keep semantic research review and numeric-boilerplate regressions on new inputs. |
| #48 | Point fix/invariant: dispatch-phase identity plus aggregate completion. P3/P6 consolidation alone is insufficient. |
| #49 | Point fix: loopback HTTP transport with server teardown; halt-code repair already delivered. |
| #50 | Reviewer pool delivered. P3 compiles schema recipe; explicitly fix top-entity ordering and absent-intake hash canonicalization, implement promised audit binding. |
| #51 | Point fix: unique dispatch/attempt scratch for P2/P4/P5/P7/P9. Site-level grouping does not isolate simultaneous sessions. |
| #52 | Redesign T1: route-key join and exact planned/rendered coverage, including duplicate terminal slugs. |
| #53 | Point fix: preserve CSS scope relationships across transformation; render before/after regression. Deterministic rendering would not remove this defect generally. |
| #58 | Delivered factual changes preserved. No new “declined” lifecycle state or promise that models never refuse. |
| #59 | Compatibility fix still needed for retained old token files. Keep closed roles by default; do not accept extra text-bearing surfaces without measuring them. |
| #60 | Hashing conflict already delivered. P5 must emit the required carrier contract; P6 checks the final output. |
| #61 | Redesign T1: canonical site identity shared by writer, ledger and audit; reject mismatched evidence. |
| #62 | Obsolete on this route once STATUS uses shipped styling and drops bootstrap. Shared bootstrap defects outside satellite remain separate. |
| #63 | Retired layout-plan wiring remains obsolete. P5 removes unowned build improvisation, but visible variation requires P7 evidence. Existing digest is exact shape identity; changing its gate needs Q3 below. |
| #64 | Enum delivered. Voice appendix resolved by T1/P3 consuming one actual voice shape. |
| #65 | Redesign P5/T3: explicit satellite writer-to-build interface; no invented intermediary. |

Non-satellite: **#43** untouched classifier repair; **#45/#66** untouched updater ownership; **#54** untouched generic extraction repair; **#55/#56** fewer satellite dependencies on generic extraction batching, but their shared batch/guard defects remain; **#57** untouched website path repairs. Do not claim these fixed by removing a caller.

## 6. Material operator forks

- **Q1 — Site creation boundary. Recommended:** agent-led site design/build using a direct satellite adapter (P5). Alternative: fixed deterministic renderer. The latter reduces code-generation cost but needs a defined design language, limits variety and creates a new renderer to maintain. Evidence: existing writer/build mismatch above; `layout-plan-fate.md:12` forecloses restoring catalogs/resolvers. **Reopens that lock only if the alternative reinstates that architecture.** The recommended route does not.
- **Q2 — Review allocation. Recommended:** one independent final rendered review/site plus script checks at intermediate boundaries. Alternative: retain two intermediate agent audits as well. Evidence: blueprint `:32,47` versus transformation after them `:59`. This changes blueprint review placement, not approval authority. Prove coverage of design-system and image concerns before deleting their dispatches.
- **Q3 — Structural similarity. Recommended:** keep the locked digest gate initially, label its exact-identity meaning, use P7 for qualitative differentiation; calibrate any replacement on known similar/different rendered examples. Alternative: replace now with structural shingles. **Replacement reopens layout-plan-fate.md:12, “stays as is.”** Same numeric threshold on a different metric is not evidence.
- **Q4 — Status personalization. Recommended:** fixed shipped operator-tooling styling. Alternative: retain generated operator DS in a consumer-owned namespace. `.claude/skills/cast-satellite-status-report/scripts/preflight.ts:16` currently blocks on missing DS. This replaces the satellite chart's bootstrap-as-owner assumption, not the site's creative design system.
- **Q5 — Anonymization scope. Recommended for this pass:** retain and repair it. Alternative: remove post-build mutation and change the fingerprint guarantees to source-time choices. That could remove a major failure class, but it changes a core current guarantee and **reopens satellite-network-operations' hash/baseline contract**. Do not silently delete the generator gate or move audit ahead of transformation.

## 7. Migration, proof and risks

- **M1:** First build boundary fixtures using actual validators and producers, with all four site types, non-HVAC inputs, nested routes and a real Astro build. Exercise anonymization and final HTTP audit. Replay recorded provider/model outputs only in deterministic tests; label them as such. A script-only fixture is not proof that real agents follow the new process.
- **M2:** Repair canonical identities, voice/QA records, transform safety, audit coverage/transport, completion correlation and scratch isolation independently. They protect current consumers immediately. No live framework-update or broad state migration is required.
- **M3:** Introduce P3 and the explicit P5 route on a fresh disposable network; run one real agent replay and independent rendered review. Compare elapsed time, agent input/output tokens, tool/API spend, failed checks and repair cycles with the old route. Hold content size/page counts constant. Only then remove redundant satellite dispatches and adopt the ten-phase blueprint.
- **M4:** Existing networks finish or resume under their recorded phase contract. New networks use the new route. Do not reinterpret old phase numbers, rebuild live sites automatically or invent missing identity. Preserve the existing load-time config gate; a config migration walk is foreclosed by `satellite-network-operations/forks/config-migration.md:12`.
- **R1:** Bigger agent tasks can increase context and repair costs. Keep content separate from design/build, persist page/site checkpoints, and send only failed units back. Retain independent evaluation.
- **R2:** Build and anonymize must be ordered per site. Blueprint `:58` currently permits concurrency; `:156` is anonymize→audit, not a build→anonymize barrier. The new script sequence must express both dependencies.
- **R3:** Domain changes invalidate the required `site_url`, build and audit. Confirm planned names before P5; availability/purchase changes after approval cannot reuse stale readiness. Preserve purchase approval and account identity.
- **R4:** Do not expand this into a general workflow engine, automatic contract-graph tool, source-rebuild provenance subsystem or updater redesign. Those add independent scope and some are explicitly foreclosed.

**Human prerequisites:** operator chooses the forks, supplies truthful partner identity and design direction, approves the finished network and any purchases, and supplies/authorizes the existing hosting/registrar accounts. Agent gathers provider evidence under the locked research process. Missing ranking evidence remains an operator decision when `CLIENT_NOT_RANKABLE` fires. No new paid service is required by the simplification itself.
