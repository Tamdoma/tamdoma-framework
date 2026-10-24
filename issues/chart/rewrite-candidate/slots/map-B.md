# Slot B territory map

## Findings

- F1: The reported contradiction is present. `extract-unit-specs.md` frontmatter unconditionally declares the candidate in `outputs_written`, while its `Rewrite Mode` skips Steps 6 and 8 and preserves existing batch fields. `write-content/SKILL.md` frontmatter routes both `prep` and `default` through extraction and initialization.
- F2: Full prep hits the same obligation. `init-manifest.md`, `Step 4.5: Check Batch Fit`, renames the candidate to `_batch-assignments.yaml` after fit succeeds. `deliverable-verification.ts::collectRouteObligations` unions both subroutines' declarations without lifecycle or rewrite filtering, and `runDeliverableVerification` Check 4 requires each resulting path. Therefore a full prep following the documented rename also lacks the required candidate at completion. This is a contract/code conclusion, not a reproduced live run.
- F3: Rewrite already has a persistent artifact contract: `init-manifest.md::Rewrite Mode` requires an existing manifest, uses published assignments, rejects changed voice sources, and updates only the top-level rewrite mark. Its frontmatter currently has no `outputs_written`, so completion obligations do not come from that subroutine.
- F4: No conditional-output semantics exist in the inspected runtime: `subroutine-registry.ts::OutputsWrittenEntry` exposes path/ownership/description, and `loadSubroutineOutputsWrittenResult` only checks for an array before returning entries. `deliverable-verification.ts::collectRouteObligations` consumes every entry. Merely adding a YAML condition would have no effect.

## Material fork

- O1 (recommended): Declare persistent completion artifacts instead of the transient candidate. Remove the candidate from extraction's completion contract and put published assignments plus manifest under initialization's completion contract, using the stable spec/output roots. Both modes finish with these paths by `init-manifest.md::Rewrite Mode` and `Step 4.5`. Keep staging and fit unchanged. This fixes both modes without teaching shared infrastructure about this skill.
- O2: Introduce conditional or lifecycle-aware outputs. This requires defining semantics and updating consumers, rather than adding a field alone (F4). A rewrite-only condition still leaves full prep broken (F2). A generic lifecycle model would enlarge the change without an inspected need beyond this temporary artifact.
- O3: Delete the candidate obligation without a persistent replacement. Smallest diff, but removes extraction's only declared completion output and leaves initialization undeclared (`extract-unit-specs.md` and `init-manifest.md` frontmatter). Avoid weakening verification when stable artifacts already exist.
- O4: Preserve, recreate or fake the candidate at completion. Reject: it conflicts with the documented rename and rewrite skip (`init-manifest.md::Step 4.5`, `extract-unit-specs.md::Rewrite Mode`) and makes verification depend on obsolete staging state.

## Practitioner questions

- Q1: Is `outputs_written` intended to describe completion state or every intermediate write? The actual completion consumer requires every entry simultaneously (`deliverable-verification.ts::collectRouteObligations`, `runDeliverableVerification` Check 4). Use completion state for this fix.
- Q2: Which stable outputs must remain mandatory in both modes? Published assignments and manifest are supported by `init-manifest.md::Rewrite Mode` and `Step 4.5`. A spec-directory obligation alone would be weaker: `deliverable-verification.ts::obligationSatisfied` checks directory existence, not its contents.
- Q3: Does acceptance require proving rewritten contents, or correcting the false missing-candidate failure? Keep this leaf scoped to completion obligations. Existence checks cannot establish that a pre-existing manifest contains the new rewrite mark (`deliverable-verification.ts::obligationSatisfied`; `init-manifest.md::Rewrite Mode`).

## Lifetime pitfalls and proof

- R1: A verifier-only exemption would leave another consumer inconsistent: `shared-promotion.ts::promoteSharedDeliverableForHandoff` calls `collectObligations` for required artifacts. Prefer fixing the declaration shared by both paths.
- R2: New declaration paths must satisfy other consumers. `validate-handoff-schema.ts::validateSubroutineOutputParity` substitutes inputs and excludes context paths from deliverable-directory parity. `validate-write-lane-reachability.ts::collectSubroutineProbes` probes every declared path. `contracts-verify.ts::validateSubroutineOutputsWrittenShape` validates path/description/ownership. Check the selected stable roots against these existing consumers.
- R3: Candidate stubs can hide lifecycle mistakes. `capture-website.ts::seedEcommerce` and `resetPrepCase`, and `record-composition-spine.ts::materializeLiveFixture`, seed `batches: []` candidate files. The no-voc test in `client-voice-spine.test.ts` explicitly filters that seeded candidate from its no-output assertion. Do not accept candidate existence from these fixtures as proof that prep produced it.
- A1: Add a deterministic regression using the real prep declarations: successful rewrite with existing assignments/manifest and no candidate, and successful full-prep completion after candidate rename. Use the test harness pattern in `deliverable-verification.test.ts`, test `missing file obligation fails; created file passes`.
- A2: Require missing persistent assignments or manifest to fail, and ensure a candidate alone cannot substitute for them. This preserves Check 4's missing-output protection (`deliverable-verification.ts::runDeliverableVerification`).
- A3: Run relevant declaration/parity/write-lane checks and existing verification tests. No paid or live capture is needed to prove this deterministic obligation mismatch; the runtime reads declarations and filesystem state (`collectRouteObligations`, `obligationSatisfied`).

Recommendation: one leaf correcting persistent completion declarations and proving both prep modes. Do not add a condition system or change batching behavior.
