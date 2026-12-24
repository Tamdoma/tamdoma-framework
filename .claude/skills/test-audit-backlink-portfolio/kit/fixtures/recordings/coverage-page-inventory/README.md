# coverage-page-inventory recordings

Captured by `capture.ts` in this directory (coverage-page-inventory leaf,
standing-design rule: a leaf that changes agent stage instructions commits
one real `claude -p` consumer run per changed stage).

One stage doc changed in this leaf's slice; it is recorded through its
explicit route.

## Consumer

Sessions run with cwd at a replay consumer built from this worktree's
committed HEAD by `createReplayConsumer`
(`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`) under a fresh
`os.tmpdir()` evidence dir; the consumer is deleted at run end and its
`~/.claude.json` trust key removed. `.spec/orchestrator/state.md` in the
consumer names the `seo` workspace so `deliverable_dir` covers the run
dir. Sessions are launched by `launchSkillSession`
(`.claude/workflow/scripts/lib/session-trace.ts`) with
`skipPermissions: false`, parent model `claude-sonnet-5-6`
(the committed runs used `claude-sonnet-5-5`), effort `medium`, `--allowedTools Skill`; children run at the skill's frontmatter
pin.

## Stages

`<stage>/` holds `input/` (seeded site tree as the child saw it,
`seo/<site>/`-relative so the vocabulary outside the run dir is recorded),
`handoff.json` (sent verbatim), `session.json` (argv, session id,
dispatch), `transcript-child.jsonl`, `captures/`, `output/` (site-dir
files that differ from recorded input, `seo/<site>/`-relative),
`meta.json` (source, revision_hint, captured_at, command).

- `target-resolution` — route `target-resolution`; seeds the pull-slice
  manifest plus `seo/fixture-heating.test/target-vocabulary.yaml` with
  non-empty token arrays and a `cluster_taxonomy` mapping; proves the
  stage writes `cluster_taxonomy_source: "analyst"` into the recorded
  `output/manifest.json`.

## Rerun

```
bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts --stage target-resolution
```

Requires a clean worktree (the consumer archives committed HEAD) and a
reachable `claude -p`. The recording `output/` tree is committed by the
wave that runs it.
