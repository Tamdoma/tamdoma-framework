# Brief 5: review capture driver, plants, spine stage 5 (unit U5 code, wave 3)

## 1. Goal

Write the code that records and replays the review stage in all four lanes. That is a capture driver, committed plants and the stage-5 spine test. A, not you, runs the live sessions afterwards (IN3). This covers plan decisions D12 and D13 (code only) and criteria 2, 3, 4, 5 and 7. U1-U4 are on the lane HEAD.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` exports pure data and functions:

   ```ts
   import type { ReviewLane } from '../../../../skills/write-review-copy/scripts/check-review-edit';
   export type PlantKind = 'sense' | 'unsupported_claim' | 'source_context' | 'repeated_passage' | 'wrong_voice' | 'brief_miss' | 'approved_defect';
   export type PlantExpect =
     | { kind: 'gone'; text: string }          // defect string must be absent after review
     | { kind: 'present'; text: string }       // brief-miss element must be present after review
     | { kind: 'approved_unchanged'; text: string } // exact approved bytes stay and are flagged
     | { kind: 'at_most_once'; text: string };     // repeated passage occurs at most once after review
   export type ReviewPlant = { kind: PlantKind; file: string; find: string; replace: string; expect: PlantExpect };
   export type LanePlants = { lane: ReviewLane; acceptable_file: string; plants: ReviewPlant[]; extra_files: Record<string, string> };
   export const REVIEW_PLANTS: Readonly<Record<ReviewLane, LanePlants>>;
   export function applyReviewPlants(plants: LanePlants, files: Readonly<Record<string, string>>): Record<string, string>;
   ```

   - `file` is relative to the lane target (IN4).
   - `applyReviewPlants` throws when a `find` string is absent or occurs more than once. A plant that misses its anchor must fail loudly.
   - Each lane has plants for sense, unsupported claim, source-context error, repeated sibling passage, wrong voice and brief miss. Website, landing and pitch also have `approved_defect`.
   - Each lane has one `acceptable_file` that no plant touches. On satellite, that file is a body other than the planted one.
   - Plants are written against the stage-4 recordings named in D13. Every plant must be a realistic defect a careful editor fixes, with an unambiguous supported correction. Ground unsupported-claim and source-context plants in the recorded business/brief records, so the correct fix is checkable.
   - Pitch: if the stage-4 pitch inputs hold no agency `approved-copy.md`, add one through `extra_files`.
2. The packet for `--case pin-test` uses the same shape. It is a `<packet>/<lane>.json` file per lane, parsed once at the boundary into `LanePlants` (write a small schema guard or use the parser style already in these scripts; no `any`). A writes the packet later. You write one example packet only inside your tests' temp dir if a test needs it.
3. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`, modeled on `capture-website.ts` (consumer, `runSession`, stdout tee at :464-534, `releaseSessionLease`, `validateHandoff`, `writeWorkspaceState`, `meta.json`, `cleanup` and its absence check). Reuse its helpers by import where they are exported. Where they are file-local, move the ones you need into a shared module under `fixtures/client-voice-spine/scripts/` and import them from both drivers. Do not copy them.
   - **Cases:** `--case pin-test --packet <dir>`, `--case record` and `--case cleanup`. An unknown or missing case prints usage and exits 2.
   - **Consumer roots:** `.temp/client-voice/copy-review-step/<case>-<pin>`. Pins are `opus55-medium`, `opus55-high` and `sonnet55-medium`. `record` reads the pin from the live `write-review-copy/SKILL.md` frontmatter (`declaredPin`).
   - **Consumer prep:**
     - Use `createReplayConsumer` from clean HEAD.
     - Delete the replay test and the client-voice-spine fixtures from the consumer (lesson 179). Check whether `createReplayConsumer` already does this, and do it only if it does not.
     - `mergeAvailableModels` and `applySessionEnv` (drop `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`).
     - For pin-test only, rewrite the consumer's `write-review-copy/SKILL.md` `model:`/`effort:` to that pin.
   - **Per lane:**
     1. Place the stage-4 recording output and its inputs into the consumer. Satellite goes through `placeSeed`/`rewriteConsumerPaths` from `record-satellite-write-stage.ts`.
     2. Apply the plants.
     3. Run `check-review-edit.ts record` into the evidence dir as `before.json`, and keep a byte copy of the planted target as `before/`.
     4. Write workspace state at the review phase: `content-writing-review` (LBW), `copy-review`, `pitch-copy-review`, `content-review`.
     5. Write the review handoff. It carries `writer_brief_path`/`writer_brief_section` and the voice and fact inputs from the blueprint phase entry. `previous_phase_handoff_path` is the stage-4 writer handoff rewritten to consumer paths. `outputs.deliverable_dir` is the writer root and `outputs.log_path` follows D5.
     6. `validateHandoff`, release the lease, then run one parent `claude -p` session at sonnet/high that dispatches `write-review-copy` with route `<lane>` (same parent prompt style as `capture-website.ts`).
   - **Record only, after the review session:**
     - website: run a `test-verify` route `writing` session (the content-writing-verify phase).
     - landing: run a `test-verify` copy-verify session.
     - satellite: `verify-network.ts` runs locally. Record its stdout and exit code.
     - pitch: no further session.
   - **Per session it records:** `session.json`, the child transcript, the teed stdout JSON (`total_cost_usd`, `modelUsage`), wall time, `checkChildTier` at the expected pin, the review log, the reply's `APPROVED_TEXT_CONFLICT` lines, the after copy, and the mechanical results:
     - every `gone` text absent
     - every `present` text present
     - every `approved_unchanged` text byte-present and listed under `## Approved-text conflicts`
     - `acceptable_file` byte-identical
     - `check-review-edit.ts check` exit 0
   - **pin-test output:**
     - Evidence goes to `.temp/client-voice/copy-review-step/pin-test/<pin>/<lane>/`, holding the before and after copy, `log.md`, `diff.txt` (`git diff --no-index` of before and after), `result.json` and the transcripts.
     - It prints one summary table: pin, lane, tier, mechanical pass/fail per check, cost, wall time.
     - It writes `.temp/client-voice/copy-review-step/pin-test/results.json`.
     - A failed session keeps its evidence under `.temp/client-voice/copy-review-step/failures/<pin>-<lane>/` (RB3) and the run continues to the next lane and pin.
     - Exit 0 only when every session ran.
   - **record output:** `fixtures/client-voice-spine/review/<lane>/` holds `meta.json` (`capture_command`, `source_revision`, `recorded_at`, `pin`, `claude_version`, `sessions[]`), `before/` (the planted input), `before.json`, `after/` (the reviewed target), the session dirs in the existing `dispatch-*`/`session.json` replay layout, and for satellite the post-review network files that `verify-network.ts` needs. Consumer paths are tokenized as in `capture-website.ts` (`CONSUMER_TOKEN`).
   - **cleanup:** delete `.temp/client-voice/copy-review-step/` and remove the `~/.claude.json` project entries under it using the existing cleanup pattern. Then print the absence check and exit 1 if anything remains.
   - **Grant bounds:** sessions run sequentially, never in parallel, and no case loops or retries a failed session.
4. Stage 5 in `.claude/hooks/tests/client-voice-spine.test.ts` replaces `test.todo('stage 5 review: ...')` (:713-715) with one `describe` per lane asserting D13 (a)-(h):
   - **(a)** `before/` equals `applyReviewPlants(REVIEW_PLANTS[lane], stage-4 output)`
   - **(b)** `checkChildTier` (via `tierOf`) passes at `meta.json` `pin`, and `pin` equals the live SKILL.md pin
   - **(c)** real `compareLane(recordLane(before), recordLane(after))` is empty
   - **(d)** every `gone` text is absent and every `present` text present in `after/`
   - **(e)** each plant has an `## Edits` row naming its page with non-empty passage, source and reason (parse the table and do not match wording)
   - **(f)** every approved plant is byte-present in `after/`, its page is listed under `## Approved-text conflicts`, and the recorded reply has `APPROVED_TEXT_CONFLICT <page>`
   - **(g)** `acceptable_file` is byte-identical
   - **(h)** lane checks:
     - website: the stage-4 structural checker (the test at :556) is rerun on `after/`, and the recorded verify reports PASS with its tier
     - landing: the recorded copy-verify reports PASS with its tier
     - satellite: real `verify-network.ts` exits 0 on the recorded post-review network in a temp root
     - pitch: real `compareLane` pitch
   - A missing recording fails every lane's tests with a message containing `recording missing` and the path. Nothing skips. Update the file header comment for stage 5.
5. The `spine checkers` block (:989) gains three fail-first cases. Each must go red:
   - a mutated approved span (`compareLane` website gives `approved_text_changed`)
   - a changed pitch structured field (`structured_field_changed`)
   - a reinserted planted claim (the `gone` check fails)

   Put the plant-result check in `review-plants.ts` as a pure exported `plantResults(plants, after): { plant: ReviewPlant; ok: boolean }[]`. Use it in the driver, stage 5 (d), (f) and this test, so there is one implementation.
6. `bun run hooks:typecheck` passes. `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` shows all stage-5 tests red with `recording missing` and every other test green, including the new checker cases. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` with no case exits 2 with usage.

## 3. Read-first list

- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-review-step/plan.md`: D5, D7, D9, D12, D13, N5, N6, RB1-RB3, IN3, IN4
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (whole file; the main pattern)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`, `capture-stage-4-pitch.ts`, `.claude/workflow/scripts/record-satellite-write-stage.ts` (lane placement, satellite seed)
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts`, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier`, `launchSkillSession`)
- `.claude/hooks/tests/client-voice-spine.test.ts` (whole file)
- `.claude/skills/write-review-copy/` (SKILL.md, subroutines, `scripts/check-review-edit.ts`) as landed by U1
- The six blueprint phase entries as landed by U4
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `fixtures/client-voice-spine/scripts/capture-review.ts`
- `fixtures/client-voice-spine/review-plants.ts`
- the stage-5 block, the checker block and the header of `client-voice-spine.test.ts`
- any shared helper module you extract from `capture-website.ts`, plus the matching import edits in `capture-website.ts`

Shared resource: none for you, since you run no live session. Needs U1-U4.

## 5. Do-not, reasons and exceptions

- Never run `claude -p`, `--case pin-test` or `--case record`. IN3 says A runs them under the grant. Exception: none.
- Never write `fixtures/client-voice-spine/review/**` recordings by hand. They must come from a real run. Exception: none.
- Do not edit the skill, blueprints, oracle or pin test. Exception: none.
- Do not add a dry-run mode or a skip path. A missing recording is red. Exception: none.
- Do not change existing stage 1-4 assertions. Exception: an import moved by the helper extraction, with a `Test-Change` trailer.

These exclusions follow the grant, keep recordings real and keep units disjoint.

## 6. Ordered steps

1. Write `review-plants.ts` and the checker cases (red, then green on the pure functions).
2. Write stage 5 against absent recordings, so it is red with `recording missing`.
3. Write `capture-review.ts` and run the typecheck.
4. Commit with the message `test(writing): review capture driver, plants and spine stage 5 (U5)`. Add the trailer `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts stage 5 todo replaced per plan D13; checker cases added; no existing stage 1-4 expectation changed`, plus one for any other changed test-matched file. Add no co-author line.

Advisory size: 3-4 files, about 1000 lines, under 80 turns.

## 7. Commands

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Paste the spine test output (stage 5 red only with `recording missing`, everything else green), the typecheck result and the usage exit. One commit with trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
