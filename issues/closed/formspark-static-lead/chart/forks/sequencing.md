# Sequencing against the in-flight MPA leaf

## Question
Q7. Block this issue's leaves on `astro-mpa-generation` merging, or run them in parallel and take the rebase on `gtm.md`, `config-schema.yaml`, `analyze-requirements.md`, `apply-config.md`?

### Carries
- `astro-mpa-generation` is at check.fix, fix round 1, one worktree.
- Chart consent-jurisdiction-path shares the same question for `analyze-requirements.md`, `config-schema.yaml`, `quickref.md`.

## Findings
- better-than-training: worktree diff of `astro-mpa-generation` against main touches `gtm.md:174-215,403,447-460` (spa_mode branches), `apply-config.md:153-172,215-235,285-297`, `analyze-requirements.md:40,169,245-258,361-367`, `config-schema.yaml:236`. This chart's edits land in `gtm.md:225-243` (form listener), `config-schema.yaml:238-243`, `analyze-requirements.md:98-111` (goal mapping), and consent lines: adjacent, not overlapping hunks.
- Shapes rule: file overlap is not a dependency; only an actual prerequisite orders work. No content dependency exists.

## Taken
2026-09-18 operator: "7a". Run in parallel with `astro-mpa-generation`; the implementer rebases on `gtm.md`, `config-schema.yaml`, `analyze-requirements.md`, `apply-config.md` when that leaf merges. Foreclosed: `blocked-by` on astro-mpa-generation.
