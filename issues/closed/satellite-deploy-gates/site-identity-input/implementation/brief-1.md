# Brief 1: dev-build-astro kit, subroutine, docs, site-url check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/site-identity-input`. All paths below are relative to it.

## 1. Goal

Give `dev-build-astro` a required `site_url` input on the whole-skill route, replace the astro config template's placeholder fallback with a named halt, and add the architecture check that enforces the new config/helper pair. Plan decisions D1, D4, D5, D6.

## 2. Acceptance criteria

1. `kit/pattern-site-url.cjs` exports `resolveSiteUrl(processEnv, fileEnv)` returning the first non-empty of `processEnv.SITE`, `processEnv.CF_PAGES_URL`, `fileEnv.SITE`, else throwing `Error('astro-config: SITE_URL_MISSING: no site URL resolved from process.env.SITE, process.env.CF_PAGES_URL, or loaded env files')`. Empty strings count as absent.
2. `kit/pattern-astro-config-template.mjs` imports `./site-url.cjs`, sets `site: resolveSiteUrl(process.env, loadEnv(...))`, and contains no `[your-domain]` literal.
3. `subroutines/phases/whole-skill-default.md` frontmatter `inputs.required` gains `site_url` (`type: string`); `SKILL.md` `inputs.optional` gains `site_url` (`type: string`, described as required for whole-build routes); SKILL.md subroutine table `whole-skill-default` key inputs list `site_url`.
4. `whole-skill-default.md` Phase 2 instructs: copy `site-url.cjs` byte-unchanged beside `astro.config.mjs`, and write `<output_path>/.env` containing `SITE=<site_url>` (`.env` is gitignored by `pattern-gitignore`; the handoff stays the authority).
5. `subroutines/phases/environment-check.md` gains a site-URL migration step beside Step 3B: config with the placeholder `site:` literal → replace with the helper call and copy `site-url.cjs`; config already calling `resolveSiteUrl` with byte-equal helper → pass; any other `site:` expression → HALT `SITE_URL_MIGRATION_REQUIRED`.
6. `kit/pattern-env.example` and `kit/README.md` drop the "hardcoded fallback" tier and document `.env` `SITE` plus the `SITE_URL_MISSING` halt.
7. `scripts/lib/architecture/site-url-check.js` verifies a project's `astro.config.mjs` calls `resolveSiteUrl(` on `site:` and that `site-url.cjs` is byte-equal to the kit helper; fixtures under `test/site-url-fixtures/` (current pass, placeholder fail, missing-helper fail) run through `verify-astro-architecture.js` self-test.

## 3. Read-first

- `kit/pattern-astro-config-template.mjs` (site line ~42, loadEnv usage)
- `kit/pattern-sitemap-finalizer.cjs` (helper style: plain CJS, `finalizerError` pattern)
- `scripts/lib/architecture/sitemap-finalizer-check.js` (checker shape to mirror — byte-equal helper + config call check; a regex on `resolveSiteUrl(` plus placeholder-literal absence is enough, no AST needed)
- `scripts/verify-astro-architecture.js` lines ~140-175 (fixture self-test registration)
- `subroutines/phases/environment-check.md` Step 3B (migration wording to mirror)
- `subroutines/phases/whole-skill-default.md` frontmatter + Phase 2 (~lines 178-205)
- `SKILL.md` `inputs:` block and subroutine table
- `kit/pattern-env.example`, `kit/README.md` lines ~160-200, `kit/pattern-env.development`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- NEW `kit/pattern-site-url.cjs`: `function resolveSiteUrl(processEnv, fileEnv)` → string or throws. `module.exports = { resolveSiteUrl }`.
- EDIT `kit/pattern-astro-config-template.mjs`: `const { resolveSiteUrl } = require('./site-url.cjs')` is wrong for ESM — use `import resolveSiteUrl from './site-url.cjs'` with a default export (`module.exports = resolveSiteUrl` won't give named; use `module.exports = { resolveSiteUrl }` and `import { resolveSiteUrl } from './site-url.cjs'` — Node ESM-CJS interop supports named imports from CJS via cjs-module-lexer; match how `finalizeSitemapOutput` is imported: `import finalizeSitemapOutput from './sitemap-finalizer.cjs'` — check that file's export shape and mirror it exactly).
- Replace `site: process.env.SITE || process.env.CF_PAGES_URL || SITE || 'https://[your-domain].com'` with `site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''))` and remove the now-unneeded `const { SITE } = loadEnv(...)` line and stale comment block.
- EDIT manifests and docs per criteria 3-6.
- NEW `scripts/lib/architecture/site-url-check.js` + `test/site-url-fixtures/{current,placeholder,missing-helper}/`; wire a `runSiteUrlSelfTest` into `verify-astro-architecture.js` alongside `runSitemapFinalizerSelfTest` (same `--self-test-sitemap-finalizer` flag may run both, or add `--self-test-site-url` and update `package.json` `test:sitemap-finalizer` script — pick whichever is the smaller diff).

## 5. Do-not

- Do not touch `pattern-sitemap-finalizer.cjs`, its check, or its fixtures — separate contract.
- Do not add `site_url` to `inputs.required` of SKILL.md — only `whole-skill-default` required; skill-level optional.
- Do not keep any `CF_PAGES_URL` removal — it stays as tier 2.
- Do not add dependencies; helper is dependency-free CJS.
- If the ESM/CJS import interop for the helper can't mirror the finalizer pattern, return a mismatch with evidence rather than inventing a different mechanism.

Reasons: the finalizer pair is a pinned contract; skill-level required would break targeted routes; the foreclosed `type: env` design keeps this a plain string input. Exception: revised brief from B.

## 6. Ordered steps

1. Write `kit/pattern-site-url.cjs` (criterion 1). Check `sitemap-finalizer.cjs` export shape first and mirror.
2. Edit `pattern-astro-config-template.mjs` (criterion 2).
3. Edit `whole-skill-default.md` frontmatter + Phase 2 (criteria 3, 4).
4. Edit `SKILL.md` manifest + subroutine table (criterion 3).
5. Edit `environment-check.md` migration step (criterion 5).
6. Edit `pattern-env.example`, `kit/README.md`, `pattern-env.development` comment if needed (criterion 6).
7. Write `site-url-check.js` + fixtures, wire self-test (criterion 7). Red first: run the new check against the placeholder fixture and confirm it fails, then green on `current`.
8. Run the changed-test command (section 7) and the self-test: `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer`.

Advisory size: ~10 files, under 45 turns.

## 7. Commands

Blocking changed-tests: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6`.
Self-test evidence: `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer` (or the flag you wired).

## 8. Done-when, evidence and report

All criteria verified; red-then-green on the new check; commands pasted. Report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
