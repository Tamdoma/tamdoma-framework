# Crawl Fixture Provenance

- Source crawl: `https://mdconsultingny.com` via `bun run integration seo-spider pull --url https://mdconsultingny.com`.
- Captured: 2026-08-11.
- Sanitization: removed the binary `crawl.seospider` project because it can embed machine and licence configuration; removed its manifest row; redacted the VPS host alias. The remaining CSV exports contain only publicly crawlable site evidence.
