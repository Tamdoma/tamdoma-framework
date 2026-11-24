# List-mode crawls in seo-spider (#799)

## Question

Q1. How does `integrations/seo-spider` ship list-mode crawls so a consumer's `--list <file>` edit stops blocking `framework:update`?

- (a) Port the consumer's diff from INTAKE.md as written: `pull --list <file>` crawls with Screaming Frog `--crawl-list`, uploads the file to the run's `list\` folder through one `uploadToRunFolder` helper shared with the approved-profile upload, leaves `latest.json` unmoved, refuses `--skip-crawl`, errors on a missing file, README line and a command-builder test.
- (b) Port the behavior but keep the profile upload's inline code (no shared helper).
- (c) A separate `seo-spider list` command instead of a `pull` option.

Q2. What proves it, given signpost 7a's read-only charting and no Screaming Frog VPS call?

### Carries

- Signposts: forks/signposts.md (A's picks 1a-9a; 5a test rule, 7a read-only charting proofs, 8a new walks only).
- Opening map G7 (issues/chart/merge-suite-truth/slots/map-merged.md): port the list option (A,B,C); #799 VPS recorded as Fog under 7a unless a fork needs a live crawl.
- Operator instruction (INTAKE.md `## Source: operator 2026-11-23 /chart-issues`), verbatim, scope every chart of this session.

## Findings

Blind notes slots/list-mode-{A,B,C}.md, merged slots/list-mode-merged.md, rebuttals slots/forks-rebuttal-{B,C}.md, final shape slots/final-shape.md, focused checks slots/final-check-{B,C}.md (2026-11-24).

- The consumer's `shared.ts` hunk was made against an older base and does not apply at HEAD: c2c86e9cb1 (already in release cddfcc11) moved pulls to scratch staging (B, confirmed by A: `git merge-base --is-ancestor c2c86e9cb1 cddfcc11` true). The port is a re-fit.
- `writeLatestPointer` runs after both the fresh and the `--skip-crawl` branch, and in the skip branch only `provenance.json` comes from the run itself, so a list fact kept only in the manifest or the CLI flag lets `--skip-crawl <list-run-id>` move `latest.json` (B; C yields).
- `parseRunProvenance` reads nine named keys and drops any other key; `nullableString` throws on an absent key, so the new field needs its own reader (B,C final check).
- A flag with no value parses as `true` (`integrations/_runner.ts`), so a bare `--list` would run a full crawl (B,C).
- Screaming Frog user guide, CLI section, https://www.screamingfrog.co.uk/seo-spider/user-guide/general/ read 2026-11-24: `--crawl-list "list file"`, "Start crawling the specified URLs in list mode"; no file format, nothing on combining with `--config` (A,B). C's run ids, timings and format quote were not in the guide or the seed and are not used (C accepted).
- `run-factory-update.ts` refuses a dirty op path whatever its content, and `--overwrite` covers every local edit at once (A,B).

## Charting proofs

- P-list-1, operation: Screaming Frog CLI `--crawl-list <file>` in place of `--crawl <url>` with `--headless --save-crawl --output-folder`. Record: the reporting consumer's three real list runs on 2026-11-03 through `bun run integration seo-spider pull --url <site> --list <file>` on its own VPS identity (seed #799, operator-reported, unverified), plus the user guide line above. Version: the consumer's SF install, not stated. Cleanup: none (no door call). Limits: not run by the door; no VPS identity on this host (the host env var lives in a consumer `.env`, and neither consumer repo is on this machine); SF's handling of a saved profile in list mode and the current SF version are unobserved. No paid call.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-24. Not operator words.

Q1: (a), re-fit to HEAD. Binding decisions:
1. The crawl script writes the list fact into `provenance.json` (the list file's base name, or null). `parseRunProvenance` reads it with its own reader: absent or null gives null, a non-empty string gives the string, any other value throws; it still returns only its known fields. The manifest carries the field. `executeCrawlAndFetch` skips `writeLatestPointer` when the run's provenance names a list, on fresh and `--skip-crawl` runs alike.
2. One `uploadToRunFolder` serves the approved-profile and list uploads (create the run subfolder, then upload); the list upload keeps the file's base name and extension.
3. Refused before any local scratch folder or SSH call: `--list` with `--skip-crawl`, a bare or empty `--list`, a list path that is missing, not a file, or empty.
4. README documents `--list` and keeps it apart from `build-redirect-inventory.ts --url-list`.
Reason: one home for "this run crawled a list" at its producer (signpost 1a); one upload definition (3a; the profile upload already failed live once for a missing folder); the consumer's command line is kept, so `--overwrite` loses nothing of the feature.
Rejected: (b) two copies of the mkdir-then-scp order; (c) a third `executeCrawlAndFetch` caller, a new registry entry, and the command-set test pins four commands; the consumer's flag-based pointer rule (hole on `--skip-crawl`); a manifest-only field (C first, then yielded).

Q2: pull-boundary cases through the existing `setSeoSpiderRuntimeForTests` seam: list pull (upload to `<run>\list` before the crawl script; `--crawl-list '<remote path>'` and no `--crawl '<url>'`; provenance names the list; an existing `latest.json` byte-identical), `--skip-crawl` of a list run (latest.json unchanged; red on the consumer's diff), refusal table (zero SSH calls, no scratch folder). The existing approved-profile upload test proves the helper. The consumer's builder unit test is not ported (signpost 5a). Rejected: a live VPS crawl (7a); a recorded list-run fixture (none exists).
Operator step after release (named, not a leaf criterion): in the reporting consumer run `framework:update` without the flag, confirm the stop list names only the seo-spider files, then `--overwrite`; on the first list run compare the manifest's `url_count` with the list's line count.
Standing dissent: none (C yielded on both points).
