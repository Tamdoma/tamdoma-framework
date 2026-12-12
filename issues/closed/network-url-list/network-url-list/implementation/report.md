# Implementation report: network-url-list (slot A, phase=implement)

## Base and head

- Base (`AKROGON_BASE`, refreshed from `origin/main` via `akrogon config`): `dbd03702d529f3695fe52ff8f50af380232a2d02`
- Committed head: `b78b98b7f90bf144537b7281d243db36fe5f5b68` (`feat: write indexable-urls.csv on DONE network deploy`)
- Refresh: fetched before the first unit and again after committing. `origin/main` was `dbd03702d5` both times, so the branch did not move (prior head `dbd03702d5`, new head `b78b98b7f9`; prior base = new base = `dbd03702d5`). No rebase was needed.
- Mode: `implement: inline` from `akrogon config`, so slot A implemented the leaf itself. No worker worktrees, no sub-briefs.
- No credential blocker: `akrogon status network-url-list` prints no `Missing:` line; the recorded run uses only the offline fixture (plan D4).

## Changed files

- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts`: after the `NETWORK_INCOMPLETE` halt and before the `DONE` log, unless dry, `writeIndexableUrlsCsv` re-reads the ledger, collects every `<loc>` of each `live`/`handed_off` site's `07-build/dist/sitemap.xml` in config order (no dedup, every line newline-terminated), writes them in one `writeFile` to `<networkRoot>/indexable-urls.csv`, and the `DONE` log body gains `INDEXABLE_URLS: <path>` as its last line. A listed site with no readable sitemap throws the read error before any write, so a previous csv stays untouched and no `DONE` is logged.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts`: `SITEMAP_LOC_RE` exported so `run-network.ts` shares it instead of copying the pattern.
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`: the per-network run now documents the `DONE`-only csv write and `INDEXABLE_URLS:` log line.
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`: Evidence list gains `indexable-urls.csv` beside `STATUS.html`.

No test file was added or changed; proofs are the recorded runs below.

## Proof results

All runs through `akrogon run-check`; command for the criteria proofs:
`akrogon run-check --name <label> -- bun test --timeout=180000 --isolate /home/ivan/Work/infra/tamdoma/framework/issues/open/network-url-list/network-url-list/recorded-run.test.ts` (seconds each).

- Criterion 1 (recorded run): pass on uncommitted tree and on committed head `b78b98b7f9`. `C1 exit=0 csv="https://site-1.net-deploy.test/\nhttps://site-2.net-deploy.test/\nhttps://site-3.net-deploy.test/\nhttps://site-3.net-deploy.test/extra/\n" logHasIndexable=true`; halted site-4 absent, no header, second site-3 loc read. Log: `check criteria-final: 0 .../implementation/check-criteria-final-1796930640626-1491097.log` (also `check criteria-green: 0 .../implementation/check-criteria-green-1796930609374-1489015.log` pre-commit).
- Criterion 2 (recorded run): pass on the same runs. `C2 first exit=0 csv="https://site-1.net-deploy.test/\nhttps://site-2.net-deploy.test/\n"`, then `C2 second exit=0 csv="https://site-1.net-deploy.test/\nhttps://site-1.net-deploy.test/more/\n" logHasIndexable=true`: the later `DONE` replaced the file, dropped the no-longer-live site-2, and read site-1's gained loc from disk with no redeploy.
- Criterion 3 (recorded run, never red at planning): pass on `HEAD~1` base in the planning red run and pass on committed head (`C3dry exit=0 csv="sentinel\n" logHasIndexable=false`; `C3inc exit=1 csv="sentinel\n" logHasIndexable=false stderrHasIncomplete=true`). Proven by deliberate breaks, each run once through run-check together with the kept recorded tests, both reverted before committing:
  - Break "write despite `dry_run`" (dry gate removed): `3 pass, 1 fail`; only criterion 3 dry red (log contained `INDEXABLE_URLS:`). Log: `check break-dry: 1 .../implementation/check-break-dry-1796930616651-1489418.log`.
  - Break "write before the `NETWORK_INCOMPLETE` halt" (csv write inserted before the pending-sites halt): `3 pass, 1 fail`; only criterion 3 incomplete red (csv overwritten instead of `sentinel\n`). Log: `check break-incomplete: 1 .../implementation/check-break-incomplete-1796930624360-1489996.log`.
- Existing suites touching the changed code: `akrogon run-check --name network-deploy-suite -- bun test --timeout=180000 --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` on committed head: 29 pass, 0 fail. Log: `check network-deploy-suite: 0 .../implementation/check-network-deploy-suite-1796930651945-1494019.log`.
- `akrogon verify` on committed head `b78b98b7f9`: green (setup and `cheap` check exit 0; receipts in `implementation/check-setup-1796930655841-1497573.log` and `implementation/check-cheap-1796930664263-1497573.log`, roughly 10s between the run-check log markers). No `merge_checks` were run by this seat.

## Known limitations / unverified sub-cases

- The recorded run never exercises a `DONE` run with zero live/handed-off sites (plan D1 empty-file case) or a listed site with a missing sitemap (design C). Both follow straight-line from the code (empty join writes an empty file and still logs; an unreadable sitemap throws before the single write), but neither has run evidence.
- No live or paid call was made; the CSV contents come from on-disk sitemaps as the design's held disagreement decides, not from a deployed snapshot.
