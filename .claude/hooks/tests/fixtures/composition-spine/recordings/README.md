# composition-spine recordings

Captured by ../scripts/capture.ts (brief-4 D8). Each stage directory is the
verbatim evidence of one real claude -p session launched through
launchSkillSession (.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions ran with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-u4 (the shared proof-34b consumer is raced by
concurrent lanes; trust accepted via acceptConsumerTrust). The lane's .claude/,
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
  at), page-data/services/*.json (the stage-6 recorded extraction output),
  manifest.yaml, _batch-assignments.yaml, service-template.spec.yaml.
  output/ holds the assembled route file and the batch log.
- stage-6/ - one dev-extract-batch run over ../family/ plus the recorded
  stage-2 composition. inputs/ holds the dispatch manifest; output/ holds
  page-data/services/*.json (one file per unit, keyed by consumer ID)
  and the batch log with per-unit frontmatter results.

- landing/ - the three-stage advertising-landing-page composition walk on
  recorded copy (client-voice-spine/landing/happy, consumed as the
  landing-page-copy/offer-a deliverable). prep/ is the resolver-drafted
  page-planner session (draft-report, handoff, session, transcript,
  captures, output: _composition-plan.yaml + manifest.yaml +
  _batch-assignments.yaml). compose/ is the design-compose-batch session
  over the batch-lane handoff (output: custom/landing-page.json +
  unit-outcomes). finalize/ is the resolver-drafted composition-validator
  session (draft binds landing_copy_path + offer_slug; output:
  _composition-notes.md with Gates 0, 12, 13 passing and
  _vocabulary-manifest.json). Staged inputs: recorded copy under
  landing-page-copy/offer-a/, the landing-inputs component map (recorded
  declared-surfaces map plus comp-section-form), recorded design-system
  tokens.

## Caveats

- meta.json revision_hint records the worktree HEAD at capture time. The
  recordings themselves are committed by this unit, so the hint predates
  the containing commit.
- The handoffs carry .temp/ paths for session-scoped outputs (logs, the
  assembled site). Replaying dispatch requires re-running scripts/capture.ts,
  which rewrites recordings in place.

## Recapture

    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2
    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 6
    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10
    bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts
