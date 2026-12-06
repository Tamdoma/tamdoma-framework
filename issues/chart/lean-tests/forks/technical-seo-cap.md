# technical-seo-spine: four link CSVs over the 512 KB cap

## Question

1. `technical-seo-spine` stopped `failed` at check.repair (review-B.md F3, 2026-12-06): criterion 3 asks for no owned fixture file over 512 KB and the same consuming output before and after the trim. Four link exports cannot meet both by dropping rows, because ingest emits one finding per row and sitemap membership reads the row census (trimming gave 57 false `link_export_incomplete` and 21,888 -> 2,273 findings). Repair 39d03031a1 restored them byte-identical to main. How does the leaf move on?
   - (a) Operator recovery `akrogon phase technical-seo-spine merge` now, landing the other trims; a dated exception for the four files is recorded in this chart (they are unchanged from main, so the repo grows by nothing); a new leaf brings the four files under 512 KB and joins `verify-area-collapse` `blocked-by`, whose size check (criterion 5) would otherwise reject them.
   - (b) Retire `technical-seo-spine` and hand off a fresh slug whose criterion 3 authorizes a compact fixture form plus the reader changes, its plan carrying the existing branch commits (bc37263399, f531ab6023, 39d03031a1 after rebase).
   - (c) Permanent exception: merge as is and list the four files in `verify-area-collapse`'s size-check exceptions (about 7.2 MB stays).
2. What compact form do the four files take, in whichever leaf does it?
   - (i) Gzip in the tree, readers and the capture script decompress: output identical; 2,783,983 -> 92,019 and 3,348,165 -> 263,775 bytes measured; git already zlib-compresses blobs, so `.git` barely shrinks and only the checkout does.
   - (ii) A coherent page subset of each whole crawl bundle (every export cut to the same pages), expectations re-derived from the real ingest: real shrink, output changes by design, and the 2026.08.11 hook crawl is the staged input of the paid technical-pack-selection recording, so its recording no longer matches its input.
   - (iii) Other.

### Carries

- Intake: watch t1xw 2026-12-06, operator's words: "technical seo spine failed, consult with c-framework and keep it moving"; the operator wants the repo small; the watch recommended O2 (compact fixtures plus reader changes).
- Locks: fixtures 3a with the 2026-12-04 correction (the 512 KB check counts tracked test-data files; the exception list holds walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader); a later change to a handed-off contract is new intake, not an edit to emitted contracts; trimming deletes expectations only with the reason recorded.
- Leaf: issues/open/lean-tests/kept-spines/technical-seo-spine/ (brief.md, design.md, plan.md, review-B.md F3, implementation/criterion3-evidence.txt, report.md); worktree /home/ivan/.akrogon/worktrees/framework/technical-seo-spine.
- Files: `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` 2,783,983; `.../all_outlinks.csv` 3,348,165; `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/all_inlinks.csv` 556,097; `.../all_outlinks.csv` 561,063.
- Readers of the G2B bundle: test-audit-technical-seo/test/{ingest-spider-findings,ingest-recording,seo-findings-ingest,sitemap-membership,stop-recordings}.test.ts and test-audit-backlink-portfolio/test/pack-selection.test.ts.

## Findings

- B, C, D converged on Q1 (a) and Q2 (i): slots/technical-seo-cap-merged.md. `akrogon phase technical-seo-spine merge --check` answered `ok` (2026-12-06).

## Taken
- Taken 2026-12-06 by A (semi-autopilot; operator via watch t1xw: "technical seo spine failed, consult with c-framework and keep it moving"), after notes and merge (slots/technical-seo-cap-B.md, -C.md, -D.md, -merged.md).
  - Q1 (a): the watch runs the slot-less operator recovery `akrogon phase technical-seo-spine merge`. Exception, dated 2026-12-06 and temporary: `technical-seo-spine` criterion 3 is unmet for the four named link CSVs only, which are byte-identical to main. Every other owned file meets it. The exception ends when `technical-seo-fixture-gzip` lands. That new leaf is blocked by `technical-seo-spine` and `shared-workflow-trim-area` (M3: it edits the same readers after their cases are judged) and joins `verify-area-collapse` `blocked-by`. Reason: the reviewed trims (about 5.7 MB) land now, the repo grows by nothing, and no reviewed work is redone.
  - Q2 (i): `gzip -n -9` per file, unpacked only when tests or capture scripts stage a bundle. Product scripts, `manifest.json`, expected outputs and recording stamps stay unchanged. This saves about 6.9 MB in the checkout and release, not in git history. There is no history rewrite and no paid recapture.
  - Rejected: (b) redoes reviewed work; (c) breaks fixtures 3a; (ii) changes findings and orphans the paid recording's input.
- Correction 2026-12-06 (operator, relayed by the akrogon door t57w: "d3 - tell it what to do there", the door chose for the operator): Q1 now reads (c), a permanent exception. The four link CSVs (`.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` and `all_outlinks.csv`, and `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/all_inlinks.csv` and `all_outlinks.csv`) stay at their main bytes, over 512 KB, with no compact fixture and no reader change. Reason (t57w): they are byte-identical to main, so the repo does not grow, and they carry output rows that ingest emits; a compact form is new scope and risk to save about 7 MB. Q2 is void. `technical-seo-fixture-gzip` is retired (retired/technical-seo-fixture-gzip) and leaves `verify-area-collapse` `blocked-by`. `verify-area-collapse` criterion 5's exception list carries these four files, each with its readers (Carries list above), with no end date. This corrects fixtures 3a for these four files only.
