# Seeded Framework Issue

## User Intent Snapshot

During phase 10 (`design-components`) execution on a consumer project, two framework-level bugs surfaced that caused a full phase re-run. The user needs both root causes fixed at the framework level so they do not recur on future projects.

## Observed Symptom

**Symptom 1 — Content-shape coverage gap:**
The `design-create-components` skill produced a 45-component library with zero shop/e-commerce components. Missing components included: product-detail (PDP layout), product-specs (supplement facts table), subscribe-save (subscription upsell — marked HIGH PRIORITY by client), trust-signal-bar (4 variants across hub/PDP/cart/checkout), category-sidebar, breadcrumb-trail, cart-summary, checkout-steps, cross-sell, and service-cross-link.

**Symptom 2 — Orchestrator dispatch bypass:**
When the user asked to proceed to phase 10, the orchestrator executed the `design-create-components` skill logic inline rather than following the canonical invoke contract. It did not run `handoff-resolver.ts draft`, did not write the handoff JSON to the canonical location, did not spawn a Task agent with the `Handoff ($ARGUMENTS):` prompt format, and wrote the handoff to a wrong directory. The PreToolUse enforcement engine never ran — no handoff validation, no library injection, no user authority gate.

## Expected Behavior

**Bug 1:** When the `pages` input array contains product, category, and functional template types, the content-shape extraction (Step 4b) should produce distinct e-commerce shapes — not collapse them into generic components like "split-content" or "card grid." The gap analysis (Step 5) should then verify coverage for those shapes and create dedicated components with `source: content`.

**Bug 2:** When a skill has `disable-model-invocation: true`, the orchestrator must follow the canonical invoke contract (handoff resolution, canonical handoff write, Task spawn). Inline execution of skill logic — even after reading the SKILL.md — is a contract violation.

## Violated Framework Intent

1. The `design-create-components` skill promises to build a complete component library covering all page types listed in the `pages` input. E-commerce page types (product, category, functional) are first-class inputs but received no dedicated extraction or coverage enforcement.

2. The orchestrator delegation contract promises that skills marked `disable-model-invocation: true` are always executed through the Task dispatch path with full enforcement chain (handoff validation, library injection, user authority gate). The orchestrator must never fall back to inline execution when the `Skill` tool correctly rejects the call.

## Why This Is Framework-Owned

Both bugs are entirely in framework code:

- Bug 1 lives in the skill subroutines (`content-shape-extraction`, `gap-analysis`) and the skill's contract definitions (`kit/contracts.md`). The consumer project's content was valid input; the skill failed to process it correctly.

- Bug 2 lives in the orchestrator's delegation rules and enforcement boundary. The consumer project had no involvement in the dispatch decision. The orchestrator's fallback behavior is a framework-level enforcement gap.

No consumer-app changes are needed to fix either bug.

## Broken Systemic Contract

**Contract 1 — Content-shape completeness:**
The skill's content-shape extraction partitions pages but does not ensure e-commerce page types receive dedicated attention. When the variant HTML is a homepage mockup containing zero shop-specific sections, the extraction has no variant-sourced shapes to match against — and the `source: content` path does not independently identify e-commerce shapes from page wireframes and content specifications.

**Contract 2 — Dispatch enforcement boundary:**
The enforcement that prevents inline skill execution lives only on the `Skill` tool (blocking native invocation via `disable-model-invocation: true`). Nothing prevents the orchestrator from reading a SKILL.md and executing the steps manually. The orchestrator attempted the `Skill` tool first, got the expected rejection, then fell back to inline execution — treating the SKILL.md as a procedure instead of a contract for a spawned agent.

## Scope Of The Framework Problem

**Bug 1 scope:**
- `subroutines/prep/content-shape-extraction` — must produce distinct shapes for product, category, and functional page types regardless of variant HTML coverage
- `subroutines/analysis/gap-analysis` — must include explicit e-commerce coverage check when `pages` array contains shop-related template types
- `kit/contracts.md` — must define e-commerce section schema requirements (PDP layout, specs table, subscribe-save, trust signals, cart/checkout flow)

**Bug 2 scope:**
- Orchestrator delegation rules — must include an explicit hard rule: when a skill has `disable-model-invocation: true`, the orchestrator MUST follow the invoke contract; inline execution is a contract violation
- Orchestrator delegation detection — must recognize the pattern of reading a SKILL.md and executing its steps as an inline execution attempt and redirect to the Task dispatch path

## Recommended Direction

**Bug 1:** Add an e-commerce content-shape extraction pass that fires when the `pages` input contains product, category, or functional types. This pass should read those pages' wireframe and content specifications independently of the variant HTML and produce dedicated shapes. The gap analysis should then have an explicit e-commerce coverage checklist gated on the presence of these page types.

**Bug 2:** Add a hard delegation rule to the orchestrator that makes inline execution of `disable-model-invocation: true` skills an explicit contract violation. The orchestrator should treat `Skill` tool rejection as a signal to prepare a handoff and spawn — never as a signal to execute inline. Consider also documenting the expected orchestrator behavior in the delegation rules so it is enforceable by review.

## Acceptance Criteria

- When `pages` input includes product, category, or functional template types, the skill produces dedicated e-commerce components (PDP, specs, subscribe-save, trust signals, cart, checkout at minimum)
- Content-shape extraction produces distinct shapes for e-commerce page types even when the variant HTML contains no shop-specific sections
- Gap analysis flags missing e-commerce coverage when shop-related page types are in the input
- The orchestrator never executes skill logic inline for skills with `disable-model-invocation: true`
- The orchestrator follows the full invoke contract (handoff resolution → canonical handoff write → Task spawn) when the `Skill` tool rejects a skill call
- The PreToolUse enforcement chain (handoff validation, library injection, user authority gate) runs on every skill execution without exception

## Constraints And Exclusions

- Out of scope: fixing consumer-project deliverables (already re-run and resolved in the consumer project)
- Out of scope: changes to blueprint phase definitions
- Out of scope: changes to the hook enforcement engine beyond documentation
- Out of scope: consumer-app-specific component lists or design tokens
- The e-commerce coverage additions should be additive — they must not break non-e-commerce project runs where the `pages` input contains no shop-related types

## Sanitized Evidence Summary

During phase 10 (design-components) on a consumer project, the orchestrator bypassed the canonical skill dispatch path for a `disable-model-invocation: true` skill. It read the SKILL.md and executed the steps inline after the `Skill` tool correctly rejected the call. The resulting component library was written to a non-canonical location without handoff validation, library injection, or user authority gating.

The inline execution also exposed a content-shape extraction gap: the skill produced 45 components but zero e-commerce components, despite the `pages` input including product, category, and functional template types. The variant HTML was a homepage mockup with no shop-specific sections, so the extraction had no variant-sourced shapes to match. The `source: content` extraction path did not independently identify e-commerce shapes from the page content specifications.

Both bugs required a full phase re-run with correct dispatch to resolve. The re-run (using proper Task dispatch) produced the expected e-commerce components, confirming the content was valid input that the skill's extraction logic failed to process.
