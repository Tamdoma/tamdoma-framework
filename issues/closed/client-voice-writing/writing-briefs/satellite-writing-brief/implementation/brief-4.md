# Brief 4 (U4): spine stage 4 satellite case, recorded from one real run

## 1. Goal

Stage 4 (write) of the client-voice spine gets a satellite case. The case replays one real `write-satellite-batch` run at `claude-sonnet-5-5`/`high` on an invented Summit network and blocks in `bun run hooks:selftest`. Plan decisions: D10, D11 (data only), D13b. Brief done-criteria 1, 4, 5. Wave 1 (writer brief without bans, audit check removed, lists deleted) has already landed at this worktree's HEAD.

## 2. Acceptance criteria

1. Seed: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/` holds an invented network. Every JSON carries `"_fixture": "FIXTURE ..."` where its schema allows it. Otherwise the folder README states FIXTURE. Contents:
   - one `info_or_blog` site "Summit Movement Notes" in Summit NJ
   - persona `editorial_identity` copied verbatim from `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/satellite/editorial-identity.json` (ed-07)
   - `supplied_facts` with an author name and background
   - client Hollow Brook Physical Therapy
   - sitemap of 4 pages: `home` (with the body `client_link`), `about`, `blog_post`, `contact`, plus two dilutors on non-contact pages
   - pools that pass the pool-smell gate
   - `providers.json` such that `provider_context` is null
   - the website chart fixture (`.../fixtures/website/`) copied as `seed/business/` and placed in the consumer's `.spec/shared/business/`

   Build it on the seed shape in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts:40-290` (`makeRepo`, `writeConfig`, `writeLedger`, `writeSite`, `writePools`, `batch-slot-pool.json`). The config is valid against the 0.6.0 config schema.
2. Recorder `.claude/workflow/scripts/record-satellite-write-stage.ts`, run as `bun .claude/workflow/scripts/record-satellite-write-stage.ts`:
   1. Builds the consumer with `createReplayConsumer(<worktree>/.temp/client-voice/satellite-writing-brief/write-sonnet-high)` from `lib/satellite-replay-consumer.ts`. A dirty tree throws. Writes `availableModels: ["claude-sonnet-5-5"]` into the consumer's `.claude/settings.json`. Removes `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL` from the child env before any session (see `applyConsumerEnv` in `run-satellite-live-replay.ts:236`).
   2. Copies the seed in and seeds the workspace state, session sentinel and handoff paths the batch dispatch hooks need. Lesson 2026-10-07 covers this: read `learnings/history/` for the recorded-consumer seed entry. Copy what `run-satellite-live-replay.ts` and `record-composition-spine.ts` do to reach phase `content-writing`.
   3. Runs the real `prepare-briefs.ts`, which emits `content-handoffs/round-1/*.json` through batch-lane. Writes one `chrome.json` per site exactly as prep.md's chrome step requires, from persona `editorial_identity` plus sitemap titles. This is deterministic recorder code, not a model step: chrome is not a stage-4 output.
   4. Launches each batch handoff through the sonnet group slot `meta-batch-slot-6` using exported `runBatchChunk` (`run-satellite-live-replay.ts:630`), or `launchSkillSession` with `releaseLease` after each session. Prompt: `skillPrompt(slot, handoffRel)`. Model and effort come from the slot's frontmatter. One session per consumer, no parallel copies, no Agent-tool subagents.
   5. Runs the real `finalize-network.ts <network_id>`, then `verify-network.ts` content-verify the way the live replay does. Verify must accept.
   6. Runs `checkChildTier(dispatch, transcript, {model:'claude-sonnet-5-5', effort:'high'})` for every dispatch. Any failure exits 1.
   7. Writes the recording last into `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`:
      - `meta.json`: `capture_command`, `claude_version`, `source_revision`, `recorded_at_utc`, `launch {consumer, slot, model, effort}`, `child {model, effort}`, `tier_checks`, `grant: "2026-10-07 operator grant, client-voice-writing"`
      - prepared briefs
      - batch handoffs
      - `session.json`
      - child transcript(s)
      - hook captures for the dispatch
      - written bodies and evidence drafts
      - assembled pages
      - the verify result
      Follow `.claude/hooks/tests/fixtures/composition-spine/recordings/write-content/` and its README. Rewrite absolute consumer paths in recorded files to a placeholder only where needed for replay, and say which in the README.
   8. Always cleans up: deletes `.temp/client-voice/satellite-writing-brief/` and removes the `~/.claude.json` `projects` keys under it. The exception is a failed run, where the recorder exits 1 and leaves the folder for diagnosis. It prints the absence check: `test ! -e .temp/client-voice/satellite-writing-brief` and `jq -r '.projects | keys[]' ~/.claude.json | grep -c '.temp/client-voice/satellite-writing-brief'` prints 0. Clean up a failed run's folder yourself after diagnosis.
3. Spine `.claude/hooks/tests/client-voice-spine.test.ts` (new; no sibling has created it):
   - It has one `describe` per stage 1-6 from the design's stage table. Each stage case without a merged owner is a `test.todo('<stage>: blocked until <owner leaves> merge')`. Stage 4 has one case per lane (website, landing, pitch, satellite), and only satellite is real.
   - The satellite case:
     - (a) Copies the seed to a temp repo and runs the real `prepare-briefs.ts`. Asserts the briefs parse-equal the recorded briefs, after the same path placeholder rewrite.
     - (b) Asserts no brief has a `banned_tokens` key and every brief's `editorial_identity` deep-equals ed-07.
     - (c) Asserts the recorded child transcript and the recorded handoffs contain no `banned_tokens`, `banned_word_prompt_fragment`, `BANNED_WORD_REROLL` or `WEAVER_REROLL` text. Build the literals by concatenation so the test cannot match itself.
     - (d) Parses the recorded child transcript and requires `checkChildTier` to pass for `claude-sonnet-5-5`/`high`.
     - (e) In a temp repo, places the recorded bodies and evidence, runs the real `assemble-page.ts`, `finalize-network.ts` and `verify-network.ts`, and requires an accepted verify with the home page's client link, dilutor links and allowlist intact.
   - A missing recording file fails the case and is never skipped (lesson 2026-09-29).
4. Deliberate breaks, each shown red then reverted:
   - re-add `banned_tokens` to one recorded brief, which turns (a) or (b) red
   - change `meta-batch-slot-6`'s recorded child model in a copy of the transcript, which turns (d) red
5. `bun run hooks:selftest` passes with the satellite case green and the other stage cases reported as todo.
6. The recording runs once, on the committed code. Rerun only after a code fix, recording each rerun and its fix in the report.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/satellite-writing-brief/{brief.md,design.md,plan.md}` (D10, D11, notes N2, N4, grant section)
- `.claude/workflow/scripts/lib/session-trace.ts:120-230`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts:190-300,500-760,1140-1300`
- `.claude/workflow/scripts/record-composition-spine.ts` and `.claude/hooks/tests/fixtures/composition-spine/recordings/`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, `subroutines/phases/prep.md`
- `learnings/LESSONS.md` lines dated 2026-10-07 and 2026-09-29, and their history files
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

```ts
// lib/session-trace.ts
launchSkillSession(launch: SkillLaunch): Promise<SessionRecord>
checkChildTier(record: SkillDispatchRecord, transcript: {path: string; entries: TranscriptEntry[]}, expected: {model: string; effort: string}): TierCheck

// run-satellite-live-replay.ts
export async function runBatchChunk(consumer, paths, phaseName, jobs: BatchChunkJob[], seams?): Promise<SessionRecord[]>
export function consumerPaths(consumerRoot: string, networkId: string): ConsumerPaths
```

You may export an existing private helper from `run-satellite-live-replay.ts` (for example `releaseLease`, `skillPrompt`, `readPinnedTier`, `applyConsumerEnv`) instead of copying it. Do not change its behavior.

Owned paths:
- `.claude/workflow/scripts/record-satellite-write-stage.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/**`
- `.claude/hooks/tests/client-voice-spine.test.ts`
- export-only edits to `.claude/workflow/scripts/run-satellite-live-replay.ts`

Lands first: U1, U2, U3 (already at HEAD). Shared test resource: the operator's Claude Code login under grant 2026-10-07, which allows at most 6 scratch consumers under `.temp/client-voice/satellite-writing-brief/`. This unit uses 1.

## 5. Do-not

- Do not run the recorder on uncommitted code. Commit seed, recorder and spine first. The recording must come from committed code (grant: once on the final commit). After the recording, commit it in a second commit.
- No loops, no parallel copies and no Agent-tool subagents for the run. Rerun only after a code fix. These are grant bounds.
- Never read or write real client folders (anything outside this worktree and the chart fixtures). Never deploy, push or publish. Never open `.env` files. This is the grant stop line.
- Do not change writer docs, prep, assemble or verify behavior. U1 owns them, and a needed change is a mismatch to return with evidence. The exception is a revised brief from A.
- Do not touch `.claude/hooks/checksums.json`. A updates it (plan N1).
- Do not write anything under `/home/ivan/Work/infra/tamdoma/framework/issues/open/`.

The reasons above stay attached: grant bounds and stop line, U1 ownership, the lane-owned checksums, and the issue folder kept off the branch.

## 6. Steps

1. Seed (AC1). Spine test with (a)(b)(e) runnable against a hand-made temp copy, and (c)(d) requiring the recording (AC3).
2. Recorder (AC2). Typecheck with `bun run hooks:typecheck`.
3. Commit. Run the recorder once in the background and wait on its exit status. Record wall time.
4. Commit the recording. Run the spine and the deliberate breaks (AC4). Run `bun run hooks:selftest` (AC5).
5. Confirm the cleanup absence check.
6. Commits carry no co-author line. A commit that changes an existing test file needs a `Test-Change:` trailer (likely none here).

Advisory size: about 6 new files plus the recording, under 80 turns.

## 7. Commands

Run `bun install --frozen-lockfile` once first. Changed-test command:

```
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Report

Return both commit IDs, the recorder's session ids, created paths, wall time and cleanup check output, plus these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
