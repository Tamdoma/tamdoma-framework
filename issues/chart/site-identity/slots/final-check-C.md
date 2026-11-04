# Final check C: site-identity round 1

Defects only. Evidence read 2026-11-01.

## D1. Step 4 fails ledger-less previews, and the consumers cannot re-label it (default-mechanics)

Taken step 4 allows a draw only on a no-cycle ledger and fails otherwise, then says ledger-less consumers "treat a title refusal as the refusal it is, not a pool failure". With no ledger there is no cycle either way, so an implementer must guess. Worse, the guess cannot be implemented in the preview alone: build-pools previews with `ledger: null` before init exists and converts any failed site into `POOL_DRAWS_FAILED` (`build-pools.ts:767-782,820-843`), and dilutor-fit converts it into `DILUTOR_FIT_PREVIEW_FAILED` (`dilutor-fit.ts:111-146`). Naming the title inside the detail string does not change those halt codes; pool building blocks on a title only init may refuse.

Smallest fix: step 4 fails only when a ledger exists and its config can change (an open cycle). A ledger-less preview draws; pools never consume the name, and init stays the one refusal point for fresh networks.

## D2. Init's clash set includes titles that will never be used (default-mechanics)

Taken makes init refuse a title that clashes with "another site's title or override", with no exception for a site that has an override. That site's title is unreachable (step 1 wins; `site-draws.ts:750`), and Taken's own reservation rule excludes unused titles in the preview. A naive pairwise init check is therefore stricter than plan and false-refuses valid configs. It also breaks existing fixtures the leaf must keep: after capitalizing, "Site-1 Fixture" clashes with "Site-2 Fixture", so an override test like `network-plan.test.ts:959` would refuse at init over a title nobody reads.

Smallest fix: init's clash set is exactly the preview's reserved set: titles of no-override sites plus all overrides.
