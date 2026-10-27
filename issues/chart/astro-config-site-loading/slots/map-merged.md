# Merged territory map (A, B, C)

## Lock
- L1 (operator): configs load the kit's CommonJS helpers with `createRequire(import.meta.url)`, always. Helpers stay byte-unchanged `.cjs` files. (A,B,C)
- Rejected: convert helpers to `.mjs` (breaks byte-parity Checks 26/27, Node `require` consumers, page-map CLI) (A,B,C); externalize `.cjs` via a project Vite setting (not reachable: vite-load.js:24 builds its own minimal server) (C).

## Mechanism (agreed, independently reproduced by A and B)
- astro 7.3.3 vite-load.js:12-29: native `import()` first, any throw debug-logged, retry through the Vite runner, which has no `require`. Any config error is masked, not only SITE_URL_MISSING; B's sentinel `throw` was masked too. (A,B,C)

## Fork 1: contract enforcement (one fork, two questions)
1. Checkers after the change
   - strict: accept only the createRequire form; ESM form is a named stale finding (A,B,C). C adds: one shared analyzer covering every helper binding (all four in the static template, two in EmDash), since today no check covers `buildOrigin`/`writePageMap` loading (post-build-gate.md:102 lists only Checks 26/27) (C). B: keep the existing negatives (missing binding, comment-only call, misplaced hook, decoy config) (B).
   - accept both: nothing breaks, but the masking shape stays legal (A,B,C reject).
2. Existing sites
   - migrator rewrite: new shape state + one idempotent transform replacing the ESM import block with one createRequire block; not via `ensureImport` (would duplicate `const require`) (A,B,C). Must classify by transform applicability (2026-09-18 lesson) (A); handle pre-existing `require` binding, collisions, declaration order, second run no-op (B,C).
   - detection only: flag stale, fix by hand (C offered as Q3).
   - Downstream repos themselves (Archival etc.) are not edited by this chart (A,C).

## Surfaces (one outcome, #421)
- Templates: kit/pattern-astro-config-template.mjs:28-31; kit/emdash/pattern-emdash-astro-config.mjs:21-22 (copied by dev-build-emdash/scripts/write-profile.ts:343) (A,B,C)
- Checkers: scripts/lib/architecture/site-url-check.js:32, sitemap-finalizer-check.js:112-131; self-tests in scripts/verify-astro-architecture.js:151,180; Workers deploy prep reuses the finalizer checker (B)
- Migrator: scripts/migrate-to-baseline.js classifiers :185,:211; ensureImport :421; :504; :520 (A,B,C)
- Docs: kit/README.md:553; subroutines/finalize/page-assembly-finalize.md:333; phases/environment-check.md:98; setup.md; whole-skill-default.md (A,B,C)
- Fixtures/tests: hooks/tests/fixtures/{csp-spine/site, deferred-gates-enable/project, schema-spine/fixture-site}; skill test sites test/mpa-navigation/astro.config.mjs:5, test/emdash-kit/site/astro.config.mjs:21, dev-build-emdash fixtures (C); dev-cf-workers-deploy/test/emdash-build-site.test.ts:43-44 currently asserts `require is not defined` and must expect the real cause (B)
- Untouched: recordings and transcripts that quote the old text (A,C)

## Proof (agreed done-criterion shape)
- Env-scrubbed build (no SITE, no CF_PAGES_URL, no .env) of both templates reports SITE_URL_MISSING, not `require is not defined`; a second unrelated thrown error is preserved too; SITE-set build passes (A,B,C). Migrator's own builds inject `SITE=http://localhost` (migrate-to-baseline.js:763) so they cannot prove this (B,C).

## #422 (fresh clone has no SITE)
- Options: keep halt + actionable message (C pick); committed URL-only `.env.production` replacing the `.env` writer (B: pick only if operator wants clone builds with no input); `.env.development` fallback (all reject: ships localhost canonicals); read from an existing committed authority (C: none found).
- Deploys: Workers production triggers set SITE, EmDash local deploy injects it; static preview trigger at dev-cf-workers-deploy/scripts/deploy-core.ts:3246 has no SITE-setting call in the inspected block (B); verify before claiming local-only (C Q5).
- A notes: changing `pattern-site-url.cjs` text makes every downstream byte-equal copy stale (Check 27), a cost on the message option.

## Charts: where slots differ
- Two charts (A), two linked charts (B): different outcome and an open policy question; #421 must not wait on it.
- One chart, two leaves, #421 first (C): shared files and reproduction; separate charts could race.

## Open questions
- Q-a: strict checkers or accept both? (fork 1.1)
- Q-b: migrator rewrite or detection only? (fork 1.2)
- Q-c: #422 production-faithful clone build or explained halt? (#422 chart)
- Q-d: static Workers preview triggers: do they get SITE? (#422 chart, probe)
