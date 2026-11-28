# Sub-brief 3 — list-crawl U2: pull.ts --list flag and refusals

## 1. Goal

Implement plan decisions D5 and D8 in `integrations/seo-spider/commands/pull.ts`: parse `--list`, apply every refusal before `executeCrawlAndFetch`, and pass `listPath` through.

## 2. Acceptance criteria

- `pull` reads `ctx.args['list']` (a flag with no value arrives as `true` from `_runner.ts`).
- Refusals happen in `pull.ts` before `executeCrawlAndFetch` is called — so no scratch folder and no SSH call can happen. Each refusal throws an `Error` whose message names the problem:
  - `--list` together with `--skip-crawl` → message names both flags.
  - `list` value `true` (bare) or a string that trims to empty → message names `--list` (one refusal covers both).
  - The path does not exist (`fs.statSync` throws) → message names the path.
  - The path exists but is not a file (`!stat.isFile()`, covers directories) → message names the path and that a file is required.
  - The file is empty (`stat.size === 0`) → message names the path and that it is empty.
- On acceptance, `executeCrawlAndFetch` is called with `listPath` (the raw `ctx.args['list']` string is fine; the field takes the validated path) plus the existing options unchanged.
- Planned tests already committed on the leaf turn green: `pull --list uploads the file...` and `pull --list refuses invalid invocations...` in `integrations/tests/seo-spider.test.ts`. The test file is locked — do not edit it; if it cannot go green the problem is your code.

## 3. Read-first

- `integrations/seo-spider/commands/pull.ts` — the `--skip-crawl` refusal pattern to copy.
- `integrations/seo-spider/shared.ts` — `CrawlExecutionOptions.listPath` (already landed by U1 in the commit your worktree starts at).
- `integrations/tests/seo-spider.test.ts` — the committed `--list` tests show expected messages/paths; do not edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `integrations/seo-spider/commands/pull.ts` only.
- Shared test resource: none.
- Must land first: U1 (`CrawlExecutionOptions.listPath`). Landed — your worktree starts at lane HEAD `9496170d3d` which already holds `shared.ts` U1 (`5c852516de`) and the README doc (`9496170d3d`).
- `executeCrawlAndFetch` signature (already in shared.ts): `listPath?: string`.
- Worker worktree created at lane HEAD `9496170d3d`; use that SHA for the section-5 reset.

## 5. Do-not, reasons and exceptions

- Do not touch `shared.ts`, README, or any test file — they belong to U1/U3 or are locked.
- Do not move refusals into `executeCrawlAndFetch` — the scratch `mkdir`/`mkdtemp` inside it runs before its first SSH call, so refusals must live in `pull.ts` to satisfy "no scratch folder".
- Do not validate list-file content beyond the planned checks (existence, is-file, non-empty) — the plan names exactly these refusals.
- Use `fs.statSync` once for the file checks so a non-file path cannot pass the size check.
- Never run any `git stash` subcommand — every worktree shares one stash; to set work aside commit WIP then `git reset --soft 9496170d3d` and make one returned commit.
- Return a mismatch with evidence rather than changing scope or an interface; the exception is a revised brief from A.

Restated: pull.ts only; refusals before executeCrawlAndFetch; no test edits; no stash; one returned commit; mismatches go back to A.

## 6. Ordered steps

1. Read pull.ts and add the `list` parsing + five refusals after the `--skip-crawl` check (order: `--list`+`--skip-crawl` first or interleaved — any order that produces the named messages is fine; checking the combination first is simplest).
2. Pass `listPath` to `executeCrawlAndFetch`.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run section 7 commands; iterate to green.
5. `git add -A && git commit` ONE commit `feat(list-crawl): pull --list flag and pre-SSH refusals` on detached HEAD.

Advisory size: 1 file, ~30 lines, under 15 turns.

## 7. Commands

Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

Must be green after your change:

```bash
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name u2-list-pull -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull --list'
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name u2-suite -- bun test --isolate integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts
```

Never run `akrogon verify`.

## 8. Done-when, evidence and report

Both commands green (cited `check` lines), one commit on detached HEAD with the whole diff, clean worktree. Then fill and return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
