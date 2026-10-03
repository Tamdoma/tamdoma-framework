# Brief U7: fixture site

## 1. Goal

Build the fixture project from the landed patterns so both checks pass on it and the lockfile test pins its versions. Plan decision D6; AC4/AC5 pass-proof, AC2 lockfile test. Prerequisites: U1, U2, U4, U5, U6 landed (read them from the checkout, they are on the lane).

## 2. Numbered acceptance criteria

- U7.1: `test/emdash-kit/site/` is a runnable Astro+EmDash project copied from the patterns with these fixed test values: siteName `Fixture Site`, footerLabel `Fixture Agency`, EMAIL_FROM `fixture@example.com`, logo `/images/brand/logo.svg`, favicon `/images/brand/favicon.svg`. Contents: `astro.config.mjs`, `src/worker.ts`, `src/middleware.ts`, `src/pages/` (index, one family route, offer route, offer-variant route, sitemap.xml.ts, sitemap-[collection].xml.ts, 404), `src/layouts/`, `src/components/` (sections renderer, image wrapper, menu, chrome taking exactly the U2 adapter output shapes), `src/emdash/` (`entry-ids.json`, `worker-redirects.json` with a file-like `/old.html` rule, `security-headers.json`, `static-routes.json`, `block-registry.ts` matching the U4 registry contract), `src/data`-free seeds (`seed-setup.json` passing `--mode setup`, `seed-fill.json` passing `--mode fill`) with two `pages` entries, one family collection with two entries, one offer collection with hyphenated slug plus variant, one routable SEO collection with zero entries, a `site` entry, a menu, one image, `package.json` with exact baseline deps, committed `bun.lock`, `wrangler.jsonc` with deployed-style `EMDASH_SITE_URL` (`https://fixture-e2e.example.com`), `public/images/brand/` logo+favicon, and `site/.gitignore` ignoring `.emdash/` and `node_modules/`.
- U7.2: `bun .../verify-emdash-seed.ts site/seed-setup.json --mode setup --registry site/src/emdash/block-registry.ts` and the fill seed with `--mode fill` both exit 0; `bun .../verify-emdash-queries.ts site/` exits 0.
- U7.3: `test/emdash-kit/fixture.test.ts` asserts the fixture `package.json` deps equal the baseline-derived map and `bun.lock` resolves every pinned package to exactly its baseline version; fails on drift.

## 3. Read-first list

- `plan.md` D6, AC4, AC5, AC2 (leaf folder, read-only reference)
- Landed: `.claude/skills/dev-build-astro/kit/emdash/pattern-*`, `kit/emdash/*.ts` pure modules, `scripts/verify-emdash-seed.ts` (registry contract), `scripts/verify-emdash-queries.ts`, `kit/emdash/pattern-package.emdash.json`, `kit/astro-baseline.mjs`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Binding seed facts (plan note N4): `SeedFile.version "1"` with `collections[]` (`supports` includes `seo` on routable; `site` non-routable with quick create off), `blockTypes[]`, `menus[]`, `redirects[]`, `content`; select options are plain string arrays only.

## 4. Change list and needed interfaces

This unit owns: `test/emdash-kit/site/**` and `test/emdash-kit/fixture.test.ts` (under `.claude/skills/dev-build-astro/`). Prerequisites landed: U1 (baseline+block), U2 (adapters shapes, local-dev), U4 (registry contract, seed codes), U5 (query codes), U6 (patterns to copy).

Route URLs are fixed: `/` home by `entryIds.home`; family entries at `/<collection>/<slug>`; offer at `/<offer-slug>`; variant at `/<offer-slug>/v/<variant>`; static code routes from `static-routes.json`. Record the full URL list plus entry IDs in the report (U8 consumes).

## 5. Do-not, reasons and exceptions

- Do not invent new pattern content in the fixture: every runtime file is a pattern copy with slots filled, so the e2e run proves the patterns. Exception: per-collection route copies and the config `routeRules` extension the U6 report names.
- Do not put content, redirects or menus in the setup seed: setup-with-content blocks import (probe-recorded `TRANSFER_TARGET_NOT_EMPTY`). Exception: none.
- Do not use `{value,label}` select options: they break later writes (probe-recorded `VALIDATION_ERROR`). Exception: none.
- Do not commit `node_modules/` or `.emdash/`: lockfile only. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: pattern copies only; setup seed is scaffold-only; string options only; no committed installs; mismatches come back to A.

## 6. Ordered steps

1. Copy patterns to `site/` with fixed values; write data files, registry, seeds (U7.1). (~30 files, under 60 turns; if clearly beyond, return a mismatch naming the split instead of stalling.)
2. Write `package.json` from the baseline block, run `bun install` in `site/`, commit the lockfile; write `fixture.test.ts` (U7.3), run green.
3. Run both checkers against `site/` until exit 0 (U7.2), fixing fixture files only (checker bugs go back as a mismatch with the failing output).
4. Remove `site/node_modules`, verify `git status` shows no `.emdash/` or `node_modules/`, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/fixture.test.ts` plus the three checker invocations from U7.2. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U7.1-U7.3 hold with pasted results. Record the full URL list, entry IDs, and any fixture value U8 must know (ports used, admin paths).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
