# Brief 5: live runs, spine stages 3-4, voice replay (U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u5` (detached at the lane HEAD given in the launch prompt). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

Record one real website-lane run on the Hollow Brook fixture and replay it in `hooks:selftest`: prep, batch write, verify, the voice stop, the neutral draft, a client-approved refine, and a repair that must leave approved text alone. Plan decisions D13-D16.

## 2. Acceptance criteria

1. Driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case <happy|stop|neutral|refine|repair>`, modeled on `capture-landing.ts` (same file folder):
   - Consumer `createReplayConsumer('.temp/client-voice/website-writing-brief/<case>-<model>-<effort>')` on a clean committed tree.
   - The consumer has `client-voice-spine.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts` and `fixtures/client-voice-spine/` removed, because the capture child reads the replay test otherwise (lesson 2026-10-08).
   - The env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`.
   - `availableModels` lists claude-sonnet-5-5 and claude-opus-5-5.
   - Hook state is seeded and the session lease released before each session.
   - Cleanup removes the consumer folder and its `~/.claude.json` project trust entries, then runs the absence check, on success and on failure: `test ! -e .temp/client-voice/website-writing-brief` (once all cases are done) and `jq -r ".projects | keys[]" ~/.claude.json` lists no path under that folder.
2. Seed: the chart fixture business folder `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/website/business/` is copied into the repo at `.claude/hooks/tests/fixtures/client-voice-spine/website/business/` (FIXTURE, unchanged) and seeded into the consumer `.spec/shared/business/`. FIXTURE structure inputs for four pages (homepage, `services/sports-injury`, Summit location page, contact) go under `fixtures/client-voice-spine/website/inputs/` (IA, wireframes, meta-mapping), shaped like `.claude/hooks/tests/fixtures/composition-spine/live/` and accepted by `write-content` prep.
3. Cases, each run once on the final commit:
   - `happy`: (1) write-content route `prep` session at sonnet-5-5/high. (2) The real `bun .claude/skills/_shared/scripts/batch-lane.ts create ...` on its outputs. (3) A real slot dispatch of write-batch at sonnet-5-5/high, the way `record-composition-spine.ts` stage 0 does it. (4) content-writing-verify: test-verify route `writing` at opus-5-5/medium.
   - `stop`: prep without `brand/voice.md`. The child returns `MISSING_VOICE_SOURCE`, and no spec or manifest exists.
   - `neutral`: prep without `brand/voice.md`, with `inputs.neutral_draft_approval` set to an operator approval string. Specs have `inputs.voice.sources: []` and the approval string.
   - `refine`: design-create-mockup route `mockup-refine` at opus-5-5/medium. Inputs: the recorded happy homepage page and manifest, a FIXTURE variant HTML for it, and a FIXTURE Lens snapshot with one `content` annotation whose comment gives an exact replacement literal.
   - `repair`: the real `batch-lane.ts repair` from a FIXTURE findings file that flags one sentence inside the refine output's approved block, then a write-batch slot dispatch.
4. Recordings under `.claude/hooks/tests/fixtures/client-voice-spine/website/<case>/`: `meta.json` (capture command, source revision, date, pins, Claude Code version), session record, child transcripts, handoffs, deliverables, logs. Consumer paths are replaced. Paths derive from `--case`, never the leaf slug. Recordings are never hand-patched.
5. `client-voice-spine.test.ts` stage 3: a blocking `website` case replays the happy prep recording (scripts real, model output replayed). It asserts:
   1. `checkChildTier` passes at sonnet-5-5/high.
   2. Every spec's `inputs.voice.sources` is exactly `[<voice.md path>]`, with no `core_theme`/`tone`/`sample_phrases`/`vocabulary` and no "professional neutral".
   3. A real `batch-lane.ts create` in a temp repo on the recorded specs, manifest and assignments emits `work.items` whose `source_paths` equal the recorded ones.
   4. `check-batch-reads.ts` passes on them, and fails when one entry names a missing file.
   5. The real `pretool-read` hook through `runCliHook` allows a subagent Read of the listed voice path and refuses `business/info.md` under that window.
   The stage-3 todo stays only for voc-research-step, local-area-facts and selected-page-rewrite.
6. Stage 4: replace the website-lane todo with the happy write recording. It asserts:
   1. `checkChildTier` passes at sonnet-5-5/high for the slot worker.
   2. The worker's injected context and assistant text contain no entry from the retired list exported in `fixtures/client-voice-spine/replay.ts`. Hook messages from `validate-paragraph-rhythm` (owned by copy-gates-cleanup) are excluded by entry kind, with the reason in a comment.
   3. The worker's business-folder Reads equal `source_paths`.
   4. Every page has frontmatter `page_type`/`slug`/`route`, one section marker per spec section in order, `<!-- METADATA -->`, and a hero with H1, hook paragraph and CTA link. Every link target is a manifest route or a `tel:`/`mailto:` from the records.
   5. The real `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` passes on the pages.
   6. The recorded verify log says PASS.
   Switch the file's own `RETIRED_*` lists to the replay.ts export only if no existing expectation changes.
7. New `.claude/hooks/tests/website-writer-voice.test.ts` replays:
   - `stop`: `MISSING_VOICE_SOURCE` returned, no spec or manifest.
   - `neutral`: specs with `sources: []` and the approval string, and the log names it.
   - `refine`: the writer page has the annotation literal byte for byte between `<!-- approved: ... -->` and `<!-- /approved -->`, `final.html` has the same literal, and `_applied-annotations.json` marks it `approved: true`.
   - `repair`: the approved block is byte-identical before and after, the batch log has `## Approved-text conflicts`, and the return text ends with `APPROVED_TEXT_CONFLICT`.
   Every dispatch gets a tier check.
8. Model-judged check (D16), written into your report and not committed:
   - Known-acceptable: the happy pages read like `voice.md` (plain, warm, names the body part and goal, honest timelines, no hype), use no fact the folder lacks, and keep every criterion-6 structural output.
   - Known-unacceptable: a copy of one page with a planted invented credential ("board-certified in sports medicine since 1998") and formula phrasing (a "Finally, ..." CTA, keyword-stuffed H2s, fragments). The same rubric must reject it.
   - Unproven: quality across real clients.
9. One deliberate break per new test turns it red (for example, flip one recorded voice source in a temp copy), then revert.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D9, D13-D16, N4, N6, restart boundaries).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` and `capture-stage-4-pitch.ts` (cleanup and trust removal).
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts`, `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 and 4, landing replay :408-500).
- `.claude/workflow/scripts/record-composition-spine.ts:320-450, 608-640` (prep handoff inputs, batch-lane create, slot dispatch), `.claude/workflow/scripts/run-batch-lane-trace.ts:471-491, 609-620`.
- `.claude/workflow/scripts/lib/session-trace.ts:125-213`, `lib/satellite-replay-consumer.ts:98-174`.
- `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/prep/{extract-unit-specs,init-manifest}.md`, `.claude/skills/write-batch/SKILL.md`, `.claude/skills/write-content/libraries/writer-brief.md`, `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`.
- `.claude/hooks/tests/business-read-guard.test.ts` (how a window is opened for `runCliHook`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/website/**`, `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 and 4 website cases), new `.claude/hooks/tests/website-writer-voice.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` (helpers only, no existing expectation change). Prerequisites: U1-U4 landed (they are at the lane HEAD you start from). Shared test resource: the operator's Claude Code login and `.temp/client-voice/website-writing-brief/` under grant `readiness.yaml` grants[0].

Grant bounds (binding):
- At most 6 scratch consumers. This brief uses 5.
- Each case runs once on the final commit. A case reruns only after a code fix, with no loops and no parallel copies of a case.
- Stop line: never read or write real client folders, never deploy, push or publish, never post or sign in on review sites.

Record the grant reference, case results and any created paths in your report.

## 5. Do-not, reasons and exceptions

- Do not edit skill files, hooks or scripts outside your owned paths. A live run that shows a skill defect stops the case and returns a mismatch with the transcript path and evidence. A fixes the skill, and the affected recordings are recaptured.
- Do not hand-patch any recording. Recordings must be real output (chain rule).
- Do not exceed the grant (case count, reruns, parallel copies, real client folders, publishing).
- Do not use the operator's `.spec` or any real client business folder. Only the fixture.
- Do not open, print or write `.env` files.
- Do not change existing spine expectations for satellite, landing or pitch.
- A conflict returns a mismatch with evidence. Exception: a revised brief from A.

Reasons restated: skill fixes belong to A, recordings must be real, the grant is the only authority for live runs, and other lanes' recordings are merged contracts.

## 6. Ordered steps

1. Fixture business copy and FIXTURE inputs. Driver with cleanup. Commit (the live run needs a clean tree).
2. `happy` capture. Wait on the command's exit, never on a fixed sleep. Use `run_in_background` with a wait on exit if a run exceeds the 10-minute tool limit.
3. `stop`, `neutral` captures.
4. `refine` (consumes the happy recording), then `repair` (consumes refine).
5. Spine stage 3 and 4 cases and `website-writer-voice.test.ts`, green with `bun test --isolate`. Deliberate breaks red, then reverted.
6. D16 judgment. Absence check after cleanup.

Advisory size: about 6 code files plus recordings, up to 120 turns. Each case is its own restart boundary. A failed session inside `happy` reruns from that session only while the consumer state is intact.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/website-writer-voice.test.ts`, then `AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`. Record wall time for every capture.

## 8. Done-when, evidence and report

Commit in the worktree (no co-author line). The `client-voice-spine.test.ts` commit carries `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts replaces the stage 3 and stage 4 website todos with recorded cases; no existing expectation changed`, plus a similar line for replay.ts if touched. Return the commit IDs, wall times, the D16 judgment and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Addendum (A, lane HEAD 2bc052592)

- Start from lane HEAD `2bc052592`.
- write-batch `batch.reads` requires `source_paths` on create and review only. A repair unit carries `source_paths` when the dispatch manifest row has it (batch-lane joins it). In the `repair` case, assert the repair work item carries the happy manifest's `source_paths`.
- The approved marker is skipped by `extract-template-family.ts`, so marked pages extract the same as unmarked ones.
