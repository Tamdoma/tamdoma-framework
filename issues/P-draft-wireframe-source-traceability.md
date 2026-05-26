# Seeded Framework Issue

## User Intent Snapshot

The wireframe pipeline should produce section lists that faithfully reflect the structural reality of researched competitor pages. When a competitor URL is analyzed, every distinct page section should be discovered and recorded, and every section that enters the wireframe should trace back to research evidence. The current pipeline allows both false negatives (real sections missed) and false positives (sections fabricated from domain reasoning alone), with no enforcement gate to catch either failure before downstream phases consume the wireframe.

## Observed Symptom

During an ecommerce category wireframe build, the `research/page-section-intelligence` subroutine analyzed a competitor category page and recorded only 5 surface-level sections (`category-hero`, `filter-sidebar`, `product-card-grid`, `category-description`, `buying-guide-link`), missing 4 sections that exist on the actual page: a UGC gallery (Flowbox widget), article card grid ("Find Out More"), lazy-loaded YouTube video embed, and FAQ accordion.

The subsequent wireframe expansion — routed through `definition/section-skeleton` — added 8 sections (`usp-strip`, `style-filter-tabs`, `room-inspiration`, `fabric-showcase`, `feature-highlights`, `measuring-guide-teaser`, `trust-strip`, `newsletter-cta`) justified by domain reasoning ("mirrors collection pattern for primary audience") rather than traced to any entry in `_section-research.yaml`. None of these 8 sections exist on the competitor page.

The error cascaded through three downstream phases: content was written for the invented sections, a mockup was built against the wrong 13-section wireframe, and the structural authority was polluted until a manual correction pass rewrote the wireframe.

## Expected Behavior

1. The research extraction in `research/page-section-intelligence` should discover all structurally distinct page sections on a competitor URL, including widget-based sections (UGC galleries, video embeds), JS-initialized content (lazy-loaded components, accordion patterns), and sections that don't follow the `h1`/`h2`/`h3` heading pattern.

2. The `definition/section-skeleton` subroutine should require that every section entering the wireframe traces to a named entry in `_section-research.yaml` — either as a `consensus_section`, `ia_gap`, or `opportunity_section`. Sections backed only by domain reasoning with no research artifact entry should be flagged, not silently accepted.

3. A verification gate should exist between research completion and wireframe finalization that cross-references the final section list against `_section-research.yaml` evidence, catching both unbacked additions and unaddressed research findings.

## Violated Framework Intent

The `arch-create-wireframe` skill declares itself as the "single structural authority for content writing, design, and development." The `research/page-section-intelligence` subroutine exists specifically to produce an evidence-backed section inventory. The `definition/section-skeleton` subroutine declares a "Research Tier Application" process with tiers (consensus, IA gap, opportunity, anti-pattern) that should constrain section selection to research-backed entries. The framework's verification architecture (`verification.md`) establishes that "deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact."

The intent is a research-driven, evidence-backed wireframe pipeline. The implementation allows the definition step to bypass research evidence entirely and fabricate sections from unbounded domain reasoning.

## Why This Is Framework-Owned

All three failure points are framework-owned subroutines within `arch-create-wireframe`:

1. **Extraction methodology** in `research/page-section-intelligence` — the JS extraction script at Step 2b uses only `document.querySelectorAll('h1,h2,h3')` as the section discovery selector. This is a framework-authored extraction contract that structurally cannot discover heading-less sections (widget embeds, JS-initialized content, sections using `h4`+ or no headings).

2. **Traceability enforcement** in `definition/section-skeleton` — the "Research Tier Application" table maps tiers to inclusion rules but has no enforcement that every wireframe section must map to a tier. The "Opportunity" tier allows domain-driven additions but does not require them to appear as `opportunity_sections` in `_section-research.yaml` first. There is no validation check rejecting sections that appear in neither the research artifact nor the IA extraction.

3. **Missing verification gate** — the framework's verification architecture runs post-skill deliverable checks (log exists, output paths exist, no placeholder text) but has no wireframe-specific cross-reference that validates section lists against `_section-research.yaml` evidence.

No consumer-project code or configuration contributed to the failure.

## Broken Systemic Contract

The `arch-create-wireframe` skill pipeline has no source-traceability enforcement between `_section-research.yaml` (produced by `research/page-section-intelligence`) and the final section lists (produced by `definition/section-skeleton`). The research subroutine writes structured evidence, but the definition subroutine is not contractually required to consume it as a constraint — only as a suggestion. This allows the definition step to invent sections that have no research backing and to ignore research findings that should appear in the wireframe.

Compounding this, the extraction methodology in the research subroutine has a structural blind spot: it discovers sections exclusively through heading elements, missing the class of modern web sections that use widget containers, JS initialization, lazy loading, or non-heading structural markers.

## Scope Of The Framework Problem

- **Primary:** `research/page-section-intelligence` extraction script and `definition/section-skeleton` traceability enforcement
- **Secondary:** Missing post-research, pre-definition verification gate
- **Cascade risk:** Every downstream phase that consumes the wireframe as structural authority (`write-content`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `dev-build-astro`) inherits fabricated or incomplete section structures

## Recommended Direction

1. **Broaden the extraction script** in `research/page-section-intelligence` Step 2b to discover sections via multiple structural signals beyond headings: `<section>` elements, landmark roles, significant `<div>` containers with semantic class names, embedded widgets (Flowbox, YouTube iframes, etc.), accordion/FAQ patterns, and scroll-position-based section boundaries. Consider a two-pass approach: heading-based discovery first, then gap-filling via DOM structural analysis.

2. **Add a traceability constraint** to `definition/section-skeleton`: every section in the output list must cite its source — a `consensus_section`, `ia_gap`, or `opportunity_section` entry in `_section-research.yaml`, or an IA extraction entry. Sections that cannot cite a source should trigger a `HALT: UNBACKED_SECTION` or require explicit operator waiver.

3. **Add a post-research verification predicate** (either as a validation check within the skill or as a hook-enforceable gate) that cross-references the final wireframe section list against `_section-research.yaml`, reporting:
   - Sections in the wireframe with no research backing
   - Research consensus sections absent from the wireframe without documented waiver

## Acceptance Criteria

- [ ] Extraction script discovers sections that use widget containers, JS-initialized content, video embeds, FAQ accordions, and other non-heading structural patterns
- [ ] Every section in a wireframe output traces to a named entry in `_section-research.yaml` or the IA extraction, or carries an explicit operator waiver
- [ ] Sections added from domain reasoning alone (no research artifact entry) are blocked or flagged before downstream consumption
- [ ] A verification check cross-references wireframe sections against `_section-research.yaml` consensus findings, surfacing unaddressed consensus sections
- [ ] The failure mode observed (8 fabricated + 4 missed sections cascading through 3 phases) cannot recur under the corrected pipeline

## Constraints And Exclusions

- This issue does not cover consumer-project content rollback or mockup remediation — those are app-local cleanup.
- This issue does not redesign the research subroutine's browser automation or degraded-mode fallback — only the extraction methodology within the existing browser path.
- This issue does not add new subroutines or change the skill's parallel execution model — it tightens existing subroutine contracts and adds a verification predicate.

## Sanitized Evidence Summary

During a wireframe build for an ecommerce category template, the research subroutine analyzed a major competitor's category page (9,800+ lines of saved HTML). The extraction script, using heading-only selectors, recorded 5 sections. The actual page contains 9 distinct sections, 4 of which use non-heading structural patterns: a JavaScript-initialized UGC widget (`<div>` with JS `init()` call), an article card grid (4-column layout under an H2), a lazy-loaded video embed (YouTube with play-button overlay), and an accordion FAQ (toggle-based Q&A with structured data). The wireframe expansion step then added 8 sections not present on the competitor page, justified by domain reasoning in `_wireframe-notes.md` rather than traced to research evidence. Content writing, mockup creation, and structural authority all consumed the incorrect 13-section wireframe before a manual correction pass discovered the discrepancy.

## Framework Context Anchors

### Skills
- `.claude/skills/arch-create-wireframe/SKILL.md`
- `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`
- `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md`

### Documentation
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`

### Workflow
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles
- `.claude/skills/_principles/principles-arch.md`

### Root Artifacts
- `CLAUDE.md`

## Doc/Code Tensions

1. **`definition/section-skeleton` tier table vs enforcement:** The subroutine documents a "Research Tier Application" table with Must-have/Recommended/Opportunity/Anti-pattern tiers, implying research-constrained section selection. But the validation checklist only checks that "consensus sections from research are present (or waived with rationale)" — it does not check the inverse: that non-consensus sections added to the wireframe trace back to research. The tier table suggests constraint; the validation permits unbounded addition.

2. **`research/page-section-intelligence` "section structure" claim vs extraction scope:** The subroutine's purpose states it produces a "research-enriched section inventory" by extracting "structural metadata." The extraction script discovers structure exclusively through `h1`/`h2`/`h3` heading elements and their parent containers. Sections implemented without headings (widget containers, JS-initialized components, iframe embeds) are structurally invisible to the extraction, making the "section inventory" claim incomplete for the class of pages that use modern widget-based section patterns.
