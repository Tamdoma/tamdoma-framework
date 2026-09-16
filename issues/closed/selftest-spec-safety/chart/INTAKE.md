# Intake: selftest-spec-safety

## Scope
Destination: running the affected tests leaves pre-existing consumer handoffs and directories unchanged, including on a failing assertion. Standalone issue, one leaf.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#7
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#7
# hooks:selftest deletes the live .spec/workspaces/website/orchestrator/handoffs directory

Source: Tamdoma/tamdoma-framework#7
URL: https://github.com/Tamdoma/tamdoma-framework/issues/7

Unverified intake.

## Observation
`cleanupParkedHandoffArtifacts` in `.claude/hooks/tests/validate-handoff-schema.test.ts:3202-3214` runs `fs.rmSync(path.join(repoRoot(), '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs'), { recursive: true, force: true })`. Running `bun run hooks:selftest` in a consumer project with an active website workspace deleted two handoff JSON files and the tracked `handoffs/.gitkeep`.

## Location
`.claude/hooks/tests/validate-handoff-schema.test.ts:3202-3214`, consumer project north-fork-radiance at d500d823.

## Reproduction
With files in `.spec/workspaces/website/orchestrator/handoffs/`, run `bun run hooks:selftest`. The folder is gone afterwards. Happened on both runs.

## Expected behavior
The self-test leaves consumer `.spec` state untouched.

## Urgency
Silent loss of handoff files whenever an operator runs hook verification inside a project. Workaround: restore tracked files with git; untracked handoffs are lost.

## Agent findings
Inspected at HEAD. `validate-handoff-schema.test.ts:3178` writes fixed live website handoff paths; `:3198` removes one file after assertions; `:3201-3206` `cleanupParkedHandoffArtifacts` recursively removes the live `<repoRoot>/.spec/workspaces/website/orchestrator/handoffs` and its parents; `:3204` empty-parent cleanup does not protect the recursive delete. A second destructive line exists at `:4994` (removes `repoRoot()/website`), so patching one rmSync is insufficient (slot B). The isolation pattern already exists in-file: FIXTURE_ROOT/ARTIFACT_ROOT temp roots at :1888-1889 and :2694-2695. `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests` (package.json:8). Not re-run in this live repo because the cleanup would delete live state.
