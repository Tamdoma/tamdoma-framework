# Implementation Report — schema-capture

Base `e4a0ce854` (`AKROGON_BASE` at refresh; rebased onto `origin/main` at pass start).
Head `62c1dda2e` at report time.

## Commits

- `10fff04e4` — approved `technical-audit-v1` profile bytes + `sd-controlled` recording fixtures (CRLF preserved via `.gitattributes`).
- `122ba4701` — planned red tests T1–T13 (47 pass / 11 intended red at that head).
- `a9098f214` — U1+U2 product code, docs, and two `Test-Change:` trailer corrections.
- `c9a9d53b9` — U3 replay evidence under `sd-controlled/replay/`.
- `62c1dda2e` — U4 live-run fix (create `run\profile` before scp upload) + committed mdconsultingny run fixture.

## Changed files and why

- `integrations/seo-spider/shared.ts` — `approvedProfiles` on `SeoSpiderSettings` (validated 64-hex digests from `settings.approved_profiles`); `scpUpload` runtime hook; `BuildCommandOptions.configPath` so the approved run passes `<run>\profile\<name>.seospiderconfig` verbatim; manifest `structured_data_extraction` computed as `enabled` iff the run's parsed provenance `config_sha256` is in the approved map (case-insensitive, `Get-FileHash` is uppercase) AND both `structured_data_all.csv` + `structured_data_error_report.csv` downloaded — same path for pull and `--skip-crawl`; full tier gains `--save-report "Structured Data:Validation Errors & Warnings"`; `New-Item` before upload now targets `<run>\profile` (live-found bug).
- `integrations/seo-spider/config.yaml` — `approved_profiles: technical-audit-v1: 1b723572…f511`.
- `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig` — approved bytes (binary).
- `integrations/seo-spider/README.md`, `integrations/seo-spider/docs/spider-config.md` — approved-profile contract, remote layout note.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C1 passes `--config technical-audit-v1`.
- `.../validation/spider-findings-ingest.md` — `structured-data-detail` moved to Saved Reports with real 24.3 columns (required `Address`,`Issue Severity`,`Issue Message`; optional `Name`,`Format`,`Validation Type`); `not_captured` gate extended to both files; confirmed-zero note tied to `Total Types 0` rows.
- `.../validation/spider-findings-triage.md` — `Error`/`Warning` matched case-insensitively; parse failure is error.
- `integrations/tests/seo-spider{,-shared,-subroutines}.test.ts` — planned tests (T1–T13) plus two `Test-Change:` corrections (see commit trailers).
- `integrations/tests/fixtures/seo-spider/sd-controlled/` — controlled recording + replay evidence.
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/` — new crawl folder `2026-10-13T22-03-40Z-7c409a23` (manifest, provenance, `raw/` filtered to `internal_all.csv`, `structured_data_all.csv`, `structured_data_error_report.csv`; `files[]` filtered to match); `latest.json` advanced; `PROVENANCE.md` notes the second run.

## Unit execution

U1/U2 code+docs — done, all 58 integration tests green at `a9098f214`+fix.
U3 replay — `sd-controlled/replay/` run folder; ingest → `build-page-inventory.ts` (exit 0, 6 pages) → triage; `deliverable/findings.json`, `findings-triaged.json`, `remediation-plan.md`, `assertions.md`.
U4 live — `implementation/evidence/README.md`: two pulls under the chart lock, attempt-1 bug found and fixed, both manifests `enabled` with the uppercase digest, ingest+triage artifacts for both runs, `not_captured` negative replay, remote run folders + `ProjectInstanceData\<uuid>` removed (`Test-Path` False), lock released.

## Proof map (done-criteria → evidence)

1. Committed profile + digest-pinned approval — `profiles/technical-audit-v1.seospiderconfig` sha256 = configured digest (`sha256sum` verified at plan and in pass); T1 asserts upload source path is the committed file. Pulls 1–2 emitted `--config <run>\profile\technical-audit-v1.seospiderconfig` and crawled successfully — see `evidence/README.md`.
2. Refuse unapproved — `settings.approved_profiles` is the allowlist; T6/T7 cover wrong-digest and missing-file refusals before any SSH call (zero `sshExec` calls asserted).
3. Remote cleanup on failure — attempt-1 run + stray file deleted; protocol verified remotely.
4. `structured_data_extraction` state — `enabled` iff provenance digest ∈ approved map + both files downloaded; uppercase-digest acceptance proven by the real runs; T8/T9 unit-cover pull and `--skip-crawl`; `example-ingest-negative` covers the `not_captured` branch with present files.
5. Report saved — save-report entry + `structured_data_error_report.csv` in both live manifests; T2 covers the emitted `--save-report` line.
6. Real columns — ingest table updated to `Address,Issue Severity,Issue Message` required; replay + live ingests read the recorded header (34 rows) and the live header-only file.
7. Triage mapping — replay: 8 `Error`→error, 26 `Warning`→info; live md ingest (0 rows) and negative replay consistent.
8. Fixture — new crawl folder committed; August run untouched; `latest.json` advanced.
9. Controlled run replayed — `sd-controlled` is that recording; replay asserts 34 detail findings.

## Commands run

- `bun test ./integrations/tests/seo-spider.test.ts ./integrations/tests/seo-spider-shared.test.ts ./integrations/tests/seo-spider-subroutines.test.ts` → 58 pass / 0 fail (head `a9098f214` → `62c1dda2e` re-run green).
- `bun .claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts --manifest-path <run>/manifest.json --findings-path <deliverable>/findings.json` → exit 0, merged 6/64/2 pages (replay, md, example).
- `bun --env-file=<framework-root>/.env bun integrations/_runner.ts seo-spider pull --url <target> --config technical-audit-v1` — three invocations total (one failed at `--config` pre-crawl, fixed), both real runs `ok: true`.
- `bun run hooks:selftest` and `bun run framework:verify:cheap` — bare runs started by this seat were killed as non-evidence (see Limitations); the admitted run-check for each was queued on host memory and its `check-*.log` recorded under `implementation/` when admission released. `test_changed` similarly via `akrogon run-check`.

## Limitations

- mdconsultingny's live `structured_data_error_report.csv` is header-only (zero validation rows) — expected for that site; the 34-row replay fixture is the detail-row evidence.
- `seo/` workspace output kept untracked (`.git/info/exclude`), matching crawl-run-binding's convention.

## Unverified criteria

None.

## check.fix pass (F1)

- Handed-to-A item: extend the approved-upload test to pin creation of `<run>\profile` before the scp upload.
- Repair commit `6021f5637`: added `expect(decoded[0]).toContain("New-Item -ItemType Directory -Force -Path 'C:\\data\\crawls\\example-com\\<runId>\\profile'")` plus an ordering assertion that the mkdir script precedes the last (crawl) script. `Test-Change:` trailer cites the real failed pull.
- Red proof: same assertion run against `shared.ts` at `a9098f214`'s mkdir (pre-fix bytes) → 1 fail, `Expected ... '\\profile'` vs received `'<runId>' | Out-Null`. Green at `6021f5637` → pass; three-file command → 58 pass / 0 fail.
- Refresh: fetch at `6021f5637`, `origin/main` still `e4a0ce854`; no rebase needed.

### Check results (check.fix head `6021f5637`)

| Check | Record | Result |
|-------|--------|--------|
| `test_changed` | `check-test_changed-1791955775816-1382499.log`, run `4ab2d29f` | `exit 0` |
| `selftest` | `check-selftest-1791954828835-1382495.log`, run `a5d81e5a` | `exit 0` (3744 pass / 0 fail) |
| `cheap` | `check-cheap-1791954847759-1382494.log`, run `ff3e39ae` | `exit 0` |

### Check results (pre-repair head `62c1dda2e`)

- test_changed: `akrogon run-check --name test_changed` → exit 0 after 4h27m admission wait + 15m52s run; `implementation/check-test_changed-1791949159499-1487026.log` (timings `run b97f1691`, `check_end exit:0`).
- selftest: `akrogon run-check --name selftest` → exit 0, 3744 pass / 0 fail; `implementation/check-selftest-1791950348936-3553101.log` (run `30adb776`).
- cheap: `akrogon run-check --name cheap` → exit 0; `implementation/check-cheap-1791950817703-1784827.log` (run `55d155e5`).

Earlier bare `bun run` equivalents of the same suites were started by this seat in error, stopped by recorded PID per the no-pattern-kill rule, and are not counted as evidence.
