# pull-rebuild-scripts recordings

Captured by `capture.ts` in this directory (pull-rebuild-scripts leaf,
check.review C3, standing-design rule: a leaf that rewrites agent stage
instructions must commit one real `claude -p` run per changed stage pattern).

The changed stage pattern is "subroutine invokes the rebuild entry and
consumes its `RebuildResult` stdout"; `data/csv-normalise` is the sole
production subroutine of that pattern, so one stage covers it.

## Consumer

The session runs with cwd at a replay consumer built from this worktree's
committed HEAD by `createReplayConsumer`
(`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`) under a fresh
`os.tmpdir()` evidence dir; the consumer is deleted at run end and its
`~/.claude.json` trust key removed. The session is launched by
`launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with
`skipPermissions: false`, parent model `claude-sonnet-5-5`, effort `medium`,
`--allowedTools Skill`; the child skill runs at its frontmatter pin.

## Layout

- `csv-normalise/` — one `test-audit-backlink-portfolio` dispatch on the
  `csv-normalise` route (`routes: csv-normalise → data/csv-normalise`), seeded
  by `kit/fixtures/pull-slice` copied into the consumer at
  `seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/`.
  - `input/` — the seeded run tree (manifest + raw CSVs, target and
    competitor) exactly as the child saw it.
  - `handoff.json` — the handoff sent verbatim (route `csv-normalise`).
  - `session.json` — argv, session id, dispatch record.
  - `transcript-child.jsonl` — the forked skill transcript; must contain the
    `rebuild-analysis-inputs.ts` invocation.
  - `captures/` — hook captures for the dispatch when present.
  - `output/` — `classification.csv`, `cluster.csv`,
    `analysis/shares.json`, `analysis/clustered-anchors.json` for the target
    exactly as the stage wrote them (competitor pulls stay on the in-memory
    `RebuildResult`; `writeTargetOutputs` writes target files only).
  - `meta.json` — `source`, `revision_hint`, `captured_at`, `command`.

`pull-rebuild.test.ts` replays `input/` through the committed
`rebuild-analysis-inputs.ts` and asserts every `output/` file byte-equal —
the recording fails the check if the committed code and the recorded stage
diverge. `meta.json revision_hint` predates the containing commit (the
recording is committed after capture); that is expected.

## Recapture

```text
git status --porcelain   # must be clean; the consumer archives HEAD
bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts
```
