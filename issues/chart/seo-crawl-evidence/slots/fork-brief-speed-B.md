# Fork notes brief, Slot B: page speed source

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-crawl-evidence. Read INTAKE.md (#219 verbatim), forks/page-speed-source.md (Questions, Carries, Findings), and the Taken lines in forks/schema-capture.md, schema-values.md and run-binding.md (same crawl entry point, now decided). Do not read other slots' notes on this fork.

Questions: Q1 source (Screaming Frog `--use-pagespeed` with `PSI.secretkey` in spider.config, or a direct resumable PSI step over the crawl's HTML URLs). Q2 what holds the audit vs what is reported as partial (quota exhausted, unreachable page, lab failure, no CrUX data). Q3 field data from the CrUX API under its own contract, or PSI's field data.

Context found by A, checked 2026-10-13: Google's PSI v5 get-started page (https://developers.google.com/speed/docs/insights/v5/get-started, last updated 2025-08-28) says "We plan to discontinue including real-world data from the Chrome User Experience Report in this API" and points to the CrUX API and CrUX History API. A key is "recommended for frequent, automated queries". SF general guide: PSI needs `PSI.secretkey` in spider.config and `--use-pagespeed`.

Write your independent view as the practitioner: options with what each could break later (code path:line, sources with URL and date), the recommendation, needs (keys, quotas, where the secret lives), the real proof calls, and pitfalls. Read-only, no live calls. Write only /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-crawl-evidence/slots/fork-speed-B.md.
