# Review A — photo-relevance-review

Base: `cbc1a8d3ba` · Reviewed head: `2ec4716ab7` · Date: 2026-11-08

## Verification evidence

- `akrogon verify` on `2ec4716ab7`: `verify leaf 2ec4716ab7e5b0cff8192036733ed1436a8c0f30: green` (all `checks` commands, `test:audit-satellite-network` 120 pass / 0 fail).
- `test:audit-satellite-network` output: `photo-verdicts.test.ts` 12/12 (all eleven `requirePhotoVerdicts` cases + the route test), `photo-relevance-rule.test.ts` 6/6, criterion-4 record cases pass, `run-fixtures.ts` e2e photo cases PASS.
- Diff scope confirmed: 11 files changed, 399 insertions; no `AREA.md` files in the diff.
- `Test-Change:` trailers in `cbc1a8d3ba..HEAD`: `5e80f8e44b` (run-fixtures staging, all-kind-review cases — cited brief criteria), `2fc7c7ec88` + `2a64b33499` (verify-rendered-review expectation, cited brief criterion 2; the old exact message contradicts the required route text).
- `slug` presence verified live: sitemap.schema.json requires `slug` per page and real site-1 sitemap carries it; `readSitemap` returns rows as parsed so `SitemapPage.slug` flows through.

## Findings

### Fix 1 — `implementation/report.md` missing

`implement-issue` requires the implement seat to write `<leaf>/implementation/report.md` before handoff, recording changed files, commands with results, each proof's command/commit/result, base and head, limitations and unverified criteria. The file does not exist under the leaf folder.

- Source: the implement pass (mine) skipped the required write; the run-check logs under `implementation/` exist but the folding report was never produced.
- Consequence today: B's review cannot audit that the implementation report ran the planned tests through the commands `plan.md` names (a stated B check), and a later `check.fix` pass would lack the prior reviewed base/head handoff record it reads.
- Hits: implement-issue's "write `<leaf>/implementation/report.md` … before handoff"; the check-issue report-audit rule.

### Nits

- N1: The `parsePhotoVerdicts` comment says the field "stays absent … so writers cannot tell 'no photos judged' from 'judged none'", but a parsed `photos: []` round-trips as `[]` — writers can express "judged none" explicitly. Harmless comment nuance; deferred because the verifier treats `[]` and absent identically and no behavior depends on the distinction. Promotes to a Fix only if a writer's emitted `[]` is ever shown to change gate behavior.
- N2: `requirePhotoVerdicts` calls `readSitemap` again per fresh site while the main loop re-reads every sitemap later for `sitemapKinds`. One extra JSON read per affected site; deferred — correctness untouched and the IO is trivial. Promotes only if a profile shows verify dominated by sitemap reads.

## Verdict

`fix` — one Fix (missing `implementation/report.md`), two deferred Nits.
