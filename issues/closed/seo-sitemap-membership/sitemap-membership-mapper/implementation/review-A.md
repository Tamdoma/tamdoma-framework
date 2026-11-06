# Review A — sitemap-membership-mapper

- Base: `d2939bbfed` (origin/main at implement start)
- Reviewed head: `c75d4e5b99` (chain: `3efab635ba` tests+fixtures, `161c60f36f` mapper+doc wiring, `c75d4e5b99` recapture; last is a message-only amend of `3cb37a05f5`, same tree)

## Verification evidence

- `check cheap: 0`, `check sitemap-committed-suite: 0`, `check sitemap-full-suite: 1` (then one expected red resolved), `check sitemap-replay-green: 0`, `check sitemap-replay-3: 0`, `check sitemap-final-suite: 0`, `check sitemap-typecheck: 0` — logs under `implementation/check-*.log`; A's `akrogon verify: green` receipt on `3cb37a05f` (same tree as head).
- Reviewer read: `scripts/map-sitemap-membership.ts` full file; ingest doc step 10 + `### Sitemap membership` + corrected `sitemaps` row; `consumer-design-notes.md` paragraph; fixture CSVs, manifest row counts, INDEX.md; recorded `findings.json` (12 members, 2 bad members, 2 missing, 1 orphan, `source_file: all_inlinks.csv`, `manifest_status: complete`; zero `sitemaps_all` findings in category).
- AREA.md check: every path `.claude/skills/AREA.md` names exists; none missing.
- Doc pages for changed behavior: ingest doc matches the implemented classifier (members-first order, verbatim link `Status Code`/`Crawlability` for `member_without_internal_row`, `text/html` before `;`, idempotent drop-and-replace, `data_not_available` on missing input or zero `XML Sitemap` rows); consumer notes match `source_file` behavior.
- Doc-preflight defect (`links-inlinks` row unparsed behind a blank line): fix is minimal (removed blank line) and the added completeness test proves exit 1 naming `all_inlinks.csv` — restores the planned full-tier stop rather than adding a new mechanism.
- Recorded-output test changes: both `ingest-recording.test.ts` edits meet the wrong-expectation exception — the new legitimate recording changed (a) orphan-item wording ("zero inlinks" as evidence under a `sitemap-membership` heading) and (b) a `page-title` item quoting "too short" next to description slugs; assertions were re-scoped, not weakened to skip. `Test-Change` trailers cite these reasons.
- Grant audit: exactly one paid launch (`check-sitemap-edges-capture` log + `meta.json` session `88c0df46`, `source_revision: 161c60f36f`) against bound "at most 3"; count lines in report match the logs present; `total_cost_usd: null` is recorded, not invented.

## Findings

No Fixes.

### Nits

- **N1 — empty `Inlinks` treated as null, not 0.** `parseInlinks` returns null for `""`, so an indexable sitemap member with an empty `Internal:All` `Inlinks` cell silently yields no orphan fact. Consequence today: none on real exports (every observed `Internal:All` exports a numeric `Inlinks`; the mapper exports `Inlinks: 0` correctly). Deferred because no real export with an empty cell has been observed; promotes to a Fix on a real 24.x export showing empty `Inlinks` on an indexable page, or a spec statement that empty means zero.
- **N2 — `REQUIRED_COLUMNS` is a mutable `string[]` while `PAGE_INVENTORY_REQUIRED` is `as const`.** Cosmetic asymmetry; both are only read. Promotes to a Fix if some path mutates the array.
- **N3 — fixture `all_inlinks.csv` BOM removed.** The parser strips BOM anyway; hand-editing simplification with no behavior change. Nit only because the "fixture rows are real CSV shape" claim is slightly less faithful to the raw export byte shape; no failure today.

## Verdict

`nits` — all planned criteria hold on the reviewed head: sole producer with verbatim source attribution, documented section contract, idempotent merge, full-tier preflight stop restored, recaptured recording consistent.
