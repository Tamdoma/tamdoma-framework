# technical-seo-cap, slot B (2026-12-06)

## Facts checked

- F1. Confirmed: leaf `failed` from check.repair, three branch commits as named.
- F2. The four CSVs are identical to main: `git diff --stat origin/main HEAD` on them is empty. Sizes match the fork, and no other owned file is over 512 KB.
- F3. `gzip -9`: 2,783,983 to 89,028, 3,348,165 to 256,970, 556,097 to 20,608, 561,063 to 21,445. The fork's figures are a lower level.
- F4. `map-sitemap-membership.ts` and the crawl `manifest.json` name `all_inlinks.csv`, and `sitemap-membership.test.ts` asserts `source_file` is that name.
- F5. The paid recording's `meta.json` points at the 2026.08.11 crawl manifest.

## Q1 pick: (a)

- Reason: the reviewed trims land now, and the four files add nothing to main (F2). The size check lands last, in `verify-area-collapse`, so the new leaf has time.
- Commands: `akrogon phase technical-seo-spine merge --check`, then `akrogon phase technical-seo-spine merge` with no `--slot` (`phase.ts`: "Operator recovery omits --slot"). The `Test-Change` guard still runs, and the land needs a green merge verify.
- Cost: criterion 3 is unmet at merge. Review-B F3 makes that an operator action, so the dated exception needs the operator's word.
- Rejected (b): a fresh slug repeats plan, implement and review for commits already reviewed.
- Rejected (c): fixtures 3a allows exceptions only for files walk-control or N1-waiting tests need. These readers are kept spine tests. 7.2 MB stays.

## Q2 pick: (i), with product readers untouched

- Tests unpack the bundle into a temp crawl folder, then run the real ingest. Reason: F4. Product scripts reading `.gz` would change `source_file` for a test's sake.
- Cost: one helper call per reader, and no text diffs for these exports.
- Rejected (ii): output changes by design, the paid recording loses its input (F5), and row cuts already failed review (57 false `link_export_incomplete`).

## Pitfalls

- P1. Gzip shrinks the checkout by about 6.9 MB. A clone barely shrinks. Remover: say so in the exception line.
- P2. `capture.ts` stages the hook crawl. Remover: staging unpacks first, proven by hash, no paid run.
- P3. Gzip stores a timestamp. Remover: `gzip -n`, so bytes repeat.
- P4. Gzip can hide any oversized fixture from the cap. Remover: the leaf names these four only.

## Done-criteria for the new leaf

1. The four files are tracked only as `.csv.gz` made with `gzip -n`, each under 512 KB.
2. Each unpacked file's sha256 equals its main blob (recorded).
3. Every reader reaches them through one test helper that unpacks to a temp folder: the six G2B tests, `validate-handoff-schema.test.ts` and `capture.ts` staging. No file under `scripts/` of the skill changes.
4. The real ingest writes the same findings hash before and after (both recorded), with zero `link_export_incomplete`.
5. No paid call. The technical-pack-selection recording and stamp are unchanged.
6. One `Test-Change` line per modified test file.

The leaf joins `verify-area-collapse` `blocked-by`.

## Missing questions

- M1. Does "repo small" mean the checkout or the clone? Gzip helps only the checkout (P1).
- M2. Does the recovery merge need the operator's explicit answer, beyond "keep it moving"?
