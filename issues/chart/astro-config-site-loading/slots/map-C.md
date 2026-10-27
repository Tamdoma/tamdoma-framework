# Territory map, slot C: #421 config-error masking + #422 fresh-clone SITE

Read date for all evidence: 2026-10-27. No repo file edited, no downstream build run.

## Forks

### F1: How should `astro.config.mjs` load the `.cjs` helpers?

- O1 `createRequire` in the config (the Stopsol pattern). Keep the four helpers as byte-unchanged `.cjs` copies and load them with `const require = createRequire(import.meta.url)` plus one `require('./x.cjs')` per helper.
  - Breaks or invites later: every place that asserts the ESM line breaks until updated. `sitemap-finalizer-check.js` counts only an `ImportDeclaration` for `./sitemap-finalizer.cjs` (.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js:122), and `site-url-check.js` regex-requires `import resolveSiteUrl from './site-url.cjs'` (.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js:33). The migrator writes the ESM lines (.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js:504, .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js:520). Docs tell builders to add the ESM line (.claude/skills/dev-build-astro/kit/README.md:553). Nothing else breaks: Node-side consumers keep using the same `.cjs` files.
  - Why it works: Astro 7.3.3 first tries Node native `import()`, logs failure only at debug level, then retries through the Vite runner (/home/ivan/Work/personal/Stopsol/website/node_modules/astro/dist/core/config/vite-load.js:12, :20, :27). `createRequire` runs Node's own loader inside either path, so the helpers' top-level `require` calls (.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs:1, pattern-page-map-writer.cjs:1, pattern-sitemap-finalizer.cjs:1) never depend on the runner.
- O2 Convert the helpers to ESM `.mjs` and import them.
  - Breaks or invites later: removes the whole `require` problem class, but it renames the consumer-local contract. Framework scripts `require()` the kit finalizer directly (.claude/skills/dev-build-astro/scripts/verify-sitemap.js:6, scripts/prune-sitemap-noindex.js:6), `page-map-writer.cjs` doubles as a CLI keyed on `require.main` (pattern-page-map-writer.cjs:82), and Checks 26/27 enforce byte-equal `.cjs` copies by filename (subroutines/phases/post-build-gate.md:102). Every existing downstream site keeps a stale `.cjs` copy beside any new `.mjs`, giving two authorities. This is a contract redesign, not the requested pattern change.
- O3 Keep ESM `import` and configure the loader to externalize project `.cjs` files.
  - Breaks or invites later: the consumer config cannot set this. The loader builds its own minimal Vite server with only its fallback plugin before importing the config (vite-load.js:24), so no project setting reaches that server. This option depends on an Astro/Vite change outside this repo.
- Pick: O1. It is the operator-named pattern, proven downstream in Stopsol commit `ea488f500`, and it leaves the `.cjs` helper contract, byte-parity checks, and Node consumers untouched.

### F2: Which surfaces must adopt the pattern for "all the time" to be true?

- O1 Templates only: `pattern-astro-config-template.mjs:28` and `kit/emdash/pattern-emdash-astro-config.mjs:21`.
  - Invites: the next generated site fails Check 26/27 because the checkers still demand the ESM lines (F1), and the migrator re-adds ESM lines to any site it touches (migrate-to-baseline.js:504). The pattern is nominal, not enforced.
- O2 Templates + checkers + migrator + docs + buildable fixtures, in one pass.
  - Breaks: checker fixtures named `current` and `missing-import` change meaning (verify-astro-architecture.js runSitemapFinalizerSelfTest / runSiteUrlSelfTest case lists). The old ESM shape must become a failing fixture, or the check keeps blessing the broken shape. Historical recordings and transcripts that quote the old template stay as-is; rewriting them falsifies records.
  - Covers: both config templates, `site-url-check.js`, `sitemap-finalizer-check.js`, `migrate-to-baseline.js` `ensureImport` calls, kit README repair text (:553), `page-assembly-finalize.md:333`, setup docs, the three hook fixtures named in the brief, and the skill test sites that carry the same imports (for example test/mpa-navigation/astro.config.mjs:5, test/emdash-kit/site/astro.config.mjs:21, dev-build-emdash test fixtures). EmDash reaches real projects through `write-profile.ts`, which copies the emdash pattern verbatim (.claude/skills/dev-build-emdash/scripts/write-profile.ts:343), so fixing the pattern fixes future conversions with no extra work.
- O3 O2 plus a migrator step that rewrites already-migrated downstream configs from ESM to `createRequire`.
  - Breaks or invites later: today the migrator classifies a config with `resolveSiteUrl(` as already migrated regardless of import shape (migrate-to-baseline.js classifySiteShape), so without a new shape state, existing kit sites (Archival, and any Stopsol-like site not hand-fixed) keep the masking bug forever and pass Check 27 once it accepts both shapes. With the step, migration runs touch live downstream configs, which needs the candidate-build proof that engine already does.
- Pick: O2 in this chart, and add O3's shape state so existing sites are at least detected. Whether O3's rewrite runs on downstream repos now or on their next migration is Q3.

### F3: What should the checkers accept after the change?

- O1 Accept both ESM and `createRequire` shapes.
  - Invites: a pre-fix downstream site passes Checks 26/27 while still masking every config error. The gate stops proving the thing #421 is about.
- O2 Accept only the `createRequire` shape (one `createRequire(import.meta.url)` binding, each helper bound by `require('./x.cjs')` exactly once), with the ESM shape as a named stale finding.
  - Breaks: unmigrated downstream sites fail the gate until migrated. That is the enforcement that makes "all the time" real, and it matches the existing strictness pattern (hasExactImport, sitemap-finalizer-check.js:131). The 2026-09-13 lesson shows the cost of the weaker mirror: `site-url-check.js` once skipped the import assertion and passed configs that crash at load (learnings/LESSONS.md:70).
  - Gap to close either way: no checker asserts how `buildOrigin` or `writePageMap` are loaded. Only the sitemap and site-url pairs are checked (post-build-gate.md:102). A template that loads those two by ESM passes every gate and still masks errors. The new checker shape should cover all four bindings in the static template and both bindings in the EmDash pattern, in one shared analyzer, not a third mirrored copy.
- Pick: O2, all helper bindings, one shared analyzer used by both checks.

### F4: #422, where does SITE for a fresh-clone production build come from?

- O1 Keep the halt, make the message actionable. `site-url.cjs` throws `SITE_URL_MISSING` with the three sources named (pattern-site-url.cjs:4); extend the text with the local remedy (`SITE=https://<domain> npm run build`, or write `.env`).
  - Breaks: nothing. Deploys are untouched. A fresh clone still cannot build until a human supplies SITE, which the seed's expected behavior explicitly allows ("or the halt names how to supply SITE").
  - Preserves: the guard against shipping production output built against `http://localhost:4321` (pattern-env.development:4), which is the value `.env.development` carries and which a production `loadEnv` never reads (pattern-astro-config-template.mjs:45).
- O2 Commit the canonical URL in a file the production build reads, for example a whitelisted `.env.production`.
  - Breaks or invites later: `pattern-gitignore` currently ignores `.env` and whitelists only `.env.development`; whitelisting `.env.production` creates a committed file whose name invites later secret placement. It also creates a second authority for the domain: setup writes SITE to gitignored `.env` from the handoff (subroutines/phases/setup.md, `.env` file step; kit/README.md:213), so a domain change must update both or the committed file silently wins on clones. Precedence protects deploys (process env SITE and CF_PAGES_URL rank above file env, pattern-site-url.cjs:2), so staging previews are not poisoned.
  - Gain: fresh clone builds production-faithful output with no input.
- O3 Let the production build fall back to `.env.development`.
  - Breaks: silently emits localhost canonicals, sitemap `<loc>`, and OG URLs into `dist/`, and `build-origin.cjs` records that site into `.build-origin.json` (pattern-build-origin.cjs, `astro:config:done` state capture), which downstream gates and deploy identity read. Worst option: converts a loud halt into wrong production artifacts.
- O4 Read SITE from an already-committed project authority (wrangler config, deploy config) instead of an env file.
  - Depends on Q1: no inspected kit file shows such an authority today. `.env.example` ships `SITE=` blank (pattern-env.example:20). Inventing a new committed file for this is O2 with extra machinery.
- Pick: O1 now. It removes the reported harm (an unexplained halt on every clone, agent run, and machine move) with no new authority and no secret-shaped committed file. Move to O2 only if the operator answers Q2 with "production-faithful", and then only as URL-only `.env.production` plus a gitignore whitelist line plus a checker that rejects any non-SITE key in it.

### F5: Does #422 need any deploy-side change?

- Evidence says no for the named paths. Workers Builds production bring-up sets `SITE=https://<canonical-host>` on the trigger (kit/README.md:246, pattern-env.example:27), the Workers deploy code sets trigger vars `{ SITE: siteUrl }` (dev-cf-workers-deploy/scripts/deploy-core.ts, `assertEmdashTriggerVars`), and Cloudflare Pages injects `CF_PAGES_URL` (pattern-env.example, staging note). The gap is local-only: clones, copies, and agent verification runs.
- Risk if this is wrong: if any static (non-EmDash) Workers project lacks the trigger var, its deploy build halts too, and O1's new message is what the operator sees there. Q5 verifies this instead of assuming it.
- Pick: no deploy change in scope. Verify Q5, file a separate seed if a deploy path lacks SITE.

## Practitioner questions

- Q1: In Stopsol and Archival, is the canonical URL already recorded in any committed file (wrangler config, deploy ledger, `.env.example`)? If yes, F4/O2 should read that, not add a file.
- Q2: Must a fresh clone produce production-faithful output (canonical sitemap and OG URLs), or is a loud, explained halt acceptable? This decides F4 O1 versus O2.
- Q3: Must existing downstream sites be rewritten by the migrator in this work, or is framework-only (templates, checkers, migrator detection) enough until each site's next migration?
- Q4: Is the acceptance reproduction the unset-SITE build only, or any config error (bad import, thrown helper)? #421's expected behavior says any config-load error must surface unchanged; the test should include a second, non-SITE error.
- Q5: Does every live deploy path (static Workers Builds, Pages, EmDash) actually set SITE or CF_PAGES_URL today? One missing path turns #422 from local-only into a deploy bug.
- Q6: Which Node and package-manager matrix must the pattern survive (Node native loader versus Bun-run builds), given the migrator already builds with `SITE: 'http://localhost'` injected when unset (migrate-to-baseline.js:763)?

## Pitfalls, and what removes each

- P1: Naive migrator rewrite duplicates the binding. `ensureImport` inserts a statement only when the exact string is absent (migrate-to-baseline.js:421); emitting one `require()` line per helper through it repeats `const require = createRequire(...)` and produces a duplicate-declaration syntax error. Removed by: one transform that replaces the whole ESM import block with a single `createRequire` block, idempotent on rerun, proven by running the migrator twice on a fixture.
- P2: Checker accepts the new shape for one helper and not the other, or keeps accepting ESM. Removed by: F3/O2, one shared analyzer over all helper bindings, with fixtures for `createRequire` (pass), ESM (fail, named stale), missing binding (fail), and duplicate binding (fail).
- P3: Acceptance test passes for the wrong reason. The migrator and some harnesses inject `SITE=http://localhost` when unset (migrate-to-baseline.js:763), and hook fixtures build with SITE set, which is exactly the condition where the old shape worked. Removed by: an env-scrubbed reproduction (no SITE, no CF_PAGES_URL, no `.env`) against both templates, asserting the output contains `SITE_URL_MISSING` and not `require is not defined`, plus the same run with SITE set asserting a pass.
- P4: EmDash config drifts from the static template again. It carries only two of the four helpers (pattern-emdash-astro-config.mjs:21) and is copied by a different skill (write-profile.ts:343). Removed by: changing both patterns in the same leaf and adding the EmDash site fixture (test/emdash-kit/site/astro.config.mjs:21) to the checker fixtures.
- P5: Committed-SITE route (if F4/O2 is chosen) leaks a secret later or goes stale at domain change. Removed by: URL-only file, a checker rejecting any key other than SITE in it, and setup writing the same value to both `.env` and the committed file from the one handoff `site_url`.
- P6: Recordings and transcripts embedding the old template get "fixed" and stop being evidence. Removed by: scope the change to live templates, checkers, docs, and buildable fixtures; leave `.claude/hooks/tests/fixtures/**/recordings` and transcript files untouched.
- P7: The fix works on Node's native path but is never exercised on the Vite-runner path in tests, so a future Astro bump re-masks errors silently. Removed by: P3's unset-SITE reproduction is the runner-path test; keep it as a permanent fixture, not a one-off check, since the fallback only triggers when the config throws (vite-load.js:20).

## One chart or two

One chart, two leaves, #421 first. They share one surface: both leaves edit the config templates, `site-url.cjs` text or its docs, Checks 26/27, and the same env-scrubbed reproduction proves both (after #421 the halt is readable; after #422 the halt is explained or gone). Two charts would race on those files and could each claim the reproduction. They stay separate leaves because #422 carries an open operator decision (Q2) that must not block #421, whose fix is already proven downstream (Stopsol `ea488f500`) and whose harm, misdiagnosed config errors on every kit site, is live now.

## Evidence

- E1, tier 1 (live code): .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:28 and kit/emdash/pattern-emdash-astro-config.mjs:21 import the `.cjs` helpers with ESM `import`; pattern-astro-config-template.mjs:45 resolves `site:` from `loadEnv(mode ?? 'production', ...)`, so `.env.development` never feeds a plain build.
- E2, tier 1 (live code): pattern-build-origin.cjs:1, pattern-page-map-writer.cjs:1, pattern-sitemap-finalizer.cjs:1 call `require` at top level; pattern-site-url.cjs:2 ranks process SITE, then CF_PAGES_URL, then file SITE, and :4 throws `SITE_URL_MISSING`.
- E3, tier 1 (installed dependency): /home/ivan/Work/personal/Stopsol/website/node_modules/astro/dist/core/config/vite-load.js:12 tries Node `import()` first, :20 logs failure at debug only, :27 retries via the Vite runner.
- E4, tier 1 (downstream commit): `git -C /home/ivan/Work/personal/Stopsol show ea488f500` (2026-10-27) replaces the four ESM imports with one `createRequire(import.meta.url)` block; commit message states the runner has no `require`.
- E5, tier 1 (live code): scripts/lib/architecture/sitemap-finalizer-check.js:122 counts only an `ImportDeclaration`; scripts/lib/architecture/site-url-check.js:33 regex-requires the ESM import; scripts/migrate-to-baseline.js:504 and :520 write the ESM lines; kit/README.md:553 teaches the ESM line; subroutines/phases/post-build-gate.md:102 shows only Checks 26/27 guard the config pairs.
- E6, tier 1 (live code): scripts/migrate-to-baseline.js:763 injects `SITE: 'http://localhost'` for its own builds when SITE is unset, so migration builds cannot prove #422 behavior.
- E7, tier 1 (kit env contract): kit/pattern-env.development:4 sets localhost SITE; kit/pattern-env.example:9 states `.env` is gitignored with the handoff as authority, :27 states Workers Builds sets SITE on the trigger; kit/README.md:246 repeats the Workers Builds fact; dev-cf-workers-deploy/scripts/deploy-core.ts `assertEmdashTriggerVars` sets `{ SITE: siteUrl }` on the production trigger.
- E8, tier 2 (unverified intake): issues/seeds/421-astro-config-errors-are-masked-as.md and issues/seeds/422-fresh-clones-of-kit-built-sites-cannot.md, read 2026-10-27; #422's expected behavior is explicitly undecided, which is why F4 is a fork and Q2 is open.
- E9, tier 1 (repo lesson): learnings/LESSONS.md:70 records the 2026-09-13 mirrored-checker gap in `site-url-check.js`, the direct precedent for F3/P2.
