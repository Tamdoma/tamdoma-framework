# Brief: technical-seo-spine

## What

Build one new headless audit-side technical-SEO spine in `.claude/skills/test-audit-technical-seo/test/` that runs the real ingest script (`ingest-spider-findings.ts`) on a recorded crawl input and replays the stamped triage output (findings and remediation plan, for example `kit/fixtures/recordings/triage-rule-edges/01-ingest`) with no network and no model call, run by the existing `test:technical-page-inventory` script, and trim `test-audit-technical-seo/kit/fixtures/` and `.claude/hooks/tests/fixtures/technical-seo-crawl/` (16.7 MB, 11 files over 512 KB: 9 in `kit/fixtures/`, 2 in `technical-seo-crawl/`) to what any tracked test, capture script or runner reads. The website fix path (approval, apply, remediation check) is not covered here: no recorded approved and applied case exists (proof `tseofix`).

## Why

Kept-set 1a: the technical-SEO fix blueprint (second most used, 11 to 15 clients) has no end-to-end check; one new spine joins the kept set, shown failing on a broken copy before it counts. Narrowed to the audit side by the operator at the leaf review.

## Done-criteria

1. The spine runs the real ingest on a recorded crawl input, replays the stamped triage output beside the findings, with no network and no model call, and passes; its wall time is recorded with no cap. It proves neither fresh triage judgment nor a website fix.
2. A deliberate break in crawl-finding extraction turns the spine red, and a missing recorded remediation plan stops the audit pack from being handed on (both recorded) before the spine is kept.
3. The owned fixture folders hold no file over 512 KB and no file no tracked test reads (deletion run over every reader, walk-control readers included), and the consuming scripts write the same output before and after the trim (recorded).
4. Each recording the spine uses carries model, date, commit and capture command in its existing stamp file; a stamp lacking a fact is listed, not patched.
