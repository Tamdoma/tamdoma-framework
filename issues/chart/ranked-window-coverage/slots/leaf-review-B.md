# Leaf review: ranked-window-cover-all, slot B

Checked 2026-12-03 against the live code and shapes.md `## Preflight and validation`. No code run. Expected windows in the brief and design are correct. Disagreements only.

## L1 · Criterion 5 breaks the done-criterion shape

- Evidence: shapes.md `## Preflight and validation`, second paragraph: a done-criterion is "never a test file, assertion or test count", and the audit refuses a criterion "citing a `merge_checks` command". Criterion 5 names three test files and `bun run test:satellite-content`. `issues/config.yaml` has `checks.cheap: bun run framework:verify:cheap`, and `package.json` puts `test:satellite-content` in `framework:verify:rest-b`, not in `framework:verify:cheap`. So the command is on the merge path only.
- Criterion 1 has the same fault in a smaller form: it names the test helper `runPrep`.
- Correction for criterion 5: "On a network planned before the fix, verify gives a planned page that has no brief a covering window: with the client at rank 1 of 8, that page's repair brief and its window-mismatch finding carry `{start: 1, length: 5}`." Keep the command and the test files in design.md Q3, where they already are.
- Correction for criterion 1: replace "(`runPrep` with three rank sites in one city)" with "(three rank sites in one city)".

## L2 · Design does not name the two `prepare-briefs.test.ts` rewrites

- Evidence: design.md Q3 says "the two named tests rewritten as false expectations", and Leaf architecture says "the two named rewrites". Neither file names them. The names were in the fork's final shape, which the implementer does not get.
- Correction: name them in Q3: "distinct openings, one covering planned window, non-topn briefs carry no window" and "a legacy peer reserves its printed opening without a recorded window".

## L3 · Two criteria leave the order length to guess

- Criterion 2, "A rank-1 client gives every planned page 1-5", is true only for 5 or more providers. `assignRankedWindows` builds candidates with `length = min(5, n - start + 1)`, and `prepare-briefs.test.ts` "one- and two-provider orders keep repeated clamped windows" expects `{start: 1, length: size}`.
- Correction: "A rank-1 client gives every planned page the one start-1 window (1-5 for an order of 5 or more)."
- Criterion 3 gives "fixed peer on 4-8 at rank 4" with no order length. Correction: add "in an order of 11". The result 3-7 is right.

## L4 · readiness.yaml `limits` claims more than `result` shows

- Evidence: `result` records a green suite on main and that `writeDossier` takes a custom order. That is a read of the helper. `limits` then says the proof shows the harness "accept a mid-rank client order". No recorded run has the client off rank 1 in `prepare-briefs.test.ts`: `ORDER` starts with 'Client Co' and every `writeDossier` call passes `ORDER` or a slice from its head.
- This is the pre-existing key part of criterion 1 (prep completes with the client at rank 4). By the shapes rule it must rest on a proof or a charting observation, not on `limits`.
- Correction: either record one prep run with a rank-4 order as the observation, or cite an existing run where prep completes with the client off rank 1 (`arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` reads the client's earned rank with `readProvidersClientRank` and may serve). Then reword `limits` to match what was run.

## No disagreement

The rule steps, the owned surfaces, the exclusions, the verify test correction, the stated costs, state.yaml and ISSUE.md.
