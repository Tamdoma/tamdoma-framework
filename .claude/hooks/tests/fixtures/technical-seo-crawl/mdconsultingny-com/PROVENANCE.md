# Crawl Fixture Provenance

- Source crawl: `https://mdconsultingny.com` via `bun run integration seo-spider pull --url https://mdconsultingny.com`.
- Captured: 2026-08-11.
- Sanitization: removed the binary `crawl.seospider` project because it can embed machine and licence configuration; removed its manifest row; redacted the VPS host alias. The remaining CSV exports contain only publicly crawlable site evidence.
- Second run `2026-10-13T22-03-40Z-7c409a23`: pulled 2026-10-13 via `seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1` (approved profile upload, `structured_data_extraction: enabled`). Fixture keeps `manifest.json`, `provenance.json`, and `raw/` filtered to `internal_all.csv`, `structured_data_all.csv`, `structured_data_error_report.csv`; `manifest.files[]` was filtered to the shipped files and the binary `crawl.seospider` was not copied. The August run `2026.08.11.04.53.58` is untouched.
