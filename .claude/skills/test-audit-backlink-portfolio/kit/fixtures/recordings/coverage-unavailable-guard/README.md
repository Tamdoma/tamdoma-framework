# coverage-unavailable-guard recordings

Captured by `capture.ts` in this directory (coverage-unavailable-guard leaf,
standing-design rule: a leaf that changes agent stage instructions commits
one real `claude -p` consumer run per changed stage).

Five stage docs changed in this leaf; each is recorded through its explicit
route. The API-mode pull leaves (`data/ahrefs-*`) and the integrated
end-to-end audit stay excluded under the standing design's paid/spine
carve-outs.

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
that differ from recorded input), `meta.json` (source, revision_hint,
captured_at, command).

- `service-page-coverage` — route `service-page-coverage`; seeds the
  pull-slice run with rebuild outputs and a consumer copy of the
  `coverage/no-inventory-pack` fixture passed as `--shared-pack-root`;
  proves the stage invokes the coverage entry and emits all-unavailable
  findings.
- `diff-vs-prior-run` — route `diff-vs-prior-run`; seeds the fixture-10
  current run plus its prior pack under
  `.spec/shared/deliverables/seo/backlink-portfolio-audit/`; proves
  `unavailable` states surface in `analysis/diff.json` and never as
  changes.
- `render-team-report` — route `render-team-report`; seeds the coverage
  stage's output plus assembled `findings.json`; proves the report carries
  the unavailable reason and no build advice. The forked child's Write of
  `report-team.md` is refused by the platform's subagent report-file guard
  (Bash redirection too); the composed report is harvested from the blocked
  Write call in `transcript-child.jsonl` into `output/report-team.md`.
- `render-client-report` — route `render-client-report`; same seed shape
  and the same transcript-harvest for `output/report-client.md`.
- `whole-skill-analysis` — route `analysis`; seeded pull-slice run plus
  shared pack; proves step 11 invokes the coverage entry and consumes
  `analysis/coverage-findings.json`. Downstream leaf completion is not
  contractually required; the recording captures however far the stage
  honestly runs.
