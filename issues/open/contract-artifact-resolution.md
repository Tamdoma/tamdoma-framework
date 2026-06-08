# Seeded Issue

## User Intent Snapshot

`framework:verify` must be green on a clean `main`. A reviewer reproduced eight identical `contracts:verify` findings on the clean checkout (402825d7), unrelated to any in-flight change. The intent is to make the failing phase-boundary contract rows expressible in the contract grammar so the gate passes honestly, without erasing the real provenance the rows were authored to capture.

## Observed Symptom

`contracts:verify` exits non-zero with eight phase-boundary coverage findings — two per blueprint across all four blueprints that declare an image-slot-coverage row:

- `[unresolved-source-artifact] source_artifact does not resolve: fidelity_sources -> approved_image_sources`
- `[unresolved-consumer-artifact] consumer_artifact does not resolve: image coverage report`

Every finding originates from the single `*-image-slot-coverage` blocking row in each blueprint, whose `enforced_by` is `test-verify`. The failure cascades up through `framework:verify`.

## Expected Behavior

A blueprint blocking row whose boundary is genuinely keyed on a logical, runtime-produced artifact (an upstream handoff field, a verifier-emitted report) should be expressible in the `## Phase Contracts` grammar without triggering `unresolved-source-artifact` / `unresolved-consumer-artifact`. The artifact-pair check should classify such a row as conforming, and `contracts:verify` should be green on a clean `main`.

## Violated Intent

The `## Phase Contracts` coverage discipline promises that any honestly-authored cross-phase promise can be declared and will pass verification. The image-slot-coverage boundary is a real, intended promise (rendered images must trace to approved sources, checked by `test-verify`), yet the grammar offers no faithful way to declare its artifacts, so an honest row cannot pass.

## Why This Is Systemic

The failure is not a one-off typo in one file. It reproduces identically across every blueprint that carries a `test-verify` image-slot-coverage row, because all of them key the same artifact-pair resolution rule against the same class of artifact. The defect lives in the shared contract grammar and its verifier, not in any single blueprint. Any future `test-verify` row that names a logical or runtime artifact will hit the same wall.

## Broken Systemic Contract

The artifact-pair resolver (`checkArtifactPair` in `.claude/workflow/scripts/contracts-verify.ts`) admits a cell as valid in exactly two states: the `-` sentinel, or a repo-relative path that resolves on disk. The authoring grammar documents only those two states (`_template.md`: "Use `-` in both artifact columns when the contract is not tied to a framework-owned artifact path").

That binary has no state for a **logical / runtime artifact** — one that is real but is not a single static framework-owned file:

- `approved_image_sources` is an upstream handoff input field, not a file on disk.
- "image coverage report" is the runtime output the verifier subroutine emits, not a committed path.

Forced into the binary, every author of such a row must either collapse to `-` (erasing the authored provenance `fidelity_sources -> approved_image_sources` and the report deliverable) or name the logical artifact (which fails path resolution). Both outcomes are wrong; the grammar cannot represent the truth.

## Scope Of The Problem

The systemic surface is the Phase Contracts artifact-cell grammar and its verifier resolution rule — specifically how `test-verify`-enforced boundaries express artifacts that are handoff fields or runtime-emitted deliverables rather than static repo paths. The four blueprint rows are the manifestation surface, not the fix surface.

## Recommended Direction

Decide, during planning, between two systemic resolutions (not a per-file patch):

1. **Extend the grammar** with a third artifact-cell state for logical/runtime artifacts — e.g. a `handoff:<field>` / `runtime:<name>` form (or a dedicated sentinel distinct from `-`) that the resolver validates structurally rather than by path existence, and that cross-checks against the `test-verify` subroutine's declared inputs/outputs. This preserves the authored provenance.
2. **Normalize to the existing binary** if planning concludes these boundaries should not carry artifact provenance — i.e. the rows legitimately belong as `-`/`-`, and the authored labels were never representable. This keeps the grammar binary but loses the provenance signal.

Whichever path is chosen, align `checkArtifactPair`, `_template.md`'s authoring note, and the `test-verify` rows in lockstep, and add a fixture in `test-contracts-verify.ts` covering the logical-artifact case.

## Acceptance Criteria

- `bun run contracts:verify` exits 0 on a clean `main`, and `framework:verify` is green end-to-end.
- The image-slot-coverage boundary's intent (rendered images trace to approved sources via `test-verify`) remains represented in the blueprint — either through a new artifact-cell state or through a deliberate, documented `-`/`-` decision.
- The grammar's accepted artifact-cell states are documented in `_template.md` and exercised by a `test-contracts-verify.ts` fixture, so the same class of row cannot silently regress.
- No new finding kinds appear for any other blueprint row.

## Constraints And Exclusions

- Out of scope: mechanically editing the four blueprint rows as a one-off without resolving the grammar question. The local edit is downstream of the systemic decision and must not be done in isolation.
- Out of scope: the broadcast-skill change and any other in-flight issue; this defect is pre-existing on 402825d7 and independent.
- Do not relax the resolver to accept arbitrary free-text cells (that would defeat the resolution guarantee for genuine path artifacts). Any new state must be structurally validated.
- Preserve the binary path-or-`-` behavior for all non-`test-verify` rows that already conform.

## Sanitized Evidence Summary

During `contracts:verify`, the phase-boundary artifact-pair resolver rejected every `test-verify` image-slot-coverage row because the row's artifacts are a logical handoff field and a runtime-emitted report, while the grammar admits only a path-on-disk or the `-` sentinel. The same rule failed identically across all four blueprints carrying that boundary, reddening `framework:verify` on a clean checkout.

## Grounding Anchors

- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`
- `.claude/docs/concepts.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

`_template.md` (line 143) instructs authors to "use `-` in both artifact columns when the contract is not tied to a framework-owned artifact path," implying that when a row *is* tied to an artifact, the artifact should be named. The live `test-verify` image-slot-coverage rows follow that implication and name their artifacts (`approved_image_sources`, "image coverage report"), but those artifacts are a handoff field and a runtime output — real, yet not framework-owned static paths. `checkArtifactPair` resolves named cells only by on-disk path existence, so the doc's "name the artifact" guidance and the code's "named cells must be resolvable paths" rule diverge precisely at logical/runtime artifacts. This is the systemic gap the issue targets.
