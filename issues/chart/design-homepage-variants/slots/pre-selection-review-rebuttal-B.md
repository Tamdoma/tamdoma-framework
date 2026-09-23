## D1 · F28 drops the assembler's mandatory motion coverage CLI

The statement that the assembler's checks “are greps” (`pre-selection-review-merged.md:4`) omits a separate required check. `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md:128–134` requires `run-mockup-coverage.js` to parse each complete HTML file and exit zero. Line 141 explicitly calls the animation grep a pre-signal, not driver-coverage proof.

**Correction:** Describe the assembler as legacy grep checks plus a mandatory structural motion-coverage CLI. Remove obsolete taste/engine assumptions without implying all existing motion verification is grep-based or should be discarded. Structural coverage and browser execution supply different evidence.

## D2 · P1 loses the agreed browser requirement

“Desktop and mobile” (`pre-selection-review-merged.md:16`) names viewport/device coverage, not browser coverage. The locked M4 requires signature motion on every agreed browser (`issues/chart/design-homepage-variants/forks/motion-design.md:27`). The current visual validator explicitly starts with Chrome (`.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md:29–31`), so its two viewport captures cannot establish that requirement.

**Correction:** State that signature-motion review uses the agreed browser floor as well as desktop/mobile conditions. Do not accept Chrome-only evidence as cross-browser proof. This applies the existing lock without choosing a new browser matrix.

## D3 · P3 drops the link between review evidence and published artifacts

The merged repair/republish loop (`pre-selection-review-merged.md:26`) does not retain which artifact version passed the local review or served smoke test. That matters when repairs replace files behind the same review link. The connector already records relative paths and SHA-256 hashes in each round's `publish.json` (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:81–85`).

**Correction:** Associate the review evidence with the tested artifact set and publish round using those existing hashes. Changed files require fresh relevant evidence before readiness is reported. Reuse the existing record rather than introducing another manifest, and do not let a screenshot from an earlier version satisfy the repaired round.
