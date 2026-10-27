# Map A

## Locks from operator words
- L1: kit-built configs load the CommonJS helpers with `createRequire(import.meta.url)`, every time ("make sure the framework now uses this pattern all the time").

## Mechanism (verified 2026-10-27)
- astro 7.3.3 `dist/core/config/vite-load.js:12-29`: native `import()` first; any throw is logged at debug and the load retries through Vite's module runner, which has no `require`. So any config error (SITE_URL_MISSING included) surfaces as `require is not defined` at `build-origin.cjs:4:12`. Reproduced on a copy of Stopsol: old config + no SITE -> masked; old config + SITE -> passes; createRequire config + no SITE -> real `SITE_URL_MISSING`.

## Forks
1. Strictness of the checkers once the template changes.
   - 1a: checkers (`scripts/lib/architecture/site-url-check.js:32` regex, `sitemap-finalizer-check.js:111-118` AST ImportDeclaration) accept only the createRequire form. Every existing downstream site then reports SITE_URL_PAIR_STALE / SITEMAP_FINALIZER_STALE until migrated. Invites: a forced migration wave, but no site can keep the masking shape. Pick.
   - 1b: accept both forms. Nothing breaks now, but the old form stays legal forever, which contradicts L1.
   - Note: Stopsol's fixed config (ea488f500) fails both checkers today.
2. How existing sites move to the new form.
   - 2a: `migrate-to-baseline.js` gets a transform (classifier + rewrite) from the 4 ESM `.cjs` imports to one createRequire block; `ensureImport` lines at :504/:520 emit the new form. Must follow the 2026-09-18 lesson (classifier must check transform applicability, not marker presence). Pick.
   - 2b: manual per-site edits. Leaves the fleet inconsistent.
3. Proof that the error path works.
   - A test that builds a kit fixture with SITE and CF_PAGES_URL unset and asserts the output names SITE_URL_MISSING and not `require is not defined`; plus the existing SITE-set build still passes. Candidate fixture: `.claude/hooks/tests/fixtures/csp-spine/site` (astro 7.3.3, bun.lock, builds in ~1 s).
4. Scope of #422 (fresh clone has no SITE).
   - 4a: separate chart. Different outcome (where SITE lives), different files (setup.md, pattern-gitignore, env patterns, deploy skills). Pick.
   - 4b: same chart. Couples a mechanical fix to a policy question (commit the production URL or not).

## Surfaces that must change together (one outcome)
- kit/pattern-astro-config-template.mjs:28-31, kit/emdash/pattern-emdash-astro-config.mjs:21-22
- scripts/lib/architecture/site-url-check.js, sitemap-finalizer-check.js (and any build-origin/page-map shape check)
- scripts/migrate-to-baseline.js:421 ensureImport, :504, :520 + classifiers
- docs: kit/README.md:553, subroutines/finalize/page-assembly-finalize.md:333, phases/environment-check.md:98, setup.md, whole-skill-default.md
- fixtures: hooks/tests/fixtures/{csp-spine/site,deferred-gates-enable/project,schema-spine/fixture-site}/astro.config.mjs and their tests

## Practitioner questions
- Why not make the helpers ESM (`.mjs`) so a plain import works on both paths? Answer: operator locked the createRequire pattern (L1); renaming also breaks byte-equality checks on every downstream helper copy.
- Does `createRequire` work in Cloudflare build images and Bun? It is Node core (`node:module`); Bun implements it. Verified: Stopsol build passed under npm and Bun trees.

## Pitfalls
- P1: checker and template drift (the 2026-09-13 mirrored-checker lesson). Removed by updating checkers in the same leaf and a test that the template passes its own checkers.
- P2: migration classifier marking a config legacy on marker presence (2026-09-18 lesson). Removed by a migration test with each recognized shape plus an unrecognized one that halts PREFLIGHT_UNRECOGNIZED_SHAPE.
- P3: recorded fixtures/transcripts (`*.jsonl`) contain the old import text; those are recordings, not live contracts, and must stay unchanged.

## One or two charts
Two. #421 is one mechanical outcome; #422 is a policy decision about where SITE lives.

## Evidence
- better-than-training · astro 7.3.3 vite-load.js (Stopsol node_modules) · 2026-10-27 · native import first, Vite runner retry on any error.
- better-than-training · reproduction on a Stopsol copy · 2026-10-27 · masked vs real error as above.
- better-than-training · site-url-check.js:32, sitemap-finalizer-check.js:111-118 · exact ESM import required.
