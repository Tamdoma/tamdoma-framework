# Check strictness

## Question

Q1: After the templates switch to `createRequire`, should the architecture checks (Checks 26/27, `scripts/lib/architecture/site-url-check.js`, `sitemap-finalizer-check.js`) accept only the `createRequire` form or both forms?

### Carries

- L1 (operator, 2026-10-27): "Basically, we need to make sure that the framework now uses this pattern all the time."

## Findings

- Old ESM form hides every config error (astro 7.3.3 vite-load.js:12-29), so accepting it keeps the defect legal. (A,B,C)
- No check covers how `buildOrigin` and `writePageMap` are loaded; only the sitemap and site-url pairs are checked (post-build-gate.md:102). One shared analyzer over every helper binding (four in the static template, two in EmDash) instead of a third mirrored copy. (C)
- Keep existing negatives: missing binding, comment-only call, misplaced hook, decoy config (scripts/verify-astro-architecture.js self-tests). (B)
- Workers deploy prep reuses the finalizer checker (dev-cf-workers-deploy/scripts/deploy-core.ts), so the checker change reaches deploy. (B)
- Lesson 2026-09-13 (learnings/LESSONS.md:70): a mirrored checker dropped an assertion. (A,C)

## Taken

2026-10-27, operator: "1a"

Strict: only the `createRequire` form passes; the ESM form is a named stale finding. One shared analyzer covers every helper binding in both templates, with the old form as a failing case. Reason: the only way "all the time" holds. Foreclosed: accepting both forms. Cost accepted: existing sites report stale until upgraded.
