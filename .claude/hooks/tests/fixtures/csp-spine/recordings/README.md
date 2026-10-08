# csp-spine recordings

Captured by ../scripts/capture.ts (csp-contribution-compiler brief-5, plan
D9). Each stage directory is the verbatim evidence of one real claude -p
session launched through launchSkillSession
(.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions run with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-csp-spine (trust accepted via acceptConsumerTrust).
The lane's .claude/, integrations/, shared/ and dependency manifests are
rsynced in before each session so the recorded run sees this lane's skill
docs and hooks, not the live checkout's.

## Layout

- stage-1/ - one arch-create-analytics-config run (mode: plan) over
  ../inputs/privacy-context.yaml. handoff.json (sent verbatim),
  session.json (argv, session id, dispatch), transcript-child.jsonl (the
  forked skill transcript), captures/ (hook captures when present), output/
  (the produced analytics-config.yaml), log.md, meta.json.

## Caveats

- meta.json revision_hint records the worktree HEAD at capture time. The
  recording is committed after the capture run, so the hint predates the
  containing commit.
- The handoff carries .temp/ paths for session-scoped outputs
  (deliverable_dir, log_path). Replaying dispatch requires re-running
  scripts/capture.ts, which rewrites the recording in place.
- stage-1/ is absent until the capture is run; csp-spine.test.ts skips the
  stage-1 suite while the directory is missing. It is never fabricated.

## Recapture

    bun .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1
