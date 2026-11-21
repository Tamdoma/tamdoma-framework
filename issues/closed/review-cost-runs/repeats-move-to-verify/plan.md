# Plan: repeats-move-to-verify

Slot A, plan.synthesis, 2026-11-20. Worktree `/home/ivan/.akrogon/worktrees/framework/repeats-move-to-verify`, base `b68bc3273`.

## Read first

- `brief.md`, `design.md` in this folder.
- `.claude/skills/test-verify/scripts/find-repeated-passages.ts` (evidence CLI, `MIN_WORDS = 12`, `SHARED_SHARE = 0.5`, output `{"candidates":[{passage, keep:{page,unit_id}, change:[{page,unit_id,text}]}]}`, exit 0 always for evidence, exit 2 usage or unreadable input).
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` and `.claude/skills/test-verify/SKILL.md` Step 4 and the Repairs epilogue (:226-291).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` and `.claude/skills/write-review-copy/SKILL.md` Step 4 (:119-129).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` `plantRepeat` (:767-802) and `runRewrite` (:841-900); `capture-review.ts`; `capture-verify.ts` `place` (:115-121).
- `.claude/hooks/tests/website-rewrite.test.ts` (c2, r4, r5); `.claude/hooks/tests/client-voice-spine.test.ts` stage 5 (:1851) and stage 6 (:1980).
- Grounding: `docs/reference-index.md` (no entry for the client-voice-spine capture scripts; gap, nothing invented). `learnings/LESSONS.md:19` (bind a plant to a state a checker can verify from its inputs: the 8-word plant was invisible to the evidence by construction, D5), `:266` (read only assistant/user transcript lines, dedupe by tool_use id: used in the r4 and (c2) helpers), `:143` (no prose assertions on instruction text: no test reads the changed prompt text).

## Blockers and grants

- Blocked-by landed in HEAD: repeat-evidence-list (`327272b92`), reviewed-pages-stay-complete (`e06ca7df1`, `13802c72c`, `67719bec0`).
- `akrogon status repeats-move-to-verify` prints no `Missing:` lines. The design names no credential variable. No human-only blocker.
- Grant `readiness.yaml grants[0]` (operator, door t1xr, 2026-11-20): at most 2 invocations of each of `capture-review.ts --case record --lanes website`, `capture-verify.ts` for verify/website and the `capture-website.ts` rewrite case. Earlier artifacts hold no count lines: prior use 0 for all three.

Count lines (completed by implement A per launch):

| grant | operation | bound | used before | unit |
|---|---|---|---|---|
| grants[0] | capture-review.ts --case record --lanes website | 2 | 0 | invocation reaching a paid session |
| grants[0] | capture-verify.ts --case record | 2 | 0 | same |
| grants[0] | capture-website.ts --case rewrite | 2 | 0 | same |

## Decisions

- **D1 verify runs the evidence.** `content-writing-coverage.md` gains a Run step on the write-content route only: `bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml>`, the manifest resolved as the existing unit-resolution paragraph resolves it. The landing route (`write-draft-landing-copy`) has no manifest and does not run it. Its output is evidence: no candidate is a finding by itself, and exit 0 says nothing about repeats. Exit 2 is a `HALT:` outcome, as for check-writing-pages.ts.
- **D2 verify decides each candidate.** For each candidate the verify model decides defect or not, using the same not-a-defect list as the website lane (that page's own `state: known` purchase fact, the hero CTA line, the spec's internal link). The log gains a `## Cross-page repeats` section with one row per candidate: passage, keep page, change pages, choice (`defect` or `not a defect`) and reason. With no candidates, the section says so. FAIL threshold gains "FAIL for each candidate judged a defect".
- **D3 verify repair.** Repairs mapping gains a row: a candidate judged a defect gives `violations`, one entry per changed page, keyed by that change entry's `unit_id` (no path matching needed). The entry tells the writer to cut the passage or fold its fact into a sentence only that page carries, never to reword it, and names the keep page. The writer fixes it through the existing `targeted/violations` loop.
- **D4 website lane.** `lanes/website.md` edits steps 1-5 only. Step 6 and its `inputs.reviews` byte-identical line stay byte-identical (330a299bf).
  - Full run: the review reads no other page for repeats. A cross-page repeat is not its defect, because content-writing-verify decides it.
  - `--units` run: run `bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml beside the pages> --units <unit_ids>` and decide each listed candidate. Untouched pages are not read for repeats. A defect is cut from the selected page, or its fact is folded into a sentence only that page carries, never reworded. The untouched page stays as it is. The `## Edits` reason names the keep page.
  - Within-page repeats stay the review's defect under SKILL.md Step 4. SKILL.md Step 4's sibling-page repeat line does not apply on this lane, and SKILL.md is not edited.
  - The old line "a repeat whose removal would empty a section is rewritten" is dropped. Folding covers that case, and the line contradicts "never reword".
  - Each page is reviewed whole. That page's fixes go out as Edit calls in one message. A defect-free page is left untouched.
  - The step 4 exemption list stays and applies to `--units` decisions.
- **D5 plant floor.** `plantRepeat` takes candidates from every sentence of a body line, split as the evidence script splits them (`(?<=[.!?])\s+`), not only a line's first sentence. It keeps sentences of at least 12 words, counted as the script counts (`/[a-z']+/g` on lowercase; the constant cites `find-repeated-passages.ts` `MIN_WORDS`), with no quote mark (`"`, `“`) and no markdown link (the script strips both). It drops the "no capitalized word past the first" rule, keeps the digit and source-title-word rules, and skips the `hero` and `cta` sections (the hero CTA line is a lane exemption). On the current rewrite recording the old rules leave only hero and cta sentences at 12 or more words; the new rules leave four in what-to-expect, service-intro and faq. The plant stays appended to the anchor body line. Drift between this floor and the script is caught by the synthetic test T1, which runs the real CLI, so no capture-time guard is added.
- **D6 evidence reaches the `--units` review by the lane text.** The review runs the CLI itself. No handoff field or capture step passes the evidence, so r2's handoff shape and `validate-handoff` are unchanged.
- **D7 re-record order.** One attempt each, in this order: (1) `capture-review.ts --case record --lanes website`, then (2) `capture-verify.ts --case record`, because capture-verify places `review/website/after` as its input (:120). (3) `capture-website.ts --case rewrite` may run beside (1)-(2) in another evidence root. Every capture runs from a clean committed worktree after the product commits.
- **D8 recordings stated, not re-recorded.** The grant covers only the three commands above. These recordings hold a website-lane review or content-writing-verify session that read the old text. Replay has no prompt-text hash, so their checks keep replaying their recorded outputs (checked: no hash or fingerprint in `replay.ts`). Their sessions show the old text's behavior, not the new.
  - `ecommerce/{good,contradict-fact,equivalent-fact,omit-fact}/03-review` (website-lane review, purchase-fact plants).
  - `local/recording/06-s6-review` (website-lane review).
  - `website/happy/03-verify` (website-route content-writing-verify, before the D1 evidence step).
  - `landing/happy/04-copy-verify`, `landing/verify/01-copy-verify`, `review/landing/02-verify` (landing-route content-writing-verify, which D1 leaves without the evidence step).
  - `finished-site-review/recordings/review-{acceptable,unacceptable}` mention `content-writing-coverage` but did not read the subroutine text (no match for its body text).
- **D9 c2 under the supersede.** After reviewed-pages-stay-complete, a passing website review supersedes the writer records of the pages it edited (that leaf's criterion 1). So on the new chain, a real create on the final pages emits no unit, while at least one selected page changed after the post-sync snapshot. The capture already fails unless the review returns DONE (capture-website.ts:892-894), so the recorded review passed.
- **D10 r5 kept.** r5 already checks that the removing row's reason names an unselected same-type page holding the sentence, which is the evidence's keep page. Cut versus fold is the model's choice and gets no case. `keptSharedLine` (operator O3) stays. With D5 preferring a sentence on no other page, it does not trigger unless two untouched pages hold the plant.

## Open limitations

- **L1.** The clean verify/website case lists no candidates today. `find-repeated-passages.ts` on `review/website/before` and `/after` prints `{"candidates":[]}`. If the re-recorded input also lists none, criterion 1's "choice and reason for each listed candidate" holds with zero rows, so the verify choice is not exercised on any recording. Verify's repair for a true cross-page repeat is unproven by recording, as the brief states (design held disagreement: a planted verify case was rejected for price).
- **L2.** Brief and design agree, so no conflict note.

## Criteria, observations and proofs

### Criterion 1: verify runs the evidence and records each choice (verify/website)

- Boundary: the recorded content-writing-verify child session and its log.
- Before: no Bash call to find-repeated-passages.ts in `verify/website/01-verify/transcript-child.jsonl`. After: at least one whole-manifest call whose result holds `"candidates":[`, and verify still returns PASS.
- Catches: verify text that never runs the evidence, or a run that errors.
- Test: `client-voice-spine.test.ts` stage 6 `(c2)` (new). The existing `(c)` checks PASS and the tier.
- Command: `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t 'stage 6: verify'`. Size: seconds.
- Red at planning: `check red-verify-evidence: 1 .../implementation/check-red-verify-evidence-1795162902270-1097451.log`. Output: `error: Bash calls to find-repeated-passages.ts on the whole manifest / Expected: > 0 / Received: 0`.
- Model choice: the choice and reason per candidate are read by the reviewing seat in `verify/website/verify-log.md` `## Cross-page repeats` and `01-verify/transcript-child.jsonl`. No test holds an expected choice. Unproven: L1.
- Condition traced, "the case still passes": D1 makes evidence never a finding by itself. The verdict changes only through a model-judged defect (D2), and the clean case's evidence is empty today (L1). The candidate count does not feed the exit code or the verdict, so the condition cannot break mechanically.
- Rerun trigger: any change to `content-writing-coverage.md`, `test-verify/SKILL.md`, `find-repeated-passages.ts` or `review/website/after`. Model-facing inputs: the handoff, the restored workspace and the test-verify skill text. Recording: `verify/website/`. Replay consumers: stage 6 (a)-(e), (c2).

### Criterion 2: review/website reads no sibling for repeats and batches each page's fixes

- Boundary: the recorded write-review-copy child session `review/website/01-review`.
- Mechanical part: the existing plants pass on the new recording. Tests: `client-voice-spine.test.ts` stage 5 website lane (a)-(h) and the review/website meta test, all existing. The website plant is already within-page (design), so the plant files do not change.
- Command: `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t 'stage 5: review'`. Size: seconds.
- Model choice: which pages the session read and how its Edit calls are grouped into messages are read by the reviewing seat in `review/website/01-review/transcript-child.jsonl`. No count test is written (model-choice reading of "one message" and "reads no page outside").
- Condition traced, "reads no other page for repeats": the only producer of that behavior is the lane text (D4). No script feeds sibling pages into the session.
- Rerun trigger: any change to `lanes/website.md`, `write-review-copy/SKILL.md` or the stage-4 website output. Recording: `review/website/` (review and verify pair). Replay consumers: stage 5 website, stage 6 (which reads `after/`), and capture-verify's input.

### Criterion 3: the `--units` review removes the plant using the `--units` evidence (website/rewrite)

- Boundary: the recorded rewrite chain (pages, page JSON, rendered HTML, review log, review transcript) plus the real `find-repeated-passages.ts` and `batch-lane.ts` CLIs.
- Before: the plant is 8 words (`plants.json`) and below the floor, the review's evidence call is absent, and create re-emits review-edited units. After: the plant is listed by the `--units` evidence, the review ran that call, the plant is gone from the target page, JSON and HTML, the reason names the keep page, untouched pages are byte-identical, and create emits nothing.
- Tests in `website-rewrite.test.ts`:
  - T1 (new describe `plantRepeat: the planted sentence is listed by the --units evidence`): synthetic three-page manifest, real CLI.
  - r4 (extended): the review's `find-repeated-passages.ts --units` Bash result lists the plant on the target unit.
  - c2 (changed per D9).
  - r1-r3, r5, r6, c1, c3-c6 and the tier test are unchanged and must pass on the new recording.
- Command: `bun test --isolate ./.claude/hooks/tests/website-rewrite.test.ts`. Size: seconds.
- Red at planning: `check red-website-rewrite: 1 .../implementation/check-red-website-rewrite-1795162871579-1057231.log`.
  - T1: `planted "These can be hard things to talk about." listed in {"candidates":[]}`.
  - r4: `the review ran find-repeated-passages.ts --units and its evidence lists the plant on sports-injury / Expected: > 0 / Received: 0`.
  - c2: `a passing review keeps the pages it edited current / Expected - 1 / Received + 4`.
- Conditions:
  - "Using the `--units` evidence", which requires the plant to be listed (D5). Case T1 fails when plantRepeat picks a sentence below the floor. Red is shown above on the current code, which picks the 8-word first sentence.
  - The evidence must reflect the planted state. Traced: `runRewrite` plants (:877), records (:883) and launches the review (:887) with no page write in between. The review's own CLI call reads the live planted pages. The r4 case reads that call's recorded result.
  - Untouched pages are not changed: existing r6.
  - The supersede only for a passing review: the capture fails a non-DONE review (:892-894). c2 observes the effect.
- Model choice: cut versus fold, and the wording of the `after` cell, are read by the reviewing seat in the review log `## Edits` row and `06-review/transcript-child.jsonl`.
- Rerun trigger: any change to `lanes/website.md`, `write-review-copy/SKILL.md`, `plantRepeat`, `find-repeated-passages.ts`, the writer or extraction skills, or `skill-completion.ts`. Recording: `website/rewrite/` (whole chain, capture-website.ts:876-891,1209-1211). Replay consumers: all of `website-rewrite.test.ts`.

## Restart boundaries

Each capture is one paid attempt with its own evidence root. A failed capture keeps its evidence dir, and the next attempt (bound 2) restarts that capture only. The order constraint is D7. Product commits land before any capture, so a failed capture never needs a code rewind.

## Units and waves

Serial-solo: every wave holds one unit, so implement A runs the plan itself with no workers.

- **Wave 1, U1 prompt text and plant.** Owns `content-writing-coverage.md` (D1-D3), `lanes/website.md` steps 1-5 (D4) and `capture-website.ts` `plantRepeat` (D5). No shared test resource. Proof before capture: T1 green, plus `bun run hooks:typecheck`.
- **Wave 2, U2 review/website then verify/website captures.** Owns `fixtures/client-voice-spine/review/website/` and `verify/website/`. Shared resource: the operator's Claude account under grants[0]. Needs U1 committed. Runs capture-review, then capture-verify (D7).
- **Wave 3, U3 rewrite chain capture.** Owns `fixtures/client-voice-spine/website/rewrite/`. Needs U1. It shares the Claude account with U2 and may run beside it in time, but it stays its own wave for the shared account. Afterwards: `website-rewrite.test.ts` green.
- **Final.** `bun test --isolate ./.claude/hooks/tests/{client-voice-spine,website-rewrite}.test.ts`, and the configured `cheap` check through `akrogon verify`.

## Docs

- Agent docs: `content-writing-coverage.md` and `lanes/website.md` are the docs changed (U1).
- `fixtures/client-voice-spine/website/README.md`: update the rewrite case's plant description to the D5 rule if it states the old rule. Implement A checks this, one line.
- No human doc is affected.

## Implementation notes (2026-11-20, pass 2)

- D9 refined: the supersede moves a record only when the review's pre-review hash equals the writer's revision (`unit-outcomes.ts:708-709`). The capture plants after the sync, so the planted unit is re-emitted and every other review-edited unit stays current. c2 expects the changed units filtered to the plant (report: Test correction).
- D5 refined: plant candidates include step and bullet lines past their bold lead-in, as `find-repeated-passages.ts` reads them, and exclude `*`.
- 2026-11-20: For the brief's writer-manifest repeat check, run from the repo root and pass the resolved `/.spec/...` manifest as `.spec/...` to the filesystem CLI (D1, F1).
