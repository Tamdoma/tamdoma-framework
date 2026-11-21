# Seed decision #794: dev-cf-workers-deploy and dev-cf-workers-setup scripts write a bare "DONE" dispatch log with no log-facts frontmatter, and setup logs a halt as DONE

## Question

Tamdoma/tamdoma-framework#794, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; no body edits.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:794){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login. Re-read 2026-11-21T00:37:26Z at folder creation: `lastEditedAt` null, `totalCount` 0, ivanjuras admin; unchanged.

Non-blocking findings, A, 2026-11-21 (slots/map-merged.md M5, M8, M10; map-rebuttal-B.md, map-rebuttal-D.md): the lock's `writeFailure` removal reaches only `DeployHalt`, so a plain error or kill on a rerun keeps an earlier DONE log; a halted deploy with no log is triaged as a killed run and loses its halt record in `skill-completion.ts` `completeDispatchResult`; `teardown-core.ts` does write a bare DONE log file. Fixed by A as dated corrections in forks/lock-corrections.md under the operator's door words; the decision's Taken is unchanged.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

Cloudflare deploy and setup scripts write their dispatch log through the shared log-facts writer, and a halt never leaves a DONE log. This is the operator's signed solution. Both consultants (AGY Neon and Claude Fable 5.2) reviewed it, and it was proven on Buffalo Exterminators.

### What ships

1. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
   - `writeDone` calls `writeLogFacts` from `.claude/hooks/infrastructure/log-facts.ts` with `{skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: complete, units: [], inventory: [], local_plans: []}`. The body is unchanged (`DONE\nLog: <evidence path>`). This is the pattern `dev-cf-pages-deploy/scripts/deploy-core.ts:412` already uses.
   - `local_plans` stays `[]`. Every route of this skill carries entries, so nothing is locally planned. A wrong id would only throw in production, after the deploy succeeded.
   - `writeFailure` removes the log at `log_path` before it writes `workers-deploy-error.json`. This covers both cases where a halt could leave a DONE log:
     - `runJoinGoLive` calls `writeDone` and can still halt `CUSTOM_DOMAIN_HTTP_FAILED` after it. Every halt reaches `writeFailure` through the action's catch.
     - A failed rerun on the same log path would keep an earlier run's DONE log.
2. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: the bare `writeDone` is replaced by `writeSetupLog(logPath, outcome, lines)`, which also goes through `writeLogFacts`. A halt is logged `result: FAILED`. Before, a halt was logged as `DONE\nHALT: ...`.
3. Tests:
   - `deploy-core.test.ts`: the old `toStartWith("DONE")` check now parses the log facts. A failing rerun now leaves no log, only the error file.
   - `setup-core.test.ts`: the doctor log parses as DONE and the guarded go-live halt log parses as FAILED.

Not in scope:
- SKILL.md wording, the agent reply format (`DONE\nLog: <path>`), and the error file shape.
- Scripts that print `DONE\nLog:` to stdout (`teardown-core.ts:957`, `generate-persona.ts:478`). They write no log file.

Done when:
- Every successful deploy or setup action leaves a log that `parseLogFacts` resolves with the dispatch context, with no agent edit.
- A halted action leaves no DONE log at its `log_path`.

Verified here:
- `test:cf-workers-deploy` 623 pass, 0 fail.
- `test:cf-workers-setup` 28 pass, 0 fail.
- `hooks:verify` 5503 pass, 0 fail, parity 23 pass.
- A `tsc` run over both scripts shows the same 38 errors before and after the change, none in the changed files.
- Live: a `deployment-prep` dispatch on Buffalo Exterminators (handoff `a5a62a6c`), whose brief told the agent not to touch the log. The script wrote the frontmatter log itself, the completion hook passed, and `wrangler.jsonc` and `deploy.yaml` came out byte-identical.
