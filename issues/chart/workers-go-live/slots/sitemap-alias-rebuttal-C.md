# Rebuttal: sitemap-alias (slot C)

## Q1

none. Status set and chunk fetches included: A's status evidence and one manual fetch rule for every sitemap URL are accepted.

## Q2

none

## Outside proof

Disagree with B that a disposable static Worker is required before handoff. Every link it would prove is already observed separately: a workers.dev `_redirects` rule serving the unfollowed 301 with relative `Location` (practitioner, `issues/chart/workers-go-live/INTAKE.md` #351, run 2026-10-06), and Bun manual mode returning that 3xx unfollowed against both a local server and Cloudflare's edge (better-than-training, A measured 2026-10-21, recorded in the merged notes). The classifier change itself is covered by the stubbed-fetch tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, inspected 2026-10-21. A disposable deploy would only re-prove that Cloudflare serves the redirect its own `_redirects` defines.

## Unasked

none
