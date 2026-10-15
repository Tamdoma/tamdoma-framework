# Plan: schema-capture

Leaf: bind the audit crawl to one approved, digest-pinned Screaming Frog profile whose committed bytes are uploaded into each run's `profile\` folder; export the structured-data validation report; write `structured_data_extraction: enabled` only for a run whose own provenance digest is approved and whose structured-data files came back; and read the real report in ingest and triage. `debate: "no"` — direct synthesis from brief and locked design. `blocked-by: crawl-run-binding` is satisfied: its run layout, `provenance.json` fields (`config_profile`, `config_sha256`) and fake-runtime test seam are merged and present on this branch (`fd0e7a5cf`).

## Decisions

- **D1. Approved-profile binding lives in `shared.ts`.** `SeoSpiderSettings` gains `approvedProfiles: Record<string, string>` parsed from `settings.approved_profiles` (name → lowercase SHA-256). Malformed entries (non-object, non-64-hex digest) throw naming `approved_profiles`. `integrations/seo-spider/config.yaml` gains exactly one line family: `approved_profiles: {technical-audit-v1: 1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511}` (criterion 1's "recorded once").
- **D2. Approved `--config` uploads the committed bytes; unapproved keeps today's path.** In `executeCrawlAndFetch`, before any SSH call and before `runRemoteCrawl`: `name in settings.approvedProfiles` → sha256 of `integrations/seo-spider/profiles/<name>.seospiderconfig` (`repoRoot()`); missing file → throw naming the profile and expected path; mismatch → throw naming recorded and computed digests. `name ∉ approved_profiles` → unchanged: `--config` resolves under remote `sf_config_dir`, no upload, `structured_data_extraction` computes `not_captured` (D5). No `--config` → unchanged.
- **D3. Upload ordering: mkdir, scp, crawl.** Approved path adds one small `sshExec` (`New-Item -ItemType Directory -Force <siteRoot>\<runId>`) before `runRemoteCrawl`, then `scpUpload` of the committed file to `<runId>/profile` (scp `-r` dir semantics creates the folder), then the existing crawl script whose `--config` is `<run>\profile\<name>.seospiderconfig`. The provenance script already hashes the path passed to `--config`, so `config_sha256` now hashes the uploaded copy. `scpUpload` is a new `RuntimeHooks` entry mirroring `scpDownload` (2 attempts, `scp -i <key> -r`, `BatchMode=yes`, default 30 s timeout) so the fake runtime can substitute it.
- **D4. `buildScreamingFrogCommand` gains optional `configPath`.** When present it is used verbatim as the `--config` argument (already a Windows path); `configName` still drives `config_profile` provenance naming. Without `configPath` today's `sf_config_dir` join applies. `auth-config` unchanged. Full tier `saveReport` gains `Structured Data:Validation Errors & Warnings` (proven name on 24.3, emits `structured_data_error_report.csv`); `Structured Data:All` stays in `exportTabs`.
- **D5. Manifest state is computed from the run's own parsed provenance and files.** After downloads/staging, `structuredDataExtraction` is `enabled` iff `provenance.config_sha256?.toLowerCase()` is a value in `settings.approvedProfiles` AND `raw/structured_data_all.csv` and `raw/structured_data_error_report.csv` both exist; otherwise `not_captured`. `Get-FileHash` emits uppercase hex — comparison normalizes case. Same code path for fresh pull and `--skip-crawl` (both already hold parsed provenance). `writeManifest` signature unchanged; only the `structuredDataExtraction` argument becomes computed instead of the `not_captured` literal.
- **D6. Ingest contract: the detail handler moves to Saved Reports and reads the real columns.** `spider-findings-ingest.md`: remove the `structured-data-detail` Bulk Exports row (`structured_data_validation` / `URL,Severity,Message` — an invented shape); add a Saved Reports row `structured-data-detail` | `structured_data_error_report` | validation rows | required `Address`, `Issue Severity`, `Issue Message`; optional `Name`, `Format`, `Validation Type` → one URL-scoped `structured-data-detail` finding per data row carrying severity text as written. The manifest gate (`:86` paragraph) is widened: `not_captured` suppresses the detail handler for a present `structured_data_error_report.csv` exactly as it does the summary file, so old not-captured runs keep the data gap and never emit detail findings. Confirmed-zero stays tied to `enabled` + `structured_data_all.csv` rows with `Total Types` 0 (or a genuinely empty export); a schema-free page produces zero-type summary rows, so "no populated types" ≠ missing file.
- **D7. Triage reads `Issue Severity` case-insensitively.** The two `structured-data-detail` severity rows are reworded to "row severity is `Error` (any case) or a parse failure → `error`" and "row severity is `Warning` (any case) → `info`"; recorded values are `Error`/`Warning` capitalized. Fixability rows unchanged.
- **D8. The audit crawl selects the profile.** `whole-skill-crawl.md` C1 becomes `bun run integration seo-spider pull --url <target> --config technical-audit-v1`.
- **D9. Docs: README and spider-config only.** README's `--config` line gains one sentence: names in `approved_profiles` upload the committed repo file and bind `structured_data_extraction`. `docs/spider-config.md` gains a short "Approved profiles" section: `profiles/<name>.seospiderconfig` + `approved_profiles` digest → uploaded to `<run>\profile\`; a profile not in the map keeps remote-dir resolution. No other doc named in the diff surface.
- **D10. Recorded replay proves ingest and triage (criteria 5–6).** The seat runs ingest then triage as model subroutines against a manifest-shaped copy of the `sd-controlled` fixture run (minimal `manifest.json` + `provenance.json` written under the fixture's own `replay/` folder, never editing recorded CSVs) and commits the produced `findings.json` and `remediation-plan.md` beside it as evidence. Assertions checked by the seat, recorded in the implementation report: 34 detail findings with the right address/severity/message; `Error` rows → `error`, `Warning` rows → `info` in the plan.
- **D11. Live runs and cleanup follow the chart protocol (crawl-run-binding D12).** `bun --env-file=<framework-root>/.env bun integrations/_runner.ts seo-spider pull --url <target> --config technical-audit-v1` inside the chart crawl lock `.seo-crawl-evidence-lock` under `C:\data\crawls\mdconsultingny-com\` (acquire → holder.txt → pull → verify → cleanup → release; release on success and failure; >2 h old lock reported to operator, never broken; retry 60 s). Targets `https://mdconsultingny.com/` then `https://example.com/`, one at a time, grant-bounded (≤4 crawls). Per run: save pull output (it streams the SF CLI log naming `Shutdown database, location: ...ProjectInstanceData\<uuid>`), verify `manifest.json` `structured_data_extraction: enabled` + `config_sha256` + both structured-data files in `raw/`; copy the mdconsultingny run's `manifest.json`, `provenance.json`, and `raw/` filtered to `structured_data_all.csv`, `structured_data_error_report.csv`, `internal_all.csv` into `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/<run-id>/` (new folder; `2026.08.11.04.53.58` untouched); update `latest.json` to the new run. Then delete the remote run folder (`Remove-Item -Recurse -Force`) and the named instance folder (`cmd /c rd /s /q "\\?\<path>"` long-path form), `Test-Path` False for both, remove the lock. For ingest evidence (criterion 7): run ingest + triage on each local run (mdconsultingny → `Organization` among types; example.com → confirmed-zero note, no `structured-data` data gap), plus a `not_captured` negative by replaying ingest on a copy of the example.com run with `structured_data_extraction` flipped — the copy only; the real run folder is not edited.
- **D12. `.env` handling.** The worktree `.env` is empty; values live in the root checkout. Every live command runs `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env ...` from the worktree; values are never opened or printed. `akrogon status` shows no `Missing:` lines; presence is confirmed by doctor/pull behavior, not by reading the file.
- **D13. Profile byte-integrity across checkout.** `integrations/tests/fixtures/seo-spider/sd-controlled/.gitattributes` pins `-text` on the recording files (CRLF is part of the recorded bytes; `sha256sum -c` verifies the blob hashes). The `.seospiderconfig` binary is committed as-is; no `.gitattributes` needed for it (Java serialization, no LF).
- **D14. Scope exclusions held.** No GUI edits, no new profile without a new door, no `Web:All Page Source` or contains export (schema-value-flags), no triage priority changes beyond severity text, no edits to the August fixture run, no lock/cleanup logic inside `shared.ts` (chart protocol only), no page-speed work.

## Needed interfaces (all inside `integrations/seo-spider/shared.ts` unless named)

```ts
interface SeoSpiderSettings { ...existing; approvedProfiles: Record<string, string> }
interface ScpUploadOptions extends SshParams { localPath: string; remotePath: string; timeoutMs?: number }
export async function scpUpload(options: ScpUploadOptions): Promise<void>   // mirrors scpDownload
interface BuildCommandOptions { ...existing; configPath?: string }            // verbatim --config path
interface RuntimeHooks { ...existing; scpUpload: (o: ScpUploadOptions) => Promise<void> }
function approvedProfilePath(name: string): string                          // repoRoot profiles/<name>.seospiderconfig
function computeStructuredDataExtraction(provenance: RunProvenance, runDir: string, settings: SeoSpiderSettings): StructuredDataExtractionState
```

`config.yaml` gains `approved_profiles`. `pull.ts`/`resolve.ts` unchanged (they already pass `config`).

## Read-first list

- `integrations/seo-spider/shared.ts` — `getSeoSpiderSettings` (:398), `buildScreamingFrogCommand` (:478), `scpDownload` (:421), `RuntimeHooks` (:115), `EXPORT_TIER_FLAGS.full.saveReport` (:160), `runRemoteCrawl` (:705), `executeCrawlAndFetch` (:1003, `structuredDataExtraction` literal ~:1068), `buildCrawlRunScript` `configPath` (:661)
- `integrations/seo-spider/config.yaml` — settings block
- `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig` — committed bytes, sha256 `1b7235…f511`
- `integrations/tests/seo-spider.test.ts` — `makeContext`, `copyFixtureBundle`, `fakeRunDownload`, `remoteExit`, `decodePs`, `setSeoSpiderRuntimeForTests`
- `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider-subroutines.test.ts`
- `integrations/tests/fixtures/seo-spider/sd-controlled/` — recorded report: 34 data rows, headers `Address,Name,Format,Issue Severity,Validation Type,Issue Message` (BOM on first cell; `Issue Severity` values `Error`/`Warning`)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (:86 gate, structured-data row :109, bulk detail row :125, Saved Reports table) and `spider-findings-triage.md` (detail severity rows)
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` (C1)
- `integrations/seo-spider/README.md` (`--config` option line, layout block), `docs/spider-config.md`
- `integrations/_internal/config.ts` (`validateIntegrationConfig` — `settings` passes through verbatim), `integrations/_internal/ssh.ts` (`SshExecOutcome`, `unwrapRemoteExit`, `stream`)
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/` (fixture layout, `PROVENANCE.md`, `latest.json`; August run `2026.08.11.04.53.58` is read-only)
- `issues/chart/seo-crawl-evidence/forks/schema-capture.md`, leaf `readiness.yaml` (grant, lock, instance-folder cleanup), `issues/open/seo-crawl-evidence/crawl-run-binding/crawl-run-binding/implementation/live-run.md` (lock/cleanup script that already worked)
- `learnings/LESSONS.md` — read; `bun test <path>` needs `./` prefix (2026-09-13); CRLF fixture integrity lesson applied via `.gitattributes`

## Planned tests (committed red: `f1e32d0a1`, fixtures `6d3d2a974`)

### `integrations/tests/seo-spider.test.ts`

- T1 (C2/C3): approved `--config` → `scpUpload` exactly once from the committed path to `<runId>/profile`; first `sshExec` is a `New-Item` mkdir naming the run id; crawl script `--config '<run>\profile\technical-audit-v1.seospiderconfig'`, no `sf_config_dir` join; `--save-report` includes `Structured Data:Validation Errors & Warnings`; manifest `enabled` when provenance digest (uppercase `Get-FileHash`) matches and both files downloaded.
- T2 (C2): `approved_profiles` digest differs from the committed file's real digest → throw naming both digests; zero `sshExec`/`scpUpload`.
- T3 (C2): approved name without the committed file → throw naming the profile; zero `sshExec`.
- T4 (C2 negative): `--config custom` not in map → no upload, `sf_config_dir` path, `not_captured` even with both files present.
- T5 (C3 negative): approved digest + missing `structured_data_error_report.csv` → `not_captured`.
- T6 (C3 negative): approved profile + provenance `config_sha256` not in map → `not_captured`.
- T7 (C3): `--skip-crawl` recomputes state from the reused run's provenance and files → `enabled`.

### `integrations/tests/seo-spider-shared.test.ts`

- T8 (C1): `getSeoSpiderSettings` returns `approvedProfiles: {}` default; parses `approved_profiles`; throws on malformed digest and on non-object value.
- T9 (C3): full-tier command contains `Structured Data:Validation Errors & Warnings`; `configPath` used verbatim, `sf_config_dir` join absent for that profile.

### `integrations/tests/seo-spider-subroutines.test.ts`

- T10 (C4): `whole-skill-crawl.md` contains `seo-spider pull --url <target> --config technical-audit-v1`.
- T11 (C5): header of recorded `structured_data_error_report.csv` (BOM stripped) vs the `structured-data-detail` ingest row — every recorded column appears and `structured_data_error_report` is the pattern family.
- T12 (C5): ingest keeps the not-captured gate, `Total Types`, and the confirmed-zero wording.
- T13 (C5): triage `structured-data-detail` rows map Error→error / Warning→info with case-insensitive wording.

## Work units

Every wave holds one unit — prerequisites are serial (code before docs that quote it, both before live runs). Serial-solo: A implements directly, no workers.

### U1 — integration code + config (lands the red tests T1–T9)

- `integrations/seo-spider/shared.ts`: `approvedProfiles` in `SeoSpiderSettings` + validation; `scpUpload` helper + `RuntimeHooks` entry; `BuildCommandOptions.configPath`; `full.saveReport` addition; `runRemoteCrawl`/`executeCrawlAndFetch` upload-then-crawl ordering and the mkdir `sshExec`; computed `structuredDataExtraction` for pull and skip paths.
- `integrations/seo-spider/config.yaml`: `approved_profiles` map.
- Green when: `bun test ./integrations/tests/seo-spider.test.ts ./integrations/tests/seo-spider-shared.test.ts` all pass and T10–T13 remain red.

### U2 — skill subroutine + integration docs (lands T10–T13; needs U1 green for exact wording)

- `spider-findings-ingest.md`: gate widened to the report file, Saved Reports detail row (required `Address`, `Issue Severity`, `Issue Message`; optional `Name`, `Format`, `Validation Type`), bulk detail row removed, confirmed-zero wording tied to `Total Types` 0.
- `spider-findings-triage.md`: the two detail severity rows reworded (`Error`/`Warning`, any case; parse failure → `error`).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`: C1 `--config technical-audit-v1`.
- `integrations/seo-spider/README.md` (`--config` line, `profile/` note in layout) and `docs/spider-config.md` (Approved profiles section).
- Green when: `bun test ./integrations/tests/seo-spider-subroutines.test.ts` all pass.

### U3 — recorded replay evidence (criterion 6; needs U2)

- Build `integrations/tests/fixtures/seo-spider/sd-controlled/replay/` with a minimal `manifest.json` (`status: complete`, `structured_data_extraction: enabled`, file inventory) + `provenance.json` + `raw/` copies of the three recorded CSVs, then run ingest → `findings.json`, triage → `remediation-plan.md` as model subroutines; commit outputs. Record in the implementation report: 34 detail findings, right address/format/severity/message; `Error`→error, `Warning`→info.
- Green when: replay artifacts committed and report shows per-row attribution checked.

### U4 — live runs, fixture folder, remote cleanup (criteria 7–9; needs U1–U3)

- Under the chart lock (D11): pull mdconsultingny, verify enabled + Organization types + both files; copy the manifest/provenance/three-CSV subset into the new fixture run folder and update `latest.json`; ingest + triage evidence for both sites (mdconsultingny detail + example.com confirmed-zero, plus the `not_captured` replay negative on a copy); remote run folder + named `ProjectInstanceData\<uuid>` deleted, `Test-Path` False both; lock removed.
- Green when: two remote deletions verified, fixture folder committed, report lists run ids and `Test-Path` outputs.

Doc inventory (checklist): affected — `spider-findings-ingest.md`, `spider-findings-triage.md`, `whole-skill-crawl.md`, `integrations/seo-spider/README.md`, `docs/spider-config.md` (one line each above). Reviewed unaffected — `SKILL.md` (generic pull text), `docs/vps-setup.md`, `docs/test-guide.md`, `consumer-design-notes.md` (category enum already lists `structured-data-detail`).

## Done-criteria → proof map

| C | Proof | Catches | Size | Rerun trigger |
|---|-------|---------|------|----------------|
| 1 | `sha256sum integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig` prints `1b7235…f511` and `config.yaml` holds it in `approved_profiles` (grep one occurrence) | wrong bytes, drifted digest | seconds | profile or config edit |
| 2 | `bun test ./integrations/tests/seo-spider.test.ts` (T1–T3) | upload-path regression, missing digest refusal, SSH-before-check | seconds | shared.ts pull path change |
| 3 | same (T1, T5–T7) + U4 live manifest check | `enabled` written on wrong provenance/files, save-report dropped, skip-crawl reusing caller args | seconds (live: minutes) | manifest state or tier change |
| 4 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts` (T10) | audit crawl losing `--config` | seconds | subroutine edit |
| 5 | same (T11–T13) + U3 replay | invented column names, case-sensitive triage, missing detail handler | seconds | ingest/triage doc edit |
| 6 | U3 replay artifacts + report assertions | per-row mapping drift, wrong severity mapping | minutes | report or ingest contract change |
| 7 | U4 live pulls + ingest evidence | VPS-side correctness a fake cannot see (real `--config` upload, real files) | minutes (~3 min crawl + download each) | remote-script or profile change |
| 8 | U4 fixture copy + `git log` on the August folder | edited history, missing fixture files | seconds | fixture refresh |
| 9 | U4 `Test-Path` outputs in report | leaked run/instance folders | seconds | cleanup protocol change |

`checks` commands at implement end: `test_changed`, `selftest`, `cheap` (per `akrogon config`). No `merge_checks` addition; the brief names no whole-suite run. Restart boundaries for the slow runs: U4's two crawls are independent; a failed crawl's folders are deleted the same way and one retry is within the ≤4-crawl grant.

## Intended-red record

`bun test ./integrations/tests/seo-spider.test.ts ./integrations/tests/seo-spider-shared.test.ts ./integrations/tests/seo-spider-subroutines.test.ts` on `f1e32d0a1` (fixture `6d3d2a974` on disk): **47 pass, 11 fail** — all fails are the new contract against the old product:

- T1: `scpUploads` empty (no upload seam) — expected `New-Item`/upload ordering failed.
- T2/T3: pull proceeded instead of throwing — `Expected to contain <digests>` / `Received message: ENOENT rename crawl→raw` (product ignores `approved_profiles`).
- T7: manifest `structured_data_extraction` `not_captured` ≠ expected `enabled`.
- T8: `approvedProfiles` undefined; malformed entries not rejected.
- T9: `--config` resolved under `sf_config_dir`; `Structured Data:Validation Errors & Warnings` absent from save-report.
- T10: crawl step lacks `--config technical-audit-v1`.
- T11: ingest detail row lists `URL`, `Severity`, `Message` and `structured_data_validation` — none of the recorded columns.
- T13: triage lacks case-insensitive wording.

`checks` runs in this pass: `akrogon run-check` invocations exceeded the 400 s/590 s tool ceilings twice under parallel-leaf load, so the underlying commands were run directly. `bun run test:changed` → exit 1 (log `implementation/check-test-changed-plan-synthesis.log`): `test:integrations` 418 pass / 11 fail — exactly this leaf's intended reds — plus `test:audit-satellite-network` exit 1 from a blepsis `target_not_found` mid-measure. Retried per implement-issue's red-check rule: `bun run test:audit-satellite-network` → exit 0 (`implementation/check-test-changed-retry-audit-satellite.log`); the fail unit is **inconsistent**, record `implementation/compare-test-changed.md`. `bun run hooks:selftest` → exit 0, 3744 pass / 0 fail. `bun run framework:verify:cheap` → exit 0.

## Risks / notes for review

- R1: `config_sha256` case — provenance stores `Get-FileHash` uppercase; map digests are lowercase. Compare case-insensitively (T1 pins uppercase provenance).
- R2: scp `-r` of a file into a not-yet-created remote parent — the mkdir `sshExec` before upload keeps the run root real; proof #3 already validated the uploaded `<run>\profile\` layout end-to-end on 24.3.
- R3: a profile name present in `approved_profiles` without its committed file throws before SSH (T3) — the error names the expected path so a renamed/missing file is diagnosable.
- R4: `structured_data_error_report.csv` lands in `raw/` and is picked up by `collectManifestFiles` like any export — manifest `files[]` and ingest discovery see it without extra wiring.
- R5: `resolve` (write-protected) also flows through `executeCrawlAndFetch`; an approved `--config` there uploads the same way. Accepted — same contract, not called by the audit path.
- Open limitation: `data_not_available` for the `structured-data` summary handler on `not_captured` runs already exists today; the gate widening covers the detail file so both stay consistent. No new summary behavior invented.
