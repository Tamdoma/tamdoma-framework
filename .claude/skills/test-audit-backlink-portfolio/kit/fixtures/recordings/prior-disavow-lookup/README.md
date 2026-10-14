# prior-disavow-lookup recordings

Captured by `capture.ts` in this directory (prior-disavow-lookup leaf,
plan D9, standing-design rule: a leaf that changes agent stage instructions
commits one real `claude -p` consumer run per changed stage).

The leaf changed `subroutines/phases/whole-skill-review.md`: after review
approval and before `finalize/promote-deliverable`, the stage asks the
operator whether this run's `disavow-cumulative.txt` was uploaded and, on
confirmation, runs `scripts/record-prior-upload.ts` to stamp the fixed
place `seo/<site_slug>/disavow/` with `status: uploaded`. That route is
recorded here.

## Consumer

The session runs with cwd at a replay consumer built from this worktree's
committed HEAD by `createReplayConsumer`
(`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`) under a fresh
`os.tmpdir()` evidence dir; the consumer is deleted at run end and its
`~/.claude.json` trust key removed. `.spec/orchestrator/state.md` in the
consumer names the `seo` workspace so `deliverable_dir` covers the run
dir. The session is launched by `launchSkillSession`
(`.claude/workflow/scripts/lib/session-trace.ts`) with
`skipPermissions: false`, parent model `claude-sonnet-5-5`, effort
`medium`, `--allowedTools Skill`; the child runs at the skill's
frontmatter pin.

## Seed

`review-upload-confirm` seeds an approved post-analysis run folder at
`seo/fixture-serviceco.test/backlink-pulls/2026-04-29T12-00-00Z/`: the
canonical-pull fixture's `raw/`, `analysis/`, `manifest.json` (plus a
`run_root` key) and three disavow files, rebuild-produced
`classification.csv`/`cluster.csv`/`analysis/shares.json`/
`analysis/clustered-anchors.json`, and the remaining promote allowlist
artifacts at run root. The handoff records review approval
(`user_confirmation.proceed: true`) and the operator's upload answer
(`inputs.disavow_upload_confirmed: true`); no operator can answer inside
`claude -p`, so both are seeded as recorded handoff state.

## Stage

`review-upload-confirm/` holds `input/` (seeded run tree as the child saw
it), `handoff.json` (sent verbatim), `session.json` (argv, session id,
dispatch), `transcript-child.jsonl`, `captures/`, `output/` (run-dir
files that differ from recorded input), `prior-place/` (the recorded
`seo/<site>/disavow/` contents after the session), `meta.json` (source,
revision_hint, captured_at, command).

- route `review`; proves the stage calls `record-prior-upload.ts` on the
  recorded confirmation and lands `prior.txt` + `prior.yaml`
  `status: uploaded` at the fixed place, then promotes the nine-artifact
  pack. Asserted by the `prior-disavow-lookup recordings` describe in
  `test/coverage-unavailable.test.ts`.
