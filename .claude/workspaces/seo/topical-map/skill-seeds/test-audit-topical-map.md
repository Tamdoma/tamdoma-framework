---
name: test-audit-topical-map
description: |
  test-audit-topical-map audits Semantic Content Network topical maps for source fit, topical borders, knowledge-domain coverage, context vectors, entity-attribute coverage, entity type matching, QDP/QDH/QDS/QDA/QDN routing, canonical intent, information gain, graph coherence, document templates, heading vectors, link types, page segmentation, crawl efficiency, content brief readiness, and YMYL proof. test-audit-topical-map validates national brand, e-commerce, and local topical maps before promotion.
version: "0.2.0-seed"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: testing
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: topical_map_dir
      type: path
      description: "Directory containing topical-map package to audit."
    - key: output_path
      type: path
      description: "Where to write audit deliverables."
  optional:
    - key: ymyl_status
      type: enum
      values: [NONE, LIGHT, MODERATE, HIGH]
      description: "YMYL risk level."
    - key: subroutines
      type: array
      description: "Ordered validation targets. Omit for local planning."
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
libraries:
  required:
    - path: libraries/topical-map-audit-rubric.md
      default_load: true
      purpose: "Audit rubric for semantic topical maps."
context_loading:
  mode: legacy_full
produces:
  - key: audit_report_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/topical-map/[project]/validation/topical-map-audit.md"
    format: markdown
    description: "Topical map audit report."
---

# Audit Topical Map

## Purpose

Audit a topical-map package before final review and shared promotion. This skill is separate from `arch-create-topical-map` so validation has an independent owner.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `validation/check-source-context` | Verify source identity, topical center, proof inventory, audience, and business fit. | Every audit. | yes | source context | source findings |
| `validation/check-topical-borders` | Verify topical borders prevent drift and irrelevant expansion. | Every audit. | yes | topical borders | border findings |
| `validation/check-knowledge-domain` | Verify the knowledge domain maps users, terminology, functions, and quality expectations. | Every audit. | yes | knowledge-domain map | domain findings |
| `validation/check-context-vectors` | Verify context vectors are distinct and reflected in templates/briefs. | Every audit. | yes | context vectors | vector findings |
| `validation/check-eav-coverage` | Verify entity, attribute, value, modifier, and evidence completeness. | Every audit. | yes | EAV matrix | coverage findings |
| `validation/check-entity-type-match` | Verify incompatible entity classes are not merged. | Every audit. | yes | entity graph | type findings |
| `validation/check-query-routing` | Verify QDP/QDH/QDS/QDA/QDN decisions and canonical targets. | Every audit. | yes | routing table | routing findings |
| `validation/check-canonical-intent` | Verify canonical query/search-intent consolidation. | Every audit. | yes | canonical map | intent findings |
| `validation/check-information-gain` | Verify every QDP target has original usefulness or proof beyond competitors. | Every audit. | yes | briefs, templates, proof | information-gain findings |
| `validation/check-graph-coherence` | Verify graph integrity, typed edges, bridge topics, orphan topics, and neighbor context. | Every audit. | yes | topical graph | graph findings |
| `validation/check-document-templates` | Verify templates match query templates, SERP format, and entity/attribute needs. | Every audit. | yes | templates | template findings |
| `validation/check-heading-vectors` | Verify headings carry unique semantic roles and answer expectations. | Every audit. | yes | heading vectors | heading findings |
| `validation/check-link-types` | Verify internal links have typed purpose and contextual anchors. | Every audit. | yes | link plan | link findings |
| `validation/check-page-segmentation` | Verify pages separate main, supplementary, proof, conversion, comparison, and answer blocks. | Every audit. | yes | page segments | segmentation findings |
| `validation/check-neighbor-context` | Verify sibling pages, URL depth, breadcrumbs, hubs, and internal-link neighborhood reinforce meaning. | Every audit. | yes | graph, links | neighbor findings |
| `validation/check-crawl-efficiency` | Verify no thin, duplicate, orphaned, faceted, or redundant URLs are introduced. | Every audit. | yes | routing, graph | crawl findings |
| `validation/check-brief-coverage` | Verify briefs contain source context, EAV targets, proof, headings, answer blocks, links, and update rules. | When briefs exist. | yes | briefs | brief findings |
| `validation/check-ymyl-proof` | Verify authorship/review, claim risk, citations, trust assets, and expert validation. | YMYL projects. | yes | proof assets, briefs | YMYL findings |

## Dispatch and Local Planning

When `handoff.subroutines` is non-empty, execute the listed validation targets in order. When omitted, run the full audit route and include `validation/check-ymyl-proof` when `ymyl_status` is not `NONE`.

## Process

1. Read and validate handoff JSON.
2. Verify `topical_map_dir` exists.
3. Inventory required map artifacts.
4. Execute selected validation subroutines.
5. Write individual reports and final `topical-map-audit.md`.
6. Return `pass`, `revise`, or `block` status with reason codes.

## Audit Verdicts

| Verdict | Meaning |
|---|---|
| `pass` | Map is ready for final review. |
| `revise` | Map is usable after listed fixes. |
| `block` | Map should not proceed because foundational context, routing, graph, proof, or duplication issues are severe. |

## Validation Checklist

- [ ] Required artifacts exist.
- [ ] Source context is specific and not generic.
- [ ] Topical borders prevent semantic drift.
- [ ] Knowledge domain and context vectors are meaningful.
- [ ] EAV matrix has no unsupported critical entities.
- [ ] Entity type matching prevents semantic merging errors.
- [ ] Query routing avoids one-page-per-keyword expansion.
- [ ] Canonical intent and canonical query consolidation are correct.
- [ ] QDP pages have unique information gain and proof needs.
- [ ] QDH/QDS/QDA items belong to their parent pages.
- [ ] Duplicate intent and cannibalization risks are marked.
- [ ] Semantic graph has no orphan QDP pages.
- [ ] Internal links have typed contextual purpose and anchor plan.
- [ ] Page segmentation is clear.
- [ ] Crawl-efficiency risks are marked.
- [ ] Content briefs are production-ready.
- [ ] YMYL proof/review requirements are enforced where applicable.
