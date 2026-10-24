# Design: prep-assignments-obligation

## Binding decisions, verbatim

### Declaration: which completion obligation the prep route carries

Source: issues/chart/rewrite-candidate/forks/declaration.md

Answer (A's pick under autopilot, 2026-10-21, not an operator answer): **1a**. Remove the candidate entry from `extract-unit-specs.md` `outputs_written`; declare `[spec_path]/_batch-assignments.yaml` in `init-manifest.md` `outputs_written`, using init-manifest's own required key.

Reason: the published file is the true end state of both modes; removing a wrong declaration beats adding a condition; one entry moved, no new mechanism; keeps a real check that a first full prep published assignments.

Foreclosed: 1b (+ `[output_path]/manifest.yaml`): correct but widens past the defect. 1c (declare nothing): drops the only route-level publish check. 1d (conditional key on `outputs_written` entries): new mechanism, leaves full prep broken. 1e (special case in the verifier on `rewrite_unit_ids`): skill knowledge in a generic hook, full prep broken. 1f (write or keep the candidate at completion): contradicts Rewrite Mode and init-manifest Step 4.5.

Avoidance mechanisms (binding): proof covers rewrite and full prep end states without a candidate; a candidate alone must not satisfy the obligation; the template uses `[spec_path]`.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: the bug is in a declaration read by a deterministic hook, so the cheapest sufficient proof is the existing `.claude/hooks/tests/deliverable-verification.test.ts` pattern (`routeHandoff` with the real `write-content` skill route declarations, as the file already does for `design-create-design-system` and a test spec root), shown failing on the base for criterion 1 and passing after. (B,C) Each proof handoff carries both `spec_output_path` and `spec_path` naming the same spec directory, as recorded prep handoffs do, so the base failure names the candidate rather than an unresolved template, and the changed tree resolves through `[spec_path]`. (C) No model or outside call, no live run, no new machinery: the repo's test runner, fixture and temporary-directory helpers already in that file are enough. Do not rely on the `batches: []` candidate stubs the capture drivers seed; they are not prep output.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: frontmatter `outputs_written` loses the candidate entry. With no other entry the `outputs_written` key is removed entirely (the registry reads an absent key as `absent`, which `collectRouteObligations` skips). The `outputs:` block, Step 8.5 and the Rewrite Mode text stay as they are.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`: frontmatter gains `outputs_written` with one entry, path `"[spec_path]/_batch-assignments.yaml"`, description stating it is the published batch assignments, renamed from the candidate after fit in a full prep and left untouched in rewrite mode. No `ownership` key.
- `.claude/hooks/tests/deliverable-verification.test.ts`: the cases proving criteria 1-3; `routeHandoff`'s `inputs` parameter widens from `Record<string, string>` so criterion 1 carries `rewrite_unit_ids` as an array, the shape `extract-unit-specs.md` declares. (C)

Consumers of the changed declarations (state the change alters):

- `deliverable-verification.ts::collectRouteObligations` / `obligationSatisfied`: resolves `[spec_path]` from handoff `inputs`; recorded prep handoffs carry `spec_path` (init-manifest's required input). Reusable as is.
- `shared-promotion.ts`: uses `collectObligations` and `matchSubroutineOwnership`; the new entry has no `ownership`, same as the removed one. Reusable as is.
- `validate-handoff-schema.ts::validateSubroutineOutputParity`: placeholder-checks every entry and excludes `.spec` context paths from deliverable parity; `spec_path` is a context path. Open for the plan: confirm a prep handoff whose `spec_path` is unresolved still fails the same way it did for `spec_output_path`.
- `validate-write-lane-reachability.ts::collectSubroutineProbes`: `literalProbes` counts placeholder-rooted declared paths without probing them; the old and new entries are both placeholder-rooted, so the probe set is unchanged. Write permission for the published file comes from `validate-spec-path.ts` (`validateSpecPath`/`decideSpecPath`), which `.claude/hooks/tests/batch-assignment-staging.test.ts` shows allows the canonical file. Reusable as is. (C)
- `contracts-verify.ts::validateSubroutineOutputsWrittenShape`: requires path and description. Reusable as is; the destination's checks run it.

Exclusions: capture drivers and their seeded stubs, the manifest obligation, `advance-phase.ts` behavior, any change to batching, fit or publish behavior, and any change to `deliverable-verification.ts` code.
