# Page plan: blind notes, slot B

Evidence date for framework sources: inspected 2026-11-14. Tier: first-party implementation or contract. No outside sources used; these questions concern this framework's handoff, not an external factual claim.

## Q1. Page role, query and locks handoff

### Pick, reason and cost

Use a YAML page plan alongside the existing five-column IA tree, with one record per route. Carry the explicit role, the primary query already shown in the tree, and applicable city, GBP category locks and parent target. Represent pages without a target query explicitly so S2 can distinguish them. Keep the existing tree and use its route and keyword as the shared join and consistency checks, not a second independently decided query. Do not store a separate scrape flag: query presence is the decision under S2. This preserves nested per-page facts without overloading tree syntax or inferring business decisions from template types. Cost: produce and maintain a second artifact, check its route and query against the tree, and update the downstream readers and targeted edits together.

Existing patterns reused: YAML artifacts with keyed records and an authoritative manifest plus sidecars in `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract; a script that refuses conflicting IA keyword ownership in `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`, `findKeywordDuplicates` and CLI. A route/query cross-artifact drift check is a new use of those patterns, not an existing page-plan checker. `.claude/skills/write-content/scripts/map-unit-types.ts`, `parseIaRows`, provides the existing tree reader. Avoid claiming the existing traceability gate already checks IA/tree drift.

### Rejected options

- Sixth tree column: reuses the tree contract in `.claude/skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification, but the contract says exactly five columns. A single cell is awkward for multiple category locks and link targets. All readers and tree producers need an agreed encoding and change; retaining the tree alone does not remove that integration work.
- Derive role from TYPE: reuses `.claude/skills/write-content/scripts/map-unit-types.ts`, `URL_RULES`, `TYPE_RULES` and `classify`. Reject as the sole source: `/` is `HOME` in both single- and multi-location cases while its GBP versus brand role differs; the rules also cannot supply per-location secondary categories, query/city and parent targets. Additional inputs and explicit lock data are still needed.

### Evidence

- First-party contract: `.claude/skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification and Keyword Ownership: five fields, one primary keyword per indexable URL and `-` for noindex. A keyword can also exist for a navigational query, so the page plan must explicitly identify whether it is a SERP target rather than assume every nonempty tree keyword triggers a scrape.
- First-party implementation: `.claude/skills/write-content/scripts/map-unit-types.ts`, `parseIaRows` and `classify`: fields are read by position and `/` is mapped before type rules; `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`, `keywordParts` and `findKeywordDuplicates`, consumes the parsed keyword. The IA template `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md`, Page Hierarchy, gives HOME and LOCATION distinct types but not a single-location versus multi-location role.
- First-party contract and implementation: `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract, has a manifest and YAML sidecars; `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `runGate`, checks the relationship between public sections and sidecars. This demonstrates the artifact-plus-check pattern, not an existing IA page plan.

### Pitfalls and removal

- Tree and plan drift, duplicates, missing or extra pages, or conflicting query: check a one-to-one route match and equivalent query at IA completion and targeted edit, following the IA keyword-check invocation pattern in `.claude/skills/arch-create-ia/SKILL.md`, keyword duplicate check, and `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`, targeted edit workflow. Keep the project's served route spelling per `.claude/skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification. Update affected readers and fixtures under S6.
- Query presence alone is ambiguous: `.claude/skills/arch-create-ia/kit/contracts.md`, Keyword Ownership, permits navigational keywords; `.claude/skills/arch-create-ia/kit/process-ecommerce.md`, keyword strategy, gives secondary pages their own navigational keyword. Distinguish the target query eligible for SERP from a tree keyword used for navigation, and define the matching rule before implementing the check. This qualifies the simple S2 shorthand and avoids a paid scrape for a fixed-layout page.
- Dropped GBP H2 leaves a service link pointing at a missing anchor: preserve the parent page target independently of the conditional section anchor and resolve the actual destination during wireframing; do not fabricate an anchor. The final link behavior needs a decision below. URL paths remain governed by `.claude/skills/arch-create-ia/kit/contracts.md`, URL Rule.

### Question not asked

When S1 drops a GBP category H2, should each service link go to the GBP landing page without a fragment, or to another existing destination? Also, should the tree keyword be identified separately from an eligible SERP query where a fixed-layout page has a navigational keyword?

## Q2. IA sections or named locks

### Pick, reason and cost

IA owns named, page-specific constraints and references to verified facts, not a complete ordered section list. Wireframing decides sections using those constraints and evidence, including S1's conditional GBP H2 rule. A trust requirement is a fact or content requirement, not automatically a mandated standalone section. The cost is a coordinated change to extraction, section research, traceability, templates and downstream readers; locks must remain observable in the resulting wireframe and omission decision.

Existing patterns reused: `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract, records section sources and omission waivers, and `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `sourceKeys` and `runGate`, verifies provenance. Extend those existing contracts and gate to trace relevant locks and the permitted omission rather than introduce another traceability system. The exact source tiers and evidence for the S1 exception belong with the wireframe fork. IA no longer needs the existing generic `ia_gap` and `ia_extraction` tiers as currently defined; removing them requires updating their consumers, fixtures and gate, not merely deleting labels.

### Rejected option

Keep IA section lists: reuses `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, section extraction, and `.claude/skills/arch-create-wireframe/kit/process-wireframing.md`, IA extraction and section definition. Reject because it duplicates wireframing's section decision and conflicts with SERP-informed selection and conditional GBP omission. It also imposes an obligation missing from the actual PLB Page Hierarchy template.

### Evidence

- First-party contracts: `.claude/skills/arch-create-ia/kit/process-local.md`, Validation Checklist — Local Scope, requires sections for every page; `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md`, Page Hierarchy, lists five-column pages without section blocks.
- First-party process: `.claude/skills/arch-create-wireframe/kit/process-wireframing.md`, IA extraction, writes normalized IA sections; `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`, source tiers, treats IA gaps and extraction as sources. `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `sourceKeys`, resolves both separately, so changing ownership crosses the research and gate contracts.
- First-party pattern: `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract, includes per-section provenance and documented omissions. The current waiver applies to consensus, not GBP locks; supporting the S1 exception requires a contract change.

### Pitfalls and removal

- A lock silently disappears in a shared template: carry it at page scope and check each affected page's output against its own lock, not only against a template-wide section key. Existing manifest/sidecar provenance is the pattern; per-page lock coverage is a necessary extension, not existing behavior.
- A genuine client fact gets presented as an unsupported or invented section: reference the verified business record and keep missing facts visible as gaps. `.claude/skills/arch-create-wireframe/SKILL.md`, research subroutine registry, already takes `business_data_path`; the trust-factors fork decides which facts are required.
- Dropping an H2 without the S1 evidence, or keeping an invalid child anchor: record the evidence-backed omission in the existing sidecar waiver pattern and resolve the parent destination before publishing. Check both retained and omitted locks.

### Question not asked

When the same template serves multiple pages with different GBP categories or trust facts, where will each page's lock and its omission evidence be represented and checked? The existing `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract, is keyed by template and wireframe stem, not by page route.
