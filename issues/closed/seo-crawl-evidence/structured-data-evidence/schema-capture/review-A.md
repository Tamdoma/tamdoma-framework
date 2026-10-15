# Review A — schema-capture

Base `e4a0ce854` · reviewed head `6ecc29594` (diff `e4a0ce854..6ecc29594`, 46 files).
Checks on `62c1dda2e` (two later commits are `--allow-empty` citation commits, identical tree):
`check-test_changed-1791949159499-1487026.log` exit 0, `check-selftest-1791950348936-3553101.log` exit 0 (3744/0), `check-cheap-1791950817703-1784827.log` exit 0. Timing records confirm run ids `b97f1691`, `30adb776`, `55d155e5`.

## Verified per criterion

1. `sha256sum integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig` = `1b723572…f511`; `config.yaml` records the same digest once under `settings.approved_profiles`. pass.
2. `pull --config <approved>` hashes the committed file before any ssh call (T6/T7 assert zero `sshExec` and both digests in the error); mkdir `<run>\profile` then `scpUpload` to `<runRootScp>/profile`; the emitted command passes `--config '<run>\profile\technical-audit-v1.seospiderconfig'`. Verified live in `implementation/evidence/README.md`. pass.
3. `EXPORT_TIER_FLAGS.full.saveReport` gains `Structured Data:Validation Errors & Warnings`; `computeStructuredDataExtraction` = `enabled` iff the run's parsed provenance digest ∈ approved map (lowercased on both sides; live manifests carry uppercase) AND both SD files exist — same call for pull and `--skip-crawl` (stage replaces `raw/` before the computation at shared.ts:1016). pass.
4. `whole-skill-crawl.md` C1 passes `--config technical-audit-v1`. pass.
5. Ingest Saved-Reports row names the real columns (required `Address`, `Issue Severity`, `Issue Message`; optional `Name`, `Format`, `Validation Type`); triage rows match `Error`/`Warning` in any case, parse failure → error. pass.
6. `sd-controlled/replay/` holds 34 `structured-data-detail` findings (8 Error → error, 26 Warning → info), verbatim messages, 4 distinct URLs; `sha256sum -c SHA256SUMS` clean and replay copies byte-identical (`7f5acb7e…`). pass.
7. Both live manifests `structured_data_extraction: "enabled"` with the uppercase digest; md ingest has `Organization` among types in all 27 summaries; example.com emits the confirmed-zero note and no SD data gap; `example-ingest-negative` flip produces exactly two `data_not_available` SD findings and zero SD categories. pass.
8. New fixture folder `2026-10-13T22-03-40Z-7c409a23` holds manifest + provenance + `internal_all.csv` + both SD CSVs; `files[]` filtered to shipped files; `latest.json` advanced to `crawl_end`; `2026.08.11.04.53.58` untouched; PROVENANCE.md updated. pass.
9. `evidence/README.md` records remote run folders + `ProjectInstanceData\c00d3e38…` and `\ab4aae69…` deleted with `Test-Path` False, and lock removed; site root holds only the two pre-existing folders. pass.

## Findings

### Nits

- **N1 — replay triage artifact uses invented fixability labels.** `sd-controlled/replay/deliverable/findings-triaged.json` and the live `evidence/*/findings.json` classify `fixability` as `schema-repair`, `schema-improvement`, `page-level`, `not-fixable`; the triage doc's Fixability Table uses `auto-fixable`/`human_review_recommended` vocabulary. Severity evidence the criteria name (Error→error, Warning→info) is unaffected. Deferred because no done-criterion names fixability and the severity mapping is correct; promoting it would take evidence a consumer reads the labels as contract.

### Fixes

None.

## Area/index pointers

`README.md` and `spider-config.md` additions reference `integrations/seo-spider/profiles/<name>.seospiderconfig` (exists), `sf_config_dir` (exists in config), `raw/` layout (exists). No AREA.md files touched.

## Verdict

`nits`
