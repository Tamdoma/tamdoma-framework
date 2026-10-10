# Brief: verify-pile-rules

## What
The full verify stops running four test files twice, a check keeps any test file from sitting in two core scripts again, and the repo states one rule for moving a check to a cheaper test. The first move under that rule takes variant-review's `otf-asset` case out of the browser self-test into a filesystem-level test.

## Why
Four files run under two core scripts each (about 28 s per run): `prepare-briefs-live-plan.test.ts` in `test:content-prep-live-plan` and `test:satellite-content`, and the three `satellite-ledger-*.test.ts` files in their own scripts and in `test:satellite-network` (`package.json:108,113,177,180,181,183` (C)). The pile has an inflow and no rule for what enters it. The `otf-asset` case spends a browser run to prove a directory walk (`review-variants.mjs:48,86,172,254`).

## Done-criteria
1. `framework:verify` no longer reaches `test:content-prep-live-plan` or the three `test:satellite-ledger-*` scripts, each of their test files is still run by exactly one core script, and the four scripts still exist and run standalone.
2. A core change that makes one test file run under two core scripts fails a blocking check, naming the file and both scripts.
3. A core change that drops a script is refused unless every test file it ran is still reached by another core script.
4. The repo's grounding docs state the cheaper-proof rule: a check moved out of a slower test names the cheaper test that now proves it and shows that test failing on a planted defect; a leaf that raises a heavy suite's time pastes the sorted `Done in` lines of its run into its plan.
5. variant-review's self-test no longer has the `otf-asset` browser case; a filesystem-level test proves `.otf`, `.ttf` and `.eot` files anywhere under a variants directory's `assets/` subtree are reported as disallowed with variant-relative paths, and fails when the extension check is broken (B).
