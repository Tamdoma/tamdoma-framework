# Independent territory map B: reports #39–#66

## Basis and destination

Make the framework's supported workflows complete from their declared inputs, preserve rendered behavior through transformation, and report failures against the correct artifacts and run identities. These reports do not form one implementable chart. The destinations below separate independent outcomes and preserve existing operator decisions.

Inspected HEAD: `58f525efbe344374d8804844e1ca75a1a61e0ce3`, 2026-09-23. Read all 28 mirrored reports, reference-index grounding, relevant AREA files, LESSONS, live producers/consumers and prior chart decisions. No A position files read. No repository files edited. Paths below are repository-relative. Line references identify the inspected version, not the report's older version.

Evidence labels: **measured** means a bounded local execution, **live** means a defect supported by current source but not a complete consumer replay, **fixed** means the reported mechanism has changed, and **decision** means the requested behavior conflicts with or extends a taken contract. Reported network scores and consumer incidents remain reporter evidence unless explicitly measured here. I did not run a live updater, live hooks against repository state, a network build, or deploy.

## Report disposition at HEAD

### R39 — Persona names ignore the business vertical: live → D1

`.claude/skills/arch-define-entity/scripts/generate-persona.ts:422` returns a supplied business-name override, otherwise chooses an archetype name pool and one of fixed name templates. The topic selection at `:435` is from that pool, not a niche-specific source. `.claude/skills/arch-define-entity/data/name-pools/clinical.json:128` contains Home Care, Repair, Installation, Maintenance, Kitchens and Baths. Thus the automatic path can give an unrelated trade name to another niche. Explicit overrides avoid this one path, not the general defect. `voice-pool-niche-neutral` addressed voice phrasing, not this name generator. Do not file that closed work as a fix for naming.

### R40 — Anatomy producer/blueprint mismatch: partly fixed, live residual → D1

The old `arch-create-ia` routing and site-tree artifact complaint is superseded. `.claude/workspaces/seo/blueprints/satellite-network.md:22` now names `arch-differentiate-satellite-anatomy`, and `.claude/workspaces/seo/satellite-network/phase-input-map.json:9` uses its sitemap artifact. Provider generation now reads the frozen provider dossier through `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:335`.

The vocabulary and coverage problem remains. The persona generator's archetypes at `.claude/skills/arch-define-entity/scripts/generate-persona.ts:12` differ from `.claude/skills/arch-differentiate-satellite-anatomy/data/archetype-route-keys.json:6`. Pool selection still uses the persona archetype, `generate-sitemap.ts:375`. Shipped slug/topic pools are HVAC-specific. The same function unconditionally reads geographic neighborhoods at `:358`, even for page mixes that do not need them, and reads niche QA pools at `:359`. An unsupported geography can fail before the more informative `SLUG_POOL_MISSING` branch. This is not fixed by changing the blueprint name alone.

### R41 — Shared 404 dominates editorial overlap: live → D4

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:475` builds content/structural evidence from HTML files and `:576` enumerates all HTML. The common-shingle suppression at `:630` is not a system-page exclusion. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:87` preserves an existing override and `:95` prescribes the shared default 404. A correct fallback page can therefore influence the cross-site editorial score. The report's exact score was not replayed. Removing the required 404 or authoring artificial variation solely to defeat a metric is not a sound repair.

### R42 — Anonymizer handoff, asset directory and reference rewriting: partly fixed, live residual → D3

The claimed audit-root disagreement is fixed: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:556` resolves `07-build/dist` and its summary beside that directory. `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:38` places artifacts at `dirname(dist)`.

Three residuals remain. `run-pipeline.ts:205` requires a parsed config. `.claude/skills/dev-anonymize-dom/schemas/network-config.schema.json:5` requires seven fields, while `.claude/skills/dev-anonymize-dom/data/network-config-coordination.json:33` assigns the filename-ledger path to the orchestrator. The inspected blueprint/phase map provides no concrete producer for that complete config. Second, `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:90` emits `_assets`, but `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts:7` assumes `_astro` and renames it unconditionally at `:12`. Third, `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:25` performs repeated unrestricted substring replacement, with directory and file mappings combined at `:168`. Already-renamed directory references can be changed again. These are separate interfaces inside one transform outcome.

### R43 — Shell separator reconstruction crashes: measured, duplicate prior scope → D6

Calling the pure `classifySpecBashMutation` export with `comm <(ls | sort) && ls .spec/x` throws a null-match TypeError. The simpler `comm <(ls) && ls .spec/x` returns normally. `.claude/hooks/validation/classify-spec-bash-mutation.ts:781` reconstructs separator offsets from transformed segments and non-null-asserts the match at `:786`.

This belongs with the already taken crash-only repair in `issues/chart/hooks-reports-import/forks/bash-scan-crash.md:12`. That decision explicitly preserves opaque-interpreter policy. The process-substitution case is a current missing regression, not permission to reopen every Bash restriction.

### R44 — Guaranteed ClientRouter incompatibility: fixed for current generation; legacy residual → D3 Fog

`.claude/skills/dev-build-astro/libraries/view-transitions-guide.md:5` now specifies MPA-only generation. `issues/closed/astro-mpa-default/chart/forks/route-model.md:19` forecloses SPA opt-in. The report's default-build premise no longer holds.

`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:178` still requires supported literal selector forms and `:327` processes every JS asset. Existing router-bearing sites or other dynamic class APIs may still fail. That is a compatibility boundary to characterize against supported MPA output, not grounds to restore ClientRouter or skip all JS verification.

### R45 — Snapshot deletes consumer additions: operator decision → D11

`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:185` derives owned top-level paths from installed/incoming trees. `:263` detects committed local changes against the installed release, `:390` stops unless overwrite is selected, and `:393` performs `checkout --no-overlay`. Git explicitly removes tracked paths absent from the selected tree in this mode. This is intended replacement behavior, not a forgotten merge implementation. Default stop and destructive overwrite must not be conflated.

`issues/closed/framework-update-snapshot/chart/forks/ownership.md:10` owns shipped top-level paths and forecloses per-file ownership and root JSON merging. The new report supplies evidence that the earlier assumption about consumer additions needs reconsideration. #66 requests the same ownership change. No updater was run in this review.

### R46 — QA slug, question and parent describe different things: live → D1

`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:382` samples slugs separately from question text at `:386`. `:403` selects the independent slug and `:417` attaches the question. Parent assignment at `:276` is positional rather than question-topic membership. Independent random draws cannot preserve semantic association. This remains after provider-dossier changes.

### R47 — Pool-smell check misses repeated scaffolding: live, obsolete provider subclaim → D1

`.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts:146` scans slug/topic pools, while `:172` groups the first five alphanumeric words, retaining numeric variation. QA/geography pools are not covered by that scan. Numerically varied boilerplate can evade it. Provider pools have since been replaced by real provider dossiers, so do not rebuild or extend that deleted synthetic-provider path. Passing a string heuristic is not evidence of good editorial variety.

### R48 — Per-site completion advances workspace phase: partly protected, live residual → D5

`.claude/hooks/posttool/posttool-core.ts:148` resolves the handoff's phase. `:369` already delegates parallelizable-phase completion to the orchestrator, so the blanket claim that every site advances every phase is too broad. However, several repeated per-site phases in `.claude/workspaces/seo/blueprints/satellite-network.md` are not marked parallelizable, including design-system audit, image stages and content weaving.

For nonparallel phases, `posttool-core.ts:392` advances the current snapshot, not explicitly the matched handoff phase. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:321` validates that snapshot against its own phase array, not against the completing dispatch. Repeated or stale completion can therefore act on a later current phase. Per-dispatch idempotence in the skill-fork-lifecycle work does not establish aggregate per-phase completion.

### R49 — Lighthouse receives file URLs: live, prior repair incomplete for this symptom → D4

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1037` invokes Lighthouse on `file://${resolve(filePath)}`. It now includes the crash-reporter flag, accepts valid JSON on the selected nonzero-exit case, and uses `LIGHTHOUSE_RUN_FAILED` at `:1047`. Those parts of the report are superseded by `issues/chart/satellite-network-operations/forks/agreed-mechanisms.md:17`. The URL transport remains wrong for Lighthouse's supported navigation URL protocols. Upstream source: [GoogleChrome Lighthouse URL utilities](https://github.com/GoogleChrome/lighthouse/blob/main/core/lib/url-utils.js), read 2026-09-23. No full Lighthouse run was claimed here.

### R50 — Schema recipe contradictions: partly fixed, live residual → D2

The reviewer-name pool and fabricated review-author path were removed by review-lane-provenance. Do not restore them. Remaining contradictions are concrete: `.claude/skills/arch-discover-page-schema/entity-intake.md:38` describes a digest over optional intake without an explicit absent-intake serialization. `.claude/skills/arch-discover-page-schema/templates/local-qa-topic-cluster.json:5` starts with Organization, while its CollectionPage is later and `.claude/skills/arch-discover-page-schema/process.md:28` requires the first entry to match the mapped top entity. The analogous geo-cluster template has the same ordering issue. `process.md:57` promises audit re-derivation of the identity hash, but the audit has no corresponding check. This is an executable contract gap, not a need for more generated reviewers.

### R51 — Shared scratch names collide: live isolation gap, incident not rerun → D5

`.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json:5` and `worker-interactive.json:5` carry the same host scratchpad path. `.claude/skills/_shared/scripts/inject-context.ts:213` supplies handoff context without allocating an invocation-private scratch directory. Current parallel instructions do not establish one either. Shared host scratch is not an isolation guarantee. The report's overwrite incident was not recreated. Distinct output grants do not protect temporary files used outside those outputs.

### R52 — Audit joins nested routes by bare slug: live → D4

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:584` matches HTML route keys against sitemap slugs and drops unmatched entries. `:625` derives route-like keys from HTML paths. A fallback at `:602` only addresses the all-unmatched case, not partial loss or duplicate terminal slugs under different parents. Link evidence at `:692` inherits the identity mismatch. A successful partial audit must not conceal planned pages it never checked.

### R53 — Fingerprint stripping disables scoped styles: live → D3

`.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts:26` visits HTML only and `:36` removes configured attribute prefixes. The configured Astro prefix can be a CSS scope selector target. This pass does not rewrite the matching CSS. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:66` checks fingerprint absence, which cannot prove CSS still matches. Astro documents `attribute` as its default scope strategy: [configuration reference](https://docs.astro.build/en/reference/configuration-reference/#scopedstylestrategy), read 2026-09-23. Router removal does not fix this independent styling failure.

### R54 — Template-family extraction violates section shape: measured → D10

`.claude/skills/dev-build-astro/scripts/extract-template-family.ts:316` emits hero heading/body but not the required subheadline. `.claude/skills/_shared/schemas/section-shape-contract.ts:125` requires heading, eyebrow and subheadline. The fixture runner, executed with temporary output outside the repository, exits 1: `fail-field-empty` passes, but `fail-shape-mismatch/services` produces `SECTION_FIELD_EMPTY plumbing/hero:hero:eyebrow` instead of `SECTION_SHAPE_MISMATCH`. Its intended positive coverage is not reached in that run. `package.json:53` has an explicit test command, but `:79` does not include it in framework verification. Neither weakening required fields nor inventing eyebrow copy is justified.

### R55 — Batch worker receives no items or unresolved reads: live, generator-existence claim wrong → D7

`.claude/skills/_shared/scripts/make-batch-handoffs.sh:102` exists and copies unit fields into canonical `work.items`. `.claude/skills/_shared/scripts/inject-context.ts:147` defaults absent work items to an empty array and can skip missing read mappings. `.claude/skills/dev-extract-batch/SKILL.md:13` does not declare batch read mappings while its body expects spec-path reads. `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:133` describes units without that expected `spec_path`. The shell helper preserves fields that exist. It cannot invent a missing producer field. `.claude/skills/_shared/scripts/check-batch-reads.ts:25` accepts the absence of the reads declaration, leaving this combination unchecked. Do not add a second `inputs.units` compatibility schema to conceal it.

### R56 — Canonical batch helper denied by Bash policy: partly measured → D6

The pure classifier denies a `bash ...make-batch-handoffs.sh` invocation targeting real guarded workspace deliverable/handoff paths. `.claude/hooks/validation/classify-spec-bash-mutation.ts:62` trusts Bun/Node runners, not Bash, and `:935` governs unknown guarded commands. A synthetic `.spec/x` argument is not equivalent to an actual guarded family and was allowed.

The reported globbed `grep -h page_type .spec/workspaces/website/deliverables/content/service-pages/*.md` was allowed in the direct probe. Do not claim a universal glob-read defect. `git add -f` is an index mutation, not a read-only command. Opaque Python restrictions are deliberate under the existing crash-only decision, not collateral permissions to remove. The actionable contradiction is the framework prescribing a helper its own policy will reject.

### R57 — Declared deployment path and allocator disagree with path policy: live → D8

`.claude/workspaces/website/blueprints/local-business-website.md:930` and `:1048` prescribe workspace `infrastructure/deploy.yaml`. `.claude/hooks/validation/validate-spec-path.ts:341` registers shared infrastructure forms, not that workspace lane, explaining warnings. Separately, `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts:42` applies filesystem `resolve()` to the supplied path. A framework virtual `/.spec/...` path then resolves outside the repository. These are producer/resolver contradictions, not an invitation to accept arbitrary OS-absolute outputs.

### R58 — Whole satellite run refused: superseded factual premise, residual operator/runtime evidence

The original fabricated-provider/reviewer workflow has changed. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:335` consumes frozen real-provider data. `.claude/skills/arch-discover-page-schema/process.md:66` resolves provider identity from it. `issues/closed/review-lane-provenance/chart/forks/provider-source.md:16` locks agent web research with sourced facts and no approval gate. `forks/review-markup.md:17` removes Review/reviewRating/Person markup and requires an evidence-based client-ranking halt.

The old refusal is not a deterministic current-code reproduction, and an instruction promising that a model can never refuse would not be a repair. Check a current supported run before carrying residual refusal-handling work into a destination. Existing explicit refusals and HALTs should be preserved. No new credentials, fabricated identities or model-policy bypass are prerequisites.

### R59 — Shipped design-system colors rejected: old producer removed, consumer compatibility decision → D4

The reported `.claude/shared/design-systems/medical_aesthetics` pool is absent after layout-plan retirement. Thus the shipped-pool contradiction is no longer present as stated. Existing consumer token files can still fail: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:70` requires exact key sets, and `:98` applies them to surface and foreground maps. Decide whether extra surface roles are supported before changing that contract. Simply ignoring a surface used behind text could turn a compatibility fix into missing contrast coverage.

### R60 — Anonymizer hashes required semantic classes: fixed

`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:310` excludes `isSemanticCarrierToken` from the mapping. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:11` imports the same carrier contract. This repair is in commit `9833a99c5` (`anonymize-contrast-carrier-conflict`). The audit still checks carriers at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:902`, as intended. Do not reopen a choice between preserving classes and removing the audit on the strength of the old report. This does not fix #53's unrelated scope attributes.

### R61 — Dilutor provenance compares inconsistent site identities: conditional live defect → D4

`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:158` writes the handoff site ID into provenance entries and `:167` into the manifest. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1251` instead keys the lookup with the audit's external site ID at `:1261`. Matching IDs pass. A folder alias such as `site-1` versus a canonical ID fails even if the manifest is internally consistent. Therefore “every run fails” is too strong, but the interface requires one explicit authority. Dropping site identity from the key would permit wrong-site evidence.

### R62 — Operator design-system bootstrap cannot use declared output: live, prior fixed disposition incomplete → D9

`.claude/skills/admin-bootstrap-operator-ds/SKILL.md:37` targets `.claude/shared/design-systems/_operator`. `.claude/hooks/validation/validate-handoff-schema.ts:1484` applies output path policy, and `.claude/hooks/infrastructure/path-security.ts:98` does not generally admit that generated-data destination. Changing `output_scope` to shared does not legalize an arbitrary `.claude` path. The skill's scripts directory has no implementation beyond `.gitkeep`, so a supposedly equivalent script lane is not a current escape route.

`issues/chart/satellite-network-operations/CHART.md:25` called this fixed because a bootstrap owner exists. Existence of a manifest is weaker than a handoff that passes the actual dispatch boundary and provisions the artifact. Carry this as missing evidence/repair of that outcome, not a duplicate leaf claiming the owner does not exist.

### R63 — Generic layouts pass a weak structural metric: obsolete wiring, live metric, operator decision

`issues/closed/layout-plan-contract/chart/CHART.md:6` records deliberate layout-plan retirement. Its Off route section explicitly defers a replacement structural-variance gate. Current `.claude/workspaces/seo/satellite-network/phase-input-map.json` no longer produces/drops the reported plan. Restoring the removed pool/picker is contrary to that taken decision.

The remaining measurement criticism is valid: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:642` hashes whole tag sequences and `:1299` compares sets of those digests. It measures exact shape identity, not graded visual/structural similarity. The report's ten-site screenshots, hashes and shingle figures were not independently recreated. Split its remaining asks: differentiated build authority belongs to D2 only if the operator requests it, and a newly defined similarity gate belongs to D4 only if reopened. Neither follows automatically from fixing current contract mismatches.

### R64 — Writer excludes QA page kinds: fixed primary defect, live voice residual → D2

`.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` now contains all 14 kinds, including question_detail, topic_cluster and geo_cluster, delivered by `issues/closed/satellite-page-kind-enum`. No additional enum expansion is needed.

The report's voice-shape appendix remains live. `.claude/skills/arch-define-entity/data/persona.schema.json:70` requires sentence_length_band/formality/transitions/sensory_preference/clause_depth_target, and its generator emits that shape at `scripts/generate-persona.ts:486`. `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json:7` requires vocabulary_register/sentence_length_target_cv/sentence_starter_avoidance/idiom_preference, which `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:404` consumes. Per-run improvised translation is not a declared contract.

### R65 — Satellite writer output does not satisfy build extraction: live → D2

`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:123` writes page Markdown with satellite metadata, and `:165` writes `weave-manifest.json`. It does not emit the shared writer `manifest.yaml` or guarantee the build's section field contracts. `.claude/skills/dev-build-astro/SKILL.md:35` describes writer input as containing `manifest.yaml`; `:389` and `:395` route extraction/assembly through component/composition data. The satellite phase map sends content pages, tokens and images without producing those bridging artifacts.

A skilled agent can author a bespoke build, so “no build can ever succeed” is not established. The reproducible contract defect is that the prescribed boundary leaves the agent to invent the adapter and structure. Layout-plan retirement is not a replacement producer for these inputs.

### R66 — Preserve client-owned files during update: duplicate #45 → D11

Same `computeOwned`/`--no-overlay` boundary and same taken ownership decision as R45. Treat it as additional consumer evidence for one ownership fork, not a second updater implementation. Separate committed consumer files beneath framework-owned directories from untracked/ignored collision handling, and separate whole-file ownership from edits inside root `package.json`.

## Destinations, forks and recommendations

A fork below is a proposed decision, not permission to override a taken answer. Ordinary code repairs with a clear contract do not need manufactured operator choices.

### D1 — A supported niche/geography produces coherent names and a semantically linked sitemap

Reports: #39, residual #40, #46, #47. Keep real-provider dossier decisions from review-lane-provenance.

- **D1-Q1, vocabulary authority. A recommended:** author and validate a frozen per-network vocabulary artifact, including names and linked question/topic records, then let deterministic generators consume it. Reuse the existing frozen-observation pattern where applicable. **B:** keep framework-shipped pools, explicitly enumerate supported niche/geography/archetype combinations and fail before dispatch for all others. A removes the need to maintain every niche × geography pool in framework machinery. B is smaller only if the operator accepts that limited product scope. Do not silently route unsupported niches to HVAC.
- **D1-Q2, QA identity. A recommended:** sample a record containing question, slug and topic membership together. **B:** derive the slug from each sampled question and resolve its parent from explicit topic membership. Either is valid. A preserves intentionally authored slugs and avoids separate random streams drifting apart. Declare collision handling and the effect on already published URLs.
- **D1-Q3, evidence of variety. A recommended:** deterministic validity/collision checks plus an agent's semantic sample review over all applicable pool families. **B:** deterministic repetition heuristics alone. A tests whether the outputs actually differ in meaning. Keep numerical scaffolding detection as a regression, not a style-quality certificate.

**Research:** primary local code, R39/R40/R46/R47. Operator tier: `issues/closed/review-lane-provenance/chart/forks/provider-source.md:16`. No practitioner claim is substituted for those repository contracts.

**Practitioner questions/pitfalls:** Which niche/geography combinations are actually promised today? Are already-published URLs immutable for this change? Can a name be generated or must it represent a real operator-supplied identity for a given site type? Round-robin parent assignment, unconditional neighborhood reads, and numeric uniqueness must not disguise semantic defects. Existing provider facts remain sourced data, not new name-pool entries.

### D2 — Satellite content and schema reach the build without an invented intermediary

Reports: residual #50, voice appendix #64, #65. #63's differentiation request is an optional operator reopening, not a carried requirement.

- **D2-Q1, build boundary. A recommended:** add an explicit satellite-to-current-build adapter producing the required manifest, section data and composition/component inputs, with one owner and one literal interface. **B:** declare and implement a distinct satellite build route that consumes sitemap + satellite pages directly and does not claim the generic writer contract. A minimizes a second rendering pipeline, provided an adapter can express all supported page kinds without fabricated copy. If it cannot, choose B openly. Neither option resurrects layout-plan implicitly.
- **D2-Q2, voice authority. A recommended:** make the weaver consume the persona producer's existing voice contract directly, with one schema and explicit quantitative checks where useful. **B:** retain two models with a named deterministic conversion artifact and tested mapping. A removes the unowned conversion. Choose B only if the second model has a concrete behavior that the first cannot express.
- **D2-Q3, identity digest promise. A recommended:** specify absent-intake canonicalization and implement generation/re-derivation in shared executable code. **B:** remove the unused digest and its claimed audit guarantee. A preserves the documented binding. B is simpler if the operator does not require that guarantee. Merely writing an unverified hash is neither option.

**Research:** primary local code, R50/R64/R65. Operator tier: layout-plan retirement and review-markup decisions cited above. The top-entity array-order contradiction is a straightforward producer/consumer fix, not a new schema-type vote.

**Practitioner questions/pitfalls:** Which artifact owns each section's copy and order? Can every currently offered site/page kind traverse the same real boundary in a fixture? Test missing required fields and unresolved schema slots as failures. Do not make an agent manufacture eyebrow text or rewrite factual provider evidence merely to satisfy the adapter. If the operator wants visible differentiation, define that outcome separately from “the build received a composition file.”

### D3 — Supported built sites retain behavior and appearance through anonymization

Reports: residual #42, #53, compatibility residue #44. #60 is fixed and supplies a regression to preserve.

- **D3-Q1, asset-root authority. A recommended:** pass the actual build asset-directory contract to the anonymizer through its owned config producer. **B:** impose one canonical directory on every supported producer and make the anonymizer consume it. Avoid detecting several names and silently guessing. A supports existing builders with one explicit value. B is smaller if all supported builds truly share one configuration. In both, use exact resolved asset references, not repeated substring substitution.
- **D3-Q2, scope attributes. A recommended:** preserve the selector/attribute relationship by consistently renaming scope identifiers across HTML and CSS, or leave them intact if the operator relaxes that fingerprint requirement. **B:** force a supported class-based scope strategy for new builds and reject incompatible existing output. A covers existing scoped builds without rebuilding them. B is simpler only with an explicit supported-input restriction. Deleting CSS scope conditions broadens style reach and is not behavior preservation.
- **D3-Q3, unsupported JS constructs. A recommended:** retain a precise, actionable unsupported-construct halt and test supported MPA assets. **B:** expand the parser/rewriter to additional demonstrated first-party patterns. Do not promise arbitrary JS transformation or reopen the foreclosed SPA route. Expansion needs a real supported fixture, not the retired router example alone.

**Research:** primary local code, R42/R44/R53/R60. Primary docs: [Astro scoped style strategy](https://docs.astro.build/en/reference/configuration-reference/#scopedstylestrategy), read 2026-09-23. Operator tier: MPA-only lock at route-model.md:19.

**Practitioner questions/pitfalls:** Which fingerprints must disappear even when functional? Who emits the complete network config and owns the shared filename ledger? Compare rendered styles and interactions before/after on the same build, verify every referenced local asset exists, and keep unsupported-code failures distinct from transform corruption. The fixed semantic-class exemption must survive this work. A clean fingerprint scan alone is inadequate proof.

### D4 — The satellite audit checks the complete intended artifact and measures what its names claim

Reports: #41, #49, #52, #61, optional compatibility #59 and optional metric reopening #63.

- **D4-Q1, editorial denominator. A recommended:** exclude explicitly identified operational pages such as 404 from editorial overlap while auditing their availability/accessibility separately. **B:** include them, but compare page kinds separately and publish the component scores. A prevents shared fallback text from dominating editorial verdicts. Do not lower the whole-network threshold to compensate.
- **D4-Q2, URL and site identity. A recommended:** canonical sitemap `url_path` binds rendered pages, and one declared canonical site ID binds handoffs/manifests/audit. Assert exact coverage and duplicate identities before scoring. **B:** carry an explicit translation table for historical folder aliases and route forms. B is a migration mechanism only where consumer evidence requires it. Never silently omit unmatched pages or drop site ID from provenance.
- **D4-Q3, contrast extensions. A recommended:** keep the existing closed role contract for current generation, and define an explicit migration for retained old consumer tokens if they must be supported. **B:** support extensible surface roles end to end, including foreground mappings and actual rendered coverage. This is a product compatibility choice, not a remaining shipped-pool bug. Silently ignoring extra roles is unacceptable.
- **D4-Q4, structural measure, only if reopened. A recommended:** name the current digest test as exact structure identity, then introduce a calibrated near-structure measure only if the operator requires a broader gate. **B:** replace it immediately with tag shingles and reuse the old threshold. B is not recommended: the same numeric threshold on a different measure has no established meaning. The report supplies candidate fixtures, not calibrated sensitivity or a visual-design verdict.

**Research:** primary local code, R41/R49/R52/R59/R61/R63. Primary source: [Lighthouse allowed URL protocols](https://github.com/GoogleChrome/lighthouse/blob/main/core/lib/url-utils.js), read 2026-09-23. Serving the built tree through a loopback HTTP server is a necessary transport repair, not a new operator fork. Preserve the already accepted error and stdout handling.

**Practitioner questions/pitfalls:** Does the audit account for every planned public route, including repeated terminal slugs? What happens to unexpected rendered pages? Can an entirely wrong site's manifest pass? How are homepage and 404 identified without filename guesswork? Exercise server startup/teardown, missing assets, redirects and nonzero Lighthouse output. Pin/run against the project's supported Lighthouse version, not solely today's upstream main. Visual sameness needs rendered evidence, not only tag statistics.

### D5 — A completing invocation can affect only its own work and the correct phase aggregate

Reports: #48, #51. Two independently implementable leaves can share this outcome, one for completion authority and one for scratch isolation. They need not block each other.

- **D5-Q1, phase authority. A recommended:** per-unit completions record their unit result and only the aggregate owner advances a repeated phase when all required units are terminal under the phase's success policy. **B:** mark every repeated phase parallelizable and rely on the existing orchestrator aggregate path. B is less code but overloads scheduling metadata with completion semantics and still requires active-dispatch validation. A makes serial and parallel repetition use the same completion rule. Require the dispatch's phase/generation to match before advancing anything.
- **D5-Q2, scratch isolation. A recommended:** inject a fresh scratch subdirectory keyed by dispatch and attempt under the host-provided root. **B:** let each worker use `mkdtemp` and record its chosen directory. A makes ownership/debugging explicit at dispatch. In either case, cleanup removes only the completing invocation's directory. Neither option changes declared-output ownership or the locked slot execution model.

**Research:** primary local code, R48/R51. Operator tier: `issues/chart/skill-fork-lifecycle/forks/completion-contract.md:25` and the latest static-pool correction in `forks/batch-concurrency.md:70`. Keep SubagentStop correlation and the shared idempotent completion path. Do not revive temporary skill generation or log-landing completion.

**Practitioner questions/pitfalls:** What proves the full unit set is complete, including serial per-site phases? How do retry and stale completions behave after phase movement? Test reversed event order, two sessions, a failed unit and a retried attempt. A unique output directory does not make shared scratch filenames safe. A per-dispatch completion flag does not make a phase complete.

### D6 — Legitimate framework shell operations get a reliable policy verdict

Reports: #43 and the verified part of #56. Fold the crash into the existing hooks-reports-import repair rather than opening a parallel scanner rewrite.

- **D6-Q1, prescribed shell helper. A recommended:** explicitly recognize the canonical batch helper and validate its declared write destinations before authorizing it. **B:** port that helper to the already supported Bun script surface and update all callers. A is smaller if trusted-runner policy can identify the exact helper and parse its arguments without executing them. B removes the shell exception but is a wider tool/interface change. Global Bash trust is not an option.

**Research:** primary local classifier probes and source, R43/R56. Operator tier: `issues/chart/hooks-reports-import/forks/bash-scan-crash.md:12`, crash repair only, interpreter restrictions retained.

**Practitioner questions/pitfalls:** Can an allowed helper argument carry substitution/redirection or escape its permitted outputs? Preserve command nesting while parsing separators, and test process substitution as well as command substitution. A null guard that silently stops scanning creates a policy bypass. Reproduce guard behavior with actual guarded path families. The observed grep needs no fix. Decisions on `git add -f` and arbitrary Python are separate policy reopenings, not bundled permissions.

### D7 — A dispatched batch worker receives its actual units and declared inputs

Report: #55. Coordinate with existing batch-dispatch-lane and skill-fork-lifecycle interfaces, not a new dispatch topology.

- **D7-Q1, malformed handoff behavior. A recommended:** enforce canonical `work.items` and required per-worker read fields at the boundary. Make each producer emit those fields and make context injection fail on absent required items/mappings. **B:** accept both `inputs.units` and `work.items` with a conversion layer. A removes ambiguity and matches the existing generator. B perpetuates two schemas without a demonstrated backward-compatibility requirement.

**Research:** primary local code, R55. `make-batch-handoffs.sh:102` already preserves unit fields. The missing producer fields and manifest declarations must be repaired together.

**Practitioner questions/pitfalls:** Which reads belong to every batch and which are per unit? Can the real generated handoff be rendered through the slot renderer without executing worker instructions? Test absent work, empty required work, unknown read mapping and a valid multi-unit payload. A manually authored test object that bypasses handoff validation would miss the actual boundary again.

### D8 — Website producers emit paths the existing path contract can resolve

Report: #57. It has two small leaves with independent checks, not a global schema expansion.

- **D8-Q1, deployment artifact home. A recommended:** choose the existing appropriate canonical lane and change the blueprint/consumer references together. **B:** register a genuinely distinct workspace-infrastructure family if it represents required state not covered by existing lanes. A avoids a parallel namespace created by a typo or stale blueprint. Determine the consumer before naming the replacement path.

**Research:** primary local code, R57. The allocator's virtual-path normalization is a direct repair using the repository path resolver, not a choice to allow arbitrary filesystem paths.

**Practitioner questions/pitfalls:** Which deployment consumer actually reads this YAML? Validate the literal blueprint handoff and run the allocator against a disposable repository root. Test `/.spec/...`, repo-relative input and prohibited external paths. Silencing warnings does not fix filesystem-root allocation.

### D9 — Operator design-system bootstrap completes through the supported dispatch boundary

Report: #62. This closes the unproved portion of satellite-network-operations, not a second bootstrap product.

- **D9-Q1, generated artifact home. A recommended:** put generated operator design-system state in an existing consumer-owned shared spec namespace and update bootstrap, status-report lookup and preflight together. **B:** retain `.claude/shared/design-systems/_operator` and add a narrowly scoped output-policy exception plus an updater ownership exception. A avoids treating generated consumer data as replaceable framework machinery. B requires an explicit amendment to the updater ownership lock, not merely a hook allowlist.

**Research:** primary local dispatch/path boundaries, R62. Operator tier: snapshot ownership at `issues/closed/framework-update-snapshot/chart/forks/ownership.md:10`; earlier satellite chart's “fixed” disposition at CHART.md:25.

**Practitioner questions/pitfalls:** Can a real bootstrap handoff pass the same validator and execution route as production, then be consumed by the status-report preflight? Test that unrelated `.claude` outputs remain denied. Do not switch to a script that does not exist or assume `output_scope: shared` overrides path security.

### D10 — Template-family extraction satisfies its existing section contract

Report: #54. No material operator fork found. Repair extraction/projection and fixture preconditions against the current required fields, then include its focused runner in the appropriate verification chain. This can be a direct leaf after confirming the source-of-truth field mapping.

**Research:** primary local code and measured fixture failure, R54. The required-field contract already states the intended behavior.

**Practitioner questions/pitfalls:** Does the writer source actually contain eyebrow/subheadline for the positive fixture? A negative shape-mismatch case must satisfy earlier field requirements so it reaches the intended failure. Verify all positive families execute, not just that a test command exists. Do not weaken required fields, fill invented copy, or rewrite expected failures to bless the current output.

### D11 — Framework replacement has an explicit boundary for demonstrated consumer-owned additions

Reports: #45 and #66, one ownership reopening.

- **D11-Q1, consumer additions. A recommended if the operator accepts the reported new requirement:** move generated/custom consumer state to clearly consumer-owned locations and add only the extension interfaces actually needed. Preserve snapshot replacement for machinery. **B:** redefine ownership as individual release-owned files, preserving consumer-only siblings. B supports arbitrary sibling files but explicitly reverses the top-level ownership decision and needs retired-file tracking plus collision rules. Neither solves a consumer edit inside a shared root JSON file automatically.
- **D11-Q2, root package customizations. A recommended:** keep framework dependencies/scripts in their owned root and place consumer application/package needs in their own package where feasible. **B:** permit shared root ownership with an explicit merge contract. B reopens a separately foreclosed design and loses byte-identical root replacement. The operator must choose if a real consumer cannot use a separate package. Do not sneak JSON merging in as a bug fix.

**Research:** operator tier, ownership.md:10 and :17. Primary local code, R45/R66. Primary docs: [Git checkout no-overlay](https://git-scm.com/docs/git-checkout), read 2026-09-23. The command is behaving as documented.

**Practitioner questions/pitfalls:** Inventory actual tracked additions, untracked files and modifications inside shared files separately. Which are framework customizations that should be upstreamed, and which are consumer state? Test first adoption, installed marker, retired machinery, mixed local edits and overwrite. Keep the default stop-and-list protection. This map does not authorize running overwrite against a consumer to gather evidence.

## Real dependencies and independent work

- **DEP1:** D1's output schema decision precedes final integration fixtures for D2 if sitemap/voice inputs change. D2 can otherwise repair current schema contradictions independently. Frozen provider decisions are already inputs, not a new blocker.
- **DEP2:** D2 supplies representative build artifacts for final D3/D4 end-to-end proof. Their local repairs can proceed on checked-in synthetic fixtures. Sharing `audit-core.ts` is not a reason to serialize every audit repair.
- **DEP3:** D3 must preserve the final rendered artifact before D4's deployment-facing verdict is meaningful. D4 should still test that intentionally corrupted transformed output fails. A passing pre-transform audit is not a substitute.
- **DEP4:** D6's helper permission repair is needed to prove D7 through the real guarded Bash dispatch path. D7's schema/renderer work can proceed independently.
- **DEP5:** D5 completion and scratch leaves are independent of satellite content repairs. Full multi-site replay needs safe completion, but that does not make every generator change depend on hook implementation.
- **DEP6:** D9 option A is independent of D11. D9 option B depends on D11's explicit machinery-ownership amendment because a generated artifact inside owned `.claude` cannot safely rely only on a write grant.
- **DEP7:** D8 and D10 are independent of all satellite/update forks. Existing path and section contracts are their inputs. D11 is independent of fixing content generation and audit correctness.
- **DEP8:** #63's two optional outcomes must be deliberately opened. Layout-plan resurrection is not a dependency of the other fixes. #60, #64's enum portion, and #44's current-router premise should not become new leaves.

## Fog, evidence still needed, and human prerequisites

- **FOG1:** The report's complete consumer network is not replayed here. Exact overlap scores, visual sameness, scratch overwrites and run-wide refusal are not established at this HEAD. A same-HEAD disposable consumer replay, with actual handoffs and terminal logs, is the next evidence source. Owner: implementing/reviewing agent with operator-approved consumer fixture access. Do not modify the live consumer as a probe.
- **FOG2:** The smallest viable D2 adapter cannot be specified from the missing interface alone. Inspect one supported page of each kind through actual extraction before choosing adapter versus a distinct build route. Owner: D2 implementer. This is design work, not a demand for the operator to write a manifest.
- **FOG3:** Dynamic JS compatibility beyond the retired router case needs a supported failing MPA asset. Owner: transform implementer/reporter. Do not expand to arbitrary JS without such evidence.
- **FOG4:** #59's retained consumer tokens and #61's site aliases need actual current inputs to separate compatibility obligations from stale/manual artifacts. Owner: operator supplies or authorizes read access, agent classifies. Default evidence-based position is conditional, not a claim that every generated site fails.
- **FOG5:** No calibrated acceptance target exists for “sites look independent.” If #63 is reopened, the operator defines the design outcome and acceptable failure tradeoff, then the agent assembles positive/negative rendered examples. A replacement score and inherited threshold cannot answer that question by themselves.
- **H1:** Operator-only decisions: supported niche/geography breadth (D1), optional visible differentiation and similarity gate (#63), old token compatibility (#59), and consumer ownership changes (#45/#66). Current locks stay binding until changed. No question is sent during this map pass.
- **H2:** Real partner identity and business facts must come from the owner/client or the already locked sourced-provider workflow. A missing fact is not permission for the generator to fabricate it. The agent can collect public evidence under the existing provider decision. An operator ranking criterion is only needed when the established `CLIENT_NOT_RANKABLE` path is reached.
- **H3:** No new external credential or account is established as a prerequisite for these local repairs. Browser/Lighthouse runtime availability is an environment check owned by the implementer. Domain, deployment and provider-account setup belong to existing workflows unless a concrete new replay demonstrates otherwise.

## Verification boundary

Measured in this pass: pure Bash-classifier crash/allow/deny cases and the template-family fixture failure, with temporary outputs outside the repository. Source-verified fixes include canonical anatomy routing, audit build-root paths, MPA-only generation, removal of fabricated reviewer/provider pools, 14 writer kinds, and semantic carrier preservation. All other live findings are code-supported rather than represented as completed end-to-end reproductions. The only authored artifact of this pass is this map.
