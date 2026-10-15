# Prose-assertion inventory: committed-markdown assertions outside .claude/hooks/tests/

Scope: files outside .claude/hooks/tests/, node_modules/, .git/ that assert on text read from committed markdown (SKILL.md, subroutines, blueprints, kit/*.md, docs/*.md, README.md, library rules md). Temp-dir, generated, and fixture md excluded.

Classes: P = pure English prose (wording only) | F = frontmatter field | L = literal runtime token (command, path, id, sentinel, enum, halt code) | H = parsed heading/table shape.

Lanes: package.json script that executes the file (orphan = no lane).

---

## 1. integrations/tests/seo-spider-subroutines.test.ts — MIXED
Lane: test:integrations -> framework:verify:rest-a
Md: .claude/workspaces/seo/blueprints/technical-seo-audit.md; .claude/skills/test-audit-technical-seo/{SKILL.md, subroutines/validation/spider-findings-ingest.md, subroutines/validation/spider-findings-triage.md, subroutines/phases/whole-skill-crawl.md}

- :49 L subroutine id 'validation/spider-findings-ingest' — consumer: subroutine-registry.ts + inject-context.ts routing
- :50 L 'validation/spider-findings-triage' — same
- :51 F 'workspace_package: seo' — consumer: blueprint-resolution.ts:162
- :58 L 'findings.json' output filename — consumer: subroutine-registry outputs_written; deliverable-verification.ts
- :59 F 'ownership: shared' — consumer: shared-promotion.ts:72-122
- :60 L 'remediation-plan.md' output filename — outputs_written consumers
- :62 F 'path: "[deliverable_dir]"' — consumer: deliverable-verification.ts:124 template substitution
- :63 F 'metadata_boundary: true' — no executable consumer found; subroutine-spec-schema documents it (agent-facing field)
- :64 L shared-deliverable path '/.spec/shared/deliverables/seo/technical-seo-audit/' — shared-promotion.ts
- :73-74 F 'scope: setup' / 'scope: crawl' (SKILL.md inputs.variants) — skill-registry.ts
- :75-76 L 'bun run integration seo-spider doctor' / 'pull --url <target>' command literals — integrations/_runner.ts
- :85-88 L ids 'validation/crawling-analysis','validation/security-audit','validation/spider-findings-ingest','validation/spider-findings-triage' — subroutine-registry
- :94-97 P preserve-facts sentence; additive-by-category sentence; 'Write findings.json to [deliverable_dir]' (P with embedded L path token); manifest-first/fallback sentence
- :104-107 P data_not_available handlers sentence; category-coverage sentence; Data Gaps sentence; unclassified-finding sentence
- :113-118 P structured_data_extraction sentences (not_captured, enabled, populated, confirmed-zero wording)
- :125-126 H '### Run Artifacts' heading + 'Handler | File | Shape | Output Categories | Extraction Notes' table header
- :127-131 P provenance.json / manifest.json / 'never handler candidates' / 'Read each crawl-root file listed in the Run Artifacts table' / 'Run Artifacts table' wording
- :137 H parsed tableRows == 2
- :139-141 H/L pagespeed row exists; contains `pagespeed` id and 'site-wide' token
- :143-144 H schema-values row; `schema-review` category id
- :147 H '### Tab Exports' section must NOT contain 'pagespeed_all'
- :149-150 P 'lab', 'field' bare words
- :168-174 L collect command ordering + '--site <site-slug>', '--run', run-id regex — _runner.ts
- :181-184 L 'rank-pagespeed.ts' order + 'bun .claude/skills/.../rank-pagespeed.ts' path literal + crawls path pattern
- :193-198 H/L pagespeed row fields band/source/metric/value/unit; no severity — parsed table row
- :205-212 H/L `pagespeed` severity rows >=3 mapping poor->error, needs-improvement->warning, good->info, citing rank-pagespeed.ts + cwv-thresholds.yaml, no threshold numbers — parsed table
- :214 P exact row '| `pagespeed` | clear engineering optimization already understood | `review-needed` |'
- :220-223 P/H four exact severity-table row lines (http-status, page-title, directives, image-alt)
- :228 L 'seo-spider pull --url <target> --config technical-audit-v1'
- :233-235 L 'extract-schema-values.ts', 'enabled', 'seo/<site-slug>/crawls/<timestamp>' template
- :244-246 H/P Bulk Exports row for 'contains_structured_data_detailed_report' citing extract-schema-values + 'no findings' wording
- :251 L `schema-review` id
- :255-260 H/P schema-review severities warning/info/review-needed; absence of violation|manual action wording
- :272-281 H structured-data-detail row must contain CSV header columns + 'structured_data_error_report'
- :286-288 P 'structured-data extraction not captured', 'Total Types', 'confirmed-zero' wording
- :294-296 H/P structured-data-detail severity rows + case-insensitive wording
- :304 H '## Output Coverage Rules ... Allowed category set' section
- :310-311 H '## Severity Table', '## Fixability Table' sections
- :319-320 H category-set parity between ingest allowed set and triage severity+fixability tables

## 2. .claude/skills/test-audit-satellite-network/test/run-fixtures.ts — MIXED
Lane: test:audit-satellite-network (+ :integration)
Md: test-rendered-satellite-batch/SKILL.md; test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md

- :3089 P '11 or more units is refused'
- :3546 pins object: F 'model: claude-opus-5-5', F 'effort: medium' — consumer skill-registry.ts pins
- :3547 F batch 'parent: test-audit-design-impeccable' — consumer: inject-context.ts
- :3548 F/L batch.units 'site: phases/rendered-satellite-review' + assignment 'repairs/rendered-satellite-repair' — inject-context.ts
- :3549-3551 F batch.reads 'create: [spec_path]', 'review: [path, spec_path]', 'repair: [path, spec_path]' — inject-context.ts reads
- :3552 P '11 or more' fragment
- :3577-3585 P rubric wording pins in rendered-satellite-review.md ('fails only when it shares both hero and columns', 'sharing exactly one of hero and columns passes', 'fails only when it shares both header_nav and footer', 'sharing exactly one of header_nav and footer passes'; absence of '`anchor_covered` true') — no executable consumer per file comment
(All other md reads are temp-dir files the script wrote.)

## 3. .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts — MIXED
Lane: test:satellite-content
Md: write-satellite-content/SKILL.md, subroutines/targeted/page-kind-*.md

- :50-56 H SKILL.md `| `<id>` |` catalog rows deep-equal disk subroutine set — consumer parity: inject-context.ts subroutine routing; same invariant as scan-skill-shape surjection
- :136-139 P 'Write in the voice and from the facts the quickref\'s writing brief names.'
- :143-146 L 'dilutor_placeholder_count' OR 'dilutor_link_count' — consumer: content-weaver-contract.ts claims/link assertions
- :147-148 H/L each anatomy required_sections id appears in md — pinned by kit/fixtures/page-kind-anatomies.example.json
- :151 P 'Do not emit `[[BODY_LINK_HOST]]`' instruction wording
- :152-153 L '[[BODY_LINK_HOST]]' + 'body_link_host' — consumer: content-weaver-contract.ts:6 BODY_LINK_SENTINEL
(:48-61 fixture bodies *.body.md reads excluded)

## 4. .claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts — MIXED
Lane: none — orphan (no package.json/other reference)
Md: SKILL.md, kit/quickref.md existence; subroutines/**/*.md enumeration

- :77-79 L SKILL.md, scripts/.gitkeep, kit/quickref.md exist
- :83-84 F 'description:' word-count 40-80 — consumer: skill-registry.ts description
- :85-86 P validationChecks phrases in SKILL.md body ('schema conformance','persona provenance','no sibling targets','no self-targets','no self-replacements','banned-domain exclusions','cap conformance')
- :90-99 L disk subroutine-id set equals requiredSubroutines; allowedPartitions/forbiddenSubroutines — filenames

## 5. .claude/skills/write-satellite-publish-cadence/scripts/verify-prompts.ts — L
Lane: none — orphan
Md: kit/prompt-templates/*.md, subroutines/mapping/suggest-*.md

- :46-47 L '# version: x.y.z' first-line regex per template
- :50-58 L template path literal 'kit/prompt-templates/<f>.md' occurs exactly once across mapping subroutine bodies — consumer: run-drip-cadence.ts:325 loads templates
- :60-61 L referencing subroutine must be the bound subroutine

## 6. .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts — L
Lane: test:cadence-canned
Md: kit/prompt-templates/*.md

- :36-51 L sha256(template md) == canned filename; prompt_template/prompt_hash fields — consumer: run-drip-cadence.ts:325,:593 FIXTURE_PROMPT_MISMATCH

## 7. .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts — MIXED
Lane: test:drip-cadence
Md: .claude/workspaces/seo/blueprints/satellite-network-v2.md, kit/prompt-templates/*.md

- :544-545 F/H blueprint frontmatter '  - name: <phase>' first phase; :571 state.md phase equality — consumer: blueprint-resolution.ts
- :71 L canned filename = sha256(template md) — run-drip-cadence.ts

## 8. .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts — MIXED
Lane: test:cf-pages-deploy
Md: kit/quickref.md, SKILL.md

- :343 L HALT_CODES subset of quickref.md — consumer: scripts/libraries/halt-codes.ts
- :348 P description 'Deploys satellite-network sites and pitch presentation artifacts to Cloudflare Workers' — wording pin
- :349-352 F 'key: deploy_mode','values: [satellite, pitch, satellite-network]','deploy_mode: satellite','deploy_mode: pitch' — consumer: deploy-core.ts deploy_mode dispatch
- :353-358 L ids 'phases/per-site','phases/per-pitch','prep/pick-hosting-account','prep/pick-pitch-hosting-account','validation/preflight','validation/pitch-preflight'
- :359 P/L 'roll `deploying` back to `domain_ready`' — ledger state tokens in prose

## 9. .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — L
Lane: test:cf-workers-deploy
Md: kit/quickref.md

- :5046 L HALT_CODES subset of quickref.md — scripts/libraries/halt-codes.ts

## 10. .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js — MIXED
Lane: test:canonical-data-sources
Md: .claude/docs/canonical-data-sources.md, design-create-components/libraries/canonical-sections/service-area-grid.md

- :229-233 H/L doc table rows for `flat-link-list`/`county-grouped-cities`/`related-page-routes` variants + 'cities: Array<{...}>' type literal + 'navigation-residency obligation' (P wording) — consumer: composition data-source projections
- :236-237 H/L service-area-grid.md Props block label:/href: shape; stale name:/url: absent — section-contract.js/content-authority.js

## 11. .claude/skills/test-verify/test/spec-contracts.test.ts — MIXED
Lane: test:meta-content-coverage
Md: test-verify/subroutines/verify/{report-coverage,meta-content-coverage,invariant-adherence}.md

- :37-49 H/L spec corpus contract (SOCIAL_LAYER_MISSING, coverage_basis field)
- :51-54 P-tolerance proof: 'each of sections 3 and 4 carries' reword still passes
- :87-141 H/L META_ code inventory vs verify-h1-meta-content.js emitter; meta-plan-summary.js path; repairs-mapping rows — consumer: verify-h1-meta-content.js
- :146 F/L invariant-adherence 'artifact-*' recipe kinds parity vs operator-invariants.ts — consumer: .claude/hooks/infrastructure/operator-invariants.ts
- :149-151 P-tolerance: 'must halt with failure' reword still passes
- :155-161 L 'artifact-presence' kind, 'INV_UNSUPPORTED_RECIPE_KIND'
- :167 H runAll() over real specs == []

## 12. .claude/skills/test-verify/scripts/verify-spec-contracts.ts — L/F
Lane: test:verify-spec-contracts
Md: test-verify/subroutines/verify/{report-coverage,meta-content-coverage,invariant-adherence}.md

- :27 L 'SOCIAL_LAYER_MISSING' (corpus cases + repairs mapping consumer)
- :28 L 'coverage_basis: scope=census; surface=report sections 3, 4, 11, 15'
- :29 L corpus path 'kit/fixtures/report-coverage' literal
- :30 F 'gate: ' field presence + :45-52 gate value parse
- :101 L spec.includes('SOCIAL_LAYER_MISSING')
- :119-140 H repairs-code extraction; L 'meta-plan-summary.js','extract-meta-slice.js' paths; 'meta-mapping.md' glob; '60 characters','160 characters' caps; 'noindex'
- :145 L coverage_basis census/every-built-HTML-route; 'kind: unmappable'
- :161-172 H/L 'artifact-*' recipe kinds parity vs operator-invariants.ts; 'INV_UNSUPPORTED_RECIPE_KIND'; 'operator_invariant_refs'; invariant coverage_basis

## 13. .claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts — L/F
Lane: test:report-coverage
Md: subroutines/verify/report-coverage.md — :13-16 runs corpus contract (gate parse + codes + corpus path)

## 14. .claude/skills/design-bootstrap-image-slots/test/scaffold.test.js — MIXED
Lane: test:sb-bootstrap-image-slots -> framework:verify:rest-b
Md: SKILL.md, subroutines/targeted/regenerate-{svg,manifest}-only.md

- :7-10 F 'name: design-bootstrap-image-slots','workspace: seo','output_scope: workspace','argument-hint: "[handoff-json-path]"' — skill-registry.ts
- :11-12 L 'targeted/regenerate-svg-only','targeted/regenerate-manifest-only'
- :17-19 F input keys 'persona_path|page_schema_path|design_tokens_path|geography|output_path' — validate-handoff-schema.ts
- :25 H 'Files Touched' section
- :26-27 L '06-images/logo.svg','06-images/image-manifest.json' output paths — image-bootstrap pipeline
- :28 L 'PAGE_SCHEMA_DRIFT' halt code

## 15. integrations/tests/lens.test.ts — MIXED
Lane: test:integrations
Md: integrations/lens/README.md

- :109-113 H '## CSP Requirements' table rows == REVIEW_REQUEST_KINDS x REVIEW_CSP_REQUIREMENTS — consumer: integrations/lens/review-csp-contract.ts
- :114 L 'unsafe-inline'
- :115-117 L/P '<widget-origin>' absence (L), 'Strict-CSP compatibility... not supported yet' sentence absence (P), 'font-src' absence (L)

## 16. .claude/workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts — L
Lane: test:satellite-ledger-instructions
Md: ALL skills/*/SKILL.md + subroutines/**/*.md

- :24-36 H/L regex scan: ledger-term + Write|Edit line = violation; update-ledger.md files must name 'satellite-ledger-cli' — consumer: satellite-ledger-cli.ts is sole ledger writer

## 17. .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts — MIXED
Lane: test:satellite-network
Md: .claude/workspaces/seo/blueprints/satellite-network-v2.md

- :45-61 F blueprint frontmatter phases parsed — blueprint-resolution.ts
- :115 L phases.length == 16
- :133-140 H/L every parsed phase passes validateParallelExecution; userPhases==1 — validate-parallel-execution.ts
- :145-160 L 'content-writing'/'write-content' control block; 'parallel-required' stderr token

## 18. .claude/workspaces/seo/satellite-network/test/v2-resume.test.ts — L
Lane: test:satellite-network
Md: admin-satellite-resume/SKILL.md

- :112-113 L /--from-phase/ and /force[-_ ]?reset/i absent — resume scripts accept no such flags

## 19. .claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts — L
Lane: test:satellite-content
Md: write-satellite-content/subroutines/**/*.md, kit/**, write-satellite-batch/SKILL.md

- :55-71 L 'editorial_identity.<x>'/'supplied_facts.<x>' tokens must be page-brief.schema.json properties — prepare-briefs.ts schema
- :75-86 L RETIRED_LITERALS absent across subroutine/kit md + batch SKILL.md

## 20. .claude/skills/write-satellite-content/test/review-page-contracts.test.ts — L
Lane: test:satellite-content
Md: .claude/skills/arch-discover-page-schema/data/slots.md (committed)

- :82-97 L 'content-weaver:<slot>' ids parsed from slots.md cover every $ref in rendered templates and equal schema.schema.json enum — schema + renderTemplate

## 21. .claude/workflow/scripts/test-satellite-network-blueprint.ts — MIXED
Lane: test:satellite-network-blueprint
Md: workspaces/seo/blueprints/satellite-network-v2.md, satellite-network/runbook.md, test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md (fixture-borderline), many SKILL.md

- :289-311 F frontmatter == expectedPhasesV2 (16 phases, names/skills/routes/checkpoint/parallelizable/repairs_with/inputs); name/type/version/bindings/entry_phases; H '## Workflow' fenced block == phase chain; L V2_ABSENT_TOKENS absent — blueprint-resolution.ts
- :328-346 F SKILL.md model:/effort: pin lines == AKROGON_BASE pins — skill-registry.ts
- :350-360 F skills resolve in registry, frontmatter name + user-invocable — skill-registry.ts
- :368-405 H coordination-ask-registry.md header row literal + parsed rows drive probes
- :458-484 L/F row probes: runbook.md 'dev-cf-domain-purchase','sequential' (:478); drip SKILL.md 'phases/per-network','drip-suggestions.json' (:469); decommission SKILL.md intent_id==='teardown' (:471-475 F)
- :614 L admin-satellite-help/SKILL.md includes 'satellite-help' — alias resolution

## 22. .claude/workflow/scripts/contracts-verify.ts — F/L/H
Lane: contracts:verify -> framework:verify:cheap
Md: skills/*/SKILL.md, subroutines/**/*.md, workspaces/*/blueprints/*.md, _shared/log-facts-contract.md, _template/SKILL.md, effort-pins/*.md, pin-record.md

- :173-243 F subroutine inputs shape + outputs_written path/description + ownership in {workspace,shared} — validate-handoff-schema.ts, deliverable-verification.ts, shared-promotion.ts
- :890+ F blueprint frontmatter coverage — blueprint-resolution.ts
- :597-661,:666-676 F SKILL.md + _template SKILL.md model/effort pins — skill-registry.ts
- :1158 L byte-exact log-facts-contract.md == renderLogFactsContract() output — log-facts.ts

## 23. .claude/hooks/scripts/scan-skill-shape.ts — MIXED
Lane: skills:scan -> framework:verify:rest-a
Md: skills/*/SKILL.md, subroutines/**/*.md, optional --tracker md

- :751-758 P CROSS_SKILL_LANE_SENTENCE: every cross-skill directive must be followed by exact sentence 'Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the `Skill` tool with the handoff path as the argument.' — wording pin + path literal
- :725+ P same sentence outside directive span is a violation
- :384-407 H '## Subroutines' catalog table exists; row ids valid
- :412-427 H/L surjection: catalog ids == disk ids
- :434-439 F routes: frontmatter on partitioned SKILL.md — skill-registry
- :441-460 L 'handoff.subroutine' singular token forbidden
- :463-481 L 'handoff.subroutines' plural token + frontmatter key forbidden
- :484-495 L 'Agent(' token forbidden in leaf subroutines (report-only)
- :295-347 H tracker '## Migration Status' table shape (only with --tracker)
- :797-840 F subroutine inputs entries need key/type/description

## 24. .claude/hooks/scripts/scan-section-shape-alignment.ts — L
Lane: sections:scan -> framework:verify:rest-a
Md: workspaces/*/blueprints/{_template,local-business-website,national-brand-website,ecommerce-website,advertising-landing-page}.md

- :321-331 L each blueprint contains 'section-shape-alignment' + script path + 'meta-create-blueprint; meta-update-skill-subroutines' — Phase Contracts table tokens

## 25. .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts — H/L
Lane: test:ecommerce-coverage
Md: kit/contracts.md — :365-382 H parseContractRows must satisfy fixture cases; L component/field tokens — consumer: coverage-runner

## 26. .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts — H/L
Lane: test:local-business-coverage
Md: kit/contracts.md — :222-240 same row parse; localBusinessComponentIds membership

## 27. .claude/skills/design-create-components/scripts/verify-stem-sampling.ts — H/L
Lane: test:stem-sampling
Md: subroutines/phases/whole-skill-default.md — :193-200 parseStemContract yields sampling rules ('unstemmed: own-stem' L) applied to fixture manifest

## 28. .claude/skills/dev-build-astro/scripts/verify-analytics-id.js — L
Lane: test:analytics-id-gate
Md: subroutines/analytics/apply-config.md — :172-177 must cite 'scripts/analytics-id-rules.js' (shared rules source)

## 29. .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js — MIXED
Lane: test:canonical-section-coherence
Md: subroutines/finalize/composition-validator.md, .claude/docs/canonical-data-sources.md

- :41-45 H doc row '`projection` | variants |' parsed for each projection
- :180-182 L 'HALT: CANONICAL_VARIANT_UNKNOWN'
- :187-189 H/L county-grouped-cities variants row
- :193-195 L 'related-page-routes'
- :198-207 L 'HALT: CANONICAL_FRAMING_LITERAL','GEO_SURFACE_MULTIPLE','ORPHAN_SECTION'

## 30. .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js — L
Lane: test:composition-rules
Md: subroutines/finalize/composition-validator.md — :253-264 L 'HALT: GEO_SURFACE_MULTIPLE|ORPHAN_SECTION|BACKGROUND_UNDECLARED|CONTENT_AUTHORITY_AMBIGUOUS|CONTENT_SOURCE_UNKNOWN' — section-contract.js/content-authority.js

## 31. .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts — L
Lane: test:lens-connector
Md: SKILL.md — :1134-1136 CONNECTOR_HALT_CODES subset — libraries/connector-halt-codes.ts

## 32. .claude/skills/arch-create-analytics-config/test/run-fixtures.ts — L
Lane: test:consent-jurisdiction
Md: subroutines/prep/analyze-requirements.md, subroutines/decisions/clarity-decision.md

- :268-280 L 'privacy-context','consent_scope','HANDOFF_CONFLICT','RETIRED_INPUT' present; 'AskUserQuestion','info.md','audience.md','segments.md' absent
- :288-292 L 'AskUserQuestion' absent from clarity-decision.md

## 33. .claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts — L
Lane: test:satellite-content
Md: meta-batch-slot-{1..5}/SKILL.md — :114-119 sentinel '[[BODY_LINK_HOST]]' absent — content-weaver-contract.ts

## 34. integrations/verify.ts — L
Lane: integrations:verify -> framework:verify:rest-a
Md: integrations/docs/*.md, integrations/*/README.md, secret-env.md — :52-65,:75,:101 existence/absence only

## 35. .claude/workflow/scripts/check-gate-run-receipts.ts — H
Lane: none in package.json (proof script)
Md: test-verify/SKILL.md — :73-79,:116 '#### Repairs epilogue' section sha256 == receipt.epilogue_sha256

## 36. .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py — MIXED
Lane: test:backlink-kit-smoke
Md: kit/{patent-reference,data-studies}/INDEX.md, kit/INDEX.md, indexed kit entry md

- :32-47 H INDEX.md row-file existence; F citation_key/citation_string frontmatter == row; H 'Citation string' + 'Caveats' sections; L '- [grounded|interpretive] hook_id=' uniqueness
- :56-63 H root INDEX.md 'us-*'/'ahrefs-*' key duplication check

## 37. .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py — MIXED
Lane: test:backlink-canonical-pull-fixture
Md: many subroutine docs, SKILL.md, kit INDEX.md (kit/fixtures INDEX.md borderline)

- :161-166 H 'required columns' block in csv-ingest-doctor.md + csv-normalise.md == REQUIRED set
- :358-377 H INDEX.md row-count literals (fixture-borderline)
- :645-651 L 'analysis/anchor-cluster-keywords' cited in service-page-coverage.md + toxicity-tiering.md
- :763-777 L endpoint docs: 'manifest.target_url','raw/*.csv','data/ahrefs-*-pull','CompetitorInvocationContext','When `competitor_context` is absent','<endpoint>@competitor:[slug]'
- :778-799 P/L whole-skill-setup 'project-cost','manifest.projected_quota_cost','scripts/libraries/ahrefs-cost.ts'; doctor 'does not compute the projection' (P); backlinks 'limit=40','aggregation=1_per_domain','omits `traffic`, `snippet_left`, and `snippet_right`' (P); pull_bounds; discovery 'discovery_rank','competitor_pull_cap'; spam 'Missing competitor `traffic` emits `ungraded`' (P)
- :802-812 L 'analysis/anchor-classification','analysis/anchor-cluster-keywords','`clustered_anchors`','analysis/competitor-discovery'
- :815-825 P/L competitor-benchmark 'key: "target_clustered_anchors"' + three English sentences
- :828-837 L SKILL.md absence 'returns the in-memory `BacklinkPull`' / '| manifest_path | BacklinkPull |'; 'cumulative_quota_cost' absent everywhere; 'cluster_taxonomy'+'target_site_tokens' present

## 38. .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py — MIXED
Lane: test:backlink-toxicity-spam-kits
Md: kit INDEX.md files, EVALUATION-ORDER.md, spam-signals README.md, entry files, analysis/toxicity-tiering.md

- :95-115 H INDEX parses; root rows '| toxicity-rules | ... | toxicity_rule |' + '| spam-signals | ... | spam_signal |'
- :123-131 L patent keys us-8577893/us-8407231/us-7603345/us-10235423 -> 'analysis/toxicity-tiering'
- :133-156 H/L EVALUATION-ORDER.md 'Tier 3','free-text-stripping','Tier 2','Tier 1','Tier 0','Cluster lookup'; F entry frontmatter citation_key/tier_id/citation_string/patent_citation_keys == INDEX row; H 'Citation string' section
- :170-185 L spam-signals README boundary tokens DOMAIN_TOKENS/BRAND_TOKENS/LOCATION_TOKENS/SERVICE_TOKENS/cluster_taxonomy/competitor_domain_tokens/body_scrape_sentinels; F entry frontmatter + 'Provenance' section
- :188-215 F/L toxicity-tiering.md runs_in_scope=='target-only', inputs {run_root,manifest_path,backlink_pull}, outputs_written paths, depends_on; body tokens 'ToxicLinkRow','ToxicLinkSummary','WRONG_SCOPE','KIT_RESOLUTION_MISS'; absence 'spam_score_raw','SS<30'
Consumers: subroutine-registry/validate-handoff-schema (frontmatter); kit INDEX resolution; halt codes.

## 39. .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py — F/H
Lane: test:backlink-validation-fixtures
Md: validation/source-citation-check.md, _shared/libraries/humanizer-contract/rules/*.md, kit INDEX.md files

- :83-95 H rules md '## Detection list' parses; F binds_to_pass=='1', rule_id, severity
- :100-102 H/L source-citation-check.md fenced text blocks after markers -> FOLKLORE_STRINGS/PERCENTAGE_KEYWORDS/PLACEHOLDERS lists
- :124-131 H kit INDEX.md key sets seed resolver

## 40. .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts — F/H (missed by seed)
Lane: test:audit-design-impeccable
Md: _shared/libraries/impeccable-design-contract/INDEX.md + rules/*.md (library docs)

- :77-81 H INDEX.md ```yaml block parses to ContractDocument
- :83-97 F every rules/*.md contains rule_id:/category:/severity:/upstream_band:/provenance:/binds_to_pass:/state:/blocks_phase: matching INDEX — consumed when audit kit renders findings
- :199-204 F blueprint 'phases' frontmatter parse

## 41. .claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts — L
Lane: test:satellite-update-replay-fixtures
Md: write-satellite-publish-cadence/kit/prompt-templates/*.md — :34-49 sha256(template)==canned filename — run-drip-cadence.ts

---

## Seed files that fall OUT
- data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs — asserts read generated prompt.txt, not committed md. OUT
- data-led-pr-campaign/tests/research-article-scripts.test.mjs — same. OUT
- verify-analysis-completion.ts — seeds md into temp runRoot; asserts checker output. OUT
- admin-satellite-network-decommission/run-fixtures.ts README refs — generated archive manifests. OUT
- check-context-acceptance.test.ts — copies committed fixture md bytes, no content assert. OUT
- test-audit-design-impeccable waiverIds() parses test/fixtures/*.md — fixture md (kept #40 only for INDEX/rules md)

## Lanes at risk
NONE. No lane runs exclusively PURE-P committed-md assert files; every file retains F/L/H or non-md assertions if all P sites are deleted. Orphans (verify-shape.ts has the only orphan P site; verify-prompts.ts is L-only) are not lane-wired.
If P sites are deleted: seo-spider-subroutines.test.ts loses ~25 prose pins but keeps table/id/frontmatter parity; scan-skill-shape.ts loses the canonical-lane sentence check only; run-fixtures.ts (satellite-network) loses rubric/refusal wording but keeps batch frontmatter; backlink pull-fixture.py loses ~5 wording pins.
