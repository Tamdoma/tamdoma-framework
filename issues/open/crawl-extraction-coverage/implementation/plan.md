# Implementation Brief — crawl-extraction-coverage

Seed: `issues/open/crawl-extraction-coverage.md`
Planning brief: `issues/open/crawl-extraction-coverage/planning/plan.md`

> This implementation brief is a scaffold. It is filled in after the planning phase is synthesized and approved (`P-synth → I-draft`). Do not execute from it until it carries a synthesized, approved execution plan.

## Inherited Intent Snapshot

**Requested change.** Stop the technical-SEO audit from reporting a confident "zero structured data" finding for pages that serve valid JSON-LD, by faithfully capturing structured-data extraction wherever the `Structured Data:All` tab is requested and by representing an un-captured extraction as a `data_not_available` gap rather than a confirmed zero.

**Execution outcome sought.** To be carried forward verbatim from the approved planning decision.

**Why this implementation matters now.** The defect is a non-clearable false negative that blocks audit sign-off and violates the framework's evidence-based-audit intent. The fix is wholly framework-owned.

**Constraints and exclusions.** Framework-owned only; no consumer-app remediation. Do not weaken existing structured-data severity/fixability rules. Limit scope to the `seo-spider` crawl configuration and the `test-audit-technical-seo` ingest/triage contract.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Filled at `I-ready` after implementation synthesis.

## Implementation Scope

To be finalized from the approved planning decision and the resolution of planning Forks A (ingest signal), B (extraction-enablement mechanism), and C (generalization scope).

## Non-Goals

Carried from planning: no consumer-app behavior, no suppression of real structured-data findings, no broad handler-registry or tier redesign.

## Deliverables

To be enumerated after planning synthesis.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be carried forward from the planning brief's risk set, including the Fork B remote-config dependency and the manifest-signal fail-safe default.

## Ordered Execution Structure

To be authored at `I-draft` / `I-synth`.

## Review Addendum

(empty until review)

## Regression Checklist

- Existing structured-data severity/fixability rules in `spider-findings-triage.md` unchanged.
- `pull` and `resolve` both inherit the crawl-layer change.
- Genuine-extraction `structured-data-summary` path preserved for sites that truly have structured data.

## Rollout Notes

To be authored if the resolved mechanism carries remote-config or provisioning risk (Fork B).

## Done Means

To be carried forward from planning once synthesized and approved.

## Addendum Log

- Scaffold seeded during the planning-phase seed import. Awaiting planning synthesis and approval before authoring the execution plan.
