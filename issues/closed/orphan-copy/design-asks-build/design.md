# Design: design-asks-build

## Binding decisions, verbatim

### Signposts (issues/chart/orphan-copy/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.
What they mean here: 3a, fix the rule behind the report and prefer removing a rule or a second copy over adding a guard. 4a, new runs only, no retrofit of existing compositions. 5a, steps in kept tests and recorded runs of the real command on small inputs. 1a and 2a order other charts and do not bind this leaf.

### ask-the-build (issues/chart/orphan-copy/forks/ask-the-build.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: Q1 O1, Q2 O1, Q3 O1, decided by signpost 3a and the evidence above.

1. On the website blueprints composition-validator runs `derive-page-data.ts --check` once over the whole set. Any finding stops the phase. It takes the place of Gate 11's marker walk there. The landing blueprint keeps the walk.
2. `--check` runs the same sets as the build, prints every failing set and writes nothing. A normal run still stops at the first.
3. Check mode judges everything it has the input for. Given a component map it judges blank lists. Given a page plan it judges projections. Without them it passes those, as today.
4. In check mode an image slot that holds a photo needs its alt text, and a slot with no photo yet passes. The gallery count stays.
5. composition-maps-finalize gets `meta_mapping_path` and `page_plan_path` on the three website blueprints, required by composition-validator there.
6. page-composition.md asks for `alt` with every photo the composer places.
7. The candidate gate, its lookup with the build's reader, the EVIDENCE lines and the `kept` record stay as they are.
8. Templates keep refusing H3 lines in text props.

Rejected: Q1 O2, O3, O4, Q2 O2 and Q3 O2 for the costs above.

Correction by A, 2026-12-17, after leaf review: in decision 1 the check runs as the last gate of the phase, on the files the phase hands on, because an earlier gate can still send a composition back for repair. It takes each path relative to the repository root. Failed sets leave no temporary folder. Decision 6 covers the worked example in page-composition.md too.

(Q1 O2: the candidate gate calls the build's derivation inside itself. Q1 O3: the gate refuses every unbound line, or learns the role rules. Q1 O4: the build accepts the copy or reads `kept`. Q2 O2: no `kept` record on websites. Q3 O2: templates take H3 lines as body copy.)

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results are locked. The chart's `slots/` files are not in git, so a worktree does not hold them. Read them by full path in the registered checkout, where they stay after the handoff. The tried form is /home/ivan/Work/infra/tamdoma/framework/issues/chart/orphan-copy/slots/charting-diff.patch, 81 lines added and 26 removed, tests included. An equal or simpler form may replace it.

/home/ivan/Work/infra/tamdoma/framework/issues/chart/orphan-copy/slots/charting-cases.ts holds small sites for criteria 1, 4 and 5, without the gallery and the map-free list. Run as `bun /home/ivan/Work/infra/tamdoma/framework/issues/chart/orphan-copy/slots/charting-cases.ts <worktree root> -v`, it prints the exit of the gate, the check, the build and coverage for each site as custom and as template. The check and the build are `derive-page-data.ts` with and without `--check`. On a tree whose runner refuses the flag with `INVALID_INPUT` it prints `check=null`. It writes only to a temporary folder. `report-a` as custom and `report-b` as template are the two pages of #1077, and `report-b-items` is the repaired template. `LATE STOP` marks a site the design step passes and the build stops. On main there are 23 of 70. With the change 3 are left, each a slot with no photo: `photo-not-filled-yet` twice, and `placed-single-photo-no-alt` as a template, where a photo on the shared section does not count. Recorded runs of it before and after prove criterion 1, the list with a map in 4 and the photo slots in 5. Criteria 2 and 3, the list without a map, the projection and the gallery need a small written site each, outside the worktree, run straight through the two modes with the exit codes quoted. The command of criterion 6 is run once from a root that holds a `.spec/` folder, with every path under it. Criteria 6 and 7 are read by the reviewing seat, with the kept draft test below for the handoff half of 6.

Kept tests. Reuse before adding:
- `.claude/hooks/tests/receiving-contract-draft.test.ts` drafts and validates this phase on the three blueprints.
- `.claude/hooks/tests/projection-extraction.test.ts`, `write-mode-only refusals pass in check mode`: its second half is now a false expectation. With a page plan the unmatched route refuses in check mode too. Without one it still passes. Change the step, add none.
- `dev-build-astro/test/extract-template-family-fixtures/fail-check-image-bare-variant`: it expects check mode to refuse a slot that holds no photo, which is now a false expectation. Make it a placed photo without alt text, so check mode still proves it looks at images. The write side keeps `fail-image-alt-missing`.
- `dev-build-astro/test/buffalo-pages.test.ts` holds the gallery count for the build. `check-review-edit-derivation.test.ts` runs the extractor's check mode the way the copy review does.
- At most one new step in a kept test that already derives recorded compositions, for criteria 1 and 2: the check over two failing pages names both and writes nothing. Keep reason: a later edit can make the runner stop at the first set or stop passing `--check` on, and every kept test stays green, because none runs the runner in check mode.
Add no test file. Run no full test suite while building.

## Leaf architecture

Owned surfaces, under `.claude/`:
- `skills/dev-build-astro/scripts/derive-page-data.ts`: `parseArgs`, `runExtract`, the set loop in `main` and the header's usage. `--check` takes no value. A failed set must end through the `finally` that removes the staging folder, where today `process.exit(1)` skips it. Membership, the sets and the `META_MAPPING_REQUIRED` halt stay the same for both modes. The sweep runs only in a normal run.
- `skills/dev-build-astro/scripts/extract-template-family.ts`: where `main` loads the component map, `derivePage` where it sets `thinValid` and the `check` it hands to `derive.ts`, and the header.
- `skills/dev-build-astro/scripts/lib/page-data/images.ts`: `foldOne` and the implicit slot in `foldSectionImages`. A custom slot holds its photo as `media_path` on the slot or on the section's single `image`. A template slot holds it under `by_page[member]`. `derive.ts` needs no change: it skips projections only when the `check` it gets is true.
- `skills/design-create-compositions/subroutines/finalize/composition-validator.md`: the website inputs, the input table, Gate 11 (landing only), a last gate for the check after Gate 13, and the report's Orphan Section Coverage part and its checklist line. Gate 12 can send a composition back for a `missing` choice, so a check before it can judge files the phase no longer hands on. The runner reads `--writer-content`, `--compositions`, `--component-map` and `--meta-mapping` as file system paths, so the gate says to run from the repository root and to drop the leading slash of a `/.spec/` path.
- `skills/design-create-compositions/subroutines/build/page-composition.md`: Step 5, the batch and direct photo line and the client gallery line, and the worked example in Step 6 whose `image` has a `media_path` and no `alt`.
- `workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`: an `inputs` block on `composition-maps-finalize`, with the paths the later phases and `composition-maps-prep` already use.

Consumers of the changed state:
- `write-review-copy/scripts/check-review-edit.ts` runs `extract-template-family.ts --check` without a component map or a page plan, so lists and projections stay unjudged there. The image change reaches it: a slot with no photo no longer counts as a finding, a placed photo without alt text and a gallery count still do.
- `build-entry.ts` and `prep/derive-page-data.md` run `derive-page-data.ts` without `--check`. Their result and their stop at the first failing set do not change.
- `composition-maps-impeccable-audit` fills image slots after this phase and repairs only what it flags.
- `composition-validator.md` also serves the landing blueprint. Its inputs and its Gate 11 steps stay.

Exclusions:
- `check-candidate-bindings.js` and `candidate-binding.js`, the EVIDENCE lines and the `kept` record.
- The orphan sweep and `claimableText` in `derive.ts`.
- Gate 0. It also writes `_secondary-units.txt` and serves the landing blueprint.
- Existing compositions and recordings. `composition-spine/finalize-inputs/custom/home.json` binds a prop the build refuses. The recorded finalize run was made before this check and stays valid for what its tests read.

## Held disagreements

- Not a decision, the decision stands. Against decision 1: put the derivation inside the candidate command, because that command alone still passes a page the build refuses. Raised by seat B, issues/chart/orphan-copy, batch map. Decided by A under autopilot on 2026-12-17: the extractor and its runner already load members, routes and the plan, and the phase runs both commands before the build sees a composition.
