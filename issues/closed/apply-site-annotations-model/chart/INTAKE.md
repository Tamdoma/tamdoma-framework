# Intake: apply-site-annotations-model

## Scope
Destination: built-site annotations support scripted global fact corrections and image replacements with producer-owned, verifiable closure evidence. Standalone issue, one leaf.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#9
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#9
# apply-site-annotations: bounded model does not fit site-wide fact changes or image-baked content in the Lens apply phase

Source: Tamdoma/tamdoma-framework#9
URL: https://github.com/Tamdoma/tamdoma-framework/issues/9

Unverified intake.

## Observation
Scoped only to the Lens built-site apply phase: dev-build-astro `targeted/apply-site-annotations` and its handoff to dev-lens-connector `connectors/resolve`. This is not a general "use scripts" request.

`apply-site-annotations` assumes it applies each bounded edit itself and captures the pre-edit literal in Step 3 as it edits. Two round-1 annotations on the D & R Maintenance built-site review did not fit that model:

1. Site-wide fact change. Annotation `ecdd2ad6` asked to change the business founding date/metadata from 1978 to 1973. The correct fix is a global fact correction (572 files across shipping source, source-of-truth, and the spec mirror), not one bounded edit on a single `base_file`/`page_scope`. Step 2 (one route as `page_scope`, one owner as `base_file`, scoped `touched_files`) does not describe a site-wide fact sweep. The edit was done deterministically by script per operator directive, so the subroutine could neither apply it nor capture pre-edit literals interactively. Closure still required a producer-owned `applied-annotations-v1` manifest with `edit_evidence`.

2. Image-baked tagline. Annotation `018be925` asked to change hero background image text ("remove Tomorrow", say "Clean Spaces Brighter"). The tagline is baked into the PNG, so there is no source text literal to anchor. The only machine-checkable anchor is the image `src` filename change: disposition `applied_design` anchored on the `src`, not `applied_content`.

What worked and is proposed as the sanctioned path: a deterministic script made the edits, then the `applied-annotations-v1` manifest was authored separately (still producer-owned, beside the durable review artifacts) with `edit_evidence` anchored on the annotated surface (`index.astro` eyebrow "Since 1978" to "Since 1973"; image `src` `...cleaning.png` to `...cleaning-edited.png`). The resolve runner independently verified every present/absent literal against the real files and recomputed the fingerprint from the durable snapshot, so nothing was trusted on assertion. Both annotations resolved cleanly with served-surface verification.

Proposed learning: `apply-site-annotations` should explicitly support (a) global fact-correction annotations whose bounded per-entry edit anchors on the annotated surface even though the change propagates site-wide, and (b) image-content annotations whose closure anchor is the asset `src` change under `applied_design`. It should also permit edits produced by a deterministic script in the apply phase, reducing the subroutine's job to emitting and validating the machine-checkable manifest, since the resolve runner is the real gate.

## Location
Framework repo Tamdoma/tamdoma-framework. Surfaces: `dev-build-astro` subroutine `targeted/apply-site-annotations` (Steps 2, 3, 5) and `dev-lens-connector` subroutine `connectors/resolve`. Observed on consumer project d-r-maintenance-office-cleaning, built-site review round 1.

## Reproduction
Observed once on a live built-site review. Open a built-site Lens round whose annotations are (1) a global fact correction spanning many files and (2) a request to change text baked into a hero image. Run `apply-site-annotations`. The bounded single-owner edit model in Step 2/Step 3 does not describe either case.

## Expected behavior
The apply phase should have a defined, in-model path for global fact-correction annotations and for image-baked-content annotations, and should allow deterministically scripted edits with the subroutine emitting/validating the manifest rather than requiring it to perform each edit interactively.

## Urgency
Not blocking. Workaround used this round: deterministic script for the edits plus a separately authored producer-owned `applied-annotations-v1` manifest anchored on the annotated surface; the resolve runner verified all evidence and both annotations resolved.

## Agent findings
Inspected at HEAD. `dev-build-astro/subroutines/targeted/apply-site-annotations.md:41` records one route + base_file per round and project-relative touched_files; `:45` requires pre-edit evidence; `:53` build gates; `:59` producer-owned atomic append; `:75` limits evidence to owners in touched_files; `:77` rejects old literals surviving inside new literals. `dev-lens-connector/subroutines/connectors/resolve.md:61` served-surface verification is report-only and never blocks; `:69` rejects hand-editing the manifest. The resolve runner independently verifies present/absent literals and recomputes the fingerprint, so it is the real gate. The reported 572-file sweep spans source-of-truth and spec mirrors outside the Astro root, beyond :41 ownership. Report is from a different consumer (d-r-maintenance-office-cleaning, no commit); do not attribute to d500d823. Contract gap, not proven schema change; effort unranked (slot B).
