# Plan: list-crawl

Port the consumer's `pull --list <file>` list-mode crawl into `integrations/seo-spider/`, re-fit to HEAD's scratch-staged pull. Sources: `brief.md`, `design.md` (binding decisions verbatim from `issues/chart/consumer-tooling/forks/list-mode.md` `## Taken`).

## Decisions

- **D1 — field name `crawl_list`.** Provenance and manifest field holding the list file's base name, or `null` for a spider crawl. Design leaves the name to the plan; `crawl_list` matches the Screaming Frog flag it records (`--crawl-list`).
- **D2 — `parseRunProvenance` reader.** `crawl_list` gets its own reader, not `nullableString`: absent key or `null` gives `null`, a non-empty string gives the trimmed string, any other value (number, object, empty string) throws `Could not parse provenance: missing or invalid crawl_list`. Absent must read `null` so pre-change provenance parses; `stageSkippedRun`'s `Object.keys(provenance)` field compare then sees `null === null` for old runs (criterion 2 second half). `RunProvenance` and `CrawlManifest` gain `crawl_list: string | null`; `writeManifest` copies it like the other provenance fields.
- **D3 — provenance emission.** `buildCrawlRunScript` gains `listFileName?: string`; the PowerShell `$provenance` ordered map gains `crawl_list = '<name>'` or `$null`. The run's own record carries the fact (design decision 1; the consumer's flag-based pointer rule was rejected for its `--skip-crawl` hole).
- **D4 — one `uploadToRunFolder`.** New private helper in `shared.ts`: `uploadToRunFolder({ runtime, sshParams, remoteRunRoot, remoteRunRootScp, remoteSubfolder, localPath })` — `sshExec` one PowerShell `New-Item -ItemType Directory -Force -Path '<remoteRunRoot>\<remoteSubfolder>'` (throw on non-zero exit naming the upload, mirroring today's profile-mkdir error), then `runtime.scpUpload({ ...sshParams, localPath, remotePath: '<remoteRunRootScp>/<remoteSubfolder>' })`. The existing approved-profile block in `executeCrawlAndFetch` is replaced by a call with `remoteSubfolder: 'profile'`; the list upload calls it with `remoteSubfolder: 'list'` (design decision 2; the mkdir-then-scp order has failed live once already).
- **D5 — list flag through the pull boundary.** `pull.ts` reads `ctx.args['list']` (a flag with no value parses as `true` in `_runner.ts`), validates per D8, and passes `listPath` into `executeCrawlAndFetch`. `CrawlExecutionOptions` gains `listPath?: string`. `resolve` does not pass it (design exclusions).
- **D6 — remote wiring.** In `executeCrawlAndFetch`, when `listPath` is set (fresh pull only — `--skip-crawl`+`--list` is refused upstream), `uploadToRunFolder` runs before `runRemoteCrawl`, so the upload's mkdir sshExec and scpUpload precede the crawl script's sshExec. `runRemoteCrawl` gains `listFileName`; when set, `buildScreamingFrogCommand` emits `--crawl-list '<remoteRunRoot>\list\<listFileName>'` in place of `--crawl '<url>'` (`--crawl` never appears in that command), and `buildCrawlRunScript` writes `crawl_list = '<listFileName>'`. All other flags (`--headless --save-crawl --output-folder`, tier flags, `--config`, `--auth-config`) are unchanged.
- **D7 — pointer rule.** `writeLatestPointer` is skipped when `stagedRun.provenance.crawl_list !== null`, on the fresh and `--skip-crawl` branches alike; the check reads the parsed provenance (fresh: emitted by the script; skip: downloaded from the run), never the CLI flag.
- **D8 — refusals in `pull.ts`, before `executeCrawlAndFetch`.** Refused with a named message, so no scratch folder (`fsp.mkdir`/`mkdtemp` inside `executeCrawlAndFetch`) and no SSH call can run: `--list` combined with `--skip-crawl`; `--list` parsing as `true` (bare) or an empty/whitespace string (one bare/empty message); `fs.statSync` throws (missing path); `!stat.isFile()` (not a file — a directory is not a file); `stat.size === 0` (empty file). File checks use `statSync` once so a path that exists but is not a file cannot pass the size check.
- **D9 — open question resolved: no reader lists `crawls/` directly.** Verified 2026-11-24: `project.ts` reads only `loadLatestManifest` (follows `latest.json`); `pagespeed/shared.ts` `runDirFor`, `build-redirect-inventory.ts` `resolve(runId, ...)`, and `commands/resolve.ts` all take runs by explicit id or through `latest.json`; no `readdir` of a site `crawls/` root exists outside tests. Skipping `latest.json` fully hides list runs from `latest.json` followers — the intended effect.
- **D10 — README only.** `integrations/seo-spider/README.md` documents `--list` under `pull` options and says it is unrelated to `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts --url-list`. `docs/spider-config.md` and `docs/test-guide.md` name no pull flags; `integrations/docs/README.md` is a contract index — all unaffected.

## Read-first

- `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch` (~line 1240), `runRemoteCrawl` (~805), `buildScreamingFrogCommand` (~545), `buildCrawlRunScript` (~720), `parseRunProvenance` (~295), `writeManifest` (~700), `writeLatestPointer` (~730), `stageSkippedRun` (~880), approved-profile upload block (~1280).
- `integrations/seo-spider/commands/pull.ts` — flag parsing pattern (`--skip-crawl` refusal).
- `integrations/tests/seo-spider.test.ts` — `setSeoSpiderRuntimeForTests` seam, `fakeRunDownload`, `decodePs`, `makeProvenance`, `scratchResidue`, approved-profile upload test (~1290).
- `integrations/tests/seo-spider-shared.test.ts` — `parseRunProvenance` and manifest-field tests.
- `issues/chart/consumer-tooling/forks/list-mode.md` — binding decisions and charting proof P-list-1.
- `docs/reference-index.md` → `integrations/docs/README.md`; `learnings/LESSONS.md` (no lesson names this mechanism).

## Checklist

### Wave 1

- **U1 — `integrations/seo-spider/shared.ts`.** D1, D2, D3, D4, D6 (remote wiring inside `runRemoteCrawl`/`executeCrawlAndFetch`), D7. `CrawlExecutionOptions.listPath` added here so U2 typechecks. No shared test resource; no prerequisite.
- **U3 — `integrations/seo-spider/README.md`.** D10. Disjoint paths, no prerequisite — may share wave 1.

### Wave 2

- **U2 — `integrations/seo-spider/commands/pull.ts`.** D5, D8. Calls `executeCrawlAndFetch` with the `listPath` option declared by U1; U2's code does not typecheck until U1 lands, so it goes in the later wave.

### Affected docs

- `integrations/seo-spider/README.md` — `--list` option documented (U3). No other agent or human doc affected: `integrations/seo-spider/docs/*.md` name no pull flag set, `integrations/docs/README.md` is a contract index, `integrations/_runner.ts` parses `--list` generically.

## Interfaces

- `CrawlExecutionOptions.listPath?: string` — local path to the URL list, validated by the caller.
- `uploadToRunFolder` — signature in D4; private to `shared.ts`.
- `buildScreamingFrogCommand` — `options.listRemotePath?: string`; emits `--crawl-list '<listRemotePath>'` instead of `--crawl '<url>'` when set.
- `buildCrawlRunScript` — `options.listFileName?: string`; emits `crawl_list` in `$provenance`.
- `runRemoteCrawl` — `options.listFileName?: string`; computes `listRemotePath = joinRemoteWindowsPath(remoteRunRoot, 'list', listFileName)`.
- `RunProvenance.crawl_list: string | null`; `CrawlManifest.crawl_list: string | null`.
- `pull` command — `listPath` resolved from `ctx.args['list']` and passed to `executeCrawlAndFetch`.

## Criterion proofs

Runner is the repo's `bun:test` (`toolkits.typescript: bun:test`, `test:integrations` = `bun test --isolate ./integrations/`). Each new test runs through `akrogon run-check --name <label> -- bun test --isolate integrations/tests/<file> -t <name>`.

### Criterion 1 — list pull (upload → `--crawl-list` → provenance/manifest → latest.json byte-identical)

New test `pull --list uploads the file, crawls with --crawl-list and leaves latest.json byte-identical` in `integrations/tests/seo-spider.test.ts` at the `pull` boundary via `setSeoSpiderRuntimeForTests`: seed a `latest.json` sentinel (`decoy-run`), a temp list file `urls.txt`, a shared order array recording `ssh-mkdir`, `ssh-crawl`, `scp-upload` events (mkdir sshExec identified by `New-Item`; crawl by `--crawl-list`), assert upload local path basename/extension `urls.txt` + remote `<run>/list`, order `[ssh-mkdir, scp-upload, ssh-crawl]`, crawl script holds `--crawl-list '<run>\list\urls.txt'` and no `--crawl '`, provenance/manifest `crawl_list === 'urls.txt'`, `latest.json` byte-identical, `scratchResidue() === []`.
- Observation: decoded sshExec scripts, scpUpload calls, `seo/example-com/crawls/<run>/{provenance,manifest}.json`, `latest.json` bytes. Catches: consumer-parity porting drift (wrong flag, missing upload, flag-only list record). Size: seconds. Rerun trigger: any change to `shared.ts`, `pull.ts`.
- Red at planning: `check c1-list-pull: 1 implementation/check-c1-list-pull-1795514815627-2306117.log` — HEAD records no upload events; `events` held `['ssh-crawl']` against `['ssh-mkdir','scp-upload','ssh-crawl']`.
- Condition cases (each shown red at planning):
  - Upload before crawl script: missing-feature red above (no upload happens at all); order bound by the shared event array.
  - No `--crawl '<url>'`: missing-feature red above — same test asserts `--crawl-list` presence and `--crawl` absence together; a builder emitting both flags fails the second assertion.
  - Provenance and manifest name the list: missing-feature red — `parseRunProvenance` drops the unknown key and the manifest lacks the field (the suite run below fails the `crawl_list` assertions in both files).
  - `latest.json` unmoved from the run's record: covered by C2's two reds below (missing-feature and flag-variant break on the identical byte-assertion).

### Criterion 2 — `--skip-crawl` pointer decision from the run's record

New test in `integrations/tests/seo-spider.test.ts` table: (a) `--skip-crawl` of a run whose fake provenance carries `crawl_list: 'urls.txt'` → `latest.json` sentinel byte-identical; (b) `--skip-crawl` of a pre-change run (no `crawl_list` key) → run reused, `latest.json` rewritten to `crawls/<runId>`.
- Observation: `latest.json` bytes after each pull through the same seam. Catches: a `latest.json` follower served a partial list crawl as "latest" (the #799 hole). Size: seconds. Rerun trigger: any change to `executeCrawlAndFetch`/`stageSkippedRun`/`parseRunProvenance`.
- Red at planning: (1) missing-feature `check c2-skip-crawl-list: 1 implementation/check-c2-skip-crawl-list-1795514817835-2306371.log` — HEAD parses and drops `crawl_list`, so the pointer moved unconditionally and the byte-identical assertion failed. (2) Deliberate break `check c2-flag-based-break: 1 implementation/check-c2-flag-based-break-1795514851760-2320258.log` — temp edit encoded the rejected flag rule (`writeLatestPointer` skipped only when `options.listPath` is set); on the skip path `listPath` is never set, so half (a) failed at the same byte-identical assertion while a flag-decided implementation would pass a fresh-pull-only check — the pointer must read the run's record. Temp edit discarded.
- Condition cases:
  - List run: pointer not moved — the two reds above.
  - Pre-change run: `crawl_list` absent parses `null`, field compare `null === null` does not refuse, pointer still moves — green on HEAD in the suite run (half-(b) assertions hold before and after the change).
  - `stageSkippedRun` false-refusal on old runs: cannot break — `provenance.crawl_list` and `localProvenance.crawl_list` both parse to `null` for pre-change runs (D2 reader), so no differing field is found.

### Criterion 3 — refusals before scratch or SSH

New table test in `integrations/tests/seo-spider.test.ts`: `--list`+`--skip-crawl`; `--list` bare (`true`); `--list` empty/whitespace; missing path; path that is a directory; empty file. Each: `rejects.toThrow` matching a problem-naming message, `sshCalls === []`, `scpCalls === []`, `scratchResidue() === []` (the artifact `crawls/` mkdir inside `executeCrawlAndFetch` is also unreachable — assert no `seo/example-com` tree appears).
- Observation: thrown messages and zero-call/zero-dir counters. Catches: refusals dropped below `executeCrawlAndFetch` (scratch already made) or past flag parsing (bare `--list` = `true` running a full crawl). Size: seconds. Rerun trigger: any change to `pull.ts` arg handling.
- Red at planning: `check c3-list-refusals: 1 implementation/check-c3-list-refusals-1795514819132-2306536.log` — `--list` is ignored on HEAD, so the `--list`+`--skip-crawl` case crawled (sshExec called, remote-provenance error) instead of refusing; the table fails at its first case. No case can go green without a refusal.

### Criterion 4 — plain and approved-profile pulls unchanged

No new test. Existing suites prove it: `akrogon run-check --name seo-spider-suite -- bun test --isolate integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts`. Two test edits ride with the test commit: the manifest↔provenance field loop in `pull crawls into an integration-named run folder…` gains `'crawl_list'`; the `parseRunProvenance returns the nine fields…` test in `seo-spider-shared.test.ts` is renamed to `ten fields` and gains the D2 reader contract (`crawl_list` absent → null, non-empty string → string, number → throw). Both edits are the "only the provenance field-list assertions extended" the criterion names.
- Observation: suite exit status. Catches: regressions to plain/approved-profile pulls and old-run provenance parsing. Size: seconds. Rerun trigger: any change to `shared.ts` or `pull.ts`.
- Suite run at planning: `check seo-spider-suite: 1 implementation/check-seo-spider-suite-1795514823006-2308616.log` — 51 pass, 4 fail, all four the new criterion tests (the parse contract included, `crawl_list` undefined on HEAD); every existing test green.

Worktree setup at planning: `bun install --frozen-lockfile --backend=copyfile` (the worktree had no `node_modules`; `js-yaml` import failed the first check run).

No model-choice criteria, no credentials (`env_names` empty, no `Missing:` lines), no paid calls, no new proof machinery — all proofs run through the existing `setSeoSpiderRuntimeForTests` seam and `bun test`.

## Implementation notes

- 2026-11-24 (check.fix, B findings F1/F3):
  - F1 — D5/D8 refined: `pull.ts` resolves the `--list` arg with `path.resolve` once (caller-relative), and that one absolute path feeds both `statSync` validation and `executeCrawlAndFetch`'s upload. On `18db8cb2f6` validation resolved against `process.cwd()` while `scpUpload` spawns with `cwd: repoRoot()` — a caller passing a relative path could validate one file and upload another. No trim (a padded basename is a legal filename, preserved verbatim per F3).
  - F3 — D2 corrected: the `crawl_list` reader preserves the recorded string verbatim for non-empty values (`return value`, not `value.trim()`). Design decision 1 reads "a non-empty string gives the string"; trimming desynced published provenance (` urls.txt`) from the manifest (`urls.txt`). Whitespace-only still throws.

- 2026-11-24: For criterion 1 and design decisions 1–2, check the decoded SSH scripts for creation of the run's list directory before SCP and for the crawl script's list basename assignment. The original event labels and fake downloaded record could pass without either operation.
