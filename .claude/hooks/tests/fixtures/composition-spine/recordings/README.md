# composition-spine recordings

Captured by ../scripts/capture.ts (brief-4 D8). Each stage directory is the
verbatim evidence of one real claude -p session launched through
launchSkillSession (.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions ran with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-spine (created beside the proof-34b trusted
consumer; trust accepted via acceptConsumerTrust). The lane's .claude/,
integrations/, shared/ and dependency manifests are rsynced in before each
session so the recorded run sees this lane's skill docs and hooks, not the
live checkout's. .spec/ orchestrator state is seeded by the hooks at first
write; stale session leases are cleared by the driver before launch.

## Layout

- stage-2/ - one design-create-compositions run over ../family/.
  handoff.json (sent verbatim), session.json (argv, session id, dispatch),
  transcript-child.jsonl (the forked skill transcript), captures/
  (PreToolUse/PostToolUse/SubagentStop hook captures), output/ (what the
  skill wrote: templates/service.json plus composition notes and vocabulary
  manifest), log.md, meta.json.
- stage-10/ - one dev-assemble-batch run. inputs/ holds the exact worker
  reads: composition.json (copy of the stage-2 output the handoff pointed
  at), page-data/services/*.json (produced by the real
  extract-template-family script over the fixture writer markdown and the
  stage-2 output), manifest.yaml, _batch-assignments.yaml,
  service-template.spec.yaml. output/ holds the assembled route file and
  the batch log.

## Caveats

- meta.json revision_hint records the worktree HEAD at capture time. The
  recordings themselves are committed by this unit, so the hint predates
  the containing commit.
- The handoffs carry .temp/ paths for session-scoped outputs (logs, the
  assembled site). Replaying dispatch requires re-running scripts/capture.ts,
  which rewrites recordings in place.

## Recapture

    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2
    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10
