# pull-rebuild-scripts recordings

Captured by `capture.ts` in this directory (pull-rebuild-scripts leaf,
check.review C3, standing-design rule: a leaf that rewrites agent stage
instructions must commit one real `claude -p` consumer run per changed
stage).

Six subroutine docs changed in this leaf; each stage with a consumer-proof
path that avoids paid calls is recorded. The API-mode pull leaves
(`data/ahrefs-*`) and the integrated end-to-end audit stay excluded under
the standing design's paid/spine carve-outs.

## Consumer

Sessions run with cwd at a replay consumer built from this worktree's
committed HEAD by `createReplayConsumer`
(`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`) under a fresh
`os.tmpdir()` evidence dir; the consumer is deleted at run end and its
`~/.claude.json` trust key removed. `.spec/orchestrator/state.md` in the
consumer names the `seo` workspace so `deliverable_dir` covers the run dir.
Sessions are launched by `launchSkillSession`
(`.claude/workflow/scripts/lib/session-trace.ts`) with
`skipPermissions: false`, parent model `claude-sonnet-5-6`
(the committed runs used `claude-sonnet-5-5`), effort `medium`, `--allowedTools Skill`; children run at the skill's frontmatter
pin.

## Stages

Each `<stage>/` holds `input/` (seeded run tree as the child saw it),
`handoff.json` (sent verbatim), `session.json` (argv, session id,
dispatch), `transcript-child.jsonl`, `captures/`, `output/` (run-dir files
that differ from recorded input — entry-owned files plus agent-authored
artifacts), `meta.json` (source, revision_hint, captured_at, command).

- `csv-normalise` — route `csv-normalise` → `data/csv-normalise`; seeds the
  `pull-slice` run at `seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/`.
- `anchor-classification` — route `anchor-classification`; the stage
  re-invokes the entry and consumes `classified_anchors` from its stdout.
- `anchor-cluster-keywords` — route `anchor-cluster-keywords`; consumes
  `clustered_anchors`.
- `whole-skill-pull` — route `pull` with the manifest seeded as
  `input_source: "user-csv"`, the pull phase's only dispatch that runs no
  paid endpoint leaves; proves the `--record-pulled-at` stamp (recorded
  `output/manifest.json` carries it).
- `whole-skill-analysis` — route `analysis`; proves step 2's entry
  invocation and in-memory `RebuildResult` consumption. Agent-authored
  downstream files (findings, reports) are recorded but not byte-replayed.
- `competitor-discovery` — route `competitor-discovery` with
  `clustered_anchors` bound inline (as whole-skill-analysis binds it) and
  `analysis/clustered-anchors.json` pre-materialized. The consumer has no
  `AHREFS_API_KEY`; the stage invokes the repaired `<run_root>` path and
  the runner halts `MISSING_ENV` while creating the client — before the
  clustered file is opened — so no paid SERP call occurs. `output/` is
  near-empty; the replay re-executes the recorded invocation against the
  recorded inputs with the key stripped and asserts the same halt plus an
  unchanged manifest.

`pull-rebuild.test.ts` replays each `input/` through the committed
`rebuild-analysis-inputs.ts` and asserts the stage's entry-owned outputs
byte-equal, plus one dispatch on the recorded route and the stage's
transcript tokens. `meta.json revision_hint` predates the containing
commit; expected.

## Recapture

```text
git status --porcelain   # must be clean; the consumer archives HEAD
bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts [--stage <name>]
```
