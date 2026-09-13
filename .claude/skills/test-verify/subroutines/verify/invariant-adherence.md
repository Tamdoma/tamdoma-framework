# Invariant Adherence

Read:
- `phase_handoff_path`
- the active workspace invariant declarations referenced by `operator_invariant_refs[]`

Cross-reference:
- For each referenced invariant declaration, dispatch by `verify_recipe.kind`.
- `artifact-matrix`: every declared target must appear as a deliverable in the phase handoff's `outputs`.
- `artifact-presence`: the declared path must exist on disk.
- Any other `verify_recipe.kind` must hard-fail with `HALT: INV_UNSUPPORTED_RECIPE_KIND: <value>`.

PASS threshold:
- PASS only if every referenced invariant has a supported recipe and every recipe check passes with path-level citations.

FAIL threshold:
- FAIL if any referenced declaration is missing, uses an unsupported recipe kind, or fails its recipe check.

coverage_basis: scope=census; surface=every operator_invariant_refs[] declaration; renditions=declared target artifacts
