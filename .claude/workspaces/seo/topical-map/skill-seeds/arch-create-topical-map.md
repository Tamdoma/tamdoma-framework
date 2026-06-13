---
name: arch-create-topical-map
description: |
  arch-create-topical-map creates Semantic Content Network topical maps for national brands, e-commerce stores, and local business websites. arch-create-topical-map produces source context, topical borders, knowledge domains, context vectors, entity-attribute-value coverage, query templates, QDP/QDH/QDS/QDA/QDN routing, document templates, heading vectors, internal-link graphs, publishing sequences, and content brief packages. arch-create-topical-map does not write final page copy and does not create website IA; it prepares the semantic map consumed by IA and writing skills.
version: "0.2.0-seed"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash, WebSearch, WebFetch
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch, WebFetch]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: business_info_path
      type: path
      description: "Structured business/source information."
    - key: output_path
      type: path
      description: "Where to write topical-map deliverables."
    - key: client_mode
      type: enum
      values: [NATIONAL_BRAND, ECOMMERCE, LOCAL_BUSINESS]
      description: "Primary client mode."
  optional:
    - key: keyword_source_paths
      type: array
      description: "Paths to GSC exports, keyword lists, PAA/autocomplete captures, internal search, sales/support questions, or competitor query evidence."
    - key: proof_assets_path
      type: path
      description: "Path to citations, reviews, case studies, credentials, product specs, local proof, policies, or expert evidence."
    - key: existing_url_inventory_path
      type: path
      description: "Existing URL inventory for updates/migrations."
    - key: competitor_urls
      type: array
      description: "Competitor or SERP reference URLs for evidence review."
    - key: ymyl_status
      type: enum
      values: [NONE, LIGHT, MODERATE, HIGH]
      description: "YMYL risk classification."
    - key: subroutines
      type: array
      description: "Ordered dispatcher targets. Omit for local planning."
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - path: libraries/koray-methodology-extraction.md
      default_load: true
      purpose: "Public-methodology extraction and operational translation."
    - path: libraries/qdp-qdh-qds-routing-guide.md
      default_load: true
      purpose: "Query-deserves routing rubric."
    - path: libraries/client-mode-patterns.md
      default_load: true
      purpose: "National, e-commerce, and local topology patterns."
context_loading:
  mode: legacy_full
produces:
  - key: topical_map_dir
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/topical-map/[project]/"
    format: directory
    description: "Topical-map package with semantic graph, routing, templates, links, publishing sequence, and briefs."
---

# Create Topical Map

## Purpose

Create a Semantic Content Network topical-map package before IA or page writing. This skill turns business context, evidence, entities, attributes, query patterns, SERP observations, and proof assets into a validated map of pages, headings, sections, answer modules, links, templates, and briefs.

This skill does **not** write final website copy. It creates the semantic blueprint that later informs `arch-create-ia` and `write-content`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `detection/classify-client-mode` | Classify national, e-commerce, or local mode. | Every run. | yes | business info | client mode |
| `detection/classify-ymyl-risk` | Classify YMYL risk and proof/review level. | Every run. | yes | business info, niche | YMYL status |
| `detection/classify-content-format` | Classify expected document format. | Query-template phase. | yes | SERP notes | format map |
| `extraction/collect-source-assets` | Inventory source facts, proof, analytics, GSC, support/sales questions, and URLs. | Setup/source phase. | yes | source paths | source inventory |
| `extraction/extract-entities` | Extract entities from source, competitors, SERPs, product/service/location data, and references. | Semantic-field phase. | yes | source inventory | entity list |
| `extraction/extract-entity-attributes` | Extract attributes, values, modifiers, constraints, comparisons, and evidence needs. | Semantic-field phase. | yes | entities, source data | attribute matrix |
| `extraction/collect-query-evidence` | Collect GSC, PAA, autocomplete, related searches, competitor patterns, internal search, and sales/support questions. | Query-template phase. | yes | keyword/source paths | query evidence |
| `extraction/extract-proof-assets` | Extract citations, reviews, credentials, specs, case studies, local proof, policies, media, and datasets. | Semantic-field phase and YMYL. | yes | proof assets | proof map |
| `mapping/design-source-context` | Define source identity, topical center, proof inventory, audience, and commercial constraints. | Source phase. | yes | source inventory | source-context.md |
| `mapping/design-topical-borders` | Define in-scope, adjacent, bridge, and out-of-scope topics. | Source phase. | yes | source context | topical-borders.md |
| `mapping/design-knowledge-domain` | Map terminology, user segments, SERP expectations, functions, and quality expectations. | Source phase. | yes | source context | knowledge-domain-map.md |
| `mapping/build-context-vectors` | Build audience, geography, funnel, entity-type, risk, freshness, and business-model vectors. | Semantic-field phase. | yes | source context | context-vectors.yaml |
| `mapping/build-contextual-hierarchy` | Order topic -> subtopic -> entity -> attribute -> question -> answer passage -> proof. | Semantic-field phase. | yes | context vectors | contextual-hierarchy.md |
| `mapping/build-eav-matrix` | Build entity-attribute-value matrix with proof status and client-mode relevance. | Semantic-field phase. | yes | entities, attributes | EAV matrix |
| `mapping/build-entity-connections` | Build typed entity relationships and edge rationale. | Semantic-field phase. | yes | EAV matrix | entity connections |
| `mapping/build-topical-graph` | Build node/edge graph with depth, bridge topics, neighbor context, and orphan checks. | Document-network phase. | yes | EAV, routing | topical graph |
| `mapping/build-query-templates` | Convert raw queries into canonical query templates. | Query-template phase. | yes | query evidence | query templates |
| `mapping/design-query-routing` | Route templates to QDP/QDH/QDS/QDA/QDN. | Query-routing phase. | yes | query templates, SERP notes | routing table |
| `mapping/build-document-templates` | Build page, heading, section, answer-module, local proof, product/category, and comparison templates. | Document-network phase. | yes | routing table | template registry |
| `mapping/build-heading-vectors` | Define heading role, entity focus, answer expectation, passage constraints, and link role. | Document-network phase. | yes | templates | heading vectors |
| `mapping/design-initial-contact` | Design opening-section answer, credibility, and next-step path. | Document-network phase. | yes | templates | initial-contact rules |
| `mapping/design-answer-passages` | Design definitions, lists, tables, steps, and PAA-compatible answer blocks. | Document-network phase. | yes | templates | answer modules |
| `mapping/design-page-segments` | Segment pages into intent, proof, conversion, comparison, and supplementary blocks. | Document-network phase. | yes | templates | page segments |
| `mapping/design-link-types` | Define link edge types and link purpose taxonomy. | Document-network phase. | yes | graph | link type model |
| `mapping/design-internal-links` | Place internal links with anchor, source/target role, context, and edge type. | Document-network phase. | yes | graph, templates | internal-link plan |
| `mapping/design-update-cadence` | Define freshness triggers and review cadence. | Publishing phase. | yes | document targets | update cadence |
| `mapping/design-publishing-sequence` | Prioritize by graph dependency, proof readiness, value, source fit, and crawl efficiency. | Publishing phase. | yes | graph, proof, routing | publishing sequence |
| `analysis/review-serp-intent` | Review SERP shape, intent, result features, and format expectations. | Query-template phase. | yes | SERP evidence | SERP intent map |
| `analysis/audit-canonical-query` | Choose canonical query/intent and flag signal dilution. | Query-routing phase. | yes | query templates | canonical query map |
| `analysis/generate-question-set` | Generate expected questions from topics, entities, headings, and answer passages. | Query-template phase. | yes | query templates | question set |
| `analysis/audit-coverage-gaps` | Find missing entities, attributes, proof, page roles, and trust signals. | Query-routing phase. | yes | EAV, routing | gap report |
| `analysis/audit-intent-overlap` | Detect duplicate intent, cannibalization, redundant pages, and misrouting. | Query-routing phase. | yes | routing table | intent overlap report |
| `output/create-topical-map` | Write the final topical-map package. | Publishing phase. | yes | all upstream artifacts | topical map package |
| `output/create-content-briefs` | Write QDP briefs and reusable QDH/QDS/QDA specs. | Publishing phase. | yes | templates, routing, graph | content briefs |

## Dispatch and Local Planning

When `handoff.subroutines` is non-empty, execute the listed targets in order with no substitution, no reordering, no sibling dispatch, and no whole-skill fallback.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` and resolved inputs. Use the whole-skill route only when the request asks for the complete topical-map package and required inputs are present.

## Process

1. Read handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.*`, `handoff.outputs.*`, and optional `handoff.subroutines`.
4. Validate required inputs: `business_info_path`, `output_path`, and `client_mode`.
5. Execute selected subroutines by reading `subroutines/<partition>/<name>.md` inline.
6. Verify expected outputs for the selected route.
7. Write execution log with chosen plan, inputs used, artifacts written, assumptions, degraded evidence paths, unresolved gaps, and handoff notes.

## Acceptance Criteria

- Source context and topical borders are defined before query expansion.
- Knowledge domain, context vectors, and contextual hierarchy exist.
- EAV matrix includes entities, attributes, values, proof status, and client-mode relevance.
- Query templates are not raw keyword clusters.
- Every query template has QDP/QDH/QDS/QDA/QDN routing.
- Every QDP target has unique information gain, proof requirement, document template, page segments, and link role.
- Every heading/section/answer module has a parent page and semantic function.
- Internal links have typed purpose and contextual placement.
- Publishing sequence follows graph dependency, proof readiness, and business value.
- YMYL content has proof and review requirements.
