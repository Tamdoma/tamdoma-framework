# SEO Topical Map Blueprint Seed Guide

This is a seed guide for a future `topical-map` SEO workspace blueprint. It builds a Koray-style **Semantic Content Network** for three client modes: national brand, e-commerce store, and local business website.

## Source Boundary

Do not claim access to Koray Tugberk Gubur's paid course or private materials unless the operator supplies them. This seed operationalizes public Koray / Holistic SEO concepts, general semantic SEO / IR / NLP / graph knowledge, Google people-first / YMYL quality guidance, and public Google Content Warehouse leak discussion only as topical-focus design inspiration.

## Skill vs Subroutine Correction

The topical-map workflow should not create one skill per methodology unit. Most methodology units are **subroutines** inside one production skill and one audit skill.

| Component | Type | Role |
|---|---|---|
| `arch-create-topical-map` | new skill | Owns source context, EAV coverage, query templates, routing, graph, templates, links, publishing sequence, and brief package. |
| `test-audit-topical-map` | new skill | Owns independent validation of the topical map before final review or shared promotion. |
| `arch-create-ia` | existing skill | Converts approved map output into IA, URL hierarchy, navigation, and site tree. |
| `write-content` | existing skill | Writes final page copy later from approved IA, briefs, and unit specs. |

## Methodology Inventory

| Concept | Operational meaning |
|---|---|
| Topical Authority | Cover connected topics, entities, attributes, and entailed queries accurately and deeply; do not treat authority as keyword count. |
| Semantic SEO | Create a meaning-first content network that connects terms, entities, facts, queries, headings, URLs, and links in hierarchy. |
| Source Context | Define why this source deserves to cover the topic: expertise, business model, proof, topical center, audience, and trust assets. |
| Knowledge Domains | Model the topical universe before page decisions: domain vocabulary, entity classes, user jobs, SERP expectations, and quality requirements. |
| Context Vectors / Layers | Represent how meaning changes by audience, geography, product/service type, funnel stage, entity type, risk, freshness, and business model. |
| Contextual Hierarchy | Order macro topics, subtopics, entities, attributes, questions, answer passages, proof, and links. |
| Topical Graph | Make the map a graph of typed nodes and typed edges, not a flat spreadsheet. |
| Entity Connections | Record relationship type and direction: `is-a`, `part-of`, `attribute-of`, `causes`, `prevents`, `compares-with`, `alternative-to`, `used-for`, `located-in`, `served-by`, `requires`, `measured-by`, `regulated-by`, `proof-for`, `next-step-after`. |
| Entity Type Matching | Prevent semantic corruption by separating incompatible entity classes such as product/category, service/problem, city/service area, person/company, condition/treatment. |
| Query Template Modeling | Turn raw query lists into templates with slots, modifiers, canonical intent, SERP format, and page/heading/section route. |
| Query/SERP Mapping | Use SERP shape to infer document function: guide, comparison, definition, category, product, local page, list, calculator, PAA, answer block. |
| Canonical Query / Intent | Consolidate near duplicates so ranking signals and topical evidence do not split across unnecessary URLs. |
| QDP / QDH / QDS / QDA / QDN | Route each query template to page, heading, section, answer/module, or no content. |
| Document Templates | Build repeatable page/heading/section structures for classes of search needs. |
| Heading Vectors | Use headings as semantic routing signals with explicit entity, intent, answer, and link roles. |
| Initial Contact Section | Make the first section answer the canonical intent, prove source relevance, and guide continuation quickly. |
| Question Generation | Use expected questions to test whether headings and passages create the right answer surface. |
| Answer Passages / PAA | Shape definitions, lists, tables, steps, and direct answer blocks when they serve user intent. |
| Unique Information Gain | Require original usefulness: first-party data, examples, expert judgment, process, proof, visuals, comparisons, calculators, or local/product evidence. |
| Content Format Matching | Match document format to user expectation and SERP format; do not force article templates onto product, local, comparison, or functional queries. |
| NLP / Entity Pair Clarity | Check named entities, dependency relationships, sentiment fit, and entity-pair clarity where useful. |
| Page Segmentation | Separate main content, supplementary content, proof, comparison, conversion, and answer modules. |
| Neighbor Content | Use sibling pages, URL depth, breadcrumbs, hubs, and internal-link neighborhoods to reinforce meaning. |
| Link Types | Type internal links by user/search function rather than adding generic links. |
| Crawl Efficiency | Avoid thin, duplicate, orphaned, faceted, and semantically redundant URLs. |
| Update Cadence | Define which content blocks need refreshing, when, and why; avoid fake freshness. |
| YMYL / E-E-A-T | For health, legal, finance, safety, or welfare topics, require stronger proof, authorship/review, trust, and people-first usefulness. |

## Production Subroutine Catalog

These belong under `arch-create-topical-map`.

| Subroutine | Purpose |
|---|---|
| `detection/classify-client-mode` | Classify project as national, e-commerce, or local. |
| `detection/classify-ymyl-risk` | Classify YMYL sensitivity and required proof/review. |
| `detection/classify-content-format` | Classify dominant document format for query/document types. |
| `extraction/collect-source-assets` | Inventory business facts, proof, analytics, GSC, sales/support questions, and URLs. |
| `extraction/extract-entities` | Extract entities from source assets, competitors, SERPs, product/service/location data, and references. |
| `extraction/extract-entity-attributes` | Extract attributes, values, modifiers, constraints, comparisons, and evidence needs. |
| `extraction/collect-query-evidence` | Collect GSC, PAA, autocomplete, related searches, competitor patterns, internal search, and support/sales questions. |
| `extraction/extract-proof-assets` | Extract citations, reviews, credentials, specs, case studies, local proof, policies, media, and datasets. |
| `mapping/design-source-context` | Define source identity, topical center, proof inventory, audience, and commercial constraints. |
| `mapping/design-topical-borders` | Define in-scope, adjacent, bridge, and out-of-scope topics. |
| `mapping/design-knowledge-domain` | Map terminology, user segments, SERP expectations, functions, and quality expectations. |
| `mapping/build-context-vectors` | Build audience, geography, funnel, entity-type, risk, freshness, and business-model context vectors. |
| `mapping/build-contextual-hierarchy` | Order topic -> subtopic -> entity -> attribute -> question -> answer passage -> proof. |
| `mapping/build-eav-matrix` | Build entity-attribute-value matrix with proof status and client-mode relevance. |
| `mapping/build-entity-connections` | Build typed entity relationships and edge rationale. |
| `mapping/build-topical-graph` | Build node/edge graph with depth, bridge topics, neighbor context, and orphan checks. |
| `mapping/build-query-templates` | Convert raw queries into canonical query templates. |
| `mapping/design-query-routing` | Route templates to QDP/QDH/QDS/QDA/QDN. |
| `mapping/build-document-templates` | Build page, heading, section, answer-module, comparison, local proof, and product/category templates. |
| `mapping/build-heading-vectors` | Define heading role, entity focus, answer expectation, passage constraints, and link role. |
| `mapping/design-initial-contact` | Design opening-section answer, credibility, and next-step path. |
| `mapping/design-answer-passages` | Design definitions, lists, tables, steps, and PAA-compatible answer blocks. |
| `mapping/design-page-segments` | Segment pages into intent, proof, conversion, comparison, and supplementary blocks. |
| `mapping/design-link-types` | Define link edge types and link purpose taxonomy. |
| `mapping/design-internal-links` | Place internal links with anchor, source/target role, context, and edge type. |
| `mapping/design-update-cadence` | Define freshness triggers and review cadence. |
| `mapping/design-publishing-sequence` | Prioritize by graph dependency, proof readiness, business value, source fit, and crawl efficiency. |
| `analysis/review-serp-intent` | Review SERP shape, intent, result features, and format expectations. |
| `analysis/audit-canonical-query` | Choose canonical query/intent and flag signal dilution risk. |
| `analysis/generate-question-set` | Generate expected questions from topics, entities, headings, and answer passages. |
| `analysis/audit-coverage-gaps` | Find missing entities, attributes, proof, page roles, and trust signals. |
| `analysis/audit-intent-overlap` | Detect duplicate intent, cannibalization, redundant pages, and misrouting. |
| `output/create-topical-map` | Write the final topical-map package. |
| `output/create-content-briefs` | Write QDP briefs and reusable QDH/QDS/QDA specs. |

## Audit Subroutine Catalog

These belong under `test-audit-topical-map`.

| Subroutine | Purpose |
|---|---|
| `validation/check-source-context` | Verify source identity, topical center, proof inventory, audience, and business fit. |
| `validation/check-topical-borders` | Verify topical borders prevent drift and irrelevant expansion. |
| `validation/check-knowledge-domain` | Verify the knowledge domain maps users, terminology, functions, and quality expectations. |
| `validation/check-context-vectors` | Verify context vectors are distinct and reflected in templates/briefs. |
| `validation/check-eav-coverage` | Verify entity, attribute, value, modifier, and evidence completeness. |
| `validation/check-entity-type-match` | Verify incompatible entity classes are not merged. |
| `validation/check-query-routing` | Verify QDP/QDH/QDS/QDA/QDN decisions and canonical targets. |
| `validation/check-canonical-intent` | Verify canonical query/search-intent consolidation. |
| `validation/check-information-gain` | Verify every QDP target has original usefulness or proof beyond competitors. |
| `validation/check-graph-coherence` | Verify graph integrity, typed edges, bridge topics, orphan topics, and neighbor context. |
| `validation/check-document-templates` | Verify templates match query templates, SERP format, and entity/attribute needs. |
| `validation/check-heading-vectors` | Verify headings carry unique semantic roles and answer expectations. |
| `validation/check-link-types` | Verify internal links have typed purpose and contextual anchors. |
| `validation/check-page-segmentation` | Verify pages separate main, supplementary, proof, conversion, comparison, and answer blocks. |
| `validation/check-neighbor-context` | Verify sibling pages, URL depth, breadcrumbs, hubs, and internal-link neighborhood reinforce meaning. |
| `validation/check-crawl-efficiency` | Verify no thin, duplicate, orphaned, faceted, or redundant URLs are introduced. |
| `validation/check-brief-coverage` | Verify briefs contain source context, EAV targets, proof, headings, answer blocks, links, and update rules. |
| `validation/check-ymyl-proof` | Verify authorship/review, claim risk, citations, trust assets, and expert validation. |

## Query-Deserves Routing

Do not create a page because a keyword exists. Create a page only when the source needs a distinct document node inside the semantic network.

| Decision | Meaning | Create URL? |
|---|---|---|
| `QDP` | Query deserves a page because it has distinct intent, SERP type, entity set, conversion function, proof requirement, or canonical role. | Yes |
| `QDH` | Query deserves a heading inside an existing page. | No |
| `QDS` | Query deserves a section/passage under an existing heading/page. | No |
| `QDA` | Query deserves an answer block, table, list, calculator, FAQ, schema-supported module, local proof block, or product module. | No |
| `QDN` | Query deserves no content because it is off-topic, duplicative, too weak, outside topical borders, or unsupported by the source. | No |

## Required Output Package

```text
.spec/workspaces/seo/deliverables/topical-map/<project>/
├── source-context.md
├── topical-borders.md
├── knowledge-domain-map.md
├── context-vectors.yaml
├── contextual-hierarchy.md
├── entity-attribute-value-matrix.csv
├── entity-connections.csv
├── topical-graph.json
├── query-evidence.md
├── query-template-registry.yaml
├── serp-intent-map.md
├── query-deserves-routing.csv
├── canonical-query-map.csv
├── document-template-registry.md
├── heading-vector-map.yaml
├── page-segments.yaml
├── answer-modules.yaml
├── internal-link-plan.csv
├── publishing-sequence.md
├── update-cadence.md
├── content-briefs/
└── validation-notes.md
```
