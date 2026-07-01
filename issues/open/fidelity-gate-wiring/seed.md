# Seeded Framework Issue

## User Intent Snapshot

When a client-approved mockup exists and is passed as `mockup_path` through every build handoff, the built output should match that mockup's content. The framework's page-assembly subroutine has a Mockup Fidelity Gate and Post-Composition Mockup Verification designed for exactly this. Neither fired because the orchestrator never set `fidelity_sources` in the page-assembly handoffs — even though `mockup_path` was present and verified in every upstream handoff.

## Observed Symptom

A 40-page local-business website build passed `mockup_path` to all content-extraction and page-assembly handoffs. The content-extraction authority model declares "if `mockup_path` provided: mockup is canonical; writer deliverables are reference only." Despite this, the homepage was assembled with a mix of writer-deliverable data and hand-transcribed mockup content, producing drift: wrong CTA text, dropped paragraphs, missing section headings, and additional sections not present in the deliverable.

The page-assembly subroutine's Mockup Fidelity Gate — which reorders sections, adds missing sections, and auto-corrects data bindings against the canonical mockup — was never activated. The Post-Composition Mockup Verification — which compares headings, CTAs, and item counts — was also skipped. Both are gated on `fidelity_sources` containing a `canonical` entry. That field was absent from every page-assembly handoff in the workspace.

37 of 40 pages matched their deliverables perfectly because they followed the normal deliverable → data → template path with no competing mockup authority. The 3 pages with drift were the ones where the mockup was the real source of truth.

## Expected Behavior

When `mockup_path` is present and verified in a build handoff, the orchestrator should automatically derive `fidelity_sources` with `{ authority: "canonical", source: <mockup_path> }` on page-assembly handoffs for CUSTOM pages. This would activate the Mockup Fidelity Gate and Post-Composition Mockup Verification without requiring manual configuration.

## Violated Framework Intent

The `dev-build-astro` skill's `page-assembly.md` subroutine defines two explicit verification mechanisms:

1. **Mockup Fidelity Gate** (BLOCKING): Parses the canonical mockup for section inventory, compares against the composition map, reorders sections to match, adds missing sections, and HALTs on unresolvable mismatches. Produces a "resolved composition" that becomes the sole render-time authority.

2. **Post-Composition Mockup Verification**: Compares headings, descriptions, CTA labels, item counts against the canonical mockup. Auto-corrects deterministic data binding divergences. HALTs when content exists in the mockup but no data source exists.

Both are designed to catch exactly the class of drift observed. Both require `fidelity_sources` in the handoff. The content-extraction subroutine's authority model (Step 1) already declares `mockup_path` as canonical when present — but this declaration is not propagated to page-assembly's verification gate.

The framework intent is that a canonical mockup, once identified, should be verified against throughout the build pipeline. The gap is between the content-extraction authority declaration and the page-assembly verification activation.

## Why This Is Framework-Owned

The orchestrator assembles handoffs for each build phase. It already copies `mockup_path` into every handoff. The missing step — deriving `fidelity_sources` from `mockup_path` — is orchestrator-level handoff assembly logic, not consumer-app configuration. No consumer-app change can fix this; the orchestrator must bridge the two fields.

The content-extraction subroutine and the page-assembly subroutine are both framework-owned skills under `dev-build-astro`. The gap between their contracts (one declares authority, the other gates verification on a different field) is a framework contract coordination issue.

## Broken Systemic Contract

`mockup_path` presence in the build handoff establishes content authority at the extraction layer but does not activate content verification at the assembly layer. The two layers use different fields (`mockup_path` vs `fidelity_sources`) to represent the same semantic: "this mockup is the canonical reference." The orchestrator does not bridge them.

## Scope Of The Framework Problem

- **Affected surface**: Orchestrator handoff assembly for `dev-build-astro` page-assembly phase.
- **Affected pages**: CUSTOM pages where `mockup_path` is the canonical content authority (typically homepage and other client-iterated pages).
- **Not affected**: Template pages (SERVICE, LOCATION, CONDITION, DOCTOR) and SECONDARY pages, which follow the deliverable → data → template path without a competing mockup authority. The 37/40 match rate confirms the non-mockup path works correctly.

## Recommended Direction

When the orchestrator assembles page-assembly handoffs and `mockup_path` is present and verified:

1. Automatically set `fidelity_sources` with `[{ authority: "canonical", source: <mockup_path> }]` on page-assembly handoffs for CUSTOM pages.
2. The existing Mockup Fidelity Gate and Post-Composition Mockup Verification then fire without any other changes.

This is a wiring fix in the orchestrator's handoff assembly logic, not a new verification mechanism. The verification mechanisms already exist and are well-specified.

## Acceptance Criteria

- [ ] When `mockup_path` is present in the build handoff, page-assembly handoffs for CUSTOM pages include `fidelity_sources` with a `canonical` entry pointing to the mockup.
- [ ] The Mockup Fidelity Gate fires during CUSTOM page assembly when `mockup_path` is present.
- [ ] Post-Composition Mockup Verification runs after CUSTOM page assembly when `mockup_path` is present.
- [ ] Template and SECONDARY page handoffs are unaffected (no `fidelity_sources` added).

## Constraints And Exclusions

- This issue does not cover fixing the three pages with content drift in the consumer project. Those are app-local fixes.
- This issue does not modify the Mockup Fidelity Gate or Post-Composition Mockup Verification behavior — both are working as designed when activated.
- This issue does not change the content-extraction authority model — it works correctly as declared.

## Sanitized Evidence Summary

During a 40-page local-business website build, `mockup_path` was passed to all 14 build handoffs. Content extraction declared the mockup as canonical per Step 1 authority model. Page assembly's Mockup Fidelity Gate and Post-Composition Mockup Verification were never activated because `fidelity_sources` was absent from all page-assembly handoffs. The homepage — a CUSTOM page whose mockup was iterated with the client — shipped with CTA text, paragraph count, and section heading differences that the existing verification mechanisms would have caught automatically.

## Framework Context Anchors

### Skills
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Step 1 authority model declaring `mockup_path` as canonical
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — Mockup Fidelity Gate and Post-Composition Mockup Verification, both gated on `fidelity_sources`
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` — Post-build mockup paragraph coverage verification

### Documentation
- `.claude/docs/framework-overview.md` — Orchestrator handoff assembly and phase sequencing
- `.claude/docs/architecture.md` — Orchestrator runbook ownership under `.claude/workflow/orchestrator/`
- `.claude/docs/reference-index.md` — Skill-to-doc cross-reference map

### Workflow
- `.claude/workflow/orchestrator/handoff-schema.md` — Handoff field definitions including `fidelity_sources`

### Principles
- None directly applicable.

### Root Artifacts
- None directly applicable.

## Doc/Code Tensions

1. **`content-extraction.md` Step 1** declares `mockup_path` as establishing canonical authority, but this authority is a behavioral directive to extraction agents — it does not produce a downstream artifact that page-assembly can consume. The authority model is declared but not propagated through the handoff chain. The two subroutines use different field names for the same semantic (`mockup_path` vs `fidelity_sources`), and no orchestrator logic bridges them.
