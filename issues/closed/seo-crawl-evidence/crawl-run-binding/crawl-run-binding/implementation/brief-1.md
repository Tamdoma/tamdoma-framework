# Sub-brief 1: seo-spider run-id binding, provenance, --skip-crawl

## 1. Goal

Implement the leaf's product code per `plan.md` decisions D1–D9, D13, D14 and implementation notes N1–N3: `pull` crawls into a remote `<siteRoot>/<runId>/crawl` folder, writes `provenance.json` beside it on the VPS, downloads exactly that run, and `--skip-crawl <run-id>` reuses the named run's original provenance. The newest-folder pick and `--version` probe are deleted.

## 2. Numbered acceptance criteria

1. `pull` sends ONE streaming sshExec whose decoded PowerShell creates `<siteRoot>\<runId>\crawl` and `...\profile` before invoking the CLI, uses `--output-folder <run>\crawl`, contains no `--timestamped-output`, and writes `provenance.json` on exit 0 only (`VersionInfo.ProductVersion` for `sf_version`, `Get-FileHash` for `config_sha256`).
2. Download order per pull: `mkdir <site artifact root>/crawls/<runId>` → `scpDownload <run>\crawl` into it → rename `crawl/` to `raw/` → `scpDownload <run>\provenance.json` → parse → write manifest → write `latest.json` (`{path: 'crawls/<runId>', timestamp: provenance.crawl_end}`).
3. `provenance.json` schema (nine keys): `run_id`, `site`, `crawl_start`, `crawl_end`, `sf_version`, `config_profile` (null w/o `--config`), `config_sha256` (null w/o `--config`), `export_tier`, `auth_config` (null w/o `--auth-config`). `manifest.json` carries all nine plus existing local fields (`site_slug`, `vps_host_alias`, `files` of `raw/` only, `status`, `url_count`, `error_count`, `export_format: 'csv'`, `structured_data_extraction: 'not_captured'`); `run_id`/`config_sha256`/`auth_config` are new, `config_profile` becomes `string | null`.
4. `pull --skip-crawl <runId>`: one `Test-Path` sshExec on `<siteRoot>\<runId>\provenance.json` (no `--crawl`); missing → throw naming run id AND remote path, no download. Otherwise download into `<crawls>/.staging-<runId>/` (`crawl/` + `provenance.json`); parse; if `<crawls>/<runId>/provenance.json` exists and any parsed field differs → throw naming both the local path and remote path, delete only staging, local run folder untouched. Same or absent → replace `raw/`+`provenance.json`+`manifest.json` (manifest from staged provenance), keep every other file, remove staging. Non-string/empty `--skip-crawl` → `Error: --skip-crawl requires a run id: --skip-crawl <run-id>` in `pull.ts` before any SSH call.
5. Doctor `version` step (required: false) reads `(Get-Item <cli>).VersionInfo.ProductVersion`; detail `Screaming Frog version detected: <v>` when ok. No `--version` invocation remains anywhere.
6. `resolve` behaves as a full pull regardless of `--skip-crawl` arg (`skipCrawl: false`), emits `runId`.
7. All tests in `integrations/tests/seo-spider.test.ts`, `seo-spider-shared.test.ts` pass. These tests are A's contract — do NOT edit them.

## 3. Read-first list

- `integrations/seo-spider/shared.ts` — all edits land here plus `commands/pull.ts`, `commands/resolve.ts` (current code at `:270-318` removable helpers, `:478` command builder, `:580` writeManifest, `:628-722` executeCrawlAndFetch, `:1017-1030` doctor step)
- `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-shared.test.ts` — the contract (committed red; read before writing code)
- `integrations/_internal/ssh.ts` (`SshExecOutcome`, `unwrapRemoteExit`, `stream` option)
- `integrations/seo-spider/commands/pull.ts`, `resolve.ts` (thin wrappers)
- Copy the existing PowerShell-building style in `shared.ts` (`buildPowerShellCommand`, `quoteForPowerShell`, `joinRemoteWindowsPath`, `toScpRemotePath`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `integrations/seo-spider/shared.ts`, `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/commands/resolve.ts`. No shared test resource; this unit is wave-1 prerequisite for the docs units only conceptually — no input from other workers.

```ts
export interface RunProvenance {
  run_id: string; site: string; crawl_start: string; crawl_end: string;
  sf_version: string; config_profile: string | null; config_sha256: string | null;
  export_tier: ExportTier; auth_config: string | null
}
export function parseRunProvenance(json: string): RunProvenance   // all 9 keys required; throw on missing/malformed (message names provenance + offending key)
interface BuildCommandOptions { settings; sshUser; url; remoteCrawlDir: string; exportTier; configName?; authConfigName? }  // remoteSiteRoot REMOVED
interface CrawlExecutionOptions { ctx; url; skipCrawl?: string | false; exportTier?; config?; authConfig? }
export interface CrawlManifest { ...; run_id: string; config_sha256: string|null; auth_config: string|null; config_profile: string|null }
writeManifest({ dir, provenance, vpsHostAlias, structuredDataExtraction }): Promise<CrawlManifest>  // site_slug = siteSlugFromUrl(provenance.site)
export interface CrawlResult { ...; runId: string }
```

Removed: `moveIntoRaw`, `findLatestRemoteCrawlDir`, `readSfVersion`. `pull.ts`: passes `ctx.args['skip-crawl']` through with the N1 validation, emits `crawl.runId`. `resolve.ts`: `skipCrawl: false`, emits `runId`.

Remote script shape (single sshExec, stream, 60-min timeout; build via `ConvertTo-Json` on an ordered hashtable for provenance):

```powershell
$runRoot = '<siteRoot>\<runId>'      # toRemoteWindowsPath-quoted literals
New-Item -ItemType Directory -Force -Path "$runRoot\crawl" | Out-Null
New-Item -ItemType Directory -Force -Path "$runRoot\profile" | Out-Null
$runId = '<runId>'; $site = '<url>'
$crawlStart = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH-mm-ss') + 'Z'
<existing CLI invocation string>      # & '<cli>' --crawl '<url>' --headless --save-crawl --output-folder '<run>\crawl' ...
$exit = $LASTEXITCODE
if ($exit -eq 0) { <build $prov hashtable: run_id,site,crawl_start,crawl_end,sf_version=(Get-Item '<cli>').VersionInfo.ProductVersion,
  config_profile('<name>' or $null), config_sha256(Get-FileHash -Algorithm SHA256 of resolved --config path when given else $null),
  export_tier,auth_config; [IO.File]::WriteAllText("$runRoot\provenance.json", ($prov | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding $false))> }
exit $exit
```

`scpDownload` `remotePath` uses the scp `/`-form (`toScpRemotePath`): `C:/data/crawls/<slug>/<runId>/crawl` and `.../provenance.json`. `localPath` is the run folder (`<crawls>/<runId>/` or `<crawls>/.staging-<runId>/`); the real `scp -r` lands `crawl/` inside it and `provenance.json` inside it.

`CrawlResult` fields `crawlStart`/`crawlEnd`, `remotePath` (`<siteRoot>/<runId>` scp-form), `localRelativePath`, `manifestPath`, `rawDir`, `runId`, `skippedCrawl` all read from parsed provenance/derived values — `crawlStart`/`crawlEnd` = provenance values (D13). `formatTimestamp(runtime.now())` supplies the run-id prefix only; suffix = 8 lowercase hex from `crypto.getRandomValues(4)`.

Skip-crawl replaces (D7): `fsp.mkdir(<local>)`, `fsp.rm(<local>/raw, {recursive:true,force:true})`, `fsp.rename(staging/crawl → <local>/raw)`, `fsp.copyFile(staging/provenance.json → <local>/provenance.json)`, `writeManifest`, `writeLatestPointer`, `fsp.rm(staging, {recursive:true,force:true})`. Mismatch path: `fsp.rm(staging)` then throw. Field compare on the parsed objects (nine keys), error names BOTH the local `provenance.json` absolute path and the remote `<siteRoot>\<runId>\provenance.json` path.

## 5. Do-not, reasons and exceptions

- Do NOT edit any file under `integrations/tests/` or fixtures — tests are locked; a red planned test after your code is correct returns a mismatch, never a test edit.
- Do NOT re-add `--timestamped-output`, `findLatestRemoteCrawlDir` behavior, or the `--version` probe — locked design.
- Do NOT touch export-tier tables, `structured_data_extraction` value (`'not_captured'` stays), `listRemoteConfigProfiles`, `loadLatestManifest` consumers, or docs — separate units / exclusions.
- Do NOT delete `scpDownload`'s retry logic or change `ssh.ts`.
- Do NOT create the remote `profile\` upload or config upload — schema-capture leaf owns that; the folder is created empty only.
- Do NOT widen `--skip-crawl` into a boolean (`'true'` string arg IS a run id; only `true`/non-string/empty is the usage error).
- Do NOT implement the chart crawl lock — it is a live-run procedure, not product code.
- A conflicting interface or planned test is a mismatch: return it with evidence; A revises the brief. Restated: edits outside owned paths, test edits, new deps, or any `--version`/newest-folder behavior are all out of scope except via a revised brief.

## 6. Ordered steps

1. Read the two test files' new contract, then `shared.ts`.
2. Edit `shared.ts`: add `RunProvenance`/`parseRunProvenance`/`newRunId`; rewrite `buildScreamingFrogCommand` (`remoteCrawlDir`, drop `--timestamped-output`); `writeManifest` provenance signature; `CrawlManifest`/`CrawlExecutionOptions`/`CrawlResult` types; rewrite `executeCrawlAndFetch` (real pull + skip-crawl staging); remove `moveIntoRaw`/`findLatestRemoteCrawlDir`/`readSfVersion`; change doctor version step to the file-version read.
3. Edit `pull.ts` (raw skip-crawl arg + usage error + `runId` in result) and `resolve.ts` (`skipCrawl: false`, `runId`).
4. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
5. Run `bun test integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts` — iterate to green.
6. Then the section-7 command once.
7. Commit your chunk (files above only).

Advisory size: ~3 files, under 60 turns.

## 7. Commands

```
akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run test:changed'\'''
```
AKROGON_BASE=`5870a83d16328d25fd878834351dea6dce837eb6`. During iteration prefer the direct `bun test` in step 5; the run-check may wait on a shared repo permit — let it finish, never kill it.

## 8. Done-when, evidence and report

All three test files' assertions pass that relate to this unit (`seo-spider.test.ts` and `seo-spider-shared.test.ts` fully green; `seo-spider-subroutines.test.ts` has one doc-contract fail owned by unit 2 — leave it). Section-7 run-check may exit 1 solely on that doc-contract fail — report its actual exit and the failing test name. Paste command results and the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
