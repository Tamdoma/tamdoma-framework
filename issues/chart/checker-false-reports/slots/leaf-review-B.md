# Slot B leaf draft review

Evidence date: 2026-10-28. T1 = real CLI, T2 = real exported checker invocation, T3 = source or contract. Prior measurements were retained from the opening map. Current HEAD is `d8e87b6e56799d66c21f714588507c7f00f9f3b4`; the extraction checker, rendering checker, and data extractor have no changes from the measured `867f672f9` baseline. No fresh runtime measurements were made.

## Taken picks

No disagreement with the chosen boundaries of Q1–Q7. The draft details below need correction before handoff. F10 does not require output order or multiplicity checks.

## binding-checks

- `brief.md`: none.
- `design.md`: F8, F9.
- `readiness.yaml`: none.

**F8: Red-first requirement incorrectly includes preserved behavior.** Standing design says “each criterion's case is shown red on the base and green after.” Criteria 2 and 5 include existing correct behavior. B's extraction CLI already accepted the concrete object and rejected the string-for-object on the base. Those controls should pass before and after. Require red-first evidence for the false positives being repaired and the missing shared classifier, with preserved negatives remaining green.

Evidence: T1, retained object/string extraction probes; T3, the draft's Standing design and brief criteria 2 and 5, 2026-10-28.

**F9: A scheme-rule consumer is omitted.** The ownership and state sections name `checkLeafTargets`, but `leafTargetVerdict` also directly reads `EXTERNAL_SCHEME_RE`. Switch that use to the export too. Deleting the local declaration while following only the named call-site edits would leave an unresolved identifier on that path.

Evidence: T3, `check-extracted-entries.js:596`, specifically its scheme rejection at 606, 2026-10-28. This function was read in this round.

## link-paragraph-coverage

- `brief.md`: F10.
- `design.md`: F10, F11.
- `readiness.yaml`: none.

**F10: Missing crossed-pair failure case.** The design treats an existing matched link unit as proof of the label/href pair. The existing link pass independently searches all values for the label and for the href. Writer `[Alpha](/a/) · [Beta](/b/)` and extracted records `{label: 'Alpha', href: '/b/'}`, `{label: 'Beta', href: '/a/'}` therefore satisfy those matching facts despite both associations being wrong. Adding parent coverage from those facts removes the paragraph failure that currently blocks this input.

Add the crossed-record case to criterion 2 and require the new paragraph rule to establish the actual label/href associations. Both original destinations remaining somewhere in the data must not certify swapped associations. This is within `synthesize` ownership and does not require changing inventory containment or claiming record order/multiplicity.

Evidence: T3, retained `check-extracted-entries.js:synthesize`, especially `labelHit`, `hrefHit`, and `pairHit || (labelHit && hrefHit)` in the link pass, 2026-10-28. This is a source-derived counterexample, not a new runtime result.

**F11: “No letters or digits” is broader than separators.** The draft's separator rule would also erase a warning symbol or an equals sign between linked labels. Those may carry meaning and are not necessarily presentation separators. The Taken pick says separators and whitespace only, not all non-alphanumeric content.

Set the accepted separator boundary before handoff. Require the reported middle-dot form to pass and a non-separator symbol carrying content to remain uncovered. Do not leave the implementer to equate every symbol with a separator.

Evidence: T3, Q2 Taken versus the draft's Leaf architecture separator rule, 2026-10-28.

## architecture-gate

- `brief.md`: F12, F13.
- `design.md`: F12.
- `readiness.yaml`: none.

**F12: Required `class:list` behavior is underspecified.** The proven failure is not just a literal class string in an attribute. It is `class:list={[proseClasses]}` with the map's multi-token string assigned to that frontmatter constant. Name that required form in criterion 4 and the class-reading scope so a literal-only implementation cannot satisfy the draft while leaving the reported variable-array case broken.

Also require that a statically false conditional class entry cannot certify otherwise missing prose classes. Recognizing text inside `class:list` is insufficient to prove those classes apply. This needs a bounded supported-form rule, not a generic JavaScript evaluator.

Evidence: T2, retained Check 12 probe using `const proseClasses = "prose prose-lg"` and `class:list={[proseClasses]}`, which failed; T3, current `checkContentAreaClasses` variable recognition and draft criterion 5's missing-class requirement, 2026-10-28. The false-conditional case is a requested failure case, not a measured result.

**F13: Criterion 6 names proof inputs instead of behavior.** “Check 13 results for the existing markdown-field fixtures are unchanged” makes the fixture collection the acceptance rule. State the functional invariant: Check 13 still requires map-declared markdown fields to render through the appropriate markdown helper and rejects their bare interpolation, with the supported map path forms. Keep the existing fixture suite in the design as proof.

Evidence: T3, `architecture-gate/brief.md` criterion 6 and retained `rendering-checks.js:checkBareProseInterpolation`, 2026-10-28.

## analytics-sink-skip

- `brief.md`: F14.
- `design.md`: none.
- `readiness.yaml`: none.

**F14: Criterion 3 conflicts with existing exclusions and scan roots.** “A file named analytics.public.json anywhere other than src/data/ is not skipped” includes `src/data/shared/analytics.public.json`, which is already skipped as a shared projection. Files outside the chosen census root are not visited. The What section's “any other unmapped JSON” has the same overly broad scope.

Restrict both statements to otherwise eligible JSON files inside the selected census tree. Require a same-basename file such as `src/data/pages/analytics.public.json` to avoid the new analytics exclusion and still require a page-map entry. Preserve the existing shared/private exclusions and `_approved` root selection.

Evidence: T3, retained `data-extractor.ts:extractDataFiles`, especially root selection at 62–63 and shared-projection exclusion at 70, 2026-10-28. The design already states those boundaries correctly.
