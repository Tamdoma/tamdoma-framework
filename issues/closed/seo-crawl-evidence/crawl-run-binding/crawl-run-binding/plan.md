# Plan: crawl-run-binding

Leaf: `seo-spider pull` crawls into a remote run folder named by an integration-chosen run id, writes `provenance.json` beside it on the VPS, and downloads exactly that run. `--skip-crawl <run-id>` reuses the named run's own provenance. `debate: "no"` — direct synthesis from brief and locked design.

## Decisions

- **D1. Run id.** `newRunId()` in `shared.ts`: `${formatTimestamp(runtime.now())}-${8 lowercase hex}` from `crypto.getRandomValues(4)` (hex pad, slice 8). One id per `executeCrawlAndFetch` call for a real pull. Tests assert shape `/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{8}$/` and remote/local folder equality; determinism is not needed because the fake `now` fixes the timestamp portion and the suffix is asserted by regex.
- **D2. One remote script per pull.** `executeCrawlAndFetch` sends a single `sshExec` (stream: true, timeout 60 min) whose PowerShell: creates `<siteRoot>\<runId>\crawl` and `<siteRoot>\<runId>\profile` with `New-Item -ItemType Directory -Force`; records `$crawlStart` as UTC ISO (`Get-Date`.ToUniversalTime() `.ToString("yyyy-MM-ddTHH-mm-ss")` + `Z`); runs the CLI; captures `$exit = $LASTEXITCODE`; on `$exit -eq 0` records `$crawlEnd`, computes `sf_version` via `(Get-Item <cli>).VersionInfo.ProductVersion`, `config_sha256` via `Get-FileHash -Algorithm SHA256` of the resolved `--config` path (null when no `--config`), and writes `<run>\provenance.json` with `[IO.File]::WriteAllText` + `UTF8Encoding($false)` (no BOM); `exit $exit`. On `$exit -ne 0` no provenance file is written and the existing `Remote crawl failed for <url>` throw is preserved.
- **D3. `buildScreamingFrogCommand` takes `remoteCrawlDir`** (renamed from `remoteSiteRoot`, now `<siteRoot>\<runId>\crawl`), drops `--timestamped-output`, keeps every other flag unchanged including `--config`/`--auth-config` resolution against the remote config dir.
- **D4. One provenance contract.** `export interface RunProvenance` (run_id, site, crawl_start, crawl_end, sf_version, config_profile: string|null, config_sha256: string|null, export_tier: ExportTier, auth_config: string|null) plus exported `parseRunProvenance(json: string): RunProvenance` — field-name map only, every key required, nulls allowed where listed, extra keys ignored, throw naming the file role on malformed input. Written on the VPS, downloaded to the run root, parsed once locally; the manifest writer and every reader use the parsed type.
- **D5. Manifest carries provenance.** `CrawlManifest` gains `run_id: string`, `config_sha256: string | null`, `auth_config: string | null`; `config_profile` becomes `string | null` (null when the run used no `--config`; the old 'default' literal is gone). `writeManifest` takes `{ dir, provenance, vpsHostAlias, structuredDataExtraction }` and derives site, site_slug (derived locally via `siteSlugFromUrl(provenance.site)`), all nine provenance values, and keeps `vps_host_alias`, files inventory (raw/ only), status, counts. `latest.json` stays `{path: 'crawls/<run-id>', timestamp}` with `timestamp` = `provenance.crawl_end`. `structured_data_extraction` stays `'not_captured'` (schema-capture owns it).
- **D6. Download order (real pull).** `fsp.mkdir(<siteRoot>/crawls/<runId>/)`; `scpDownload <run>\crawl` → lands `<runId>/crawl/`; `fsp.rename` to `<runId>/raw/`; `scpDownload <run>\provenance.json` → `<runId>/provenance.json`; `readFile` + `parseRunProvenance`; `writeManifest` from provenance; `writeLatestPointer`. `moveIntoRaw` is removed; `findLatestRemoteCrawlDir` and `readSfVersion` are removed with their callers (no newest-folder pick, no `--version` probe).
- **D7. `pull --skip-crawl <run-id>`.** `pull.ts` passes `ctx.args['skip-crawl']` raw; `executeCrawlAndFetch` takes `skipCrawl: string | false`. Value not a non-empty string → throw `--skip-crawl requires a run id: --skip-crawl <run-id>` before any SSH call. Then one `sshExec` `Test-Path <siteRoot>\<runId>\provenance.json`; missing → throw naming the run id and remote path, no download. Otherwise stage: `fsp.mkdir(<crawls>/.staging-<runId>/)`; `scpDownload <run>\crawl` → `.staging-<runId>/crawl/`; `scpDownload <run>\provenance.json` → staging root; parse. Compare against `readFile(<siteRoot>/crawls/<runId>/provenance.json)` if present: parsed-object field inequality → throw naming both paths, `fsp.rm(staging)` only, local run folder untouched. Same or absent → `fsp.rm(<local>/raw)` + `fsp.rename(staging/crawl → <local>/raw)` (mkdir `<local>` first), `fsp.copyFile` provenance, `writeManifest` from parsed provenance, `writeLatestPointer`, `fsp.rm(staging)`. Every other file in `<local>` is preserved (schema-values.json, pagespeed*.json of sibling leaves).
- **D8. Doctor version step reads the file product version.** Same `(Get-Item <cli>).VersionInfo.ProductVersion` read as D2; step stays `required: false`; `ok` = exit 0 and non-empty stdout; detail names `Screaming Frog version detected: <v>` on success and `Could not detect Screaming Frog version (file version read failed). Crawls will still work.` on failure. The `--version` probe is gone from the product.
- **D9. `resolve` keeps `skipCrawl: false`** and always runs a real pull (existing behavior preserved; a `--skip-crawl` arg on resolve is ignored as today).
- **D10. Ingest/triage contract (doc-only).** `spider-findings-ingest.md` Discovery Rules step 4 becomes: scan `raw/` and merge in files missing from the manifest; read each crawl-root file listed in the new `### Run Artifacts` table; a listed-but-absent file follows its row's conditional rule; crawl-root `provenance.json` and `manifest.json` are run metadata, never handler candidates. New `### Run Artifacts` section after Saved Reports with columns `Handler | File | Shape | Output Categories | Extraction Notes` and no rows. `spider-findings-triage.md` Governing Rules line becomes "Severity and fixability must be traceable to evidence already present in `findings.json`, from the bound run's CSV exports or the JSON files in ingest's Run Artifacts table."
- **D11. Integration docs.** `README.md:38` documents `--skip-crawl <run-id>` and its error; the crawl layout block shows `crawls/<run-id>/` with `manifest.json`, `provenance.json`, `raw/`. `docs/test-guide.md` uses `<run-id>` in the three `crawls/<timestamp>` mentions. `docs/spider-config.md` / `docs/vps-setup.md` manual-crawl examples keep `--timestamped-output` — they are operator-side manual commands, not integration behavior; the brief names integration docs lines that describe `--skip-crawl` or the output folder, and these examples describe neither (note for review if B disagrees).
- **D12. Live run is manual proof, not product lock.** Criterion 7 executes the pull itself (`bun --env-file=.env bun integrations/_runner.ts seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1`), wraps it in the chart crawl lock `.seo-crawl-evidence-lock` via direct `ssh` calls (acquire → holder.txt → pull → verify → cleanup → release, release on success and failure; lock older than 2 h reported to operator, never broken; wait+retry 60 s), runs `pull --skip-crawl <run-id> --config not-the-original` to prove the manifest keeps the original provenance, then deletes the remote run folder and the ProjectInstanceData folder the crawl output names, `Test-Path` False for both. The lock stays out of `shared.ts` — it is a chart-run protocol, not product behavior.
- **D13. Real-run provenance times come from the VPS script** (D2), not `runtime.now()`; `runtime.now()` supplies only the run-id timestamp prefix. `crawlResult.crawlStart/crawlEnd` and `result.crawl` in `pull.ts`/`resolve.ts` output read from parsed provenance. `CrawlResult` gains `runId: string`.
- **D14. `loadLatestManifest` needs no parse change** — it already returns `manifest` as `CrawlManifest`; new fields flow through. Its callers (`project.ts` reads `crawl_start`, `crawl_end`, `export_tier`, `url_count`, `error_count`) are untouched.
- **D15. No cleanup of older remote crawls; no export-tier, severity-row or `whole-skill-crawl.md` changes** (locked exclusions). The mdconsultingny fixture under `.claude/hooks/tests/fixtures/` stays for schema-capture.

## Needed interfaces (all inside `shared.ts` unless named)

```ts
export interface RunProvenance { run_id: string; site: string; crawl_start: string; crawl_end: string;
  sf_version: string; config_profile: string | null; config_sha256: string | null;
  export_tier: ExportTier; auth_config: string | null }
export function parseRunProvenance(json: string): RunProvenance
function newRunId(now: Date): string                     // formatTimestamp + '-' + 8-hex
interface BuildCommandOptions { settings; sshUser; url; remoteCrawlDir; exportTier; configName?; authConfigName? }
interface CrawlExecutionOptions { ctx; url; skipCrawl?: string | false; exportTier?; config?; authConfig? }
export interface CrawlManifest { ...existing; + run_id: string; + config_sha256: string|null;
  + auth_config: string|null; config_profile: string|null }
writeManifest({ dir, provenance, vpsHostAlias, structuredDataExtraction }): Promise<CrawlManifest>
export interface CrawlResult { ...existing; + runId: string }
```

Removed: `moveIntoRaw`, `findLatestRemoteCrawlDir`, `readSfVersion`. `pull.ts` output `crawl` gains `runId`; `skippedCrawl` reports the string form.

## Read-first list

- `integrations/seo-spider/shared.ts` (all edits land here: :270-318 removed helpers, :478 buildScreamingFrogCommand, :580 writeManifest, :628-722 executeCrawlAndFetch, :1017-1030 doctor version step)
- `integrations/seo-spider/commands/pull.ts`, `commands/resolve.ts`, `commands/project.ts` (consumers), `integrations/_runner.ts:29-46` (arg parsing: bare flag → `true`)
- `integrations/tests/seo-spider.test.ts` (`makeContext`, `copyFixtureBundle`, `remoteExit`, `setSeoSpiderRuntimeForTests` fake runtime — the real boundary mock), `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider-subroutines.test.ts` (doc-contract assertions), `integrations/tests/fixtures/seo-spider/` (CSV fixtures; add `provenance.json`)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:58-62`, `spider-findings-triage.md:55`
- `integrations/seo-spider/README.md:38`, `docs/test-guide.md:16,257-262`
- `learnings/LESSONS.md` — read; no crawl/seo lessons apply
- `issues/chart/seo-crawl-evidence/forks/{run-binding,schema-capture}.md` and leaf `readiness.yaml` — grant, proofs, lock and cleanup protocol
- `integrations/_internal/ssh.ts` (`SshExecOutcome`, `unwrapRemoteExit`, `stream` option)

## Planned tests (written and committed red before product code)

### `integrations/tests/seo-spider.test.ts` — fake runtime, pull boundary

New helper: `makeProvenance(overrides)` returns the nine-field object; fake remote materializes `provenance.json` content on the `Test-Path`/`Get-Item`/provenance-write call; `scpDownload` fake copies `crawl/` files for a folder arg and writes `provenance.json` for a file arg.

- T1 (C1): `pull` creates `<siteRoot>/<runId>/crawl` and `.../profile` before invoking the CLI (decoded script order: both `New-Item` lines precede `--crawl`), `--output-folder` is exactly `<siteRoot>\<runId>\crawl`, `--timestamped-output` absent; local folder is `crawls/<runId>`; a fake second folder newer than the run is never touched (`findLatestRemoteCrawlDir`-shaped `Get-ChildItem ... LastWriteTimeUtc` absent from every command; `scpDownload` called only for `<run>\crawl` and `<run>\provenance.json`).
- T2 (C2): remote script writes `provenance.json` (script contains `WriteAllText` + `VersionInfo.ProductVersion` + `Get-FileHash` guarded by `$exit -eq 0`); local `<runId>/provenance.json` beside `raw/` (not inside); `manifest.json` carries all nine values including `run_id`, `config_sha256`, `auth_config`; `latest.json` `path` is `crawls/<runId>`.
- T3 (C2 nulls): pull with no `--config`/`--auth-config` → provenance/manifest `config_profile`, `config_sha256`, `auth_config` all `null`.
- T4 (C3): `pull --skip-crawl <runId>` runs no crawl (`--crawl` absent), downloads staging `crawl/` + `provenance.json`, writes manifest from that provenance even with `--config bogus` passed, keeps `<local>` other files; `latest.json` points at `crawls/<runId>`.
- T5 (C3): `--skip-crawl` with remote `Test-Path` false → throws naming run id + remote path; `scpDownload` never called. `--skip-crawl` bare / `'true'` → throws `--skip-crawl requires a run id: --skip-crawl <run-id>` with zero `sshExec` calls.
- T6 (C4): existing local run folder with `provenance.json` differing from staged → throws naming both paths; local files untouched; staging removed. With identical local provenance → replaces `raw/`+`provenance.json`+`manifest.json`, preserves a seeded `schema-values.json`. With no local provenance → installs files.
- T7 (C5): doctor `version` step command contains `VersionInfo.ProductVersion` and no `--version`; step ok on `24.3` stdout.
- Existing pull tests rewritten to the run-id contract (download call count 2, `skippedCrawl` string semantics, `streamFlags [true]`); transport/doctor/project tests unchanged.

### `integrations/tests/seo-spider-shared.test.ts`

- T8 (C1/C3): `buildScreamingFrogCommand` updated to `remoteCrawlDir`; `not.toContain('--timestamped-output')`; `--output-folder` equals the crawl dir arg; tier assertions kept.
- T9 (C2): `writeManifest` with a `RunProvenance` writes `run_id`, `config_sha256`, `auth_config`, `config_profile` nulls and provenance-derived `sf_version`/times/site.
- T10 (C2/C4): `parseRunProvenance` returns the nine fields; throws on malformed JSON and on a missing required key.

### `integrations/tests/seo-spider-subroutines.test.ts`

- T11 (C6): ingest doc contains `### Run Artifacts` with the five named columns and zero data rows; Discovery Rules name `provenance.json` and `manifest.json` as run metadata / never handler candidates; triage doc's evidence rule names the bound run's CSV exports and the Run Artifacts table.

## Work units

### Wave 1

**U1 — integration + tests** (prerequisite for doc accuracy; owns all code)
- `integrations/seo-spider/shared.ts` (D1–D9, D13, D14), `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/commands/resolve.ts` (`resolve.ts` only if its `skipCrawl` type pin needs it — signature change), `integrations/seo-spider/commands/project.ts` (no change expected), `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/fixtures/seo-spider/provenance.json` (new fixture if the fake materializes from disk; otherwise helpers inline).
- Green when: T1–T10 pass; `bun test integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts`; doctor/project/resolve and transport tests unchanged.

**U2 — skill subroutine docs** (independent; disjoint paths, no shared resource)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (D10), `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (D10), `integrations/tests/seo-spider-subroutines.test.ts` (T11 already committed red in planning; U2 makes it green).
- Green when: T11 passes (`bun test integrations/tests/seo-spider-subroutines.test.ts`).

**U3 — integration docs** (independent; disjoint paths)
- `integrations/seo-spider/README.md` (`--skip-crawl <run-id>` option line, run-folder layout block), `integrations/seo-spider/docs/test-guide.md` (`<timestamp>` → `<run-id>` mentions).
- Green when: `bun run lint` (biome/markdown clean) and manual read-through; no test asserts these files.

Doc inventory for the checklist: `spider-findings-ingest.md`, `spider-findings-triage.md`, `README.md`, `test-guide.md` affected (one line each above); `whole-skill-crawl.md`, `redirect-inventory.md`, `vps-setup.md`, `spider-config.md`, `SKILL.md` reviewed and unaffected (crawl-dir token `<timestamp>` remains accurate — the folder is still timestamp-prefixed; manual-crawl examples are operator commands outside integration behavior).

### Wave 2

**U4 — live run + report** (needs U1 landed)
- Criterion 7 execution per D12 under the leaf `grants[]` (3 crawls bound: at most pull + skip + one retry; lock protocol per design), env presence already confirmed (no `Missing:` lines in `akrogon status`).
- Green when: remote `<run>/provenance.json` holds all nine fields with real `sf_version` (24.3) and `config_sha256` = remote `Get-FileHash` of `technical-audit-v1.seospiderconfig`; local layout + manifest match; `--skip-crawl` reproduces identical provenance/manifest with a different `--config` arg; remote run folder + named ProjectInstanceData folder deleted, `Test-Path` False for both; lock folder removed.

## Done-criteria → proof map

| C | Proof command / action | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts` (T1, T8) | newest-folder pick regression, missing folder creation, `--timestamped-output` reintroduction | seconds | any shared.ts pull-command change |
| 2 | same command (T2, T3, T9, T10) + C7 live | provenance fields/position, manifest carry, null handling, parser strictness | seconds (live: minutes) | manifest/provenance change |
| 3 | same (T4, T5) + C7 live | skip running a crawl, manifest from today's args, missing-record/usage errors, SSH before validation | seconds | skip-crawl path change |
| 4 | same (T6) | provenance-compare miss, whole-folder clobber of sibling files, staging leak | seconds | skip-crawl merge logic change |
| 5 | same (T7) | `--version` probe reintroduction | seconds | doctor step change |
| 6 | `bun test integrations/tests/seo-spider-subroutines.test.ts` (T11) | run-metadata treated as export, missing Run Artifacts table/evidence rule | seconds | doc edit |
| 7 | D12 live commands + `ssh`/`scp` verifies + `Test-Path` cleanup checks | VPS-side script correctness, real `--config` digest path, scp layout, `--version` unsupport on installed build | minutes (one ~3 min crawl) | any remote-script change before merge |

Checks to run at implement end (per `issues/config.yaml`): `bun run test:changed`, `bun run hooks:selftest`, `bun run framework:verify:cheap`. No `merge_checks` in plan; the brief names no whole-suite run.

## Intended-red record

`bun test integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts integrations/tests/seo-spider-subroutines.test.ts` on the test-only commit: **21 pass, 13 fail, 1 module error** — all fails are the new contract against the old product.

- `seo-spider-shared.test.ts`: module error `Export named 'parseRunProvenance' not found` (new parser + new `writeManifest`/`buildScreamingFrogCommand` signatures).
- T7 doctor: `decoded[4]` contains `VersionInfo.ProductVersion` — got `& 'C:\\...\\ScreamingFrogSEOSpiderCli.exe' '--version'`.
- T1–T9, resolve, full-tier: `No crawl directory found under remote output root: C:\\data\\crawls\\example-com` (old `findLatestRemoteCrawlDir` path; fake now only answers the new contract's calls).
- T5 skip-crawl errors: pull treats `skip-crawl` as boolean, downloads newest remote folder instead.
- T11 docs: `expect(ingest).toContain('### Run Artifacts')` — section absent.

Recorded `run-check` results (logs under `implementation/`): `selftest` exit 0 (`check-selftest-1791896010926-759388.log`, 3732 pass / 0 fail), `cheap` exit 0 (`check-cheap-1791898819502-759400.log`), `test_changed` exit 1 (`check-test_changed-1791901982833-241723.log`) — `test:integrations` 392 pass / 13 fail / 1 error, the 13 planned fails plus `Export named 'parseRunProvenance' not found`; every other suite green. One earlier `run-check` attempt died to an infra crash (`ENOENT` on its captured-output file after `test:changed` finished); the rerun above is the recorded result. Tests committed: `0305eb268`.

## Risks / notes for review

- R1: `config_profile` widens to `string | null` — `project.ts` reads only unrelated fields; `build-redirect-inventory.ts` reads `status`, `files`, `crawl_end`, `site`. No consumer reads `config_profile` as non-null; old manifests on disk lack `run_id` (parse-tolerant, not schema-enforced locally).
- R2: PowerShell here-string provenance must be single-quoted `@'...'@` with only `'$var'` interpolations pre-expanded — plan builds the JSON via `ConvertTo-Json` on a hashtable instead of string templating (no escaping bugs, nulls serialize correctly).
- R3: `skip-crawl` staging collision if two pulls target the same run id locally — accepted (local single-user tool; staging name already unique per run id).
- R4: `.staging-<runId>` survives a crash mid-copy — harmless dot-folder; next skip-crawl overwrites it (mkdir -p) and replace deletes it.
- Open limitation: `provenance.json` BOM-free write relies on `UTF8Encoding($false)`; a BOM would fail `parseRunProvenance` loudly at download — covered by T2's real `JSON.parse` path and C7.

## Implementation notes — 2026-10-13

- N1: the `--skip-crawl` run-id validation lives in `commands/pull.ts` (non-string or empty arg → usage error before `executeCrawlAndFetch`), keeping `CrawlExecutionOptions.skipCrawl` typed `string | false`; `resolve` pins `false`.
- N2: both `pull` and `resolve` result objects emit `runId` in `crawl` (the resolve test asserts it); `skippedCrawl` stays boolean.
- N3: provenance JSON is built on the VPS via `ConvertTo-Json` on an ordered hashtable (nulls serialize correctly), written BOM-free with `UTF8Encoding($false)`; `crawl_start`/`crawl_end` are UTC `yyyy-MM-ddTHH-mm-ss` + `Z` read on the VPS.
