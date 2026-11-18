# Design: rewrite-copy-review

## Binding decisions, verbatim

Operator approval (forks/signposts.md `## Needs`, N4 late item 2026-11-14, answer 2026-11-14T08:38:23Z "D2 yes"): selected-page rewrite stops refusing with `SIBLING_HERO_MISSING`; `sibling_heroes`, the code that builds it and the write-batch rule that reads it go; the existing copy review (`write-review-copy`, route `website`) becomes a step of `parallel.md` Selected-page rewrite before extraction, and its structure check (`check-review-edit.ts check --units`) can stop a rewrite run.

### sibling-owner (forks/sibling-owner.md) Taken

- Q1, operator 2026-11-14T08:38:23Z (forks/signposts.md `## Needs`, N4 late item 2026-11-14, answer "D2 yes"): the copy review owns it. `sibling_heroes`, `siblingHeroes`, `routeParent`, `SIBLING_HERO_MISSING` and the write-batch rule and log section go; `write-review-copy` route `website` becomes a step of Selected-page rewrite before extraction, and its structure check `check-review-edit.ts check --units` may stop a rewrite run.
- Q2 to Q5, A's picks under autopilot 2026-11-14 (round in A's terminal; merged notes slots/sibling-owner-merged.md; rebuttals slots/sibling-owner-rebuttal-{B,C,D}.md; final shape slots/sibling-owner-final-shape.md checked by B, C, D, corrections below adopted as restatements). Signposts deciding: 3a (one simpler part doing the same job), 4a (judgment stays with the reviewer, no new block), the operator's "more with less".
  - Q2: 1a (A,B,C,D). parallel.md Selected-page rewrite: writer `rewrite` dispatch, writer `sync --units`, write-review-copy route `website` with `unit_ids` = the writer dispatch set, extraction `rewrite` (rows whose `spec_path` is a selected writer page), extraction `sync --units`, finalize, save, build. No writer sync after the review; one sentence beside the existing whole-sync paragraph says the gate's writer `complete` is the status text from the pre-review sync and the writer outcome record is stale for edited pages, as after a full-run review. The review handoff carries only declared inputs (no `manifest_path`, which would make the completion hook evaluate outcomes, C). A retire-only change (empty dispatch set) skips writer rewrite, writer sync and review together, matching init-manifest's existing skip (D final check F3). Rejected 1b (review before sync: K1 shows sync marks edited units `pending`), review after extraction, a confirming second sync, refreshing writer records (B,C,D: a new part).
  - Q3: 2a (A,B,C,D). Edits only on selected pages; comparison set = selected pages plus untouched pages of the same frontmatter `page_type`, read-only, read as page text; how untouched pages are read is the reviewer's choice (Grep allowed), they are not review targets and do not run the four questions (D; C: read once, not per batch); a selected page repeating an untouched page changes, the untouched page stays (C,D); a repeat whose removal would empty a section is rewritten, not just deleted (D). Rejected 2b selected-only (drops the job the payload did), route-parent scope, edits anywhere, a built payload, a fixed page count. No refusal for untouched edits (D withdrew; C): a leaf test hashes untouched pages before and after.
  - Q4: 3a (A,B,D; C wanted a Step 4 clause too). One sentence in lanes/website.md stating it takes precedence over SKILL.md Step 4's repeat rule on this lane: not a repeat defect are the sentence stating that page's own `state: known` purchase fact, legal source text on legal pages, approved spans, and record facts that page must state; repeated discretionary or sales copy stays a defect, and a repeated CTA keeps its CTA with reworded discretionary wording, a required shared label allowed (B final check F1). SKILL.md Step 4's body is not edited (frontmatter gains `unit_ids`, D F1). Rejected 3b Step 4 edit: three more lanes' model-facing input (D). Standing dissent: C would add a generic deferral clause in Step 4.
  - Q5: 4a (A,B,C; D withdrew O5b). write-review-copy frontmatter gains a plain optional input `unit_ids` (type array) whose description names route `website`; omitted means today's whole-dir review; `check-review-edit.ts` already refuses `--units` off the website lane (`:226-228`), so no second guard (D F2). `previous_phase_handoff_path` on the walk is the lowest-batch write-batch handoff of this rewrite round, matching both recorded website reviews (C,D). Blueprint text naming the finalize handoff stays (out of scope, D). Rejected 4b prep handoff (misses #617's full-prep-then-hand-picked path), the manifest `rewrite` mark, one batch's `work.items`, a finalize step on the walk.
  - Binding pitfall removals carried into the leaf: the parallel.md sentence on sync order; empty-set skip; untouched-page hash test; rewrite-not-delete; CTA kept.

### sibling-owner correction 2026-11-14 (A, autopilot, from the recording fork's notes and final check)

Replaces Q4's sentence. Reason: "record facts that page must state" was vague and changed recorded behavior (review/website log.md:27, :19), within-page repeats must stay defects (review-plants.ts:119; ecommerce good log.md:17), approved and legal text are never removed (SKILL.md:124, writer-brief.md:44), and a rule on business-record facts would contradict the kept local review (local/recording/review/log.md:36). Checked by B, C and D (slots/recording-final-check-{B,C,D}.md).

Q4 now: one sentence in lanes/website.md, taking precedence over SKILL.md Step 4's repeat rule: across pages, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line (writer-brief.md:40; its wording may change) and the spec's internal link. Within one page each is still a repeat defect: keep one. Approved spans and a legal page's legal source text are never removed as repeats. Everything else stays under SKILL.md Step 4 as today.

### sibling-owner correction 2 2026-11-14 (A, autopilot, leaf review B F1)

Replaces the first correction's within-page clause. Reason: the kept ecommerce good review keeps the hero and final "Add to Cart" label and the sale quantity in hero, description, specs and CTA on one page (ecommerce/good/review/after/product-pages/pantry-pack.md:16,18,27,36,46,48; log.md:17,33), so "within one page each is still a repeat defect: keep one" would be a new within-page rule that contradicts a kept recording. The exemption is cross-page only; within a page SKILL.md Step 4 applies as today, unchanged.

Q4 now: one sentence in lanes/website.md, taking precedence over SKILL.md Step 4's repeat rule: across pages, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line (writer-brief.md:40; its wording may change) and the spec's internal link. Approved spans and a legal page's legal source text are never removed as repeats. Repeats within one page, and every other repeat, stay under SKILL.md Step 4 as today.

### sibling-owner correction 3

The website lane also gains one sentence: an `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays. Recorded reviews already write rows this way (local/recording/review/log.md:19, :24; review/website/log.md:26, :27); the sentence makes the plant's log row checkable. Within the lane edit already approved (Q3 to Q5); no new block.

Correction 2 binds: Q4's lane sentence is the one stated under correction 2. Where Q4, the first correction and correction 2 differ, correction 2 wins.

### selection-scope (forks/selection-scope.md)

Folded into sibling-owner Q3 to Q5.

### recording (forks/recording.md) Taken

A's picks under autopilot (operator switch-on 2026-11-13, CHART.md Autopilot), 2026-11-14.

- Q1: re-record the whole rewrite case once with `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite`. `runRewrite` gains the review between the writer sync and the extraction rewrite, its handoff built by the existing `reviewHandoff` with `unit_ids` = writer dispatch set and `previous_phase_handoff_path` = lowest-batch write-batch handoff of the round. After the writer sync the driver writes a third committed hashes file (post-sync, before the plant) beside hashes-before/after.json, then copies one discretionary paragraph with no business-record value from untouched pelvic-floor into selected sports-injury, recorded in plants.json. Replay asserts the plant is gone from the sports-injury page, its page JSON and its rendered HTML, and pelvic-floor matches the post-sync hash. Run limit: at most 1 capture invocation, counting every invocation that reaches a paid session, whatever its outcome; a failure ends the attempt as an operator blocker. Free preflight first (batch-lane-rewrite, output-dir-identity, check-review-edit-selection tests; validate-handoff VALID on the built review handoff; check-review-edit record/check --units exit 0; no `sibling_heroes` in driver or skills); driver and test commit before the recording commit. The leaf greps the re-recorded review child transcript for the `unit_ids` description and states the result for landing, pitch and satellite. Reason: every recorded handoff and worker log carries the removed key and the walk gains a session; hand-editing is forbidden by standing design; the plant is the only way the replay proves cross-page comparison against an untouched page. Rejected: hand-edit (D, opening map), compare minus the key (C). Dissent: C wanted a cap of 2 (the leaf edits the driver, so failures cannot be classed); A keeps 1 because N1 is tight and a stop costs only a new grant request.
- Q2: re-record review/website only, run limit 1, `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website`. Kept: local S6 review and the four ecommerce reviews. Reason: the corrected precedence sentence only removes cases from the repeat-defect set, and the selection and untouched-page text acts only when `unit_ids` is set, which whole-dir reviews never carry; the free check above found no kept row the sentence now forbids. review/website is re-recorded because its plant (review-plants.ts:114-120) asserts the repeat rule itself. Spend ceiling about USD 5.1 with Q1, inside N1. Rejected: all six (B, about USD 15.7, over N1), equivalent-fact too (C, withdrawn in rebuttal), none (A's first lean). Dissent: B holds that log rows cannot certify an unchanged model stage.
- Q3: the recorded `create` step stays right after the writer sync and prints nothing. After the review, a live `create` on the final pages emits exactly the selected units whose bytes differ from the post-sync hashes file, and no untouched unit, comparing `work.items` ids. Reason: keeps the recorded proof that a rewrite alone leaves nothing for create, and the expected set comes from a snapshot independent of the outcome store (D). Rejected: step moved after review with a hash-derived set (C, withdrawn).

Where the recording Taken says "pelvic-floor matches the post-sync hash" and "one discretionary paragraph", the leaf architecture below states the literal file name and plant rule (leaf review C F3, D F1 to F3).

Signposts (forks/signposts.md, A's picks for the session): 3a a test encoding a removed part changes with the fix; 4a judgment stays with the reviewer, no new block; 5a recorded real replies, paid calls inside N1 with a run limit. Operator, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."

Excluded here: the client-voice-writing F5 hub-row staleness (a hub page summarizing its children), which `sibling_heroes` never served (CHART.md Off route); blueprint text naming the finalize handoff (sibling-owner Q5).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (resolves to /home/ivan/.akrogon/releases/c4e0ef383bbcb1b4e2b8dfa4cd9da547fb5de188/skills/chart-issues/assets/standing-design.md on 2026-11-14).

How it applies here:

- Tests as proof of a done-criterion. batch-lane-rewrite tests 4 and 5a to 5d, website-rewrite c4, the output-dir-identity rewrite test and client-voice-spine rewrite links 1 and 2 encode the removed part. Each is deleted or changed with its reason (signpost 3a). The `SIBLING_HERO_MISSING` refusal test (5b) becomes criterion 1's red-first reproduction: it fails on HEAD and passes after.
- Recorded output. The writer, review, extraction and verify sessions replay recordings. Two get re-recorded because a model-facing input changed and the criteria read them: the rewrite case (handoff shape, a new session, the plant) and review/website (the lane's repeat sentence is both the changed input and the asserted plant). No recording is hand-patched. Kept recordings and why:
  - The other website reviews stay. The new lane sentence only removes cross-page cases from the repeat-defect set and leaves within-page repeats under Step 4 as today. The selection and untouched-page text acts only when `unit_ids` is set, which whole-dir reviews never carry. The charting free check read every repeat row and found none the sentence now forbids (forks/recording.md Findings).
  - Write-batch recordings that carry the removed write-batch paragraph in their transcripts stay: `ecommerce/*/02-write-1`, `local/recording/05-s5-write-1`, `website/happy/02-write-1`, `website/repair/01-repair-1`, `ecommerce/missing-fact/01-prep`. That paragraph applied only to a unit carrying `sibling_heroes`, and none of their handoffs carries the key (A grep 2026-11-14: matches only in `transcript-child.jsonl`).
  - Landing, pitch and satellite review recordings stay because `unit_ids` is optional and only the website lane reads it. The leaf greps the re-recorded review child transcript for the `unit_ids` description and reports whether frontmatter descriptions reach the reviewer.
- Fresh calls only under the grant in readiness.yaml, at most one invocation per capture. A failure stops the attempt as an operator blocker. Nothing falls back silently. Because one run is all the grant gives, the new driver steps get a free preflight first (below).
- Live-run order. The two captures run one after another because the client-voice-spine capture scripts need a clean, committed worktree ("the consumer archives HEAD", capture-website.ts header) and both write under the same fixture tree.
- Machinery. Extending `runRewrite` with a review step, a plant and a snapshot file changes an existing recorder's case. It does not build a runner, pool or dispatcher. The review handoff uses the existing `reviewHandoff`.
- Writer and checker share one rule. The repeat precedence lives once, in lanes/website.md. SKILL.md Step 4's body is not edited, and no script checks the rule (reviewer judgment, signpost 4a).

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/scripts/batch-size-fit.ts`: export the existing `batchItems`. Delete `SiblingHero`, `routeParent`, `siblingHeroes`, `rewriteBatchItems`, the `parseSections` require, and the `resolveInRepo` import and `readFileSync` name if no other code in the file uses them (C: none today). `fileExists` stays (exported).
- `.claude/skills/_shared/scripts/batch-lane.ts`: import `batchItems` in place of `rewriteBatchItems`. `rewriteItemsFor` returns `(b) => batchItems(b, manifest, outdirRel, selected)` after `selectUnits`, whose refusals are unchanged.
- `.claude/skills/write-batch/SKILL.md`: delete the paragraph starting "A unit that carries `sibling_heroes` is a rewrite", including its `## Rewritten units` log section. Turn 1's mode rule already sends a rewrite item down create mode.
- `.claude/workflow/orchestrator/parallel.md` Selected-page rewrite, step 2, after the writer sync:
  - Skip when the dispatch set is empty. An empty set skips writer rewrite, writer sync and review together.
  - Draft the review per handoff-drafting.md. Write an overlay file holding:
    - `inputs.unit_ids`: the writer dispatch set;
    - `inputs.previous_phase_handoff_path`: the lowest-batch write-batch handoff of this round;
    - `inputs.business_data_path`: `/.spec/shared/business/`;
    - `outputs.deliverable_dir`: the writer pages dir from that write-batch handoff.
  - Then run `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-review-copy --mode blueprint --phase content-writing-review --overlay <that file>`. The resolver reads `--overlay` as a JSON file path. The blueprint phase supplies `writer_brief_path`, the resolver fills `outputs.log_path`, and the remaining missing fields (`phase_handoff_path`) are supplied per invoke-contract Step 5 as for any phase dispatch. Add no `manifest_path`. K12 observed the overlay keys passing into the draft.
  - Dispatch the review, then go to step 3.
  - Add one sentence beside the whole-sync paragraph: after the review, writer `complete` is the status text from the pre-review sync, and the writer outcome record is stale for edited pages, as after a full-run review. The extraction step keeps "every selected unit must be `complete` in both manifests".
- `.claude/skills/write-review-copy/SKILL.md` frontmatter `inputs.optional`: add `unit_ids`, type array, with a description naming route `website`. Omitted means today's whole-dir review. The Step 4 body is not edited.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`:
  - Process 1 reads the selection from the `unit_ids` input.
  - Add the comparison set: selected pages plus untouched pages of the same frontmatter `page_type`, read-only page text, read as the reviewer chooses (Grep allowed). Untouched pages are not review targets. A selected page changes when it repeats an untouched page. A repeat whose removal would empty a section is rewritten, not deleted.
  - Add correction 2's sentence.
  - Add one sentence: an `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays (recorded rows already do this, e.g. local/recording/review/log.md:19, :24).
  - Both lane edits and the frontmatter input must pass the satellite tests that scan this skill's files for retired wording: `write-satellite-content/test/reader-focused-copy.test.ts` scans every file under `write-review-copy/subroutines/lanes/`, and `direction-instructions.test.ts` walks all of `write-review-copy`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` principle 14: replace "(`rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`)" with a pointer to `parallel.md` Selected-page rewrite, so the step list exists only there.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` `runRewrite`, after the writer `sync --units` and the recorded `create` step (which must still print nothing), in this order:
  1. Take snapshot key `post-sync`, so `writeRecording` writes `hashes-post-sync.json`.
  2. Plant rule. Only body lines count: skip blank lines, marker lines, and lines starting with `#`, `**`, `-` or `|`. In pelvic-floor's `what-to-expect` section, then `service-intro`, then `faq`, take the first sentence of a body line that meets all of these:
     - it holds no digit;
     - it holds no capitalized word other than its first word, so no record proper noun;
     - it holds no word of pelvic-floor's spec title;
     - it does not already occur in sports-injury.
  3. Append that sentence to the first body line (same definition) of sports-injury's `what-to-expect` section. Round-1 extraction carries that section's step bodies into page JSON `what-to-expect.items[].body`.
  4. Write `plants.json` (`{unit, source_unit, section, sentence}`) and copy it to the case root through an addition to `writeRecording`. When no sentence qualifies, the driver fails before the review session.
  5. Run `runBun(consumer, 'check-review-edit record', [CHECK_REVIEW_EDIT, 'record', 'website', copyRoot, beforeRecord, '--units', 'sports-injury,summit'])`, as the ecommerce stage does. `copyRoot` is the writer pages dir, and `beforeRecord` is a new `REWRITE_BEFORE_RECORD_REL` under the consumer's recorded workspace artifacts. `runBun` fails the capture on a non-zero exit, so a recorded step means exit 0.
  6. Build the review handoff with `reviewHandoff` over a lane config equal to `LANE_CONFIG.website` except:
     - `writerHandoffRel` is this round's `website-writing-r2-b1.json`;
     - `extraInputs` is `{ business_data_path, unit_ids: ['sports-injury', 'summit'] }`.
     - `reviewHandoff` passes the non-path `unit_ids` through unchanged (D, capture-review.ts:304-309).
  7. Run the review session. Fail the capture unless its return and log are `DONE`.
  8. Run `runBun(consumer, 'check-review-edit check', [CHECK_REVIEW_EDIT, 'check', 'website', copyRoot, beforeRecord, '--units', 'sports-injury,summit'])`. Its presence in `scripts.json` records exit 0.
  9. Take snapshot key `post-review`, then run the extraction rewrite and continue as today.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` `writeMeta`: write the actual invocation (with `--lanes` when given) as `capture_command`. Today it always writes the command without `--lanes` (`:542`), which would point a re-record outside the grant.
- Free preflight before the first paid run, no session started:
  1. Run the plant and snapshot functions on a copy of the committed `website/rewrite/artifacts` pages. They produce a `plants.json` entry and a hashes file.
  2. Run the affected hooks tests.
  3. `validate-handoff.ts write-review-copy` prints VALID on a review handoff built the driver's way.
  4. `check-review-edit` record and check `--units` exit 0 on those pages.
  5. Grep finds no `sibling_heroes` in the driver or skills.
- Tests reading these: `batch-lane-rewrite.test.ts`, `website-rewrite.test.ts`, `output-dir-identity.test.ts`, `client-voice-spine.test.ts` and `check-review-edit-selection.test.ts`.
  - In website-rewrite, the "a real create emits nothing" assertion becomes criterion 5, comparing against `hashes-post-sync.json`.
  - The child-pin test (`:134`, `:143`), which expects every recorded session's child pin to be one pin, becomes per-session: write-review-copy's child is claude-opus-5-5 medium.
  - The README under `fixtures/client-voice-spine/website/` names `hashes-post-sync.json`, `plants.json` and the review session.

Consumers of changed state:

- Writer outcome records go stale for pages the review edits. `unit-outcomes.ts` `unitStatus` and `revisionsMatch` would mark them `pending` on a writer sync, and no writer sync runs after the review (K1). `finalize/completion-check` reads `status:` text only and halts on `pending` or `in_progress` (completion-check.md:44). Writer rows keep `complete` text with no sync (K1), so stale writer records block nothing. The capture does not run finalize, so this rests on that read and K1 (sibling-owner Proofs, K4 restated). A later writer `create` re-emits edited pages. That is criterion 5's expected set (K9), and parallel.md already rules out plain `create` after finalize.
- Phase admission: dispatching write-review-copy at `content-writing-review` on a finished site goes through `validate-phase-sequence.ts` `validateResolvedTarget`. It allows the earlier phase ("Returning to phase 10", K10). Posttool refuses a stale-phase completion with INFO and no advance (`posttool-core.ts` `emitCheckedProgression`, K11). The capture writes the requested phase before each session (capture-shared.ts), so the recording does not observe these two. K10 and K11 do.
- `check-review-edit.ts` `resolveSelection` and `--units` already exist and refuse `--units` off the website lane. They are reused unchanged (B's charting run: 3 pass). They guard selected-page structure only, so untouched-page integrity is criterion 4's hash comparison.
- `emitHandoffs` fit backstop (`fitSlot`/`checkFit`): with sibling text gone, rewrite items equal create items, so create's sizing applies.
