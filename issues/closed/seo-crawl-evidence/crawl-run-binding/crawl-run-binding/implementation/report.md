# Implementation Report — crawl-run-binding

Base: `5870a83d1` → Head: `9069f77bb` (branch `crawl-run-binding`, 6 commits).

## Summary

`seo-spider pull` now names each crawl with a generated run id, creates the remote run layout
(`crawl/`, `profile/`) before invoking the CLI with `--output-folder` pointed at `crawl` (no
`--timestamped-output`), and has the same remote script write `provenance.json` at the run root
immediately after the CLI exits 0. `--skip-crawl <run-id>` re-downloads a named run through a
`.staging-<runId>` folder, compares remote vs local provenance, and reuses the remote provenance
for the manifest. `doctor` reads the CLI file ProductVersion instead of probing `--version`.
Ingest gained an empty `### Run Artifacts` table plus the metadata-exclusion rule; triage's
evidence rule was reworded; README and test-guide updated.

## Commits

- `0305eb268` planned red tests (plan.synthesis)
- `d793c6646` U1 code: run-id pull binding, provenance, skip-crawl staging, manifest, doctor version
- `8f2bfc2ff` U2 docs: ingest Run Artifacts table + triage evidence line
- `75beb02aa` U3 docs: README `--skip-crawl <run-id>` + test-guide `<run-id>`
- `c3b81d1e2` reproduction test for the provenance-path escape bug (red on its own head)
- `9069f77bb` fix: escape `\` in the remote WriteAllText path

## Changed files

- `integrations/seo-spider/shared.ts` — `newRunId`, `RunProvenance` + exported
  `parseRunProvenance`, `runRemoteCrawl` (one remote script per pull), `stageSkippedRun` +
  `compareRunProvenance`, `writeManifest({dir, provenance, vpsHostAlias,
  structuredDataExtraction})`, `buildScreamingFrogCommand(remoteCrawlDir)` without
  `--timestamped-output`, doctor version via `VersionInfo.ProductVersion`; removed
  `moveIntoRaw`, `findLatestRemoteCrawlDir`, `readSfVersion`.
- `integrations/seo-spider/commands/pull.ts` — `--skip-crawl <run-id>` validation before any
  SSH; emits `runId`, `remotePath`, `skippedCrawl`, `crawlStart`, `crawlEnd`.
- `integrations/seo-spider/commands/resolve.ts` — emits `runId`.
- `integrations/seo-spider/README.md`, `docs/test-guide.md` — `--skip-crawl <run-id>` and
  `<run-id>` layout docs.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`
  — Discovery Rules name provenance/manifest as run metadata; new empty `### Run Artifacts`
  table.
- `.../spider-findings-triage.md` — evidence rule names bound run's CSVs + Run Artifacts table.
- Three test files — T1–T11 plus the `$runRoot\provenance.json` assertion (live-found gap).

## Checks (all on head `9069f77bb`)

| Check | Command | Exit | Log |
|---|---|---|---|
| test_changed | `bun run test:changed` | 0 | `implementation/check-test_changed-1791922832476-4094531.log` |
| cheap | `bun run framework:verify:cheap` | 0 | `implementation/check-cheap-1791923344922-2275458.log` |
| selftest | `bun run hooks:selftest` | 0 | `implementation/check-selftest-1791924010787-3746558.log` |

Notes:
- An earlier selftest run (`check-selftest-1791923426019-2275456.log`, exit 1) failed on two
  `checkout .temp gained entries` assertions caused by my own `repro-check` scratch worktree
  appearing mid-suite inside `.temp`; rerun on a stable `.temp` is clean. No leaf diff
  involvement.
- `test_changed` ran on the same tree as the split commits (split changed topology only).

## Done-criteria proof

| C | Proof | Result |
|---|---|---|
| 1 | T1, T8 green; live pull created `crawl/`+`profile/` under the run root; scp fetched exactly `<runId>/crawl` | pass |
| 2 | T2, T3, T9, T10 green; live remote+local `provenance.json` byte-identical with all 9 fields (`sf_version: "24.3"`, `config_sha256` verified against `Get-FileHash` of the ssh user's config); `manifest.json` carries `run_id` + same values, `auth_config: null` | pass |
| 3 | T4, T5 green; live `--skip-crawl` returned `"skippedCrawl": true` instantly with no CLI spawn; bare `--skip-crawl` rejected pre-SSH in tests | pass |
| 4 | T6 green; live: tampered local provenance → refusal naming field + both paths; clean rerun kept sibling `notes/keep.txt`, manifest regenerated identical, no `.staging-*` left | pass |
| 5 | T7 green (doctor step asserts `VersionInfo.ProductVersion`, no `--version`) | pass |
| 6 | T11 green; ingest table + triage wording verified | pass |
| 7 | `implementation/live-run.md` — real pull `2026-10-13T20-03-59Z-84eac4d0` full pass, remote/local layouts verified over ssh, remote run + instance folder + lock deleted and confirmed gone | pass |

## Live run (criterion 7)

Full detail in `implementation/live-run.md`. Two pull attempts: attempt 1 surfaced a real bug
(`\p` escape collapse in the remote WriteAllText path → `provenance.json` written to the
powershell working dir); fixed via `c3b81d1e2` repro + `9069f77bb`, verified red-before/
green-after in a scratch worktree. Attempt 2 passed end-to-end including the skip-crawl
provenance gate. VPS restored to prior state (only the two pre-existing timestamp folders
remain). Grant used within bounds: crawls of mdconsultingny-com only, deletions limited to
the run folder and its instance folder.

## Known limitations / unverified

- Nothing unverified among the criteria. The fake-runtime tests cannot exercise real Windows
  PowerShell quoting or real `scp`; the live run covered both, which is exactly where the one
  bug surfaced.
- `vps-setup`/`spider-config` manual command examples still show `--timestamped-output` —
  intentionally left for the sibling schema-capture fork per plan D13.

## Workers

- U1 (sa-1): `d793c6646` — code + green tests; its run-check showed only the U2 doc-contract
  test red plus unrelated environmental failures (resolved once U2 landed).
- U2 (sa-2): `8f2bfc2ff` — subroutines docs; subroutines test 10/10.
- U3 (sa-3): `5b4735629` cherry-picked as `75beb02aa` (amended to drop a stray
  `Test-Change: none` trailer) — README + test-guide; its run-check failures were sibling
  units' then-unlanded tests plus pre-existing satellite-content red.
- Briefs kept at `implementation/brief-1.md` … `brief-3.md`.
