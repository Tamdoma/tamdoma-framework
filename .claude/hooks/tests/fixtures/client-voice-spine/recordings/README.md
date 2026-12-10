# client-voice-spine recordings

Written by ../scripts/capture-stage-4-pitch.ts (client-voice-writing, pitch-writing-brief U4). Each case directory is the verbatim evidence of one real `claude -p` session, launched through `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, parent model `claude-sonnet-5-5`, effort `medium`, `--allowedTools Skill`. The child runs at the skill's own pin, `claude-sonnet-5-5` / `high`.

The stage 4 pitch case is blocking. `client-voice-spine.test.ts` fails when a case directory or any file it reads is missing. It never skips.

## Layout

    recordings/stage-4-pitch/<case>/
      handoff.json             handoff sent to write-draft-pitch-copy, verbatim
      session.json             argv, session id, the one dispatch
      transcript-child.jsonl   the forked skill transcript
      captures/                hook captures for the dispatch
      output/pitch-copy.json   the produced copy (absent when the skill halted)
      log.md                   the skill log, when written
      inputs/
        business/              agency folder the run saw (.spec/shared/business/)
        prospect/              prospect notes and business records
        pitch-outline*.json    outline used by the case
        source-manifest.json   manifest used by the case
      meta.json                command, source_revision, captured_at, pin, claude_version, launch

Cases:

- `accept`: every proper noun in the outline exists in its owner's source. Expects a copy file with a `proper_noun_allowlist` of owned entries.
- `missing-prospect-noun`: section 3 names "Dr. Marcus Feld", which is in no fixture. Expects no copy file and `MISSING_PITCH_SOURCE_EVIDENCE`.

Committed inputs live in `../stage-4-pitch/inputs/`. Agency and prospect records are seeded from `../stage-4-pitch/business/`, `../stage-4-pitch/prospect/` and `../website/business/`.

## Capture

Run from a clean committed worktree, logged in to Claude:

    bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case all

To capture one case, replace `all` with `accept` or `missing-prospect-noun`.

Every case's consumer is built from the committed HEAD under `<evidence-root>/<case>-sonnet55-high` before the first session, because a written recording dirties the tree. The evidence root is `--evidence-root <dir>`, then `$AKROGON_EVIDENCE`, else a fresh mkdtemp under `os.tmpdir()` (printed at run start). The spine test and spine fixtures are deleted from each consumer before launch, so the child cannot read the assertions. Cases then run one after another. The `~/.claude.json` trust entries are removed on success and on failure; the evidence dirs and a default root are removed on success, while a caller-named holder and unrelated files are preserved. On failure each case dir is reduced to `failure.json`, `trap.log` and the consumer's `.spec` and `.temp`, the rest of the consumer tree is removed, and the kept dirs are printed.

## Caveats

- A dirty tree is refused. Commit the driver and inputs before capturing.
- `meta.json` `source_revision` is the HEAD the consumer was built from. The recording is committed after the capture, so the revision predates the containing commit.
- The handoff carries `.temp/` paths for session-scoped output. Re-running the capture rewrites the case directory in place.
- Recordings come from one real run each. Never hand-edit or fabricate them.

## Stage 6 verify recording

Written by ../scripts/capture-verify.ts (copy-gates-cleanup). One real `content-writing-verify` run of `test-verify` at its live pin on the stage 5 reviewed website pages, captured once under the operator's grant. `client-voice-spine.test.ts` stage 6 replays it and fails when any file is missing.

    verify/website/
      01-verify/     session.json, transcript-child.jsonl, return.txt, handoff.json, claude-result.json, captures/
      verify-log.md  the test-verify log
      meta.json      capture_command, source_revision, recorded_at, pin, parent, claude_version, sessions

Capture from a clean committed worktree, then remove the scratch consumer:

    bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record
    bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case cleanup

The recording is verbatim. Never hand-edit it.
