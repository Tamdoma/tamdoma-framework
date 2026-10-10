# Brief 4: client-voice spine, stage 4 pitch (U4)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/pitch-writing-brief-u4
Base for changed tests: AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2

## 1. Goal

Create the client-voice writing spine test with its stage 4 pitch case as a blocking replay, plus the capture driver and committed inputs that record it. Plan decisions D7-D10.

You write code only. You do NOT run the capture: A runs it in the leaf worktree after your commit lands, because live `claude -p` runs are bound to the operator grant there. HEAD already contains U1 and U2: `write-draft-pitch-copy` now requires `business_data_path` and records `proper_noun_allowlist` `{name, owner: agency|prospect, source}` in its JSON artifact.

## 2. Acceptance criteria

1. `.claude/hooks/tests/client-voice-spine.test.ts` exists. It holds a registry of the six spine stages and their owner leaves:
   - stage 1, research write gate: business-output-authority
   - stage 2, research: voc-research-step, local-area-facts
   - stage 3, prep: website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite
   - stage 4, write: website-writing-brief, landing-writing-brief, pitch-writing-brief, satellite-writing-brief
   - stage 5, review: copy-review-step
   - stage 6, verify: copy-gates-cleanup

   Every (stage, owner) pair without a case in this file is reported with `test.todo('stage <n> <name> (<owner>): blocked, owner not merged')`. None is ever a passing test. This file has no stand-ins.
2. Stage 4 pitch replays the committed recordings at `.claude/hooks/tests/fixtures/client-voice-spine/recordings/stage-4-pitch/accept/` and `.../missing-prospect-noun/`. A missing recording directory or file FAILS the test. It never skips.
3. `accept` case assertions, all on recorded files:
   - a. `session.json` has exactly one dispatch, with skill `write-draft-pitch-copy`.
   - b. `checkChildTier(dispatch, {path: <the recorded transcript-child.jsonl>, entries}, {model: 'claude-sonnet-5-5', effort: 'high'})` passes. `checkChildTier` compares the transcript path with `record.child_transcript_path`, so pass a dispatch whose `child_transcript_path` is replaced by the recorded file's absolute path.
   - c. The full text of `transcript-child.jsonl` contains no retired name. Use `retiredNameHits(text): string[]` defined in the test file with this list:
     - the library filename built from parts (`['joanna', 'wiebe', 'methodology'].join('-')`), so a repo grep for the literal does not match this test (see the comment rule below)
     - `SPO`, `Trojan Horse`, `Russian Doll`, `Citation Nugget`, `Entity Anchoring`, `Bursty`, `Token Proximity`, `Simulated Specificity`, `Double Duty`, `45 words`, `21+ words`, `vectorized`, `12 principles`, `Rule of One`, `Seven Sweeps`, `PAS`
     - Short all-caps names (`SPO`, `PAS`) match case-sensitively with word boundaries. The others match case-insensitively.
     - Add a one-line comment saying the filename is joined from parts so cleanup greps stay clean.
   - d. `handoff.json` `inputs.business_data_path` normalizes to `.spec/shared/business/`, and `inputs` has no `brand_voice` key.
   - e. `output/pitch-copy.json` parses. It has a `markdownFields` array and at least one other non-empty field holding the copy. `proper_noun_allowlist` is a non-empty array.
   - f. `ownershipErrors(allowlist, agencyFiles, manifest): string[]` returns `[]`, and at least one entry has owner `agency`. Rules:
     - every owner is `agency` or `prospect`
     - an `agency` entry's `source`, after stripping a leading `/` and any `#`/`:` anchor suffix, starts with `.spec/shared/business/` and names a file present in the recorded `inputs/business/` snapshot
     - a `prospect` entry's `source` contains the `id` or `path` of some manifest entry
4. `missing-prospect-noun` case: no `output/pitch-copy.json` exists, and `MISSING_PITCH_SOURCE_EVIDENCE` appears in `log.md` if it exists, or else in the assistant text of `transcript-child.jsonl`.
5. Fail-first, committed as tests:
   - `retiredNameHits` on a synthetic string containing `Seven Sweeps` returns a hit.
   - `ownershipErrors` with a `prospect` entry whose source is `.spec/shared/business/business/info.md` (and no matching manifest entry) returns an error.
   - Also show once, uncommitted, that removing `Seven Sweeps` from the list turns the synthetic test red.
6. Committed inputs under `.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/`:
   - `README.md`: all content is FIXTURE, invented for framework tests, and never published.
   - `pitch-outline.json`: valid against `.claude/workspaces/pitch/schemas/pitch-outline.schema.json`, with `pitch_id: "northgate-hollow-brook"`, `client_slug: "hollow-brook"`, `genre: "audit"`, and four sections:
     - (1) hook: referred patients Google Hollow Brook and two other clinics, then call whoever looks most real (about 70% of new patients come from surgeon referrals)
     - (2) front desk hears "do I get the same therapist?" on almost every new-patient call
     - (3) who we are: Ellis Grant founded Northgate Studio in 2017, about 60 local service-business sites, mostly healthcare and trades
     - (4) close: a rebuild inside the $12k-18k range discussed

     Each section has `headline`, `clip_kind` (for example `hook-intro`, `talking-points-reveal`, `cta-outro`) and a draft `narration_script`.
   - `pitch-outline-missing-noun.json`: the same, but section 3 is replaced by one built around "Dr. Marcus Feld", named as Hollow Brook's main referring surgeon. That name is in no fixture.
   - `source-manifest.json`: `{ "pitch_id": "northgate-hollow-brook", "prospect": "Hollow Brook Physical Therapy", "entries": [ {"id", "path", "owner": "prospect", "kind"} ... ] }`. It has one entry for `.spec/workspaces/pitch/hollow-brook/prospect/notes.md` (kind `discovery-notes`) and one per file of the prospect's own records under `.spec/workspaces/pitch/hollow-brook/prospect/business/**` (kind `prospect-record`). List the files from `issues/chart/client-voice-writing/fixtures/website/business/`.
7. Capture driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts`, usage `bun <path> --case accept|missing-prospect-noun|all`. Per case:
   - Evidence dir is `<repo>/.temp/client-voice/pitch-writing-brief/<case>-sonnet55-high`. `consumer = await createReplayConsumer(evidenceDir)` from `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`. It refuses a dirty tree, archives HEAD into `<evidenceDir>/consumer`, runs bun install and accepts trust.
   - Seed the consumer:
     - `issues/chart/client-voice-writing/fixtures/pitch/business/` goes to `.spec/shared/business/` (the agency).
     - `fixtures/pitch/prospect/notes.md` goes to `.spec/workspaces/pitch/hollow-brook/prospect/notes.md`.
     - `fixtures/website/business/` goes to `.spec/workspaces/pitch/hollow-brook/prospect/business/`.
     - The committed outline (accept or missing-noun) and manifest go under `.temp/client-voice-spine/inputs/`.
   - Handoff: `$schema: 'handoff-v1'`, `id`, `skill: 'write-draft-pitch-copy'`, `mode: 'direct'`, an `objective` (write the pitch copy JSON for the outline), and `inputs`: `pitch_outline_path`, `source_manifest_path`, `business_data_path: '.spec/shared/business/'`, `output_path: '.temp/client-voice-spine/out/pitch-copy.json'`.
     - Also `verified_inputs` (all four), `outputs.log_path` (`.temp/client-voice-spine/logs/pitch-copy.md`) and `user_confirmation: {proceed: true}`.
     - Add `route` only if the validator requires it.
   - Validate the handoff inside the consumer before launch: run `bun .claude/hooks/validation/validate-handoff-schema.ts`, or import `validateHandoffSchema` with cwd/env pointed at the consumer, whichever the code supports. Inspect the file. Abort on errors.
   - Env: for the duration of the session, delete from `process.env` `ANTHROPIC_API_KEY`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_CODE_SUBAGENT_MODEL` and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, then restore them, as `fixtures/csp-spine/scripts/capture.ts` `runSession` does.
   - Launch with `launchSkillSession({consumer: consumer.root, prompt: 'Invoke the Skill tool with skill "write-draft-pitch-copy" and args "<handoffRel>". Then stop.', model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false})`. The parent is cheap. The child runs at the skill's own pin.
   - Verify exactly one dispatch and `checkChildTier` against `claude-sonnet-5-5`/`high`. Fail loudly otherwise.
   - Write the recording dir `recordings/stage-4-pitch/<case>/`:
     - `handoff.json`, `session.json`, `transcript-child.jsonl`, `captures/` (as csp does), and `output/pitch-copy.json` when produced (check the consumer path and the repo-root resolution, as csp does)
     - `log.md` when present
     - `inputs/` snapshot: the agency `business/` tree, the `prospect/` tree, and the outline and manifest used
     - `meta.json`: the capture command, `source_revision` (consumer.revision), `captured_at`, `pin: {model, effort}`, `claude_version`, and the launch block
   - Cleanup in `finally`, on success and on failure: `fs.rmSync(evidenceDir, {recursive: true, force: true})` and remove every `~/.claude.json` `projects` key that starts with `<repo>/.temp/client-voice/pitch-writing-brief`. Write a small helper next to the existing `acceptConsumerTrust` pattern, in the driver file, not in shared lib.
   - Run the cases sequentially, never in parallel.
8. `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md` gives the layout, the capture command and the caveats, modeled on `fixtures/csp-spine/recordings/README.md`. It says the stage-4 pitch case is blocking and never skips.
9. `bun run hooks:typecheck` passes.
   - The spine test, run against a synthetic recording you build in a scratch dir, passes when the recording is good and fails when it is bad. You may point the recordings root at the scratch dir through an env var only for this local check, or copy the scratch into place and delete it before commit. Do not commit synthetic recordings.
   - Run without recordings, the stage-4 pitch tests FAIL (expected until A captures), and the todos list the other stages.

## 3. Read first

- /home/ivan/.claude/skills/implement-issue/ponytail.md
- `.claude/hooks/tests/csp-spine.test.ts` (how a spine test reads recordings and calls `checkChildTier`)
- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` (whole file: runSession, env strip, capture snapshot, output lookup, meta)
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md`
- `.claude/workflow/scripts/lib/session-trace.ts` (types `SessionRecord`, `SkillDispatchRecord`, `TranscriptEntry`, `checkChildTier`, `launchSkillSession`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `acceptConsumerTrust`, `ReplayConsumer`)
- `.claude/skills/write-draft-pitch-copy/SKILL.md` (current brief and artifact fields)
- `.claude/workspaces/pitch/schemas/pitch-outline.schema.json`
- `issues/chart/client-voice-writing/fixtures/pitch/**` and `fixtures/website/business/**`

## 4. Change list and interfaces

- New: `.claude/hooks/tests/client-voice-spine.test.ts`
- New: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts`
- New: `.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/{README.md,pitch-outline.json,pitch-outline-missing-noun.json,source-manifest.json}`
- New: `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md`
- Owned paths: those files only. Prerequisites: U1 and U2, both landed. Shared test resources: none for you (A owns the Claude login runs).
- `checkChildTier(record: SkillDispatchRecord, transcript: {path: string; entries: TranscriptEntry[]}, expected: {model: string; effort: string}): TierCheck`
- Strict types throughout. No `any` and no `unknown` beyond the immediate parse boundary, where you parse JSON once into declared interfaces.

## 5. Do-not, reasons and exceptions

- Do not run the capture or any `claude -p` session. Live runs are grant-bound to the leaf worktree and run by A. There is no exception.
- Do not commit recordings or synthetic recordings. Recordings must come from one real run, never hand-made. There is no exception.
- Do not edit `session-trace.ts`, `satellite-replay-consumer.ts`, skills or other tests. They are shared or owned elsewhere. The exception: if an existing helper physically cannot do what's needed, return a mismatch with evidence.
- Do not add a `test.skip` path for missing stage-4 pitch recordings. The stage is blocking. There is no exception.
- Do not edit `.claude/hooks/checksums.json`, which A regenerates at the end. There is no exception.
- Commit without a co-author line.

Restated: no live runs, no recordings in the commit, no edits to shared libs or other units' files, no skip path and no checksum edits. Mismatches go back to A with evidence.

## 6. Ordered steps

1. Read section 3.
2. Write the inputs (criterion 6) and validate the outline against the schema with a quick ajv check, or whichever validator the repo uses. Grep for `pitch-outline.schema` usage or use the `ajv` dependency if installed.
3. Write the test with the registry, checker functions, fail-first tests and stage-4 pitch replay (criteria 1-5).
4. Build a synthetic recording in a scratch dir under `$TMPDIR` and prove good and bad behavior (criterion 9). Then remove it.
5. Write the capture driver (criterion 7) and README (criterion 8). Typecheck.
6. Run the changed-test command.
7. Commit.

Advisory size: 7 new files, under 40 turns.

## 7. Commands

First run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree. Then:

`AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Also `bun run hooks:typecheck` and `bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts`. The stage-4 pitch replay fails until A captures, which is expected.

## 8. Done-when, evidence and report

Criteria 1-9 hold, with pasted output (typecheck, the spine test against the synthetic good and bad recordings, the fail-first red, and the changed-test command) and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
