# Brief: list-crawl

## What

`bun run integration seo-spider pull --url <site> --list <file>` crawls only the URLs in a local file with Screaming Frog `--crawl-list` in place of `--crawl <url>`, re-fit to HEAD's scratch-staged pull in `integrations/seo-spider/` (`shared.ts`, `commands/pull.ts`, `README.md`):

1. The list file is uploaded to the run's `list\` folder through one `uploadToRunFolder` helper that also serves the approved-profile upload (create the run subfolder, then upload). The upload keeps the file's base name and extension.
2. The crawl script records the list in `provenance.json` (the list file's base name, or null for a spider crawl). `parseRunProvenance` reads the field with its own reader: absent or null gives null, a non-empty string gives the string, any other value throws. The manifest carries the field.
3. `executeCrawlAndFetch` does not move `latest.json` when the run's provenance names a list, on a fresh pull and on `--skip-crawl <run-id>` alike.
4. Refused before any local scratch folder or SSH call: `--list` with `--skip-crawl`, a bare or empty `--list`, a list path that is missing, not a file, or empty.
5. README documents `--list` and says it is unrelated to `build-redirect-inventory.ts --url-list`.

## Why

Tamdoma/tamdoma-framework#799: a consumer built list mode locally, so `framework:update` refuses `integrations/seo-spider/shared.ts` and `README.md` as dirty, and `--overwrite` would remove a feature the consumer uses. The consumer's diff decides the pointer rule from the CLI flag, so `pull --skip-crawl <list-run-id>` would move `latest.json` to a partial crawl; the run's own record decides it here.

## Done-criteria

1. A list pull uploads the list file into `<run>\list` before the crawl script runs, the crawl script holds `--crawl-list '<run>\list\<name>'` and no `--crawl '<url>'`, the run's provenance and manifest name the list, and a `latest.json` already on disk is byte-identical afterwards. Proof: own test at the `pull` boundary through `setSeoSpiderRuntimeForTests`.
2. `pull --skip-crawl <run-id>` of a run whose provenance names a list leaves `latest.json` byte-identical, and the same command on a run recorded before this change (no list field) still reuses the run and moves `latest.json` as today. Proof: own test through the same seam, the first half red before the change.
3. Each refusal in What 4 exits non-zero with a message naming the problem, makes no SSH call and creates no scratch folder. Proof: own test, one table.
4. A plain pull and an approved-profile pull behave as before: the existing pull tests in `integrations/tests/seo-spider.test.ts` and `seo-spider-shared.test.ts` pass, with only the provenance field-list assertions extended by the new field.
