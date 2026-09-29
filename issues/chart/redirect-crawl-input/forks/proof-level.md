# Proof level

## Question
Q1. Do done-criteria stop at handoff validation with fixture handoffs, or require one real `redirect-inventory-crawl` dispatch against a live old origin?

### Carries
- fix-scope answer.

## Findings
- A real dispatch runs `bun run integration seo-spider pull --url <target_url>` (redirect-inventory.md:25-31). The operation-proof rule then needs one real call with the SEO Spider identity before handoff, and the brief lists its env keys.

Research: better-than-training · `redirect-inventory.md:25-31` · only a real crawl calls `bun run integration seo-spider pull`, which the fix does not change · a real crawl proves the crawler, not the gatekeeper.
Research: better-than-training · `.claude/hooks/tests/pretool-skill.test.ts` exists · the real `pretool-skill` gatekeeper can be invoked directly.

## Taken
2026-09-29 operator: "1a"
Done-criteria run the real `pretool-skill` gatekeeper on all 5 redirect-continuity phase handoffs as a fresh workspace: all 5 start, and a truly missing ordinary input is still refused. No SEO Spider crawl, no live origin, no credentials, so no external-operation proof is needed. Reason: it tests exactly what changed. Foreclosed: a real crawl.
