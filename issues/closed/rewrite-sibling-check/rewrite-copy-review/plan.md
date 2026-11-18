# Plan: rewrite-copy-review

Slot A, plan.synthesis, 2026-11-14. Worktree `/home/ivan/.akrogon/worktrees/framework/rewrite-copy-review`, base `5ea2048d4a`. Test commit `364679cd3d`.

## Read first

- `brief.md`, `design.md`, `readiness.yaml` (grant, proofs K1 to K12) in this leaf folder.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (`batchItems`, `siblingHeroes`, `rewriteBatchItems`) and `.claude/skills/_shared/scripts/batch-lane.ts:340-366` (`selectUnits`, `rewriteItemsFor`).
- `.claude/skills/write-batch/SKILL.md:73` (the paragraph that goes).
- `.claude/workflow/orchestrator/parallel.md:99-110` (Selected-page rewrite).
- `.claude/skills/write-review-copy/SKILL.md` frontmatter and Step 4 (`:118-121`), `subroutines/lanes/website.md`, `scripts/check-review-edit.ts:198-235`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md:1535` (principle 14).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`runRewrite` :765, `snapshot` :668, `reviewEcommerce` :877, `writeRecording` :1037) and `scripts/capture-review.ts` (`reviewHandoff` :299, `writeMeta` :539, `main` :584).
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:114-120` (repeated-passage plant), `website/README.md`.
- `learnings/LESSONS.md` lines 19 (plants must target what the reviewer can verify), 134 and 184 (consumer and worktree need `bun install`), 195 (recorded consumer seed contract).
- No grounding index is configured in `akrogon.yaml` (gap reported, not invented). The design has no `Open for the plan:` questions.

## Decisions

- **D1** `batch-size-fit.ts`: export the existing `batchItems`. Delete `SiblingHero`, `routeParent`, `siblingHeroes`, `rewriteBatchItems`, the `parseSections` require and its comment, the `resolveInRepo` import, and `readFileSync` from the `node:fs` import (no other use in the file today). `fileExists` stays.
- **D2** `batch-lane.ts`: import `batchItems` in place of `rewriteBatchItems`. `rewriteItemsFor` returns `(b) => batchItems(b, manifest, outdirRel, selected)` after `selectUnits`. Refusals are unchanged. Comments mentioning sibling text go.
- **D3** `write-batch/SKILL.md`: delete the paragraph "A unit that carries `sibling_heroes` is a rewrite…" with its `## Rewritten units` log rule. Turn 1's mode rule already sends a rewrite item down create mode.
- **D4** `parallel.md` Selected-page rewrite: insert a new step 3 between the writer step and the extraction step (later steps renumber, "Before step 4" becomes "Before step 5"). Step 3 content per design Leaf architecture: skip when the dispatch set is empty (writer rewrite, writer sync and review all skip together); write an overlay with `inputs.unit_ids` = writer dispatch set, `inputs.previous_phase_handoff_path` = lowest-batch write-batch handoff of this round, `inputs.business_data_path` = `/.spec/shared/business/`, `outputs.deliverable_dir` = writer pages dir from that handoff; run `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-review-copy --mode blueprint --phase content-writing-review --overlay <file>`; supply `phase_handoff_path` per invoke-contract Step 5; no `manifest_path`; dispatch. The `check-review-edit.ts check --units` exit is the stop. Add the one sentence beside the whole-sync paragraph: after the review, writer `complete` is the status text from the pre-review sync and the writer outcome record is stale for edited pages, as after a full-run review. Extraction keeps "every selected unit must be `complete` in both manifests". A new step rather than bullets under step 2 keeps one action per step; content is the design's.
- **D5** `write-review-copy/SKILL.md` frontmatter `inputs.optional`: add `unit_ids`, `type: array` (precedent `arch-create-ia/SKILL.md:53`), description naming route `website` and that omitted means the whole-dir review. Step 4 body untouched. No second guard: `check-review-edit.ts:226-228` already refuses `--units` off the website lane.
- **D6** `lanes/website.md`: Process 1 reads the selection from the `unit_ids` input (replacing "a unit selection"). Add the comparison set (selected pages plus untouched pages of the same frontmatter `page_type`, read-only, read as the reviewer chooses, Grep allowed; untouched pages are not review targets; a selected page repeating an untouched page changes; a repeat whose removal would empty a section is rewritten, not deleted). Add correction 2's sentence verbatim in substance (across pages not repeat defects: the page's own `state: known` purchase-fact sentence, the hero CTA line, the spec's internal link; approved spans and a legal page's legal source text are never removed as repeats; within-page repeats and every other repeat stay under SKILL.md Step 4). Add correction 3's sentence (a row removing a cross-page repeat names, in its reason, the page where the passage stays). Wording must pass `write-satellite-content/test/reader-focused-copy.test.ts` and `direction-instructions.test.ts`.
- **D7** `ecommerce-website.md` principle 14: replace "(`rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`)" with a pointer to `parallel.md` Selected-page rewrite.
- **D8** `capture-website.ts` `runRewrite`, after the writer `sync --units` and the recorded `create after rewrite` step (still must print nothing), in order: (1) `run.snapshots['post-sync'] = snapshot(root)`; (2) plant per the design's rule, implemented as an exported pure function over page text, spec title (`inputs.seo.title` of the source spec) and target text, returning the sentence and the new target text, so the preflight runs it on committed pages; sections tried in order `what-to-expect`, `service-intro`, `faq`; the driver `fail`s before the review when no sentence qualifies; (3) append to the first body line of sports-injury's `what-to-expect`; (4) `run.plants = {unit, source_unit, section, sentence}`, which `writeRecording` writes as `plants.json` at the case root; (5) `check-review-edit record` with consumer-relative paths `CONTENT_REL` and `REWRITE_BEFORE_RECORD_REL = WS_REL + '/logs/writing/check-review-edit/rewrite-before.json'` (under `logs/`, so it is recorded and not in any snapshot) and `--units <writer dispatch ids>`; relative argv lets the replay rerun it (r3); (6) handoff via `reviewHandoff` over `LANE_CONFIG.website` with `writerHandoffRel` = this round's `website-writing-r2-b1.json` and `extraInputs = { business_data_path, unit_ids }`, written at `HANDOFF_DIR_REL + '/review-website-001.json'` (matches the id `reviewHandoff` sets); (7) `runSession` label `review`, skill and pinSkill `write-review-copy`, phase `content-writing-review`; fail unless return and log are `DONE`; (8) `check-review-edit check` same argv shape through `runBun` (non-zero fails the capture, so a recorded step means exit 0); (9) continue to `batch-lane rewrite extract` as today. The writer dispatch ids come from the `batch-lane rewrite` handoff items, which equal `rewriteIds`. Header comment and README name the review step, `hashes-post-sync.json` and `plants.json`.
- **D9** `capture-review.ts` `writeMeta`: write `capture_command` as `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record` plus ` --lanes <raw --lanes value>` when given. `--evidence-root` is not part of it.
- **D10** Tests: committed in `364679cd3d` (below). After the recordings land, no test is edited except under implement-issue's one-wrong-expectation exception with a `Test-Change:` trailer.
- **D11** Recorded fixture trees replaced by the captures sit under `.claude/hooks/tests/`; if `src/test-files.ts` matches them, the recording commits carry `Test-Change:` trailers citing the grant run and evidence root.
- **D12** Order: wave 1 code and docs land and commit; free preflight; driver and test commit lands; capture rewrite (one run); commit; capture review/website (one run); commit; full criterion runs. The two captures never run in parallel (each archives a clean committed HEAD and both write under `fixtures/client-voice-spine/`).

Brief and design agree; no conflict note.

## Interfaces

- `batch-size-fit.ts`: `export const batchItems(b: { unit_ids: unknown[] }, manifest: Unit, outdirRel: string, chosen: ReadonlySet<string>): Unit[]` (signature unchanged, now exported).
- `capture-website.ts`: `CaseRun.plants?: { unit: string; source_unit: string; section: string; sentence: string }`; exported pure plant function (name the implementer's choice); `writeRecording` writes `plants.json` when set.
- `capture-review.ts`: `reviewHandoff` unchanged (non-path `unit_ids` passes through, `:304-309`); `writeMeta` gains the command string.
- `write-review-copy` input `unit_ids: string[]`, optional.

## Waves

Not serial-solo: wave 1 holds three independent units.

### Wave 1

- **U1 product code** owns `.claude/skills/_shared/scripts/batch-size-fit.ts`, `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/skills/write-batch/SKILL.md`. Shared test resource: none. Prereq: none. Criteria 1, 2.
- **U2 docs** owns `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/write-review-copy/SKILL.md`, `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`. Shared test resource: none. Prereq: none. Criteria 2, 7 (and the model-facing input of 3, 4, 6).
- **U3 drivers** owns `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`. Shared test resource: none (no capture runs in this unit). Prereq: none. Criteria 3 to 6 (driver side).

### Wave 2

- **U4 preflight and rewrite capture** (A only, grant principal). Owns `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/`. Shared test resource: the operator's Claude login and `~/.claude.json` trust entry (grant fixture). Prereq: U1, U2, U3 committed.
  - Free preflight, no session: (1) plant and snapshot functions on a copy of committed `website/rewrite/artifacts` pages give a `plants.json` entry and a hashes file; (2) `bun test` on the affected tests below (the review-step and re-record cases stay red until the recording); (3) `validate-handoff.ts write-review-copy` prints VALID on a review handoff built the driver's way; (4) `check-review-edit` record and check `--units` exit 0 on those pages; (5) grep criterion 2 command exits 0, plus no `sibling_heroes` in the driver. Each through `akrogon run-check`.
  - Then one `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite`, count line first.

### Wave 3

- **U5 review/website capture** (A only). Owns `.claude/hooks/tests/fixtures/client-voice-spine/review/website/`. Same shared test resource as U4, so a later wave. Prereq: U4 committed (clean HEAD).
  - One `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website`, count line first.

### Wave 4

- **U6 verification and report** (A only). Prereq: U5. Runs every criterion command below, shows each condition case red by a discarded temporary edit (listed under Conditions), greps the re-recorded review child transcript for the `unit_ids` description and states the result for landing, pitch and satellite, and writes the report quotes for criteria 4 and 7.

### Docs checklist

- `.claude/workflow/orchestrator/parallel.md`: Selected-page rewrite gains the review step and the sync-status sentence (U2).
- `.claude/skills/write-review-copy/SKILL.md`: frontmatter `unit_ids` (U2).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`: selection input, comparison set, cross-page repeat sentence, row-names-kept-page sentence (U2).
- `.claude/skills/write-batch/SKILL.md`: rewrite paragraph removed (U1).
- `.claude/workspaces/website/blueprints/ecommerce-website.md`: principle 14 points to parallel.md (U2).
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`: review session, `hashes-post-sync.json`, `plants.json` (U3).
- No other agent or human doc names `sibling_heroes` (grep over `docs/`, `.claude/README.md`, `learnings/`: no match).

## Grant count lines

Grant: readiness.yaml `grants[0]` (operator 2026-11-12, N1 consumer detail 2026-11-14). Prior use in this leaf's artifacts: none (no earlier pass artifact exists; this is the leaf's first pass). Planning launched nothing paid.

- capture-website.ts --case rewrite: bound 1 invocation, used 0 of 1, unit invocation reaching a paid session.
- capture-review.ts --case record --lanes website: bound 1 invocation, used 0 of 1, same unit.
- Spend: about USD 5.1 expected, inside the N1 USD 15 session cap. `stop_line`: no hand-patching, no other case re-recorded, no pin substitute, a failed or unusable run ends the attempt as an operator blocker naming the evidence root.

`akrogon status rewrite-copy-review` prints no `Missing:` lines; the design names no credential variable (local Claude login only).

## Criteria, observations and tests

Commands run from the worktree. Each runs through `akrogon run-check --name <label> -- <cmd>`.

### Criterion 1: create-equal rewrite items, no refusal, size independent of siblings

- Boundary: the real `batch-lane.ts` CLI on a scratch manifest. Before: HEAD exits 1 with `SIBLING_HERO_MISSING:pelvic-floor`; item grows 688 to 988 bytes with 3 more siblings. After: exit 0, item deep-equals create's, size unchanged. Catches: #617's refusal on ecommerce pages and the 321,994-byte overflow.
- Tests: `batch-lane-rewrite.test.ts` tests 4 and 5 (new), `output-dir-identity.test.ts` "rewrite emits no // item paths and no sibling_heroes key" (changed), `website-rewrite.test.ts` c1 and c4 (recorded items deep-equal create items), `client-voice-spine.test.ts` rewrite link 1 (real rewrite reproduces the re-recorded item).
- Command: `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts`. Size: seconds. Rerun: any change to `batch-size-fit.ts`, `batch-lane.ts`.
- Red at planning: `check c1-batch-lane-rewrite-red: 1 implementation/check-c1-batch-lane-rewrite-red-1794653434249-4015301.log`: test 4 `error: SIBLING_HERO_MISSING:pelvic-floor`, Expected 0 Received 1; test 5 Expected 688 Received 988. `check c1-output-dir-identity-red: 1 implementation/check-c1-output-dir-identity-red-1794653564772-4043319.log`: Expected false Received true. A temporary D1/D2 edit (export `batchItems`, use it in `rewriteItemsFor`) turned the batch-lane file 8 pass 0 fail; discarded before the test commit.
- Conditions: (a) no refusal whatever a sibling page opens with: D2 reads no sibling page at all; case test 4, red on HEAD as above. (b) item equals create's item: D1 makes both lanes call one function, differing only in `chosen`; case test 4. (c) size independent of sibling count: D2's item depends on the unit's manifest row only; case test 5, red on HEAD (688 vs 988). (d) selection refusals unchanged: `selectUnits` untouched; existing test 2.

### Criterion 2: no removed names left

- Command: `sh -c "! grep -rnE 'sibling_heroes|siblingHeroes|SIBLING_HERO_MISSING|## Rewritten units' .claude/skills .claude/workflow .claude/workspaces"`. Before: 5 matches (batch-size-fit.ts :149, :160, :167, :176; write-batch/SKILL.md :73). After: exit 0. Size: seconds. Rerun: any edit under those trees.
- Red at planning: `check c2-grep-red: 1 implementation/check-c2-grep-red-1794653570869-4046342.log`.

### Criterion 3: review session between writer sync and extraction rewrite, valid handoff, unit_ids, check exit 0

- Boundary: the re-recorded rewrite case (real sessions) replayed by `website-rewrite.test.ts` "copy review step" r1 (session order in `meta.json` plus script order `batch-lane sync rewrite` < `check-review-edit record` < `check-review-edit check` < `batch-lane rewrite extract`), r2 (route `website`, `unit_ids` = writer dispatch set from the r2 batch handoffs, no `manifest_path`, previous handoff `website-writing-r2-b1.json`, real `validate-handoff.ts write-review-copy` prints VALID in a temp project holding the recorded workspace tree), r3 (recorded `check-review-edit check website … --units <dispatch set>` and a real rerun of that argv exits 0), and the child-pin test (write-review-copy at claude-opus-5-5/medium).
- Command: `bun test ./.claude/hooks/tests/website-rewrite.test.ts`. Size: seconds to replay; the recording is minutes and paid. Rerun trigger: a change to the model-facing inputs of any recorded session (write-review-copy SKILL.md, lanes/website.md, writer-brief.md, write-batch SKILL.md, write-content prep, dev-extract-batch, the driver's handoffs) re-records under a new grant; the recording is `website/rewrite/` and its replaying consumers are `website-rewrite.test.ts`, `client-voice-spine.test.ts` rewrite subset and `batch-lane-rewrite.test.ts` tests 7 and 8.
- Red at planning: `check c345-website-rewrite-red: 1 implementation/check-c345-website-rewrite-red-1794653556598-4041366.log`: child-pin (no review session), r1 and r2 `meta.json has no review session`, r3 `scripts.json has no check-review-edit check step`.
- Conditions: (a) review after the writer sync and before extraction: D8 places the session after `batch-lane sync rewrite` and before `batch-lane rewrite extract`; r1. (b) `unit_ids` equals the dispatch set: D8 derives both from the same ids; r2. (c) no `manifest_path` (completion hook would evaluate outcomes): `reviewHandoff` builds inputs from the blueprint phase plus `extraInputs`; r2. (d) the check can stop the run: `runBun` fails on non-zero; r3's recorded step presence plus rerun.

### Criterion 4: planted repeat removed, log row names the kept page, untouched pages identical to post-sync

- Boundary: same recording. r4: `plants.json` sentence is in the untouched source page (positive control), and absent from sports-injury's page, page JSON and rendered HTML (HTML entities decoded). r5: an `## Edits` row on sports-injury whose `before` holds the sentence and `after` does not names, in its reason, an unselected unit of the same `page_type` whose page holds the sentence. r6: every unselected writer page, pelvic-floor included, hashes equal to `hashes-post-sync.json`.
- Command: `bun test ./.claude/hooks/tests/website-rewrite.test.ts`. Size and rerun as criterion 3. The report quotes the r5 row.
- Red at planning: same log; r4, r5 `missing rewrite recording file: …/plants.json`, r6 `…/hashes-post-sync.json`.
- Conditions: (a) untouched pages unchanged between post-sync and the end (review, extraction, save, build): the review edits only `unit_ids` pages (D6), extraction writes JSON only, save writes `src/data/_approved` only; r6. (b) the plant reaches the review: D8 plants after the post-sync snapshot and before `check-review-edit record`; r4's positive control plus r5's `before` cell. (c) the plant is reviewer-verifiable (lesson line 19): the sentence sits word for word on an untouched page the lane now compares against; r5.

### Criterion 5: create after sync emits nothing, create after review emits exactly the changed selected units

- Boundary: recorded `batch-lane create after rewrite` step (stdout empty, ordered before `check-review-edit record`), then a real `batch-lane create` in a temp repo over the recorded final pages, manifest and outcome store; expected set = writer units whose final page sha256 differs from `hashes-post-sync.json`, each of which must be selected. Test: `website-rewrite.test.ts` c2.
- Command: `bun test ./.claude/hooks/tests/website-rewrite.test.ts`. Size and rerun as criterion 3.
- Red at planning: same log, c2 `scripts.json has no check-review-edit record step`.
- Conditions: (a) nothing emitted right after the sync: the writer sync records current revisions for the selected units and untouched records stay current (K1, K9); recorded step. (b) after the review only changed selected units: `unfinishedUnits` compares recorded revisions to disk; the expected set comes from the independent post-sync snapshot, not the outcome store (D, recording Q3); c2. If the review's removal restores the exact post-sync bytes, sports-injury drops out of both sets and the case still holds.

### Criterion 6: review/website re-recorded and passes every plant, other website reviews unchanged

- Boundary: the re-recorded `review/website/` replayed by `client-voice-spine.test.ts` stage 5 (every `REVIEW_PLANTS.website` plant, the repeated passage among them) and the new case that `meta.json` records `capture-review.ts --case record --lanes website`. Kept reviews replay through the same stage 5 and ecommerce suites unchanged (`git --no-pager diff --stat "$AKROGON_BASE"...HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/ecommerce .claude/hooks/tests/fixtures/client-voice-spine/local` shows nothing).
- Command: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/capture-ecommerce.test.ts`. Size: minutes. Rerun trigger: a change to write-review-copy SKILL.md, lanes/website.md or writer-brief.md re-records under a new grant; recording `review/website/`, consumers the stage 5 suite.
- Red at planning: `check c1c6-client-voice-spine-red: 1 implementation/check-c1c6-client-voice-spine-red-1794653565996-4044019.log`: Expected `… --case record --lanes website`, Received `… --case record`.

### Criterion 7: lane and parallel.md sentences

- Observation: B and A read `lanes/website.md` and `parallel.md` in `git --no-pager diff "$AKROGON_BASE"...HEAD`; the report quotes the lane sentence and the parallel.md sync-status sentence. Judged in substance, no wording test (the rule is reviewer judgment, signpost 4a). Guards that the wording passes: `bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`, and `skills:scan` inside the `cheap` check. Size: seconds.

### Leaf checks

- `cheap` (configured) after wave 1 and at the end.
- Affected tests: `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-review-edit-selection.test.ts`.
- No `merge_checks` or whole-suite run added.

## Condition reds deferred to U6

The recording-based cases (criteria 3 to 5) read state that exists only after the paid capture, so at planning they are shown red by the missing recording, not by a violation. After U4 and U5, A shows each red by a temporary edit of the recorded fixture, discarded before any commit, and records the output in `implementation/report.md`:

- r6: append one byte to recorded pelvic-floor page.
- r4: append the planted sentence to the recorded sports-injury page JSON.
- r5: replace the kept-page name in the removing row's reason.
- r2: add `manifest_path` to the recorded review handoff inputs.
- c2: append one byte to an unselected recorded writer page (create emits an unselected unit).
- r1: swap the `check-review-edit check` and `batch-lane rewrite extract` steps in a copy of `scripts.json`.

## Restart boundaries

The rewrite capture is one paid invocation of about 10 minutes; a failure is an operator blocker under the grant, not a restart. Before it, everything is free and rerunnable. Between U4 and U5 the committed rewrite recording is the boundary.

## Limitations kept

- Stale writer outcome records after the review block nothing (K1, completion-check.md:44), but the capture does not run finalize; that rests on the read and K1.
- Phase admission and stale-phase posttool behavior (K10, K11) are not observed by the recording.
- Whether frontmatter input descriptions reach the reviewer is reported from the transcript grep, not asserted.

## Implementation notes (2026-11-14)

- D4 refined: the review is part of parallel.md step 2, after the writer sync, as design.md states, not a new step 3. Reason: `.claude/skills/write-content/subroutines/targeted/apply-change.md:31` cites "Selected-page rewrite procedure, steps 3-5", the model-facing input of the kept refine recording. Keeping steps 3-5 unchanged keeps that reference true without re-recording refine.
- U3 DONE check: the capture checks DONE in the review child's last assistant text (`lastAssistantText(readTranscript(child_transcript_path))`), not in the parent `claude_result`, which is prose without DONE.
- Plant rule refined by operator O1 (readiness.yaml grants[0], 2026-11-14, after edc5a17e31 kept `You start with an evaluation.`, a line shared with post-surgical-rehab): a qualifying sentence also has at least 8 words and occurs in no writer page other than the source (the target among them). The other conditions stand. Grant bound: rewrite capture 2 invocations, the second only after this rule.
- Rewrite replay roots (website-rewrite c1/c2 setup, client-voice-spine stage-3 rewrite subset) install `voc/research.md` as capture-website.ts:337 does, because the recorded writer items list it in `source_paths` (28481c7df5).
- Operator O3 (readiness.yaml grants[0], 2026-11-15, "loosen all the strict rules so it can pass"), after the second rewrite capture found no plantable sentence:
  - Plant rule (9a04e76f30): no word floor; sections what-to-expect, service-intro, faq, then every other source section; a sentence on no other writer page wins, else the first shared one; the anchor is the target's what-to-expect first body line, else its first section with a body line. Fails only when nothing qualifies.
  - Criterion 4 (ace9d0fabc): r4 and r5 accept the planted line staying on sports-injury when two or more unselected pages hold it. brief.md criterion 4 is read with this change.
  - Capture evidence: the rewrite capture runs with `TMPDIR=/var/tmp/rewrite-copy-review-evidence`, so `os.tmpdir()` and a kept failure folder sit outside the run-check temp folder that removed run 2's evidence.
