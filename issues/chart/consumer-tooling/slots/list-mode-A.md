# list-mode, slot A notes (2026-11-24)

## Q1
1. Pick (a), port as written. The diff removes a copied mkdir+scp block by sharing `uploadToRunFolder` with the profile upload, and the consumer ran it on 2026-11-03 for three real list runs. `integrations/seo-spider/*` and both test files are unchanged since cddfcc11 (`git diff cddfcc11 HEAD` empty), so it applies to HEAD. Cost: one option, about 60 lines.
2. Rejected: (b) keeps two copies of the upload block. (c) copies pull's provenance, download and manifest flow into a second command.
3. Evidence: operator tier, INTAKE.md #799 diff and its 2026-11-03 runs. Better-than-training: Screaming Frog user guide, CLI section, https://www.screamingfrog.co.uk/seo-spider/user-guide/general/#commandlineoptions read 2026-11-24, lists `--crawl-list "list file"`: "Start crawling the specified URLs in list mode" (no stated file format, no statement on combining with `--headless --save-crawl --output-folder`). Inspected: `run-factory-update.ts` refuses a dirty op path regardless of content (Refusal "dirty"), so after the port the consumer still runs `--overwrite` once, and that loses nothing.
4. Pitfalls: the consumer's edited test file still shows dirty after the port; removed by `--overwrite`, which now loses only their test. `--list` with `--skip-crawl` silently reusing old input; removed by the refusal before any SSH call.
5. Missing question: none.

## Q2
1. Pick: one own pull test in `integrations/tests/seo-spider.test.ts` through `setSeoSpiderRuntimeForTests` (the existing fake runtime): the list file reaches `<run>\list`, the crawl script holds `--crawl-list <remote list path>` and no `--crawl <url>`, and `latest.json` is unchanged; plus the `--skip-crawl` refusal and the missing-file error, both before any SSH call. The diff's command-builder unit test is dropped: the pull test asserts the same script line through the real wiring (signpost 5a). Each proof shows one deliberate break red.
2. Rejected: a live VPS crawl (7a, read-only charting; no VPS identity on this host, the host env var lives in a consumer `.env`).
3. Evidence: inspected `integrations/tests/seo-spider.test.ts` pull tests (fake runtime, latest.json assertions).
4. Pitfall: the Screaming Frog flag acceptance is an outside system's acceptance and a key part. No door probe reaches the VPS. The proof record is the consumer's three real runs (seed, 2026-11-03) plus the user guide line, with limits: not re-run by the door, current SF version unobserved.
5. Missing question: none.
