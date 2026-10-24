# Sitemap alias: rebuttal B

2026-10-21. Read only the merged notes this round.

- **Q1 status set:** none. I accept all five redirect statuses. Exact target-URL equality plus a direct 200 target supplies the required bound. Evidence: better-than-training, Cloudflare Redirects documentation cited in the merge, checked 2026-10-21, supports 301/302/303/307/308 and defaults to 302.
- **Q1 chunk behavior:** keep chunk redirects unchanged. Naming the new halt makes the behavior change explicit, but does not make it necessary to fix root aliases. A dislike of a mode parameter is insufficient reason to reject previously accepted chunk deployments. Evidence: better-than-training, `dev-cf-workers-deploy/scripts/deploy-core.ts:1179,1334`, inspected 2026-10-21, uses the same default-follow fetcher for roots and chunks. No chunk failure is reported in #351.
- **Q2 and separate XML-shape defect:** none.
- **Outside proof:** the documentation-site 307 proves Bun exposes that response, not that the deployed `_redirects` configuration satisfies the chosen contract. The chart owner should prove the exact rule on a disposable static Worker, or cite an existing proof covering that configuration and identity. Evidence: process source, `/home/ivan/.codex/skills/chart-issues/SKILL.md`, Take, read 2026-10-21, requires the same config key/location/value when a decision locks an outside-tool setting. The merge's 2026-10-21 measurement uses a documentation site's slash redirect, whose configuration was not established. No new external operation is not an exemption in that rule.
