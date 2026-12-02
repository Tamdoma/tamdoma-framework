# Sub-brief 1: derived crawl status and parser move

## 1. Goal

Implement plan decisions D1-D5 of the leaf `spider-derived-crawl-status`: the seo-spider manifest `status` is derived from the crawl's own export instead of hard-coded, `latest.json` stops moving on a failed crawl, `pull`/`resolve` report `ok: false` on failure, and `parseInternalAllCsv` moves into `integrations/seo-spider/shared.ts` so one parser reads the file.

## 2. Numbered acceptance criteria

1. `summarizeCrawl` in `integrations/seo-spider/shared.ts` derives from `raw/internal_all.csv` using `parseInternalAllCsv`: `failed` when the file is missing, zero bytes, header only (zero data rows), has no `Status Code` column, or no data row's `Status Code` is an ASCII number of 100 or more (`/^\d+$/` on the trimmed field, `parseInt` >= 100); `complete` when at least one row reaches. `failure_reason` names which case hit, e.g. `internal_all.csv is missing` / `internal_all.csv is zero bytes` / `internal_all.csv has no data rows` / `internal_all.csv has no Status Code column` / `no row reached a URL (…)`. No broad catch: the missing case comes out of an explicit existence check, the rest out of the parser's result shape.
2. `writeManifest` always writes `manifest.json`; `CrawlManifest.status` is `'complete' | 'failed'` with `failure_reason` a non-blank string present on `failed` and absent (undefined key) on `complete`, so complete manifests serialize without the key.
3. `executeCrawlAndFetch` writes `latest.json` only when `provenance.crawl_list === null` AND `manifest.status === 'complete'`; the existing `crawl_list` condition stays. The run directory always stays on disk.
4. `pull` and `resolve` return `ok: result.manifest.status === 'complete'`; on `failed` the result's `crawl` object also carries `failure_reason` copied from the manifest. They never throw for a failed export.
5. `parseInternalAllCsv` moves verbatim from `integrations/pagespeed/shared.ts` to `integrations/seo-spider/shared.ts` with exactly one structural change: a zero-byte/recordless input returns `{ header: [], rows: [] }` instead of throwing `internal_all.csv is empty`. The BOM strip and quoting behavior do not change. `integrations/pagespeed/shared.ts` imports it from `../seo-spider/shared` (it already imports `getSeoSiteArtifactRoot` from there — extend that import) and the local copy is deleted. `listEligibleUrls` behavior does not change.
6. `url_count` keeps its meaning (row count of internal_all.csv) and `countCsvRows` stays untouched for every file's row counts.

The planned tests are already committed on the leaf branch (commit `0359b5794f`, present in your worktree) and are yours only to run, never to write or edit. A test that is wrong or stays red once your code is correct is a mismatch you return, never a test fix.

## 3. Read-first list

- `integrations/seo-spider/shared.ts` — `writeManifest` (~line 700), `summarizeCrawl` (~line 690), `executeCrawlAndFetch` (~line 1220), `CrawlManifest` (~line 40), `countCsvRows`/`collectManifestFiles`
- `integrations/seo-spider/commands/pull.ts` and `integrations/seo-spider/commands/resolve.ts` — result shapes
- `integrations/pagespeed/shared.ts` — `parseInternalAllCsv` at line 387 (the move source), `listEligibleUrls` at line 450
- `integrations/tests/seo-spider.test.ts` — helpers `fakeRunDownload` / `writeInternalAllReplacement` / `expectFailedPull` / `seedDecoyLatest` and the new red cases in the `seo-spider pull and resolve` describe block; run them to see exact expectations
- `integrations/tests/seo-spider-shared.test.ts` — the two writeManifest derivation cases
- `integrations/tests/pagespeed.test.ts` — the parser ownership scan and the eligibility case
- `integrations/tests/runner.test.ts` — the subprocess exit-mapping case (should already be green on base; it must stay green)
- `integrations/docs/integration-contract.md` — command result contract
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing

## 4. Change list and needed interfaces

Files you own and may edit (nothing else):

- `integrations/seo-spider/shared.ts` — add `parseInternalAllCsv` (moved, with the zero-byte shape change); derive outcome in `summarizeCrawl`; widen `CrawlManifest`; set `failure_reason` in `writeManifest`; gate the `writeLatestPointer` call in `executeCrawlAndFetch` on `manifest.status === 'complete'`
- `integrations/seo-spider/commands/pull.ts` — `ok` derived, `failure_reason` carried on the `crawl` object when failed
- `integrations/seo-spider/commands/resolve.ts` — same
- `integrations/pagespeed/shared.ts` — import `parseInternalAllCsv` from `../seo-spider/shared`, delete the local definition

Interfaces:

```ts
export function parseInternalAllCsv(csv: string): { header: string[]; rows: string[][] }
// integrations/seo-spider/shared.ts — exported; pagespeed imports it
export interface CrawlManifest {
  // ... all unchanged fields
  status: 'complete' | 'failed';
  failure_reason?: string; // non-blank on failed, absent on complete
}
// pull/resolve result.crawl gains failure_reason: string only when ok is false
```

Chunks that must land first: none — you are wave 1, created at commit `0359b5794f` (`git worktree add --detach` at the leaf HEAD).

Your worktree: `/home/ivan/.akrogon/worktrees/framework/spider-derived-crawl-status-u1` — work only there.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file (`integrations/tests/**`, anything under `fixtures/`): tests are locked after planning; a wrong or red planned test is a mismatch returned with evidence. Exception: none.
- Do not touch `integrations/_runner.ts` (the exit mapping already exists), `countCsvRows`, `collectManifestFiles`' row counting, or any file outside your owned four. Reason: they are out of leaf scope or other units' surface. Exception: none — return a mismatch instead.
- Do not add a reached-count field to the manifest, a doctor step, or any preflight: the design explicitly excludes them. Exception: none.
- Do not use a broad try/catch or a fallback around parsing: the failure cases must come out of explicit checks and the parser's result shape (design B5/B6). Exception: none.
- Do not delete or weaken any existing assertion, fixture or recorded output. Exception: none — return a mismatch with evidence if one looks wrong.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base, use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 0359b5794f` and make the unit's single returned commit once.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant (simpler command, configured runner, read/edit tool); when nothing answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` with the id from the `run` line.

## 6. Ordered steps

1. Run the new red tests and read their exact failures: `bun test --isolate integrations/tests/seo-spider.test.ts` from your worktree root. Expect 8 failing cases around the derived failed status.
2. Move `parseInternalAllCsv` into `integrations/seo-spider/shared.ts` with the zero-byte shape change; export it. Update `integrations/pagespeed/shared.ts` to import it and delete the local copy.
3. Implement the derivation in `summarizeCrawl` (or `writeManifest` — wherever fits the existing structure best; `summarizeCrawl` currently returns `{ files, urlCount, errorCount }`, extend its return or the manifest assembly so the decision is made once). Explicit existence check for the missing file; read and parse for the rest.
4. Widen `CrawlManifest`, set `status`/`failure_reason` in `writeManifest`, gate `latest.json` in `executeCrawlAndFetch`.
5. Derive `ok` and carry `failure_reason` in `pull.ts` and `resolve.ts`.
6. Run your targeted tests (section 7) until green. The pre-existing cases (42 passing on base) must all stay green — especially the pull/skip-crawl/resolve tests whose fixture rows carry status 200.
7. Run `bun test --isolate integrations/tests/runner.test.ts` — the subprocess exit-mapping case must stay green (it was green on base).
8. Commit your product changes as one commit on the detached HEAD in your worktree, with a message naming the leaf slug, and `git reset --soft` cleanup if you made intermediate commits (see section 5).

Advisory size: 4 files, under 40 turns. Clearly beyond it: return a mismatch with evidence.

## 7. Commands

Run these targeted commands only, never `akrogon verify` and never the full suite:

```
bun test --isolate integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts
bun test --isolate integrations/tests/pagespeed.test.ts
bun test --isolate integrations/tests/runner.test.ts
```

If dependency install is needed in the worktree first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

## 8. Done-when, evidence and report

Done when: all four targeted test files pass in your worktree, you have one commit containing exactly the product changes (no test files, no fixtures), and you return the commit ID.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; paste at most a short excerpt.

End the report with these fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
