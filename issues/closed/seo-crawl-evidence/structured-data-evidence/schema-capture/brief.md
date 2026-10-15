# Brief: schema-capture

## What
The audit's crawl uses the approved Screaming Frog profile `technical-audit-v1`. Its exact bytes are committed in the repo with their SHA-256. Each pull that selects it uploads those bytes into the run's `profile\` folder and crawls with that copy. (A,B,C) The crawl also saves the structured-data validation report. (A) The manifest says `structured_data_extraction: enabled` only for a run whose own provenance shows the approved digest and whose structured-data files came back, including on `--skip-crawl`. (A,B) Ingest reads the real validation report, and keeps three states apart: extraction off, extraction on with zero schema, and schema present.

## Why
Every crawl manifest says `not_captured` (`integrations/seo-spider/shared.ts:690`), so the audit never reports a site's schema (#218). Screaming Frog extraction is off unless a GUI-saved profile turns it on, and the audit crawl passes no `--config` (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:35`). Consumes from crawl-run-binding: the run layout with its `profile\` folder, the parsed `provenance.json` with `config_profile` and `config_sha256`, and manifest fields read from it. (A,B)

## Done-criteria
1. `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig` is in the repo with SHA-256 `1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511`, and that digest is recorded once in seo-spider config as the approved digest.
2. `pull --config technical-audit-v1` uploads the committed bytes to `<run>\profile\technical-audit-v1.seospiderconfig` and passes that copy to `--config`. A committed file whose digest differs from the recorded one stops the pull before any SSH call, with an error naming both digests. (A,B,C)
3. With the approved profile, the full export tier also saves `Structured Data:Validation Errors & Warnings` (`--save-report`), and the manifest says `enabled`. A run whose provenance digest is not approved, or whose download lacks `structured_data_all.csv` or `structured_data_error_report.csv`, says `not_captured`. A `--skip-crawl` run computes the state the same way from its own provenance and files. (A,B)
4. The audit crawl step runs the pull with `--config technical-audit-v1`.
5. Ingest maps the real report (`Address`, `Name`, `Format`, `Issue Severity`, `Validation Type`, `Issue Message`) to one `structured-data-detail` finding per row, with severity text kept as written (`Error`, `Warning`). Triage matches those values without regard to case. (A,B,C)
6. A recorded ingest run, then triage, on the controlled recording (34 report rows) gives one detail finding per row with the right page, format, severity and message, and triage gives `Error` rows `error` and `Warning` rows `info`. (A,B,C)
7. One real pull each of `https://mdconsultingny.com/` and `https://example.com/` with the approved profile gives `enabled`. Run through ingest, mdconsultingny gives Organization among the schema types, and example.com gives the confirmed-zero note and no data gap. A `not_captured` manifest of the same files gives the data gap as today. (A,B,C)
8. The mdconsultingny run is stored as a new, complete fixture run folder (manifest, provenance, the structured-data files and `internal_all.csv`), and the old August run folder stays unchanged as history. (A,B)
9. The leaf deletes its remote run folders and the instance folders its crawls created, and confirms they are gone. (A,B)
