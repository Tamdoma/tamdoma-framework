# Design: schema-capture

## Binding decisions, verbatim

### Schema capture (issues/chart/seo-crawl-evidence/forks/schema-capture.md)
Operator 2026-10-13: "1a". 1a: structured data is captured through one approved, versioned Screaming Frog audit profile built once in the GUI from `js-rendered`, with extraction (JSON-LD, Microdata, RDFa) and validation on. It is bound by digest, and the audit's own crawl selects it. Detailed validation output is exported through the existing crawl. The manifest writes `enabled` only for a run that used the approved profile and brought the files back, and keeps the off, on-with-zero and present states distinct. No separate collector. Human-only prerequisite: the operator saves the profile in the GUI (owner operator, done 2026-10-13).
Foreclosed: a separate structured-data collector, and flipping the manifest label alone.

### Run binding 3a (consumed, owned by crawl-run-binding)
Each pull crawls into its own run folder with `crawl\`, `profile\` and `provenance.json`. This leaf reads `config_profile` and `config_sha256` from the parsed provenance and never re-derives them. (A,B,C)

### Excluded here
- Schema values 2a and 4a (contains export, review-needed flags): owned by schema-value-flags. This leaf adds no bulk export. (A)
- Page speed 4a, 5a, 6a, 7a.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here:
- Command shape, upload path, digest refusal and manifest state are proved with the existing fake runtime in `integrations/tests/seo-spider.test.ts`. A digest mismatch is a consequential negative and is criterion 2.
- Ingest and triage are model-run subroutines with no script. Two checks: (A,B)
  - Boundary: `integrations/tests/seo-spider-subroutines.test.ts` reads the header line of the recorded `structured_data_error_report.csv` and checks the ingest row names each required column. The test keeps its own header list.
  - Consumer replay (acceptance): the leaf runs ingest, then triage, on the recorded files and keeps the produced `findings.json` and triage output beside the fixture. The leaf report shows per-row attribution checked (criteria 6 and 7).
- Real vendor output only: the populated report comes from the controlled recording (`issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/`, Screaming Frog 24.3, approved profile, SHA256SUMS), copied byte-for-byte. Hand-written CSVs are allowed only for missing-file and wrong-header negatives. (A,B,C)
- Recordings are never hand-patched. A fresh real run makes a new fixture run folder rather than relabelling the old one. (A,B)

## Leaf architecture

### Owned surfaces
- `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig`: copy byte-for-byte from `issues/chart/seo-crawl-evidence/profiles/technical-audit-v1.seospiderconfig` in the root checkout (inspected: Java serialization, no emails, paths, key-shaped tokens or licence text).
- `integrations/seo-spider/config.yaml`: one setting `approved_profiles: {technical-audit-v1: <sha256>}`.
- `integrations/seo-spider/shared.ts`: config parsing for `approved_profiles`, an scp upload helper next to `scpDownload` (`:421-467`), `buildScreamingFrogCommand` (`:478-512`) gains `--save-report`, `structured_data_extraction` (`:690`).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:35`.
- `spider-findings-ingest.md`: the `:86` gate, the `structured-data` row (`:109`), the bulk row (`:125`) removed and a Saved Reports row added. `spider-findings-triage.md`: the two `structured-data-detail` severity rows (`:104-105`). (A,B,C)
- New fixture run folder `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/<run-id>/`. The `2026.08.11.04.53.58` folder is not edited. (A,B)
- New fixture `integrations/tests/fixtures/seo-spider/sd-controlled/` copied from the controlled recording. (A,B,C)
- `integrations/tests/seo-spider.test.ts`, `seo-spider-subroutines.test.ts`.

### Interfaces
- `--config <name>` with `<name>` in `approved_profiles`: before any SSH call, hash the repo file. A mismatch throws. Then upload it by scp to `<run>\profile\<name>.seospiderconfig` (folder made by crawl-run-binding) and pass that path to `--config`. Upload byte-identity and this layout are proved (schema-capture fork, proofs 2026-10-13). (A,B,C)
- `--config <name>` not in `approved_profiles`: today's behaviour (`sf_config_dir/<name>.seospiderconfig`, `shared.ts:493`), and the state is `not_captured`.
- Full tier addition: `--save-report "Structured Data:Validation Errors & Warnings"`, output `structured_data_error_report.csv` on 24.3. `Structured Data:All` stays. (A)
- `structured_data_extraction`: `enabled` when parsed provenance `config_sha256` is an approved digest and `raw/structured_data_all.csv` and `raw/structured_data_error_report.csv` both exist. Otherwise `not_captured`. Same rule on `--skip-crawl`. The type stays `StructuredDataExtractionState`. "On with zero" is `enabled` plus zero-type summary rows, read by ingest. (A,B)
- Ingest Saved Reports row: handler `structured-data-detail`, pattern `structured_data_error_report`, shape validation rows, required `Address`, `Issue Severity`, `Issue Message`, optional `Name`, `Format`, `Validation Type`, category `structured-data-detail`, gated like `:86`. (A,B,C)
- Ingest confirmed-zero: when `enabled` and every summary row has `Total Types` 0, emit the confirmed-zero note. A schema-free page has a summary row with zero types (recorded: example.com and the controlled recording's two schema-free pages), so "no populated rows" means zero types, not an empty file. (A,B)
- Triage `:104-105`: `Issue Severity` `Error` (any case) or parse failure is `error`. `Warning` is `info`. (A,C)
- `whole-skill-crawl.md:35`: `bun run integration seo-spider pull --url <target> --config technical-audit-v1`.

### Live run
- Identity and shared resource as crawl-run-binding: take the chart's crawl lock (crawl-run-binding design, Live run) for each crawl. (A,B,C)
- Targets: `https://mdconsultingny.com/` (schema present, 26 pages, about 3 min) and `https://example.com/` (schema-free).
- Cleanup: per crawl, delete the run folder and the instance folder named in that crawl's output, then `Test-Path` False for both. (A,B)

### Exclusions
- No GUI edits. A changed profile is a new name and digest from a new door pass.
- No triage priority changes for schema findings beyond matching the real severity text.
