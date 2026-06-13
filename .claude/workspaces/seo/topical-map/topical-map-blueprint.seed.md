---
name: topical-map
version: "0.2.0-seed"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: topical-map-preflight
    skill: manual
    checkpoint: true
    actor: user
    scope: setup
  - name: source-context-model
    skill: arch-create-topical-map
    checkpoint: true
    scope: source-context
    subroutines:
      - detection/classify-client-mode
      - detection/classify-ymyl-risk
      - extraction/collect-source-assets
      - mapping/design-source-context
      - mapping/design-topical-borders
      - mapping/design-knowledge-domain
  - name: semantic-field-model
    skill: arch-create-topical-map
    checkpoint: false
    scope: semantic-field
    subroutines:
      - mapping/build-context-vectors
      - mapping/build-contextual-hierarchy
      - extraction/extract-entities
      - extraction/extract-entity-attributes
      - extraction/extract-proof-assets
      - mapping/build-eav-matrix
      - mapping/build-entity-connections
  - name: query-template-model
    skill: arch-create-topical-map
    checkpoint: false
    scope: query-templates
    subroutines:
      - extraction/collect-query-evidence
      - mapping/build-query-templates
      - analysis/review-serp-intent
      - detection/classify-content-format
      - analysis/generate-question-set
  - name: query-routing-model
    skill: arch-create-topical-map
    checkpoint: true
    scope: query-routing
    subroutines:
      - analysis/audit-canonical-query
      - mapping/design-query-routing
      - analysis/audit-intent-overlap
      - analysis/audit-coverage-gaps
  - name: document-network-model
    skill: arch-create-topical-map
    checkpoint: false
    scope: document-network
    subroutines:
      - mapping/build-document-templates
      - mapping/build-heading-vectors
      - mapping/design-initial-contact
      - mapping/design-answer-passages
      - mapping/design-page-segments
      - mapping/build-topical-graph
      - mapping/design-link-types
      - mapping/design-internal-links
  - name: publishing-and-briefs
    skill: arch-create-topical-map
    checkpoint: false
    scope: briefs
    subroutines:
      - mapping/design-update-cadence
      - mapping/design-publishing-sequence
      - output/create-topical-map
      - output/create-content-briefs
  - name: topical-map-audit
    skill: test-audit-topical-map
    checkpoint: true
    scope: validation
  - name: final-review-and-promotion
    skill: manual
    checkpoint: true
    actor: user
    scope: final-review
---

# Topical Map Blueprint Seed

This seed defines an SEO workspace flow for building a Koray-style Semantic Content Network topical map for national brands, e-commerce stores, and local business websites.

**Important:** keep this seed under `.claude/workspaces/seo/topical-map/` until `arch-create-topical-map`, `test-audit-topical-map`, and their advertised subroutine files exist. Promote it to `.claude/workspaces/seo/blueprints/topical-map.md` only after implementation and verification.

## Workflow

```text
preflight [checkpoint]
  -> source-context-model [checkpoint]
  -> semantic-field-model
  -> query-template-model
  -> query-routing-model [checkpoint]
  -> document-network-model
  -> publishing-and-briefs
  -> topical-map-audit [checkpoint]
  -> final-review-and-promotion [checkpoint]
```

## Phase Intent

| Phase | Intent |
|---|---|
| topical-map-preflight | Confirm client mode, business facts, source assets, proof assets, competitors, keyword/GSC inputs, existing URL inventory, geography/catalog/service scope, and YMYL risk. |
| source-context-model | Define source context, topical center, topical borders, knowledge domain, authority claim, proof inventory, and exclusions before keyword expansion. |
| semantic-field-model | Build context vectors, contextual hierarchy, entity inventory, EAV matrix, proof map, and entity connections. |
| query-template-model | Convert raw query evidence into reusable query templates, SERP intent map, content-format expectations, and expected question set. |
| query-routing-model | Classify every query template as QDP, QDH, QDS, QDA, or QDN with canonical-intent and duplication checks. |
| document-network-model | Build document templates, heading vectors, initial-contact rules, answer modules, page segments, topical graph, and internal-link edge types. |
| publishing-and-briefs | Produce final topical-map package, content briefs, update cadence, and publishing sequence. |
| topical-map-audit | Independently audit source fit, EAV coverage, routing, canonical intent, information gain, graph coherence, templates, links, crawl efficiency, briefs, and YMYL proof. |
| final-review-and-promotion | User approves, revises, blocks, or promotes the audited topical-map package for downstream IA/content production. |

## Handoffs

- Preflight -> Source Context: client mode and YMYL status are known; source/proof/query/URL paths are recorded; constraints are captured.
- Source Context -> Semantic Field: source context, topical borders, knowledge-domain map, proof inventory, and client mode branch exist.
- Semantic Field -> Query Templates: EAV matrix, context vectors, contextual hierarchy, entity connections, and proof map exist.
- Query Templates -> Query Routing: templates have canonical intent, SERP notes, content-format expectation, and question set.
- Query Routing -> Document Network: QDP/QDH/QDS/QDA/QDN routing, canonical-intent notes, and coverage gaps exist.
- Document Network -> Publishing and Briefs: templates, heading vectors, answer modules, page segments, graph, and link plan exist.
- Publishing and Briefs -> Audit: final map package, briefs, update cadence, publishing sequence, and unresolved assumptions exist.
- Audit -> Final Review: audit report returns `pass`, `revise`, or `block`.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `topical-map-preflight-source-context-handoff` | topical-map-preflight | source-context-model | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-source-semantic-handoff` | source-context-model | semantic-field-model | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-semantic-query-handoff` | semantic-field-model | query-template-model | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-query-routing-handoff` | query-template-model | query-routing-model | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-004 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-routing-document-handoff` | query-routing-model | document-network-model | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-005 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-document-briefs-handoff` | document-network-model | publishing-and-briefs | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-006 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-briefs-audit-handoff` | publishing-and-briefs | topical-map-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-007 | .claude/hooks/validation/validate-handoff-schema.ts |
| `topical-map-audit-final-handoff` | topical-map-audit | final-review-and-promotion | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TM-008 | .claude/hooks/validation/validate-handoff-schema.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|
| `topical-map-artifact-shape-verification` | publishing-and-briefs | topical-map-audit | Owner created when `arch-create-topical-map` implementation lands. Promotion criterion: move to deterministic-deliverable-verification after artifact schema exists. |
| `topical-map-audit-verdict-gate` | topical-map-audit | final-review-and-promotion | Owner created when `test-audit-topical-map` writes a deterministic verdict schema. Promotion criterion: move to skill-gate-script after verdict parser exists. |

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
| topical-map-preflight | First phase; starts from operator inputs. |

## User Checkpoints

1. After `topical-map-preflight`: user confirms client mode, assets, scope, and constraints.
2. After `source-context-model`: user confirms topical center, borders, proof requirements, and source position.
3. After `query-routing-model`: user approves QDP/QDH/QDS/QDA/QDN routing and canonical targets.
4. After `topical-map-audit`: user reviews pass/revise/block verdict.
5. After `final-review-and-promotion`: user approves shared promotion or downstream IA/content execution.

## Skill Gap Analysis

| Phase | Referenced Skill | Status | Confidence | Required Inputs | Gap Type |
|---|---|---|---|---|---|
| topical-map-preflight | manual | Exists | High | client brief, assets, constraints | None |
| source-context-model | arch-create-topical-map | Seed only | Medium | business info, proof assets, client mode | New skill required |
| semantic-field-model | arch-create-topical-map | Seed only | Medium | source context, assets | New subroutines required |
| query-template-model | arch-create-topical-map | Seed only | Medium | query evidence, SERP evidence | New subroutines required |
| query-routing-model | arch-create-topical-map | Seed only | Medium | templates, SERP map, URL inventory | New subroutines required |
| document-network-model | arch-create-topical-map | Seed only | Medium | routing, EAV, graph inputs | New subroutines required |
| publishing-and-briefs | arch-create-topical-map | Seed only | Medium | document network | New subroutines required |
| topical-map-audit | test-audit-topical-map | Seed only | Medium | topical-map package | New skill/subroutines required |
| final-review-and-promotion | manual | Exists | High | audit report, final package | None |

## Constraints

- This is a seed manifest, not a live production manifest until the skills and subroutines exist.
- A topical map is not a keyword cluster.
- Raw keywords must be normalized into query templates before routing.
- Every QDP page requires unique information gain, proof requirement, document template, and internal-link role.
- Local maps must prevent thin service-location duplication.
- E-commerce maps must prevent thin indexable facet/modifier pages.
- YMYL maps require explicit proof, review, trust, and authorship requirements.
