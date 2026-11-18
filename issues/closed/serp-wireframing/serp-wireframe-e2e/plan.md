---
slug: serp-wireframe-e2e
slot: A
phase: plan.synthesis
base: 90ce3d5eb9c9ece0e054c21fa18850f18e66b236
pass: 2 (brief narrowed criteria 2 and 3 after pass 1 stopped for missing capture machinery)
---

# Plan: serp-wireframe-e2e

Pass 1 stopped because criteria 2 and 3 needed fresh model captures with no driver. The door narrowed both to $0 script runs over the spine's recordings, with no paid model call (brief criteria 2-3, design Leaf architecture). This plan replaces pass 1's.

## Read first

- `docs/reference-index.md` (IA spine line)
- `.claude/hooks/tests/ia-spine.test.ts`:
  - stage 6 helpers `replaySet`, `replayFrom`, `handSet`, `writeCards`, `pool`, `writeSidecars`, `assemble`, `planUnits` (`:3569-3850`)
  - stage 7 `seoOut` (`:4356`)
  - stage 8 `wcpSpecs`, `carry`, `wcpRead`, `wcpUnitId` (`:4623-4655`)
- `.claude/hooks/tests/harness/carried-spec.ts` (`expectCarriedSpec`)
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (stages 5-8), `wireframes/buffalo/inputs/scope-first.yaml` and `scope.yaml`, `wireframes/buffalo/first/`
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts:330-356` (the round-2 add steps the criterion 2 case repeats with the same scripts)
- `.claude/hooks/tests/batch-lane-reconcile.test.ts:20-185`. Its pattern for seeding `complete` outcomes is a write-batch handoff plus a log-facts log passed to `evaluateAttempt`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts`:
  - `:259-272,321-333`: `input_revision` hashes `spec_path` plus `context_paths`, and write-content rows carry no `context_paths`
  - `:672-731`: `readOutcomes`, `unfinishedUnits`
  - `:750-`: `transferInventory`
- `.claude/skills/_shared/scripts/batch-lane.ts:625-700` (`reconcile`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:44-52,115-118` (rewrite mode) and `subroutines/prep/init-manifest.md:76-78` (rewrite mark, `reconcile --add` of added spec paths)
- `.claude/workflow/orchestrator/parallel.md:101-114` (Selected-page rewrite)
- `.claude/skills/arch-create-wireframe/subroutines/finalize/pool-stems.md:80` (assembly prints `CHANGED <route>` and `NEW <route>`)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:290-350` (`readWireframes`, `joinRoute`)
- Old sidecar shape: `git show 8611c9a802^:.claude/skills/arch-create-wireframe/kit/contracts.md` §Section Source Sidecar Contract. Sidecars were `{sections: [{id, source_tier: consensus|ia_gap|opportunity|ia_extraction, source_name}], omission_waivers}`, with `_wireframe-notes.md` and no home wireframe.
- `learnings/LESSONS.md`: read. No lesson covers these stages.

## Decisions

- D1. Every criterion is proven inside the spine command `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, in a new `describe('joined run (serp-wireframe-e2e)')` block after stage 8. Case ids are `[e2e-c2]`, `[e2e-c3]`, `[e2e-c4]`. Criterion 1 is the whole command. No new runner, script or fixture file: each case builds its Buffalo copy in `tempDir` from committed recordings.
- D2. Criterion 1 at base: 123 pass, 0 fail (`check spine-c1: 0 .../implementation/check-spine-c1-1794945608964-1982392.log`, after the configured `bun install`). Rerun trigger: every commit and the final head.
- D3. "One service page withheld" means the cockroach service: `/cockroaches` and `/cockroaches/buffalo-ny`. Those are the two entries `scope.yaml` appends to `scope-first.yaml` (diff verified), and they share the read `buffalo-new-york-united-states--cockroach-exterminator`. The hand page-plan edit appends those two entries, copied from `scope.yaml`. The case checks that the edited plan parses equal to `scope.yaml`. That equality is what makes the stage 6 round-2 recordings valid model output for the add.
- D4. "Assembly from a hand topic card set" uses the cards on disk without a model rerun:
  - the recorded first-round cards, plus the recorded round-2 card for the added read (from `wireframes/buffalo/run/.../evidence/buffalo/cards/`)
  - the final recorded sidecars as the finalize output

  These are recordings, not new hand text. Before copying them, the case checks that `plan-units.ts` writes unit inputs equal to the recorded ones. That is the recorded-output rule's input check. Note for review: the brief says "hand topic card set". Recorded cards for these exact units exist, so the plan uses them. They are stronger than invented ones, and the criterion's observable result is unchanged.
- D5. Criterion 2 chain, all at $0, in one Buffalo copy:
  - **Before.**
    1. The set lives in a scratch repo (`harness/scratch-repo.ts`), because `batch-lane.ts` takes only paths under its repo root. The plan is `scope-first.yaml`, and the evidence and wireframes are the recorded `first/` round. Run `plan-units.ts`, which writes the wireframing manifest. Its unit inputs must equal the recorded `first/` units.
    2. Writer lane: write base specs (stage 8 `wcpSpecs` stand-in for the prep model part, plus `output_relpath`). Run the real carry on all units with the recorded Buffalo meta-mapping. Write a write-batch manifest with one row per unit, in batches of 8, and one page file per unit. Seed `complete` outcomes through `evaluateAttempt`. `unfinishedUnits` is empty.
  - **Add.**
    1. Insert the D3 entries into the plan at the position `scope.yaml` holds them.
    2. Run `build-parse-list.ts` on the edited plan. Its `parse-list.yaml` must equal the recorded evidence parse list, so no new fetch.
    3. Run `build-digests.ts`. It refuses any task with no saved response, which proves $0.
    4. Run `plan-units.ts` into a scratch `--specs`, and take `added` as the scratch ids that are not live.
    5. Run `batch-lane.ts reconcile --add` on the wireframing manifest with add specs built as in `capture-wireframes.ts:345-352`. Exit 0, and the manifest lists the added ids.
    6. Copy the final recorded cards and pool. Copy the final sidecars, assemble over the `first/` wireframes, and take `NEW` and `CHANGED` from stdout. The wireframes snapshot equals the recorded final round.
    7. Writer prep in rewrite mode. Write base specs for `NEW` ∪ `CHANGED` units only. Run carry with that unit list. Set the manifest `rewrite.unit_ids` to the `CHANGED` units. Run `batch-lane.ts reconcile --add` with the `NEW` spec paths.
- D6. Criterion 2 observations:
  - each added route has one page brief, and a spec with `expectCarriedSpec` against its joined view and its meta-mapping H1
  - `NEW` equals the D3 routes
  - `CHANGED` equals the before-plan routes whose joined view (`joinRoute` on before and after copies) or plan parent differs. This set is computed from the reader and the plan, not from hashes.
  - `unfinishedUnits` on the reconciled manifest equals the units of `NEW` ∪ `CHANGED` exactly, and every other unit is `complete` and current
  - reconcile's printed dispatch set equals `NEW` ∪ `CHANGED`

  Which briefs change is the finalize model's choice. The case compares the voided set to changed inputs, never to a fixed list.
- D7. Conditions for criterion 2 ("only units whose inputs changed have their outcomes voided"), traced from the rewrite ids made at add step 6 to their last use in reconcile's transfer:
  - (a) An untouched unit stays complete. A whole-manifest re-spec or rewrite mark would break it. Red edit: put every unit in the carry list and the rewrite mark.
  - (b) A changed unit is voided. A rewrite set that misses a `CHANGED` route would break it. Red edit: drop one `CHANGED` id from both the carry list and the rewrite mark.
  - (c) An added route gets a spec and a pending outcome. Red edit: an empty add list.

  All three run in the same test process as the store they read.
- D8. Criterion 3 chain, $0, in one Buffalo copy on `scope.yaml`:
  - **Old state.**
    - Stem lists copied from the final recording, all but `home`. The old format had no homepage wireframe.
    - One old-shape sidecar per stem: `sections` are the stem list ids with `source_tier: ia_extraction` (`ia_gap` on the last id), `source_name` equal to the id, and empty `omission_waivers`.
    - A `_wireframe-notes.md`, and no `wireframes/briefs/`.
    - Base specs from `wcpSpecs` with no carry. The one wireframe read `wcpSpecs` makes is pointed at the replayed new set.
    - A write-batch manifest, with every outcome seeded `complete`.
  - **Before observations.** `readWireframes` throws a `WireframeError` with `LAYOUT_INVALID`. Carry exits 1 and writes no spec. `unfinishedUnits` is empty.
  - **Overlay.** Run `plan-units.ts` and copy the recorded cards, then pool. Copy the recorded sidecars over the old ones and assemble.
  - **After observations.**
    - Assembly exits 0, the wireframes snapshot equals the recorded new format, and the traceability gate passes.
    - `joinRoute` resolves every plan route.
    - write-content prep re-specs every page (base specs rewritten, then carry with no unit list). `unfinishedUnits` then equals every unit on the unchanged manifest.

  Condition: every unit is voided. A re-spec of only some units would break it. Red edit: carry one unit only.
- D9. Criterion 4 case, on a hand split set:
  1. `handSet(['ants', 'mosquitoes'])`, `planUnits`, `writeCards`, `pool`, `writeSidecars(set, { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' })`, `assemble`. No recording holds a split stem, and splitting is the finalize model's choice, so the input is hand-made.
  2. Base specs with `wcpSpecs`, and carry with the recorded Buffalo meta-mapping. Every hand-set route has a row there.

  Checks:
  - two stems share one `template_type`
  - `/ants/buffalo-ny` and `/mosquitoes/buffalo-ny` have separate spec files
  - each spec's `page_brief.stem` and `inputs.sections` equal the stem the hand sidecars gave that route, read from the stem list file, not through the reader
  - `expectCarriedSpec` holds for every route

  Red edit: make `joinRoute` pick the first stem with the route's `template_type`. Unproven: whether real finalize runs split stems when they should.
- D10. Model choices are never tested. Which pages change on an add, and whether a stem splits, are read on the recordings. Every check is a function check: files and keys exist, references resolve, sets are equal. Strict equality applies only to values carried literally (H1, section ids). Model text is never compared (L1).
- D11. Grant use: 0. Criteria 2 and 3 make no paid call (Leaf architecture). No `Missing:` lines are printed, and no credential is used.
- D12. No `Open for the plan:` question belongs to this leaf. K6' was answered by wireframe-readers-move.

## Criterion map

| Criterion | Boundary, state before and after | Failure it catches | Command | Size |
|---|---|---|---|---|
| 1 | All stages replay real on all three cases | a stage drifting from its consumer | `akrogon run-check --name spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | ~25 s |
| 2 | D5/D6: a Buffalo copy before and after the add, with the wireframing and writer manifests and the outcome store | an add that never reaches a brief or spec, over-voids untouched pages, or leaves a changed page current | same, `-t "e2e-c2"` | seconds |
| 3 | D8: old-format copy, then new format laid over it | readers accepting the old format, or a rerun leaving write-content outcomes current | same, `-t "e2e-c3"` | seconds |
| 4 | D9: split stem through real assembly and carry | split routes collapsing to one stem in write-content | same, `-t "e2e-c4"` | seconds |

Recorded-output rule:
- Model-facing inputs of the replayed stages: the stage 6 Buffalo prep, worker and finalize inputs (IA, evidence, page plan, business). The D3 and D4 equality checks guard them.
- Recordings: `wireframes/buffalo` (`first/` and `run/`) and `seo-planning/buffalo`.
- Real consumers replayed: `build-parse-list.ts`, `build-digests.ts`, `plan-units.ts`, `pool-cards.ts`, `count-topics.ts`, `assemble-wireframes.ts`, `verify-section-traceability.ts`, `batch-lane.ts reconcile`, `carry-wireframe-briefs.ts`, the shared reader and `unit-outcomes.ts`.
- Rerun trigger: a change to any of these scripts, or a re-record of stage 6 or stage 7 Buffalo. There is no slow run, so no restart boundary.

## Checklist (serial-solo: every unit edits `ia-spine.test.ts`)

1. Wave 1, U1. Owns `.claude/hooks/tests/ia-spine.test.ts` (new joined-run block). Covers the criterion 2, 3 and 4 cases. Done at plan.synthesis and committed. No shared resource, no prerequisite.
2. Wave 2, U2. Owns `fixtures/ia-spine/README.md` and `stages.json` (docs below), then the final-head spine run for criterion 1. After U1. All three cases pass at base, so no product fix is planned. A case that turns red at implement gets a root-cause fix, with a fail-first test in the owning code's tests.

Docs:
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: a "Joined run" section naming the three cases and the recordings they replay.
- `stages.json`: a stage 9 "joined run" row, mode `real`.
- No other agent or human doc is affected.

## Test record

All runs are `akrogon run-check`. Logs are under `implementation/`.

| Criterion | Test | Command | Result |
|---|---|---|---|
| 1 | whole spine | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | base 123 pass (`check-spine-c1-1794945608964-1982392.log`). With the new cases, 126 pass, 0 fail (`check-spine-1794946707304-2316810.log`) |
| 2 | `[e2e-c2]` | same, `-t "e2e-c2"` | green at base (`check-e2e-green-1794946656373-2303509.log`) |
| 3 | `[e2e-c3]` | same, `-t "e2e-c3"` | green at base (same log) |
| 4 | `[e2e-c4]` | same, `-t "e2e-c4"` | green at base (same log) |

The product already meets criteria 2-4, so each case is shown red by a temporary edit made and discarded before the test commit.

- **C2 (a), D7: an untouched unit stays complete.**
  - Edit: carry list and rewrite mark set to every first-round unit.
  - Red (`check-red-c2a-1794946657450-2304340.log`): `expect(e2eLines(writerAdd.stdout).sort()).toEqual(voided)` fails with `Expected - 0, Received + 26`. Every untouched unit was dispatched and voided.
- **C2 (b), D7: a changed unit is voided.**
  - Edit: the first `CHANGED` route dropped from the carry list and the rewrite mark.
  - Red (`check-red-c2b-1794946672333-2310800.log`): same assertion, `Expected - 1, Received + 0`, `- "ants"`. The changed unit stayed complete.
- **C2 (c), D7: an added route gets a spec and a pending outcome.**
  - Edit: one added spec left out of `reconcile --add`.
  - Red (`check-red-c2c-1794946673609-2311418.log`): same assertion, `Expected - 1, Received + 0`, `- "cockroaches"`.
- **C3, D8: every unit is voided.**
  - Edit: carry re-specs one unit only.
  - Red (`check-red-c3-1794946674418-2311982.log`): `expect(e2eUnfinished(writer)).toEqual(e2eIds(routes))` fails with `Expected - 41, Received + 0`. 41 of 42 units stayed current.
- **C4, D9: each split route keeps its own stem.**
  - Edit: `joinRoute` in `wireframe.ts` picks the first stem with the route's `template_type`.
  - Red (`check-red-c4-1794946682453-2314620.log`): `expect(spec.inputs.page_brief?.stem, route).toBe(stem)` fails with `/ants/buffalo-ny Expected: "service-location" Received: "service-location-seasonal"`.

Grant count lines: 0 paid calls (D11).
