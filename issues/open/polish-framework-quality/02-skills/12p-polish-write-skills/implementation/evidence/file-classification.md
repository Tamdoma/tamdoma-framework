# File Classification — polish-write-skills

Subordinate to `implementation/plan.md`. Derived from the worktree at branch point c36b7720 (`issues/worktrees/polish-write-skills`). Every file under the six write-skill folders is classified; line counts are `wc -l` at branch point. "editable prose (frozen spans)" files are Part II polish candidates whose noted spans must be preserved byte-exact or validator-compatible.

## .claude/skills/write-content/ (34 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-content/SKILL.md | 488 | editable prose (frozen spans) | YAML frontmatter is the machine-parsed skill/input manifest (`inputs.required/optional`, `embed_as`, context config); body is methodology prose |
| write-content/kit/contracts.md | 627 | frozen contract | Parallel Unit Contract: allowed/forbidden reads, failure modes, required unit-spec fields, return formats. Referenced normatively by all 16 unit writers |
| write-content/kit/quickref.md | 272 | editable prose (frozen spans) | Frozen: frontmatter `bindings` (library injection) and the page-type → unit-type → subroutine decision-tree mappings; surrounding guidance is prose |
| write-content/kit/templates.md | 906 | frozen contract | Page skeleton templates (frontmatter blocks, `<!-- section: -->` markers, placeholder tokens) copied verbatim by unit writers |
| write-content/libraries/humanizer-seo-reconciliation.md | 53 | editable prose (frozen spans) | Frozen: the cumulative-signals caveat blockquote (must be stored verbatim per its own text) and contract version pins (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`); rest is reconciliation prose |
| write-content/libraries/seo-conversion-blueprint.md | 565 | editable prose | 12-principle SEO/conversion methodology manual; version header `Version: 6.0` is pinned by the reconciliation library |
| write-content/scripts/.gitkeep | 0 | excluded | placeholder |
| write-content/scripts/competitor-content-metrics.js | 158 | script | JS word-count/metrics helper |
| write-content/subroutines/batch/batch-writer.md | 326 | editable prose (frozen spans) | Frozen: YAML frontmatter inputs/outputs manifest; body is batch-execution methodology |
| write-content/subroutines/conversion/cta-vectorization.md | 98 | editable prose | Formula/table-driven CTA guidance; no frontmatter, no machine consumer |
| write-content/subroutines/prep/extract-unit-specs.md | 856 | editable prose (frozen spans) | Frozen: frontmatter manifest plus the unit-spec YAML output templates it defines (consumed by unit writers and hooks) |
| write-content/subroutines/prep/init-manifest.md | 205 | editable prose (frozen spans) | Frozen: frontmatter manifest and manifest.yaml field layout |
| write-content/subroutines/research/competitor-analysis.md | 116 | editable prose | WebSearch research procedure; no frontmatter |
| write-content/subroutines/research/entity-extraction.md | 153 | editable prose | Entity-vector extraction procedure |
| write-content/subroutines/research/page-section-intelligence.md | 157 | editable prose | Three-source research model producing `_content-research.yaml` brief |
| write-content/subroutines/seo/blueprint-application.md | 82 | editable prose | Applies the 12 blueprint principles; summary table mirrors the library |
| write-content/subroutines/structure/paragraph-validation.md | 163 | editable prose | Paragraph structure rules and validation pass |
| write-content/subroutines/targeted/apply-change.md | 27 | editable prose (frozen spans) | Frozen: frontmatter manifest; thin wrapper over `_shared/subroutines/targeted/apply-change.md` |
| write-content/subroutines/units/buying-guide.md | 407 | editable prose (frozen spans) | Frozen: frontmatter; allowed/forbidden-read tables restate kit/contracts.md contract |
| write-content/subroutines/units/case-study-page.md | 376 | editable prose (frozen spans) | Same pattern as buying-guide |
| write-content/subroutines/units/category-page.md | 356 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/commerce-functional.md | 393 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/comparison-page.md | 433 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/core-about.md | 137 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/core-contact.md | 137 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/core-homepage.md | 144 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/core-pricing.md | 347 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/industry-page.md | 385 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/legal-page.md | 125 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/location-page.md | 266 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/product-page.md | 437 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/resource-page.md | 366 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/service-page.md | 341 | editable prose (frozen spans) | Same pattern |
| write-content/subroutines/units/solution-page.md | 414 | editable prose (frozen spans) | Same pattern |

## .claude/skills/write-draft-landing-copy/ (14 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-draft-landing-copy/SKILL.md | 403 | editable prose (frozen spans) | Frozen: frontmatter input manifest, `kit.quickref`, `libraries.required` bindings, `context_loading` |
| write-draft-landing-copy/kit/landing-page-copy.template.md | 135 | frozen contract | Output artifact template (Rule of One table, section skeleton with bracket placeholders) |
| write-draft-landing-copy/kit/quickref.md | 13 | editable prose (frozen spans) | Frozen: frontmatter `bindings`; two sentences of prose |
| write-draft-landing-copy/scripts/.gitkeep | 1 | excluded | placeholder |
| write-draft-landing-copy/subroutines/extraction/voc-phrases.md | 100 | editable prose | VOC extraction methodology |
| write-draft-landing-copy/subroutines/framework/rule-of-one.md | 91 | editable prose | Rule of One definition methodology |
| write-draft-landing-copy/subroutines/prep/awareness-stage-classifier.md | 114 | editable prose | Awareness-stage scoring procedure with fixed question list |
| write-draft-landing-copy/subroutines/prep/section-sequence-planner.md | 60 | editable prose | Copy-mode → section-sequence planning |
| write-draft-landing-copy/subroutines/prep/trust-signal-planner.md | 54 | editable prose | Proof-to-hesitation mapping |
| write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md | 65 | editable prose | VOC synthesis procedure; carries `based on inferred VOC data` warning literal |
| write-draft-landing-copy/subroutines/sections/benefits.md | 96 | editable prose | Benefits/transformation writing guidance |
| write-draft-landing-copy/subroutines/sections/hero.md | 108 | editable prose | Hero copy guidance (PAS, headline options) |
| write-draft-landing-copy/subroutines/targeted/apply-change.md | 27 | editable prose (frozen spans) | Frozen: frontmatter manifest; thin wrapper over shared apply-change |
| write-draft-landing-copy/subroutines/validation/rule-of-one.md | 45 | editable prose | Validation-only checklist referencing the framework file |
| write-draft-landing-copy/subroutines/validation/seven-sweeps.md | 149 | editable prose | 7 Sweeps editing procedure |

## .claude/skills/write-draft-pitch-copy/ (2 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-draft-pitch-copy/SKILL.md | 66 | editable prose (frozen spans) | Frozen: frontmatter input manifest and library bindings; short body prose |
| write-draft-pitch-copy/kit/quickref.md | 7 | editable prose (frozen spans) | Frozen: `skill:`/`bindings:` header lines (note: written without `---` frontmatter delimiters); one paragraph of prose |

## .claude/skills/write-network-link-plan/ (27 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-network-link-plan/SKILL.md | 116 | editable prose (frozen spans) | Frozen: frontmatter input manifest (required / required_in_production_mode / optional keys mapped in kit/handoff-fieldmap.md) |
| write-network-link-plan/anchor-distribution.md | 26 | frozen contract | Deterministic deficit/quota allocation algorithm, largest-remainder rounding, tie order, `MISSING_REQUIRED_INPUT` halt; behavior locked by test/fixture.ts |
| write-network-link-plan/niche-filter.md | 22 | frozen contract | Stop-word default table per niche, override semantics, `INSUFFICIENT_AUTHORITIES` halt behavior |
| write-network-link-plan/process.md | 42 | frozen contract | 15-step pipeline, determinism (byte-identity) contract, downstream `mode: "direct"` rejection rule, full error catalog of halt codes |
| write-network-link-plan/dilutor-queries.json | 33 | frozen contract | Runtime-consumed query templates with `<geo.*>` substitution tokens |
| write-network-link-plan/dilutors.schema.json | 52 | schema | JSON schema for 04-content/dilutors.json |
| write-network-link-plan/link-plan.schema.json | 210 | schema | JSON schema for 04-content/link-plan.json |
| write-network-link-plan/examples/dilutors.example.fake_business.json | 81 | generated example | Checked-in example artifact; schema-validated in fixture tests |
| write-network-link-plan/examples/dilutors.example.info_or_blog.json | 81 | generated example | Same |
| write-network-link-plan/examples/dilutors.example.review_or_comparison.json | 81 | generated example | Same |
| write-network-link-plan/examples/link-plan.example.fake_business.json | 40 | generated example | Same |
| write-network-link-plan/examples/link-plan.example.info_or_blog.json | 40 | generated example | Same |
| write-network-link-plan/examples/link-plan.example.local_qa.json | 82 | generated example | Same (local_qa CTA variant) |
| write-network-link-plan/examples/link-plan.example.review_or_comparison.json | 40 | generated example | Same |
| write-network-link-plan/kit/handoff-fieldmap.md | 43 | frozen contract | Field-by-field handoff verification map plus browser-core command surface and foundation-schema checklist; dated verification record |
| write-network-link-plan/kit/quickref.md | 56 | editable prose (frozen spans) | Frozen: mode-boundary table, halt-code names, browser-core command lines; connective prose is editable |
| write-network-link-plan/subroutines/connectors/browser-core-verify.md | 19 | frozen contract | Retry/error taxonomy, `DILUTOR_CANDIDATE_VERIFY_FAILED`, return-record shape |
| write-network-link-plan/subroutines/discovery/source-dilutor-candidates.md | 21 | frozen contract | Deterministic query rotation formula, demand math, `INSUFFICIENT_AUTHORITIES` halt payload |
| write-network-link-plan/subroutines/prep/anchor-allocator.md | 28 | frozen contract | Allocation algorithm steps plus JSON return format |
| write-network-link-plan/subroutines/prep/select-eligible-pages.md | 30 | frozen contract | Seeded-hash page selection derivation, local_qa CTA math, `INSUFFICIENT_BODY_LINK_PAGES` halt, JSON output record |
| write-network-link-plan/subroutines/validation/preflight.md | 21 | frozen contract | Browser-core preflight, `BROWSER_CORE_UNAVAILABLE` halt, return-record fields |
| write-network-link-plan/scripts/.gitkeep | 1 | excluded | placeholder |
| write-network-link-plan/test/fixture.ts | 397 | script (test) | Fixture-mode harness validating count/position/anchor/schema/mode contracts |
| write-network-link-plan/test/fixture/http-server.ts | 21 | script (test) | Test helper HTTP server |
| write-network-link-plan/test/fixture/normalize-artifact.ts | 10 | script (test) | Test helper (normalizes `verified_at` etc. for byte comparison) |
| write-network-link-plan/test/live.ts | 17 | script (test) | Operator-run browser-core smoke test, gated by env var |
| write-network-link-plan/test/README.md | 17 | editable prose | Test-harness usage notes |

## .claude/skills/write-pbn-content/ (40 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-pbn-content/SKILL.md | 134 | editable prose (frozen spans) | Frozen: frontmatter input manifest AND the subroutine catalog table — content-weaver-contract.test.ts regex-parses ``| `id` |`` rows and asserts exactly 24 entries mapping to existing files |
| write-pbn-content/kit/quickref.md | 51 | editable prose (frozen spans) | Frozen: refusal-policy table values, halt-code names (`BODY_LINK_REFUSAL_BLOCKED`, `BANNED_WORD_REROLL_EXHAUSTED`, `WEAVER_REROLL_CEILING_EXCEEDED`), voice-seed schema path; worked-example prose is editable |
| write-pbn-content/data/page-frontmatter.schema.json | 73 | schema | Validates emitted page front matter |
| write-pbn-content/data/provider-capabilities.json | 15 | frozen contract | Runtime-consumed provider capability flags |
| write-pbn-content/data/refusals.schema.json | 85 | schema | Validates refusals.json |
| write-pbn-content/data/weave-manifest.schema.json | 273 | schema | Validates weave-manifest.json |
| write-pbn-content/scripts/content-weaver-contract.ts | 410 | script | Core weaver contract implementation |
| write-pbn-content/scripts/halt-handler.ts | 39 | script | Narrow halt handler |
| write-pbn-content/scripts/llm/anthropic.ts | 47 | script | Anthropic provider adapter |
| write-pbn-content/scripts/llm/provider.ts | 31 | script | Provider interface |
| write-pbn-content/scripts/llm/replay.ts | 75 | script | Replay (fixture) provider |
| write-pbn-content/scripts/per-site-dispatch.ts | 122 | script | Per-site dispatch; string-checks subroutines/phases/per-site.md for required tokens |
| write-pbn-content/scripts/refusals-explained-renderer.ts | 20 | script | Deterministic refusals renderer (drift-checked in post-weave) |
| write-pbn-content/subroutines/finalize/dilutor-injection.md | 18 | frozen contract | Placeholder-token procedure with `DILUTOR_COUNT_MISMATCH`/`DILUTOR_URL_COLLISION` halts |
| write-pbn-content/subroutines/finalize/link-plan-injection.md | 18 | frozen contract | Sentinel replacement rules, `MULTIPLE_BODY_LINK_HOSTS_EMITTED` halt |
| write-pbn-content/subroutines/phases/dry-run-feasibility.md | 17 | frozen contract | Dry-run report contract (`04-content/dry-run-report.json` fields) |
| write-pbn-content/subroutines/phases/per-site.md | 22 | frozen contract | Weave phase order; per-site-dispatch.ts halts `PER_SITE_PHASE_CONTRACT_INCOMPLETE` unless it contains `validation/preflight` and `validation/post-weave` literals |
| write-pbn-content/subroutines/prep/banned-word-system-prompt.md | 17 | frozen contract | Deterministic prompt-fragment build, `BANNED_WORD_LIST_NOT_FOUND` halt |
| write-pbn-content/subroutines/prep/persona-prompt-fragment.md | 16 | frozen contract | Persona fragment + content-hash derivation contract |
| write-pbn-content/subroutines/targeted/page-kind-about.md | 33 | frozen contract | LLM prompt template; test asserts presence of `[[DILUTOR_PLACEHOLDER`, fragment names, anatomy keys, required section names, body-link-host rules |
| write-pbn-content/subroutines/targeted/page-kind-article.md | 31 | frozen contract | Same validator-matched template pattern |
| write-pbn-content/subroutines/targeted/page-kind-blog_post.md | 32 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-comparison.md | 31 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-contact.md | 31 | frozen contract | Same; must contain literal ``Do not emit `[[BODY_LINK_HOST]]` `` (null host) |
| write-pbn-content/subroutines/targeted/page-kind-geo_cluster.md | 14 | frozen contract | Terse template variant; same validator matching |
| write-pbn-content/subroutines/targeted/page-kind-home.md | 33 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-provider_review.md | 33 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-question_detail.md | 16 | frozen contract | Terse template variant; same validator matching |
| write-pbn-content/subroutines/targeted/page-kind-service.md | 33 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-service_city.md | 32 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-topic_cluster.md | 14 | frozen contract | Terse template variant; same validator matching |
| write-pbn-content/subroutines/targeted/page-kind-topic_hub.md | 30 | frozen contract | Same |
| write-pbn-content/subroutines/targeted/page-kind-topn_list.md | 31 | frozen contract | Same |
| write-pbn-content/subroutines/validation/anchor-text-probe.md | 17 | frozen contract | Seeded YES/NO probe contract (`sha256(<page-seed>:link-injection-probe:<anchor-text>)`) |
| write-pbn-content/subroutines/validation/banned-word-paragraph-scan.md | 17 | frozen contract | Reroll seed formula and exhaustion halt codes |
| write-pbn-content/subroutines/validation/post-weave.md | 19 | frozen contract | Artifact validation checklist incl. `REFUSALS_RENDERING_DRIFT` byte check |
| write-pbn-content/subroutines/validation/preflight.md | 19 | frozen contract | `MISSING_INPUT`, `PAGE_KIND_ALIAS_REJECTED`, `CROSS_LINKS_NOT_SUPPORTED_V1` halts, drift-acceptance contract |
| write-pbn-content/test/content-weaver-contract.test.ts | 719 | script (test) | Contract test suite; parses SKILL.md table and page-kind templates |
| write-pbn-content/test/fixtures/llm/replay-cache.json | 86 | fixture | Replay-provider cache for hermetic tests |
| write-pbn-content/test/fixtures/page-kind-anatomies.example.json | 289 | fixture | Anatomy corpus; schema-validated and drives page-kind template assertions |

## .claude/skills/write-pbn-drip-cadence/ (37 files)

| Path | Lines | Classification | Notes |
|---|---|---|---|
| write-pbn-drip-cadence/SKILL.md | 61 | editable prose (frozen spans) | Frozen: frontmatter, 19-row subroutine catalog table, halt-code names (`MISSING_INPUT`); dispatch/contract prose is editable with care |
| write-pbn-drip-cadence/kit/quickref.md | 36 | editable prose (frozen spans) | Frozen: wrapper CLI flags, `trigger_reason` literals, output paths, failure-code list; surrounding prose editable |
| write-pbn-drip-cadence/data/approved-authority-pool.schema.json | 47 | schema | Pool validation |
| write-pbn-drip-cadence/data/approved-dilutor-pool.schema.json | 27 | schema | Pool validation |
| write-pbn-drip-cadence/data/cadence-defaults.json | 92 | frozen contract | Runtime-consumed cadence defaults (values + provenance fields) |
| write-pbn-drip-cadence/data/cadence-defaults.sources.md | 67 | editable prose | Static calibration source notes; states explicitly it is never read at runtime |
| write-pbn-drip-cadence/data/drip-suggestions.example.json | 100 | generated example | Example bundle validated against drip-suggestions.schema.json |
| write-pbn-drip-cadence/data/drip-suggestions.schema.json | 207 | schema | Output artifact schema |
| write-pbn-drip-cadence/kit/prompt-templates/dilutor-refresh.md | 4 | frozen contract (frozen stub) | 4-line prompt template; `# version:` header and file name verified by scripts/verify-prompts.ts; out of scope for enrichment |
| write-pbn-drip-cadence/kit/prompt-templates/internal-linking.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/kit/prompt-templates/new-article.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/kit/prompt-templates/outbound-authority-linking.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/kit/prompt-templates/refresh-without-rewrite.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/scripts/.gitkeep | 1 | excluded | placeholder |
| write-pbn-drip-cadence/scripts/regenerate-fixture.ts | 278 | script | Fixture regeneration |
| write-pbn-drip-cadence/scripts/run-drip-cadence.ts | 693 | script | Operator wrapper (engine + `--apply` ledger boundary) |
| write-pbn-drip-cadence/scripts/validate-schemas.ts | 54 | script | Schema/example validation |
| write-pbn-drip-cadence/scripts/verify-prompts.ts | 75 | script | Verifies prompt-template files and mapping-subroutine references |
| write-pbn-drip-cadence/scripts/verify-shape.ts | 110 | script | Shape verification |
| write-pbn-drip-cadence/subroutines/analytics/summarize-run.md | 4 | frozen contract (frozen stub) | 4-line stub; out of scope for enrichment |
| write-pbn-drip-cadence/subroutines/finalize/append-log.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/finalize/atomic-write-per-site.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/mapping/suggest-dilutor-refresh.md | 5 | frozen contract (frozen stub) | 5-line stub; prompt-template reference line is string-matched by verify-prompts.ts |
| write-pbn-drip-cadence/subroutines/mapping/suggest-internal-linking.md | 5 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/mapping/suggest-new-article.md | 5 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/mapping/suggest-outbound-authority-linking.md | 5 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/mapping/suggest-refresh-without-rewrite.md | 5 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/phases/dry-run.md | 4 | frozen contract (frozen stub) | 4-line stub |
| write-pbn-drip-cadence/subroutines/phases/per-network.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/phases/per-site.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-approved-pools.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-drip-history.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-ledger.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-network-config.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-page-inventory.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/prep/load-persona-state.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/validation/post-suggest.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/subroutines/validation/preflight.md | 4 | frozen contract (frozen stub) | Same |
| write-pbn-drip-cadence/test/run-fixture.ts | 258 | script (test) | Hermetic fixture run harness |

## Totals

| Classification | Count |
|---|---|
| editable prose (incl. frozen-spans variants) | 52 (34 with noted frozen spans, 18 fully free prose) |
| frozen contract | 61 (of which 22 are the four/five-line frozen stubs under write-pbn-drip-cadence) |
| script | 19 (of which 6 are `script (test)`) |
| schema | 8 |
| generated example | 8 |
| fixture | 2 |
| excluded | 4 (.gitkeep) |
| **Total** | **154** |
