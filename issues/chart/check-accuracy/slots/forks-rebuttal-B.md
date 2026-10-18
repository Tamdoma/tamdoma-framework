# Slot B rebuttal: check-accuracy

Reviewed against `916a0e59b5f0fe6819f6a55d217bc443bb12a777`. The first two items answer the requested questions. Only R3 is a remaining disagreement. Code and recordings were read, not changed. The proposed resolver does not exist yet, so the font answer is inspection evidence, not a passing implementation test.

## R1 — #265: no real counterexample found, withdraw browser requirement

I found no generated mockup in the inspected recordings that breaks A's union-of-declarations proposal. Under `.claude/workflow/scripts/recordings/variant-count-proofs/cases/`, the actual inputs have direct root declarations:

- `one-design/plan/variant-01-dark-editorial.html:56` declares generic heading/body/mono stacks, used through `var()` at `:70`, `:102` and `:174`.
- `mini-blueprint/plan/variant-01-first-batch.html:66` declares Fraunces plus generic fallbacks, with its delivery note at `:7`.
- `mini-blueprint/plan/variant-02-find-us-first.html:65` declares generic families, also used literally at `:85` and `:215`.
- `mini-blueprint/plan/variant-03-counter-and-trade.html:67` declares Bricolage Grotesque plus generic fallbacks, with its delivery note at `:9` and use at `:85`.

Those declarations supply the required families without cascade evaluation. They do not demonstrate scoped cycles, overridden unresolved declarations or a family that the union would miss. My earlier concern was a general CSS limitation, not an observed failure in these generated files. Also, `.claude/skills/_shared/libraries/page-measure.mjs:69` currently enumerates `document.fonts`, not computed family values. The browser option would require additional measurement work.

**Exact change wanted:** replace the standing B browser pick in `forks-merged.md:15` with “B withdraws the browser requirement after inspecting the recorded variants. Use the bounded declaration resolver, with these actual outputs as good cases and synthetic fallback/scope variations labelled.” Keep the previously specified nested-fallback support. No real failing case justifies requiring a browser for this leaf.

## R2 — #286: no valid missing-byte state found in the reviewed branch

Under the documented repo-relative media-path contract, I found no valid state that permits missing bytes for a reviewed CUSTOM fill. `.claude/skills/design-create-compositions/subroutines/build/page-composition.md:116` assigns repo-relative paths, and `:118` selects the base variant when no suitable photo exists. `subroutines/finalize/composition-validator.md:115` rejects external URLs, `:120` restricts the local prefixes, and `:305` says a bound media value must exist beneath the bound asset root.

The proposed failure applies only inside `.claude/skills/_shared/scripts/image-slot-assignment.ts:326`, where a CUSTOM slot already has a nonempty fill. The legitimate unfilled/suggestion and template cases take other paths: `:175`, `:182`, `:186` and `:341`. In particular, template sample paths are inert at `:294` and never enter this reviewed branch. They must not become missing-byte failures.

The silent omission also escapes the later check: `image-slot-assignment.ts:411` accepts a CUSTOM `media_path` even without a manifest entry. Therefore changing `:332` to a named failure closes an actual missing-evidence gap. A misbound root must be corrected as a root error, not treated as permission to drop the slot (`:233`).

**Exact change wanted:** no reversal of `forks-merged.md:21`. Specify that the named failure is for a nonempty reviewed CUSTOM fill, with page, section, slot and source path. Preserve template placeholders and genuinely unfilled slots in their existing assignment/gap paths.

## R3 — D3/#242/#288: existing vocabulary paths are not the complete visible-prop contract

`forks-merged.md:11` and `:14` currently imply that annotating the fixed vocabulary paths provides the full set render coverage should inspect. That can replace false alarms with missed copy.

The producer explicitly permits visible component-specific fields outside that list. `.claude/skills/design-create-compositions/subroutines/build/page-composition.md:129` emits `headingLine1` and `headingLine2`, `:133` emits `categoryLabel`, and `:137` uses the component's actual CTA prop names. `:146` records the rendered surface in `binding.shown`, and `:153` requires a binding for every real rendered prop. By contrast, `.claude/skills/_shared/schemas/section-shape-contract.ts:125` lists only the canonical hero paths. Even within one vocabulary entry, the service-area `component_props` at `:119` includes `eyebrow`, `headline` and `subhead`, which its `fields` at `:115` does not enumerate.

The cited registration rule does not close this gap. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:91` defines narrative-purity paths for selected roles, and `:102` verifies that those selected paths exist in the vocabulary. It does not establish that every rendered component prop is in `fields`. Current render coverage also has a separate secondary-prose path at `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:127`. A section-vocabulary-only replacement must not lose it.

**Exact change wanted:** amend D3 and #242 to require a complete expected-copy projection across canonical section fields, producer-declared component-specific rendered props, and secondary prose. Use the existing component binding contract for the component-specific surface rather than pretend its names are all in the fixed vocabulary. Unclassified fields must not silently disappear from coverage. Retain the single-authority rule for each owned shape.

Add acceptance cases where a valid split heading/category label with noncanonical prop names passes, then deleting that rendered copy fails. Add a secondary-page prose deletion failure. These variations are synthetic until attached to actual producer output. This is a required limit on the copy-role-only change, not a request for a new registry or a broader schema project.
