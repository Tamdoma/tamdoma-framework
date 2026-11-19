# ingest-runner — check.review, slot A (initial, blind)

Base `34f771a95`, reviewed head `edfce02c8` (verify receipt at `7820cfac2`; the
two later commits are empty trailer-carriers with no diff).

Judged against `plan.md` decisions D1–D12, the emission-contract table, the
brief's seven done-criteria, `design.md` exclusions and `implementation/report.md`.

## Fixes

### F1 — `redirect-chains` hops carry key `content`, contract names `address`

- Source: any real `redirect_chains.csv` data row (the export's per-hop columns
  are `Content N`, `Status Code N`, `Status N`, `Redirect Type N`, `Redirect URL N`;
  both committed fixtures are header-only, so no bundle proves the shape today).
- The plan contract: `hops`: array of `{address, status_code, status,
  redirect_type, redirect_url}` built from Content/Status Code/Status/Redirect
  Type/Redirect URL N. `scripts/ingest-spider-findings.ts` emits `content:` for
  the hop-URL slot instead of `address:`.
- Consequence today: a consumer reading `hops[].address` per the contract gets
  `undefined`; criterion 1's contract-fidelity claim ("match values computed
  from the raw CSV cells" under the contract shape) is off on the only hop key.
  The expectation builder mirrors the script key, so C1 cannot catch it.
- Location: `EMITTERS["redirect-chains"]` hop construction.

### F2 — `internal-all` ignores the claimed filename; `canonicals` amp finding cites the wrong `source_file`

- `Ctx.internalAll` is loaded by the literal basename `internal_all.csv`. A
  bundle whose raw file is `Internal-All.csv`/`internal all.csv` is claimed by
  the `internal_all` pattern (normalized match, and the completeness preflight
  accepts it), yet `ctx.internalAll` resolves `null` and every `internal-all`
  surface (http-status, indexability, crawl-depth, inlinks, redirect, plus the
  canonicals amp scan) emits nothing with no gap finding. Source: a user or
  upstream rename of the export; the pattern family exists precisely to
  tolerate that variant while this read bypasses it.
- In `canonicals`, the amp finding's `source_file` is
  `file?.name ?? "internal_all.csv"`: when `canonicals_all.csv` is present it
  cites that file, but the `amphtml_link_element` value is read from
  `internal_all.csv`'s `amphtml Link Element` column (present in every
  committed export header; all cells empty in fixtures, so this is live code on
  dead data, not a proven output). Real source: a crawl of a site with AMP
  alternates. Consequence: the `amp` finding attributes its evidence to an
  export that does not contain it, breaking the doc's "every finding names
  handler and `source_file`" provenance rule.
- Fix: resolve `internalAll` through the same claimed-file path (`files.get("internal-all")`)
  and emit that basename as `source_file` for both the row's findings and the
  amp finding.

### F3 — `internal-all` emits no `crawl_depth` evidence key

- The contract's per-finding evidence list for `internal-all` names
  `crawl_depth` among the emitted column values (`status_code`, `status`,
  `indexability`, `indexability_status`, `content_type`, `redirect_url`,
  `redirect_type`, `inlinks`, `unique_inlinks`, `crawl_depth`). No emitted
  finding carries it; depth appears only in the site `crawl-depth` aggregate.
- Consequence: a contract-named key is absent; placement (which of the URL
  findings carries it) is the contract's ambiguity to resolve in repair.
- Builder mirrors the omission; C1 cannot catch it.

### F4 — `pagespeed` URL findings carry no `metrics` block

- Contract: `metrics` `value`. Emitted evidence is
  `{slot, strategy_or_form, result}` with no `metrics` key anywhere on the
  per-URL lab/field findings.
- Consequence: the machine-readable numeric surface the Finding Shapes reserve
  for metrics is empty for pagespeed — the measured `value` a consumer lifts
  for numeric comparisons is only reachable inside `result`. Criterion-1
  contract deviation; builder mirrors it.

### F5 — `canonicals` amp finding emits no `facts` array

- Contract lists `amp_relationship` under the canonicals facts set; the emitted
  amp site finding carries only `{address, amphtml_link_element}` with no
  `facts` key. Lower-confidence deviation — the contract's placement of
  `amp_relationship` is ambiguous (canonical row vs amp finding) — folded here
  because the row's fact list has no other home for it. If B reads the contract
  differently this downgrades to Nit.

## Nits

- N1 — `links-*` evidence `pick` adds `Crawlability`, `Rel`, `Alt Text`,
  `Path Type`, `Link Path` beyond the contract's enumerated link columns;
  `redirect-all` adds `final_indexability_status`, `address`. Additive,
  verbatim, consistent with recorded consumer keys; contract fidelity only.
  Promotion evidence: a consumer pinned to the contract's exact key set.
- N2 — `SECURITY_HEADER_FILES` (selector→file map) is duplicated from
  `check-ingest-input-completeness.ts`; a sixth `security_missing_*_header`
  file is claimed but silently unhandled (no finding, no gap). Materializes
  only when a real export ships an unlisted filter file.
- N3 — Discovery Rule 7 keeps "warn instead of guessing when multiple files
  could satisfy one handler"; the script claims the first match silently and
  surfaces no ambiguity record in the pack.
- N4 — `pagespeed` evidence nests the slot under `result` rather than carrying
  the slot's fields verbatim; the contract's "slot object verbatim + keys"
  reading is ambiguous. Covered where it matters by F4 (metrics).
- N5 — `directives` fact tokens split only on `,`; a space-joined directive
  value becomes one token. SF writes comma-separated; no real export shown to
  violate it.
- N6 — Numeric `metrics` fall back to `0` on empty cells (`inlinks`,
  `status_code`, `size_bytes`): a produced value that reads as measured. Cells
  are populated on all rows in the committed bundles.

## Evidence

- `parseIngestRegistry` on the rewritten doc: 30 rows, `structured-data-detail`
  columns present, `sitemaps` Output Categories `none` — verified live.
- Script output on `modernmedicalfl-g2b-full` inspected directly: per-handler
  emission counts consistent with row counts; `hops` key and amp `source_file`
  confirmed by reading emitted objects and the CSV headers.
- `akrogon verify` green receipt on `7820cfac2`; all criterion run-checks green
  (c1-bundle, c4-select, c4-coverage, pins, seo-suites, integrations-seo,
  skill-seo-all, skill-backlink-all) — logs under `implementation/`.
- Report adequacy: complete; proof commands, log paths, base/head and
  limitations recorded; no skipped planned test. Wall times present.
- `learnings/LESSONS.md`: not review input; no lesson lines touched in the diff.
- `AREA.md` files in diff: none.

## Verdict: fix

F1–F5 are contract deviations with named sources and today-consequences, all
invisible to C1 because the expectation builder was conformed to the
implementation rather than kept to the plan's contract table.
