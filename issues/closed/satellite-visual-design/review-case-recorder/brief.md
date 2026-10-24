# Brief: review-case-recorder

## What

The rendered-review kind of `.claude/workflow/scripts/run-unit-outcome-proof.ts` seeds its review from a committed case directory instead of code-built stubs, and the replay checks each case's expected review result.

1. A case directory holds one reviewed site and one to fourteen peer sites, each with its dist pages, capture PNGs and measured JSON, plus the case's expected result: the reviewed site's result and, for a fail, the named P2 peer, page kind and region.
2. The recorder computes capture manifest, build and dist hashes and the prior review binding from the case files at seed time. It never trusts stored hash values.
3. One recording is kept per case. The replay (`check-unit-outcome-proof.test.ts` and the stage 1 replay in `.claude/hooks/tests/unit-outcome-spine.test.ts`) checks the recorded review result against the case's expected result, not only unit completion.
4. Today's stub seed (`seedRendered`) becomes the first committed case, reproducing the original seeder's pre-launch model-facing input bytes, so the existing rendered-review recording stays valid without a new model call (B).

## Why

Tamdoma/tamdoma-framework#344. Leaves `phone-chrome-fit` and `review-profile-teeth` must prove new review rules with real model recordings over real captures. Today the rendered-review kind seeds 1x1 stub PNGs for one site and one peer and checks only that units completed (`runKind`), so no recording can show the reviewer failing a look-alike pair or a clipped header. Standing design forbids those leaves building that machinery themselves.

## Done-criteria

1. `run-unit-outcome-proof.ts --kind rendered-review --case <dir> --dry-run` prints the handoff and launch argv for the committed stub case and for a fourteen-peer case the leaf's own tests build from the stub peer, and launches no claude session (C).
2. The converted stub case reproduces the original seeder's pre-launch model-facing input bytes, including the seeded prior review, and the existing rendered-review recording still replays against its preserved post-run snapshot and the case's expected result (B).
3. The same recording replayed against a case whose expected result is changed to a fail on a named peer fails and names the expected and recorded results.
4. Changing one capture PNG in a case directory changes the seeded capture manifest hash and the prior review binding together, so the seeded prior review stays fresh. A case with more than fourteen peers, or one that lacks a reviewed site's captures, is refused before any launch with a named error.
5. The extraction-review and satellite-update kinds and their recordings replay unchanged.
