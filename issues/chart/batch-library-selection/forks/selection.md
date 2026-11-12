# Selection: where a batch worker's libraries come from

## Question

Words: a "batch worker" is a forked agent that handles several units named in one handoff. A "library" is a reference file printed whole into the worker's starting text. The "parent map" is the parent skill's `context_loading.targets.subroutines` block: one library list per subroutine. The "batch list" is the worker skill's own `batch.libraries`.

### Q1. Where does a batch worker's library list come from?

- 1a The parent map, for the subroutines the batch's unit types and repair kinds select, exactly as a non-batch run. `batch.libraries` is deleted everywhere.
- 1b A new per-unit and per-repair library map inside each worker's `batch` block. The batch list stays a second source.
- 1c No change.

### Q2. Where the two lists disagree today, which one wins?

The four disagreements are D1 to D4 in Carries.

- 2a Today's worker text wins for every subroutine only batch workers run: the parent map entries for `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` become what an assemble or extract worker prints today. The existing parent entry stands for `targeted/apply-site-annotations`, which a non-batch route also runs, and for the three check subroutines.
- 2b The parent map as it stands today wins everywhere.
- 2c Every worker keeps printing exactly today's bytes, the check workers and the site-annotations repair included. Only the source of the list changes.

### Q3. Does the category-rules check worker keep all six rule packs?

- 3a Yes, as today. Picking one pack by category is recorded only.
- 3b No: the parent entry becomes empty and the worker reads the one pack its subroutine already names.

### Q4. How does the leaf prove the change and measure the saving?

- 4a Free only: for existing handoffs of each affected worker kind, the rendered library sections are compared before and after, and the byte change is recorded. No model call.
- 4b 4a plus one paid run of a check worker without rule packs, to show it still finds a seeded defect.

### Carries

- Intake: `issues/chart/batch-library-selection/INTAKE.md`.
- Signposts: `issues/chart/batch-library-selection/forks/signposts.md`, `## Taken` and `## Needs`. Priorities: remove a class of repeat failures, then run time, then tokens. Cheap paid tests are allowed under N1, each named to the operator before it runs. A rule a chart touches must earn its place.
- L1 operator 2026-09-12 "9a" (`issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md`): "Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default."
- L2 operator 2026-09-12 "11c", same file: the injector selects by handoff data (unit types present, repair field present). The handoff carries no libraries. No path where the model chooses.
- L3 `issues/chart/fork-context-size/CHART.md` `## Forks taken`: section order, ten pages of 28,000 characters, size fit and refusal, fingerprint delivery proof, prohibitions as a writer library.
- D1 page assembly: the batch list adds `libraries/prohibitions.md` (7,776 bytes) and `../_shared/libraries/html-artifact-fidelity.md` (5,222). The parent entry for `phases/page-assembly` lacks both. The worker's Work section requires the fidelity library when a unit carries `fidelity_source`.
- D2 extraction: the parent entry for `phases/content-extraction` adds `libraries/seo-structured-data.md` (8,469). The batch list lacks it.
- D3 assemble repairs: the parent entries give each repair kind fewer libraries than the batch list, and give `targeted/rendered-review` `libraries/tailwind-integration.md` (6,511), which no batch worker prints today.
- D4 checks: the parent entries for `checks/universal` and `checks/quality-criteria` are empty. test-check-batch prints six rule packs, 33,040 bytes, to every check worker. Check batches are usually one per check category.
- Routes of dev-build-astro: `targeted/apply-site-annotations` is in the non-batch route `site-annotations`. The other five worker subroutines of dev-build-astro are in no route.
- Printed today: dev-assemble-batch 84,229 library bytes, dev-extract-batch 35,793, test-check-batch 33,040.
- Recordings hold assemble and extract worker prompts. No recorded test-check batch prompt exists in the fixtures.
- Readers of the batch list: `replay-injection.sh`, `context-paging-walk.test.ts`, the fat-library fixture in `batch-size-fit.test.ts`.
- Related fork paths: none in this chart. The map exchange is in `slots/map-A.md`, `slots/map-B.md` and `slots/map-merged.md`.
- Operator corrections for this fork: none.

## Findings

Full notes: `slots/selection-A.md`, `slots/selection-B.md`, `slots/selection-merged.md`, `slots/selection-rebuttal-B.md`. Maps: `slots/map-A.md`, `slots/map-B.md`, `slots/map-merged.md`.

Research, per question:

- Q1 operator · `issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md`, read 2026-11-11 · decision 9a keeps `context_loading` as the single subroutine-to-libraries map, decision 11c keeps selection in the injector by handoff data · `batch.libraries` is a second list, so 1a restores a taken decision. (A,B)
- Q1 better-than-training · `.claude/skills/_shared/scripts/context-build.ts` `buildContext`, `replay-injection.sh`, `batch-size-fit.ts` `fitSlot`, read 2026-11-11 · a batch run already resolves its units and repairs into parent subroutines and then ignores their libraries · the change is the removal of one branch. (A,B)
- Q2 better-than-training · `dev-build-astro/SKILL.md` routes and `context_loading`, `dev-assemble-batch/SKILL.md` Work section, read 2026-11-11 · `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` are in no route, `targeted/apply-site-annotations` is in the route `site-annotations`, and the Work section requires `html-artifact-fidelity.md` for units with `fidelity_source` · today's batch text can move into the five batch-only entries without changing any other run. (A,B)
- Q3 better-than-training · `test-audit-deliverable/subroutines/checks/category-rules.md` Load Rule Pack, `prep/compute-check-batches.md` Step 3 and 4, `test-check-batch/SKILL.md` Work section, read 2026-11-11 · the inspected prep contract does not establish an authoritative category input before rendering, and the worker forbids library reads · single-pack selection needs that input contract first. (A,B)
- Q4 better-than-training · `.claude/workflow/scripts/` recorder scripts and the fixture roots, searched 2026-11-11 · no recorder, recording or handoff fixture exists for test-check-batch · a paid check-worker run would need new machinery. (A) `checks/universal.md` and `checks/quality-criteria.md` Process sections name no rule pack. (A,B)

Measurements (A, free, 2026-11-11):

- Library bytes printed today per worker, from frontmatter and file sizes: dev-assemble-batch 84,229 in 9 files, dev-extract-batch 35,793, test-check-batch 33,040, test-schema-batch 8,967, arch-template-build-batch 6,493, test-meta-tag-batch 5,812, test-rendered-satellite-batch 4,909, write-batch 3,393, the other three none. B's independent count agrees.
- 68 dev-assemble-batch worker transcripts of 2026-10-17/18 under `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/*/subagents/`: first message median 148,527 bytes, library sections median 83,807 bytes, first call median 75,605 tokens written to cache and 7,363 read, median 7 model calls.

Observations for the leaf's pre-existing key parts (A, free, read-only, no cleanup needed, HEAD `a791482f02`, 2026-11-11, identity: local checkout, no credential):

- P1 command `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json`, run at the repo root. Result: exit 0, 150,386 bytes, nine `## Library:` sections in this order: `libraries/astro-syntax-quickref.md`, `libraries/content-collections-guide.md`, `libraries/content-separation-patterns.md`, `libraries/islands-patterns.md`, `libraries/mockup-to-components-guide.md`, `libraries/seo-structured-data.md`, `libraries/schema-graph-rendering.md`, `libraries/prohibitions.md`, `../_shared/libraries/html-artifact-fidelity.md`, then `## Subroutine: phases/page-assembly`. The handoff names `dev-assemble-batch` with four `page` units. Limits: one create handoff. It does not show a repair batch or a mixed batch.
- P2 the same command against `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/handoff.json`. Result: exit 0, 80,286 bytes, two `## Library:` sections: `libraries/astro-syntax-quickref.md`, `libraries/content-separation-patterns.md`, then `## Subroutine: phases/content-extraction`. The handoff names `dev-extract-batch` with two `page` units. Limits: one create handoff, no `missing_fields` repair.
- P3 command `bun .claude/hooks/tests/scan-context-loading.ts --check`, run at the repo root. Result: exit 0, "PASS: 100 skills classified", coverage file `.claude/hooks/tests/context-loading-coverage.md`. Limits: it proves the map check passes on today's map. It does not prove the check accepts the edited map: that is the leaf's own done-criterion.

- P4 command `bash .claude/skills/_shared/scripts/replay-injection.sh <handoff>`, run at the repo root for each of the two recorded handoffs of P1 and P2, HEAD `38e75f1c57`, 2026-11-11. Result: exit 0 and `MATCH` for both. The declared and injected lists are the nine and the two library sections of P1 and P2. The script removes its two temp files on exit and leaves a third, `$INJECTED.list`, per run (found by B's leaf review). The door deleted both leftovers under `/tmp` and checked them absent. Limits: it proves today's replay copy agrees with today's builder for these two create handoffs. It does not show a repair batch or a check batch, and nothing in the repo calls the script.
- P5 command `bun test ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts`, run at the repo root, HEAD `38e75f1c57`, bun 1.4.4, 2026-11-11. Result: exit 0, 27 pass, 0 fail, 2 files, 6.5 s. The tests create and remove their own temp folders. Limits: one run on this host. It shows the fat-library refusal case and the injected-file walk are green before the leaf starts, nothing about the leaf's code.
- P1 to P3 were run at `a791482f02`. `git diff --stat a791482f02 38e75f1c57` over `.claude/skills/_shared`, every `SKILL.md`, the two recorded handoff folders, `scan-context-loading.ts`, `context-paging-walk.test.ts` and `batch-size-fit.test.ts` is empty, so their inputs are the same at `38e75f1c57`.

Size fit, read by A after the picks (`.claude/skills/_shared/scripts/batch-size-fit.ts` `fitSlot` and `probeFit`, `batch-lane.ts` callers, 2026-11-11): every candidate batch is fitted by rendering its real handoff, so libraries a unit selects are measured there. The empty-items probe measures only the text every batch shares. After the change a library on a subroutine entry leaves that probe and is measured with the first batch that selects it. The existing fat-library case expects `handoff-over-limit batch=shared`. It keeps that result only when its file sits on the fixture parent's always set.

Other parents, measured by A (static comparison of each worker's batch list with its parent's entries, 2026-11-11): arch-template-build-batch, test-schema-batch and test-meta-tag-batch already equal their parent entries. test-rendered-satellite-batch and write-batch print the always set only. design-variant-batch and design-compose-batch print none, and design-compose-batch's unit subroutines have no parent entry, which the builder reads as empty. write-satellite-batch's parent has no `context_loading`, so it prints `libraries.required` whole on both paths and this change does not touch it.

Remaining disagreement: B holds 4b (see Taken).

Wording corrections from B's rebuttal, accepted by A as restatements: no-libraries workers and explicit empty lists stay valid, the builder treats an absent entry as empty, and the existing map coverage still rejects missing assignments where it applies (R2). 2a preserves assemble and extract library content and order and changes check and untyped site-annotations loading (R3). Category transport is unproven, not impossible (R4). The key is removed from live worker declarations, the reader type, the replay logic and synthetic fixtures, found by syntax as well as by the literal string (R5).

## Taken

A's picks, 2026-11-11, autopilot. These are A's answers, not operator words.

- Q1: 1a. Reason: one list for one fact, restoring the operator's 2026-09-12 decision 9a, and the fix is a deletion. Signpost: remove a whole class of repeat failures first. Rejected: 1b keeps two sources, 1c keeps the disagreement.
- Q2: 2a. Reason: today's worker text is the one the recordings and real sites were built with, and five of the six entries are read only by batch workers. Signpost: a fragile part may be replaced when its existing proofs still pass. Rejected: 2b drops required guidance and ages recordings, 2c saves nothing.
- Q3: 3a. Reason: single-pack loading needs a category input that is not established, and the worker forbids library reads. Rejected: 3b.
- Q4: 4a. Reason: the change is which sections are printed, a render shows it exactly, the two check subroutines name no rule pack, and no machinery exists to run the check worker live. Signpost: free proofs first. Rejected: 4b. Standing dissent, B: a render proves which instructions arrived and not that the changed check worker still finds a defect and accepts a valid variation.

Binding decisions for the leaf:

1. A batch run takes its libraries from the parent's `context_loading`: the always set, then the libraries of each subroutine its unit types and repair kinds select, deduplicated in encounter order. A repair that also carries a unit type selects both subroutines.
2. A batch run with no selected subroutine prints the always set only, never the parent's full-mode list.
3. `batch.libraries` is removed from every worker skill, from the builder's frontmatter type, from `replay-injection.sh` and from test fixtures. No check is added that compares two lists.
4. The parent entries for `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` in dev-build-astro become what an assemble or extract worker prints today beyond the always set, in today's order. `libraries/astro-syntax-quickref.md` stays in the always set. `../_shared/libraries/html-artifact-fidelity.md` is added to the parent's library inventory.
5. The parent entries for `targeted/apply-site-annotations`, `checks/universal`, `checks/quality-criteria` and `checks/category-rules` stay as they are.
6. Proof is free: rendered library sections before and after, bytes recorded. No model call, no token figure derived from bytes.

Drawing of the chosen option 1a, verbatim from the round:

```text
1a
+----------------------+
| parent map           |
|   job -> libraries   |
|        |             |
|  normal run + batch  |
+----------------------+
```
