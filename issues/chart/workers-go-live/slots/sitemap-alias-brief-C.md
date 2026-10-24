# Fork notes brief: sitemap-alias (slot C)

You are consultant slot C for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/slots/ for this fork (files named sitemap-alias-*) and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (report #351 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/INTAKE.md
- Live surfaces: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts (`fetchSitemapResource`, `requireSitemapResponses`, `classifySitemapRoots`, `verifyDeployedSitemap`, `checkLiveness`), .claude/skills/dev-cf-workers-deploy/SKILL.md (invariants), the `BringUpEvidence` sitemap_verification schema and its tests under .claude/skills/dev-cf-workers-deploy/test/
- Related lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/operations.md (S7 deployed sitemap shape)

## Fork

## Question

Q1. When one sitemap root answers with a redirect to the other root (for example `/sitemap-index.xml` 301 `Location: /sitemap.xml` from `public/_redirects`), how does bring-up's served-sitemap check detect it and treat it as one served sitemap? Options seen so far: fetch roots with `redirect: "manual"` and accept a 301/308 whose resolved `Location` is exactly the other root on the same host, then verify the target as today; keep the default follow and accept when `response.redirected` and `response.url` equals the other root's URL; accept any redirect that ends at a 200 sitemap; leave the halt and document the `_redirects` line as unsupported.

Q2. What does the evidence record for an aliased root? Options seen so far: the existing `sitemap_verification` shape unchanged (target's shape and URL); add an `alias` field naming the redirecting root and its status.

### Carries

- dev-cf-workers-deploy SKILL.md invariant: non-dry-run `bring_up` requires exactly one served sitemap root and records its resolved shape, URL, canonical host, chunk count and leaf-entry count; missing, empty, malformed, ambiguous, unexpected-HTTP, transport-failure and wrong-host states halt distinctly.
- emdash-cms operations S7 (2026-09-29): an EmDash Worker served `/sitemap.xml` 200 `sitemapindex` and `/sitemap-index.xml` 404. [forks/operations.md](../../emdash-cms/forks/operations.md)
- Opening map: #351 holds at main bdf91be0b; manual redirect with bounded same-host alias (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Task

Write blind notes per question (Q1, Q2) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say whether any option needs a real outside call to prove before handoff. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-go-live/slots/sitemap-alias-C.md
