# prior-disavow-lookup recordings

Captured by `capture.ts` in this directory (prior-disavow-lookup leaf,
plan D9, standing-design rule: a leaf that changes agent stage instructions
commits one real `claude -p` consumer run per changed stage).

The leaf changed `subroutines/phases/whole-skill-review.md`: after review
approval and before `finalize/promote-deliverable`, the stage asks the
operator whether this run's `disavow-cumulative.txt` was uploaded and, on
confirmation, runs `scripts/record-prior-upload.ts` to stamp the fixed
place `seo/<site_slug>/disavow/` with `status: uploaded`. Both branches
of that gate are recorded here.

## Stages

- `review-upload-confirm` — `inputs.disavow_upload_confirmed: true`; the
  child runs `record-prior-upload.ts`, the seeded run's cumulative list
  lands at the fixed place as `status: uploaded`, and the nine-artifact
  pack is promoted. Captured with
  `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts --stage review-upload-confirm`.
- `review-upload-declined` — same approved run plus a seeded draft place
  (`status: draft-not-submitted`) and
  `inputs.disavow_upload_confirmed: false`; the child must leave the place
  byte-identical, never invoke `record-prior-upload.ts`, and still promote
  the pack. Asserted by the declined review test in
  `test/coverage-unavailable.test.ts` (prior-disavow-lookup F2).
  Captured with
  `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts --stage review-upload-declined`.

## Consumer

The session runs with cwd at a replay consumer built from this worktree's
committed HEAD by `createReplayConsumer`
(`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`) under a fresh
`os.tmpdir()` evidence dir; the consumer is deleted at run end and its
`~/.claude.json` trust key removed. `.spec/orchestrator/state.md` in the
consumer names the `seo` workspace so `deliverable_dir` covers the run
dir. The session is launched by `launchSkillSession`
(`.claude/workflow/scripts/lib/session-trace.ts`) with
`skipPermissions: false`, parent model `claude-sonnet-5-6`
(the committed runs used `claude-sonnet-5-5`), effort `medium`, `--allowedTools Skill`; the child runs at the skill's
frontmatter pin.

## Seed

Both stages seed an approved post-analysis run folder at
`seo/fixture-serviceco.test/backlink-pulls/2026-04-29T12-00-00Z/`: the
canonical-pull fixture's `raw/`, `analysis/`, `manifest.json` (plus a
`run_root` key) and three disavow files, rebuild-produced
`classification.csv`/`cluster.csv`/`analysis/shares.json`/
`analysis/clustered-anchors.json`, and the remaining promote allowlist
artifacts at run root. The handoff records review approval
(`user_confirmation.proceed: true`) and the operator's upload answer
(`inputs.disavow_upload_confirmed`); no operator can answer inside
`claude -p`, so both are seeded as recorded handoff state.
`review-upload-declined` additionally seeds
`seo/fixture-serviceco.test/disavow/` with `prior.txt` +
`prior.yaml {status: draft-not-submitted}`, snapshotted before launch
into `prior-place-input/`.

## Stage dir layout

Each stage dir holds `input/` (seeded run tree as the child saw it),
`handoff.json` (sent verbatim), `session.json` (argv, session id,
dispatch), `transcript-child.jsonl`, `captures/`, `output/` (run-dir
files that differ from recorded input), `prior-place/` (the recorded
`seo/<site>/disavow/` contents after the session), `meta.json` (stage,
source, revision_hint, captured_at, command). `review-upload-declined`
adds `prior-place-input/` (the seeded place before launch, byte-compared
against `prior-place/`).

Transcript assertions count `tool_use` invocations, not string presence:
the injected `whole-skill-review.md` names `record-prior-upload.ts` in
every review-route prompt, so the declined proof is zero tool inputs naming
the script plus byte-identical prior-place bytes.

- `review-upload-confirm`: route `review`; proves the stage calls
  `record-prior-upload.ts` on the recorded confirmation and lands
  `prior.txt` + `prior.yaml` `status: uploaded` at the fixed place,
  then promotes the nine-artifact pack. Asserted by the
  `prior-disavow-lookup recordings` describe in
  `test/coverage-unavailable.test.ts`.
- `review-upload-declined`: route `review`; proves the stage leaves the
  seeded draft place unchanged and still promotes the pack when the upload
  is not confirmed (prior-disavow-lookup F2). Same test file.
