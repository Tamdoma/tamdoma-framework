# Implementation Brief: anonymize-stylesheet-invariant

Pending. The unified-lane synthesis rewrites this file into the combined decision-and-execution brief once both slots' positions and their owed rebuttal rounds are complete.

## Inherited Intent Snapshot

- **Requested change:** Post-anonymization verification hard-requires an external stylesheet link, halting fully CSS-inlined pages; redefine `stylesheets_resolvable` so it fails only when a referenced local stylesheet does not resolve beneath dist, treating applied inline style as a first-class satisfier.
- **Execution outcome sought:** An inline-only page passes verification, a dangling local stylesheet reference still halts with a detail naming the reference, a genuinely styleless page is reported distinctly, and `SKILL.md` documents the post-anonymization check contracts and supported CSS delivery modes.
- **Why this implementation matters now:** The current existence-shaped check forecloses a framework-supported CSS delivery mode and halts whole network runs on correct deliverables.
- **Constraints and exclusions:** No weakening of dangling-reference detection; no change to build-phase inlining or other anonymizer transforms; no coupling to the audit render-transport issue.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Execution begins once the combined plan carries the decided invariant, the styleless-page reporting shape, and the doc scope. Implementation additionally waits for sibling leaf `anonymizer-document-assumption` to merge (serial dependency).

## Addendum Log

- 2026-08-23 — Seeded during series materialization (anonymizer-pipeline-integrity).
