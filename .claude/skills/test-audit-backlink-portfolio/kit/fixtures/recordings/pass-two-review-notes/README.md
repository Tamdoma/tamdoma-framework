# pass-two-review-notes recordings

One live `claude -p` prompt session (`launchSkillSession`,
`.claude/workflow/scripts/lib/session-trace.ts`, `skipPermissions: false`,
`--allowedTools Read Write Glob Grep Bash`, model claude-sonnet-5-5, effort
medium, `--max-budget-usd 1.50`) running the changed `validation/anti-ai-smell` and
`validation/source-citation-check` subroutine docs over a scratch run folder
seeded with the clean `kit/fixtures/validation/anti-ai-smell/
01-clean-both-reports` reports. Prompt stage, not a Skill dispatch: the
skill's route resolves the whole analysis, far past the changed stage.

## Consumer

Sessions ran at the lane-dedicated consumer
`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review`,
materialized from this lane's committed HEAD by `createAcceptanceConsumer`
(`git archive`, trust pre-accepted through `acceptConsumerTrust` because the
path is fresh). The scratch run root lived at
`.temp/pass-two-review-notes/run/` inside the consumer.

## Layout

- `input/` — the two seeded reports (byte-identical to the 01 fixture).
- `run-artifacts/` — the four files the session wrote:
  `pass-2-note-{team,client}.md` and
  `analysis/source-citation-{team,client}.json`, each
  `report_sha256`-bound to the seeded reports.
- `session.json` — argv, cwd, session id, dispatch list (empty: prompt
  stage).
- `transcript-parent.jsonl` — the copied `~/.claude/projects` transcript
  for the recorded session id.
- `meta.json` — source, revision, captured_at, command, claude version,
  consumer root, launch parameters.

`scripts/verify-analysis-completion.ts` replays `run-artifacts/` verbatim
for the clean case and mutates copies for every failure case; it does not
need the input reports, which are recorded for provenance.

## Recapture

    bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts

Requires a clean worktree (the consumer archives HEAD) and operator Claude
Code login. Every run writes a receipt (argv, outcome, cost, artifact check)
to `.temp/capture-analysis-validation/receipt-<iso>.json`.
