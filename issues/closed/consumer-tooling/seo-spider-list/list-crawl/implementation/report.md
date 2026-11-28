# Implementation report: list-crawl

Base: `42c14b81ff` (origin/main at refresh). Committed head: `18db8cb2f6` on branch `list-crawl`. Rebase at pass start replayed the planning test commit onto `42c14b81ff` (prior head `4ab73011e5`-era tree, new head `3ec8dfbcc9`); no conflicts.

## Changed files and reasons

- `integrations/seo-spider/shared.ts` (U1, worker commit `45614ecb97` cherry-picked as `5c852516de`): `crawl_list: string | null` on `RunProvenance`/`CrawlManifest` (D1); own reader in `parseRunProvenance` — absent/null → null, non-empty string → trimmed, else throws (D2); `writeManifest` copies the field; new private `uploadToRunFolder` (mkdir sshExec then scpUpload) serving the approved-profile and list uploads (D4); `buildScreamingFrogCommand` emits `--crawl-list '<remote>'` instead of `--crawl '<url>'` when `listRemotePath` is set (D6); `buildCrawlRunScript` writes `crawl_list` into `$provenance` (D3); `runRemoteCrawl` takes `listFileName`; `executeCrawlAndFetch` gains `listPath`, uploads the list to `<run>\list` before the crawl script, passes `listFileName`, and calls `writeLatestPointer` only when `stagedRun.provenance.crawl_list === null` on both branches (D7).
  - Implementation note beyond the plan text: `executeCrawlAndFetch` stamps `crawl_list: null` into the staged `provenance.json` before publish when the remote file lacks the key. The locked manifest↔provenance field test compares via `toEqual`, which distinguishes `null` from a missing key, so the published local record must carry the field for both sides to be `null`. Parsed provenance compare in `stageSkippedRun` is unaffected (`null === null` for pre-change runs). Local copy only; remote files untouched.
- `integrations/seo-spider/README.md` (U3, worker `f5f252b67f` cherry-picked as `9496170d3d`): `--list <file>` option documented (D10) with the `build-redirect-inventory.ts --url-list` distinction.
- `integrations/seo-spider/commands/pull.ts` (U2, worker commit `a99102dc5f`, cherry-picked as `18db8cb2f6`): `--list` parsing; five refusals before `executeCrawlAndFetch` (D8) — `--list`+`--skip-crawl`, bare/empty `--list`, missing path, non-file path, empty file — via one `fs.statSync`; passes `listPath` (D5). Correction at A's check.review: the worker's commit was amended to `f4d716852` adding `.trim()` to `listArg`, but the pre-amend SHA `a99102dc5f` is what got cherry-picked, so landed `pull.ts` passes `listArg` untrimmed. Consequence: a whitespace-padded `--list ' urls.txt '` is refused as missing by `statSync` rather than normalized — still a correct refusal outcome for an invalid path (criterion 3 holds), no criterion broken; recorded as a Nit in review-A.md.
- `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-shared.test.ts` (planning commit `3ec8dfbcc9`): criterion tests and field-list/parse-contract extensions; unchanged this pass.

## Commands run and results

- `akrogon run-check --name u1-shared -- bun test --isolate integrations/tests/seo-spider-shared.test.ts` (worker): `check u1-shared: 0` `check-u1-shared-1795515475904-2917483.log` — 15 pass.
- `akrogon run-check --name u1-skip-crawl -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull --skip-crawl moves latest.json only when the reused run names no list'` (worker): `check u1-skip-crawl: 0` `check-u1-skip-crawl-1795515478212-2918774.log` — green on shared.ts alone (pointer is provenance-driven).
- `akrogon run-check --name u1-existing-pull -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull'` (worker): `check u1-existing-pull: 1` `check-u1-existing-pull-1795515479953-2918975.log` — 26 pass, 2 fail; both failures the committed `--list` tests pending U2 as planned.
- `akrogon run-check --name wave1-landing -- bun test --isolate integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts` (A, head `9496170d3d`): `check wave1-landing: 1` `check-wave1-landing-1795515584127-2928752.log` — 53 pass, 2 fail (the two U2-dependent tests).
- `akrogon run-check --name u2-list-pull -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull --list'` (worker): `check u2-list-pull: 0` `check-u2-list-pull-1795515687708-2938468.log` — 2 pass.
- `akrogon run-check --name u2-suite` (worker): `check u2-suite: 0` `check-u2-suite-1795515689491-2939674.log` — 55 pass.
- `akrogon run-check --name criterion-proof-suite` (A, head `18db8cb2f6`): `check criterion-proof-suite: 0` `check-criterion-proof-suite-1795515721221-2942707.log` — 55 pass, 0 fail. Covers done-criteria 1–4 (criteria 1–3 via the new tests, criterion 4 via the full two-file suite).
- `akrogon verify` (A, head `18db8cb2f6`): `verify leaf 18db8cb2f65a3054499451f005d4ef41837442c1: green` — `checks.cheap` ran `framework:verify:cheap` green (wall time ~2 min, single foreground run).
- Planning reds for the record: `check c1-list-pull: 1`, `check c2-skip-crawl-list: 1`, `check c2-flag-based-break: 1` (deliberate flag-rule break, discarded), `check c3-list-refusals: 1`, `check seo-spider-suite: 1` (4 new-test fails, 51 pass) — all under `implementation/`.

## Proof results per criterion

1. C1 (list pull): `pull --list uploads the file, crawls with --crawl-list and leaves latest.json byte-identical` — green on `18db8cb2f6` in `criterion-proof-suite`.
2. C2 (skip-crawl pointer): `pull --skip-crawl moves latest.json only when the reused run names no list` — green on `18db8cb2f6` (already green at `5c852516de`).
3. C3 (refusals): `pull --list refuses invalid invocations before any scratch folder or SSH call` — green on `18db8cb2f6`.
4. C4 (unchanged pulls): suite `55 pass 0 fail` on `18db8cb2f6` in `criterion-proof-suite`; `framework:verify:cheap` green via `akrogon verify`.

## Worker returns

- U1 (`list-crawl-u1`): commit `45614ecb97`, must-pass commands green; one flagged addition (provenance null-stamp) reviewed and kept — required by the locked field comparison, recorded above. Worktree removed.
- U3 (`list-crawl-u3`): commit `f5f252b67f`, doc-only, no tests apply. Worktree removed.
- U2 (`list-crawl-u2`): commit `a99102dc5f` → amended `f4d716852`, both suite commands green. Worktree removed. No mismatches; no paid calls; no secrets touched.

## Known limitations / unverified criteria

- Screaming Frog's live behavior with `--crawl-list` (file format, interaction with a saved `--config` profile) is unobserved by design — the leaf proves the command sent, not SF's handling; charting proof P-list-1 records the consumer's three operator-reported list runs and the user guide line.
- `pull --list --config <approved>` uploads both files and passes `--config` with `--crawl-list`; the combination is unexercised by a test (not a criterion) and unverified against a real SF install.
- Operator step named in the design remains post-release: `framework:update` then `--overwrite` in the reporting consumer; compare `manifest.url_count` to list line count on first list run.

## check.fix repairs (2026-11-24)

B's review repaired F2 (criterion-1 test strengthened: literal mkdir target and `crawl_list = 'urls.txt'` producer assertion, commit `2d1551dea`) and F4 (README artifact-tree pointer wording, `35cacfede`); F1 and F3 came `Handed to A` needing code change plus a case each.

- **F1 — caller-relative `--list` resolution.** Reproduction committed first: `320b08f8e` (`Test-Change` citing criterion 1). Red on `35cacfede`: `check f1-relative-path-red: 1 check-f1-relative-path-red-1795516287248-3055796.log` — scp `localPath` stayed `exports/urls.txt` while stat resolved the caller's file. Repair `090dde783b` (worker `c70d985ea`): `path.resolve(listArg)` once feeds both `statSync` and `listPath`. Green: `check f1-relative-path-green: 0` (worker log `check-f1-relative-path-green-*`, `check-f1-suite-*` 41 pass).
- **F3 — `crawl_list` basename verbatim.** Reproduction committed first: `fad9918f1` (`Test-Change` citing criterion 1). Red on `35cacfede`: `check f3-basename-red: 1 check-f3-basename-red-1795516289191-3055986.log` — reader trimmed ` urls.txt` to `urls.txt`. Repair `0ac76d241f` (worker `f470f204a6`): `crawlList()` returns `value` verbatim, whitespace-only throw kept; plan.md `## Implementation notes` records the D2 correction (trim → verbatim per design decision 1). Green: `check f3-basename-green: 0`, `check f3-suite: 0` (16 pass).
- Final proof on `0ac76d241f` (after refresh, no rebase movement): `check fix-criterion-suite: 0 check-fix-criterion-suite-1795516356783-3064766.log` — 57 pass, 0 fail (all four criteria plus the two new cases); `verify leaf 0ac76d241f700c3928be72a545a9d45c43d82a3e: green`.
- No operator actions open; no merge-exit handoff.

No lessons added: no new mechanism-level failure occurred.
