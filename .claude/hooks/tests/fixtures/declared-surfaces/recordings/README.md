# declared-surfaces recordings

Captured by ../scripts/capture.ts (brief-6, criterion 8). Each stage directory is
the verbatim evidence of one real claude -p session launched through
launchSkillSession (.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions ran with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-declared-surfaces (trust accepted via
acceptConsumerTrust). The lane's .claude/, integrations/, shared/ and dependency
manifests are rsynced in before each session so the recorded run sees this
lane's skill docs and hooks, not the live checkout's.

## Layout

- design-system/ - one design-create-design-system run over ../family/brief.yaml.
  output/ holds tokens.yaml (four declared backgrounds, each with a full
  surface_foreground role map, contrast_verified stamp) and design-system.md.
  The recorded output refreshes ../family/design-system/, the seed the
  composer and components stages consume.
- composer/ - one design-create-compositions run. output/ holds the composition
  JSON(s) exercising all three background states, plus component-library/ and
  design-system/ input copies for wave-4 fixture seeding. inputs/ snapshots the
  consumed family files.
- components/ - one design-create-components run. output/ holds the component
  library (_component-library.html, _component-map.json, _component-notes.md)
  whose stats band records component_owned.

## Caveats

- meta.json revision_hint records the worktree HEAD at capture time; it
  predates the containing commit.
- The handoffs carry .temp/ paths for session-scoped outputs. Replaying
  dispatch requires re-running scripts/capture.ts, which rewrites recordings
  in place.

## Recapture

    bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage design-system
    bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage composer
    bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage components
