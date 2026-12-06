# Brief: technical-seo-fixture-gzip

## What

Store the four link exports that `technical-seo-spine` restored over the 512 KB cap as `gzip -n -9` files, and unpack them only where a test or capture script stages a crawl bundle into a temp folder:
- `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` (2,783,983 bytes)
- `.../modernmedicalfl-g2b-full/raw/all_outlinks.csv` (3,348,165)
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/all_inlinks.csv` (556,097)
- `.../2026.08.11.04.53.58/raw/all_outlinks.csv` (561,063)

Bundle readers on main: `validate-handoff-schema.test.ts`, `test-audit-backlink-portfolio/test/pack-selection.test.ts`, `test-audit-technical-seo/test/{ingest-spider-findings,schema-values,seo-findings-ingest,sitemap-membership}.test.ts` (`ingest-spider-findings.test.ts:20` and `:618` read the G2B `raw/` folder in place), and two capture drivers: `kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts` and G2B's stamped `scripts/capture-page-inventory-ingest.ts` `stageBundle` (`:113-122`). `ingest-recording.test.ts` and `stop-recordings.test.ts` read recordings only. The product ingest, sitemap and schema-values logic, `manifest.json` files, expected outputs, recording data and stamps do not change.

## Why

The technical-seo-cap fork (2026-12-06) let `technical-seo-spine` land with a temporary criterion-3 exception for these four files only. They are byte-identical to main, and dropping rows changes ingest output (57 false `link_export_incomplete`, 21,888 -> 2,273 findings). Gzip ends the exception with identical output: 7,249,308 -> 387,985 bytes in the checkout and release. Git history is unchanged. `verify-area-collapse`'s size check (criterion 5) would otherwise reject them.

## Done-criteria

1. The four paths are tracked only as `.csv.gz` made with `gzip -n -9`, each under 512 KB. No file under either fixture root is over 512 KB. No other file is gzipped.
2. In a temp staging folder, each unpacked file's sha256 equals its main blob (recorded).
3. One shared helper, in a folder the release ships and `tsconfig.skills.json` covers (`.claude/skills/_shared/scripts/` unless the plan names a better existing home), copies a bundle to a temp folder and unpacks its `*.csv.gz` to `*.csv` there. Every surviving test or driver that copies or reads a bundle's `raw/` folder, in-place reads included, uses it. Of the skill's `scripts/`, only `capture-page-inventory-ingest.ts` `stageBundle` changes, and only its staging. `ingest-spider-findings.ts`, `map-sitemap-membership.ts`, `extract-schema-values.ts` and every `manifest.json` stay unchanged. The test that deletes a staged `all_inlinks.csv` still passes: its completeness command exits 1 and names the missing CSV (`seo-findings-ingest.test.ts:203-211`). Nothing unpacks automatically on read.
4. The real `ingest-spider-findings.ts` writes byte-identical findings (same sha256, both recorded) on the G2B bundle before and after. Every surviving bundle-reading test passes with unchanged expect counts (before and after recorded on the leaf's base and head).
5. Both capture drivers stage the unpacked files, shown by staged hashes with no agent launch and no paid call. Recording data and stamps are byte-identical before and after. The edited `capture.ts` driver is the only changed file under the recording folder.
6. The fixture `INDEX.md` and `PROVENANCE.md` say the files are stored gzipped, and how to unpack them. Each modified test file carries one `Test-Change` line.
