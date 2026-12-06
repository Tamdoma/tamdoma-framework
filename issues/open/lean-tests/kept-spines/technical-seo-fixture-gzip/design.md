# Design: technical-seo-fixture-gzip

## Binding decisions, verbatim

### technical-seo-cap (issues/chart/lean-tests/forks/technical-seo-cap.md)

#### Taken
- Taken 2026-12-06 by A (semi-autopilot; operator via watch t1xw: "technical seo spine failed, consult with c-framework and keep it moving"), after notes and merge (slots/technical-seo-cap-B.md, -C.md, -D.md, -merged.md).
  - Q1 (a): the watch runs the slot-less operator recovery `akrogon phase technical-seo-spine merge`. Exception, dated 2026-12-06 and temporary: `technical-seo-spine` criterion 3 is unmet for the four named link CSVs only, which are byte-identical to main. Every other owned file meets it. The exception ends when `technical-seo-fixture-gzip` lands. That new leaf is blocked by `technical-seo-spine` and `shared-workflow-trim-area` (M3: it edits the same readers after their cases are judged) and joins `verify-area-collapse` `blocked-by`. Reason: the reviewed trims (about 5.7 MB) land now, the repo grows by nothing, and no reviewed work is redone.
  - Q2 (i): `gzip -n -9` per file, unpacked only when tests or capture scripts stage a bundle. Product scripts, `manifest.json`, expected outputs and recording stamps stay unchanged. This saves about 6.9 MB in the checkout and release, not in git history. There is no history rewrite and no paid recapture.
  - Rejected: (b) redoes reviewed work; (c) breaks fixtures 3a; (ii) changes findings and orphans the paid recording's input.

### Fixtures size check (as carried in technical-seo-spine/design.md)

  - 3a: `cheap` fails any tracked test-data file (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`) over 512 KB; the 5 `unit-outcome` walk-control transcripts are listed until lean-walk-control; the check lands in the collapse leaf after the trims; no total cap. Reason: largest kept file after the trims is about 449 KB. Foreclosed: 3b (4 MB then 1 MB).
- 2026-12-04, operator correction at the leaf review (forks/split.md "#### Leaf review", reply "1a | 2a | 3a | 4a"), 3a: the 512 KB check counts tracked test-data files only, not test source code and not `issues/`; the exception list holds the walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader, until those charts.

## Leaf architecture

- One helper under `.claude/skills/_shared/scripts/` (shipped in the release and typechecked by `tsconfig.skills.json`, since `capture-page-inventory-ingest.ts` under the skill's `scripts/` imports it; leaf review B L2, C) copies a crawl bundle to a temp folder and unpacks each `*.csv.gz` to `*.csv` there, with `node:zlib`. It adds no dependency. Every surviving test or driver that copies or reads a bundle's `raw/` folder calls it, in-place reads included (B L4). Replay-only tests are untouched (B L3, D). A reader that today checks a raw `.csv` path before copying checks the staged folder instead (slots/technical-seo-cap-merged.md P5).
- The fixture tree keeps `manifest.json` naming `.csv`. The ingest and sitemap scripts see the same file names and bytes as before (B F4: `source_file` is asserted as `all_inlinks.csv`).
- Proof uses no paid call and no live crawl. The before run is the leaf's base, and the after run is its head.
- Pitfalls, removed as above: P1, the saving is checkout and release size only, with no history rewrite; P2, staging is proven by hash; P3, `-n` gives repeatable bytes; P4, only these four files; P6, there is no unpack on read.

## Exclusions

- No row trimming, no new recording, no change to ingest or sitemap logic, no history rewrite.
- Case verdicts in these test files belong to `shared-workflow-trim-area`, which lands first. This leaf edits only how they stage files.
