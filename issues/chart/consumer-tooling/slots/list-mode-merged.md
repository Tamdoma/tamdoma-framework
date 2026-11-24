# list-mode merged notes (2026-11-24)

## Q1 options
- (a) `pull --list <file>` with a shared `uploadToRunFolder` (A,B,C). Reason: keeps the consumer's command, one upload definition (the profile upload already failed live once for a missing folder, regression note in seo-spider.test.ts) (B,C). Cost: about 60 product lines.
  - Re-fit, not a copy: the consumer's `shared.ts` hunk was made against an older base and does not apply at HEAD, where c2c86e9cb1 moved pulls to scratch staging (`runRemoteCrawl` returns `{ stagedDir, provenance }`) (B,C). A's note that it applies cleanly was wrong: A compared HEAD with cddfcc11, not with the diff's base.
  - The run records that it crawled a list, in `provenance.json`, written by the crawl script; `executeCrawlAndFetch` skips `writeLatestPointer` when the run's own record says list, so `--skip-crawl <list-run-id>` cannot move `latest.json` either (B, signpost 1a). C proposed a `manifest.json` field instead; the provenance field is carried into the manifest anyway. An absent field reads as null on both sides of `stageSkippedRun`'s comparison, so runs recorded before the change still reuse (B P3).
  - Bare `--list` and `--list ""` are refused before any SSH call, as `pull` already does for bare `--skip-crawl` (B,C).
  - The list path must be a non-empty file; refusals run before any local scratch folder or SSH call (C).
  - The uploaded name keeps its extension; Screaming Frog reads the list file by name (C; the user guide line names no format, B).
- (b) inline upload code: rejected, two copies of the mkdir-then-scp order (A,B,C).
- (c) separate `list` command: rejected, a third `executeCrawlAndFetch` caller, a new registry entry and breaks the consumer's command; the command-set test pins four commands (A,B,C).

## Q2 proof
- Pull-boundary cases through the existing `setSeoSpiderRuntimeForTests` seam (A,B,C): T1 list pull uploads to `<run>\list` before the crawl script, the script holds `--crawl-list '<remote path>'` and no `--crawl '<url>'`, the provenance records the list, an existing `latest.json` is byte-identical; T2 `--skip-crawl` of a list run leaves `latest.json` unchanged (fails on the consumer's diff) (B); T3 refusals (`--list` with `--skip-crawl`, missing, directory or empty file, bare `--list`) make no SSH call and create no scratch folder (B,C).
- The helper refactor is proven by the existing approved-profile upload test staying green (B,C).
- Builder unit test from the consumer's diff: dropped, T1 asserts the same line through the real wiring (A,B, signpost 5a). C keeps it.

## Evidence
- Screaming Frog user guide, CLI section, read 2026-11-24: `--crawl-list "list file"`, "Start crawling the specified URLs in list mode"; no format and nothing on combining with `--config` (A,B). C's quote ("specified file", `.txt/.csv/.xlsx`) and C's run ids and 7-8 s timings are not in the guide summary A and B read nor in the seed; not used.
- Seed #799: the consumer ran three list runs on 2026-11-03 with this option (operator-reported, unverified) (A,B,C).
- No VPS identity on this host; neither consumer repo is on this machine (B searched /home/ivan/Work to depth 4).

## Pitfalls
- SF's behaviour with `--crawl-list` plus a saved profile is not observed at charting (B P5, P7). Record in the leaf; named operator step after release: on the first list run compare the manifest's `url_count` with the list's line count (B).
- The consumer stays dirty after the release; one `framework:update --overwrite` there, which now loses nothing (A,B,C).
- `build-redirect-inventory.ts` has an unrelated `--url-list`; README keeps them apart (B).

## Differ
- Where the list fact lives: provenance (B) vs manifest (C). Builder test kept (C) vs dropped (A,B).
