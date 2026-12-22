# Implementation report: readable-project-name

Base: `b897f90183e84a2d6583949d588bdd7b8af2323d` (`origin/main` after refresh; plan base was `77388da279f1f691d8811ad6fc01f4447ea0a392`).
Head: `28f9afb2c81203f018092fc804e0d2fde083a6b8` (2 commits: `3a6acc21ec` code + skill docs, `28f9afb2c8` docs-check fixes).

Refreshes: (1) before coding, prior base/head `77388da279f1f691d8811ad6fc01f4447ea0a392` → new base/head `b897f90183e84a2d6583949d588bdd7b8af2323d`, no leaf commits outstanding, rebase clean. (2) after commit `3a6acc21ec`, fetch + rebase onto `origin/main`: up to date, no move.

## Changed files

- `.claude/skills/dev-index-urls/scripts/libraries/indexing-record.ts` — `IndexingBatch.project_name` optional; `parseBatch` carries it, non-string is `RECORD_UNPARSEABLE` (plan D7). Old records load unchanged.
- `.claude/skills/dev-index-urls/scripts/libraries/page-sources.ts` — `fetchSitemapPageUrls` also returns the canonical host it already computes; `readCsvUrls`/`expectedCsvUrls` also return the bound config's `client.name` from the config read already made. No second config read or host parse.
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` — `source.project_name` (nonblank, trimmed by schema) on the `urls` source; `resolveSourceUrls` returns the name base (`PBN - <client.name>` trimmed for CSV, `Website - <canonical host>` for sitemap, whole `source.project_name` for Direct); `runQuote` after `sentStop` halts a Prime quote with no name base `INVALID_INPUT` before `balanceOf` and any `saveRecord` (D2, D5, D6), names each Prime batch at chunking with ` - part <n>` from the second (D3); `dispositionOf`/`BatchDisposition` carry `project_name` and the quote's `batches` use `dispositionOf`; `runSubmit` after `sentStop` and approval validation refuses any approved quoted Prime batch without a nonblank name `INVALID_INPUT` naming the batch and saying to quote again, before the first balance read, claim or POST (D1, D4), then sends the stored name to `createProject` unchanged (no `indexing-<id>` fallback).
- `.claude/skills/dev-index-urls/SKILL.md`, `subroutines/phases/index-from-csv.md`, `index-from-sitemap.md`, `whole-skill-default.md` — criterion 10: name sources stated, CSV/sitemap handoff notes carry each batch's `project_name`, Direct printed quote carries it, `quote_id: <id>` stays alone on its line, `source.project_name` documented as required for Prime.
- `.claude/skills/dev-index-urls/subroutines/phases/submit-indexing.md` + SKILL.md table/checklist/description — docs-check fixes F1, F2, F4 below.

## Proof

Criteria 1-9: recorded run (plan proof form 1), throwaway script recreated in this seat's `$TMPDIR/rpn-a/criteria.ts` (plan seat script, scratch path repointed; never committed), driving real `main` with `installMiFetchMock`, Prime replies mirroring `issues/chart/prime-indexer/direct/2026-12-14-indexer-replies.jsonl`, dummy keys in the script process only, no live Prime call.

- Green run on committed head `3a6acc21ec`: `akrogon run-check --name criteria-green2 -- bun $TMPDIR/rpn-a/criteria.ts` → `SUMMARY failures=0`, all C1-C9 legs PASS. Log: `implementation/check-criteria-green2-1797547727863-1400209.log`. (First attempt `criteria-green` failed C9 on scratch records left by the break runs; scratch cleaned and rerun green, log `check-criteria-green-1797547725361-1399982.log`.)
- The docs commit `28f9afb2c8` touches no code the recorded run exercises, so the green run stands for C1-C9. Criterion 10 rerun trigger is review reading.
- Never-red legs proven by deliberate break, each restored to the good copy before commit:
  - C5: unnamed-Prime check moved before `sentStop` in submit → C5 submit `FAIL code=INVALID_INPUT`. Log `check-c5-break-1797547677378-1395073.log`.
  - C8: confirmed exclusion dropped in `runQuote` → C8 `FAIL new_pages=2 batch urls=["https://leg.test/2","https://leg.test/3"]`. Log `check-c8-break-1797547682240-1395956.log`.
  - C9: `project_name` forced onto Monkey batches → C9 monkey `FAIL`. Log `check-c9-break-1797547685901-1397623.log`.
- Kept runner test (targeted, unchanged): `bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` → 18 pass, 0 fail. Log `check-kept-runner-test-1797547689797-1398150.log`.
- Typechecks: `bun run hooks:typecheck` exit 0; `bun run skills:typecheck` exit 0.
- `akrogon verify` on `28f9afb2c81203f018092fc804e0d2fde083a6b8`: `verify leaf ...: green` (setup + cheap, each seconds per capture timestamps). Logs `check-setup-1797547839806-1408683.log`, `check-cheap-1797547849533-1408683.log`.

## Docs check

Read-only helper on A's model (hc `rpn-docs-check`) over the base-to-head diff, before the last verify. Findings and disposition:

- F1 `SKILL.md` quote-ok `batches[...]` read as unconditional `project_name` — fixed (`project_name on Prime batches`).
- F2 `submit-indexing.md` lacked the unnamed-Prime `INVALID_INPUT` halt and `project_name` in per-batch results — fixed (halt bullet, ok-line results, checklist), plus SKILL.md subroutine-table row.
- F4 `SKILL.md` description paragraph and checklist lacked the Prime project name in the approval contents — fixed.
- F3 website blueprint checkpoint wordings (ecommerce/local-business/national-brand) omit the project name — not edited: design.md exclusions leave blueprint checkpoint wording outside the dev-index-urls skill to other work. Named here for the reviewing seat.

## Limitations

- No live Prime call (design 5a); the `name` field was proven live 2026-12-14 and the recorded run checks the outgoing POST bodies.
- Criterion 10 is left to the reviewing seat's reading, per plan.
- No kept test was added: plan proof order holds the recorded run for criteria 1-9, and the kept runner test stays Monkey-only.
