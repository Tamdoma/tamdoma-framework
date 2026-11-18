---
slug: serp-wireframe-e2e
slot: A
phase: check.review
base: d7797f48acdb6e4e0058dd5237e7d25f1629b242
head: 27d00880397b34e250006a66b526b8d3cc1b7179
verdict: nits
---

# Review A: serp-wireframe-e2e

## Scope

The diff `d7797f48ac..27d0088039` touches three files:
- `ia-spine.test.ts`: the new joined-run block
- `fixtures/ia-spine/README.md`: the Stage 9 section
- `fixtures/ia-spine/stages.json`: the stage 9 row

No product code changed. This review checks the diff against brief criteria 1-4, plan D1-D12, design Leaf architecture (no new stage behavior, no paid call) and L1.

## Verification evidence

- Criteria 1-4: `check spine-final: 0 .../implementation/check-spine-final-1794946829763-2376178.log`, 126 pass, 0 fail, on `27d0088039`. That is the final head, after the last change to the test and fixtures.
- Checks: `verify leaf 27d00880397b34e250006a66b526b8d3cc1b7179: green` (receipt from implement). Nothing changed since, so I did not rerun it.
- Reds: `plan.md` Test record has one red per D7/D8/D9 condition, with kept logs `check-red-c2a/c2b/c2c/c3/c4-*.log`.
- Side effects: no leftover `ia-spine-e2e-*` scratch repos under `$TMPDIR`. `git status` is clean. The scratch repo's `.claude` symlink survives the `afterAll` `rmSync` with the real tree intact.
- Spend: 0 paid model and 0 DataForSEO calls. There are no `capture-*` logs for paid runs and no grant count lines, which matches D11.

## Criteria

1. The whole spine passes on all three cases at the final head.
2. `[e2e-c2]` checks the full chain:
   - the inserted plan equals `scope.yaml`
   - `build-parse-list.ts` and `build-digests.ts` run on the saved parses
   - `plan-units.ts` writes units equal to the recording
   - wireframing `reconcile --add` adds exactly the cockroach unit
   - `NEW` equals the withheld routes
   - `CHANGED` equals the first-round routes whose carried reader view differs, and that set is not empty
   - `unfinishedUnits` equals NEW ∪ that set exactly, with at least one untouched unit
   - each added route has a page brief and a carried spec

   Model text is compared only for change detection, never against an expected value, so L1 holds.
3. `[e2e-c3]` checks the chain:
   - the old format is complete
   - the reader throws `LAYOUT_INVALID`
   - carry refuses and writes nothing
   - after the overlay the gate passes and `joinRoute` resolves every route
   - all 42 units are voided
4. `[e2e-c4]` checks:
   - the two stems share one `template_type`
   - the specs are separate files
   - each spec's `page_brief.stem` and sections equal the hand stem, read from the stem list file and not through the reader
   - the red edit to `joinRoute` turns it red

## Docs

The README Stage 9 section and the `stages.json` row describe the cases as written. No other documented behavior changed.

## Test-Change trailers

- `a00803b1c6`: `ia-spine.test.ts`, cases added, no expectation changed.
- `27d0088039`: `README.md` and `stages.json`, each with additions only.

## Fixes

None.

## Nits

- N1. Criterion 2 says "assembly from a hand topic card set", but `[e2e-c2]` uses the recorded round-2 cards (plan D4).
  - Deferred because the criterion locks the result (a brief and a spec for the added route, and only the changed units voided), and recorded cards are real model output for the same unit inputs.
  - It becomes a Fix if a source shows a hand card set exercises a path the recorded cards do not.
- N2. In `[e2e-c3]`, the old-format base specs come from `wcpSpecs`. That helper gives the home spec a `sections` entry holding a stale `brief`, which is the stage 8 stand-in for kept framing. So "specs without carried briefs" holds exactly only for the 41 non-home units.
  - Deferred because the home outcome is still voided by the carry, and the old format had no home wireframe to carry from.
  - It becomes a Fix if real old-format home specs are shown to carry no `sections` map, and the carry treats that case differently.
- N3. The `stages.json` top-level `pipeline` string still ends at `wireframes`, though stages 7-9 exist. This predates the leaf. No test or reader parses it.
  - It becomes a Fix if a reader of that string is found.
