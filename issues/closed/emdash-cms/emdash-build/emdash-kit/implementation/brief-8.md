# Brief U8: e2e run

## 1. Goal

Prove the fixture boots on local EmDash and serves every approved shape, with trace evidence. Plan decisions D7, D8 plus notes N3, N4; acceptance AC7. Prerequisites: U2 (local-dev), U7 (fixture site) landed.

## 2. Numbered acceptance criteria

- U8.1: `test/emdash-kit/e2e.spec.ts` (single file, headless Chromium default, trace on, video off, output to `test/emdash-kit/.e2e-evidence/`, ignored by a new `test/emdash-kit/.gitignore` entry) imports `startLocalEmDash` from the kit, installs site deps from the committed lockfile when `site/node_modules` is missing, starts the fixture on an ephemeral port (probe with `listen(0)` then close, or fixed 4377 with one retry on the next port) with `localId e2e-kit-1`, polls `/` until 200, fills through `GET /_emdash/api/setup/dev-bypass?token=1` holding the returned token in memory (never printed), then asserts: `/`, a `pages` entry, a family entry and a landing variant return 200 with `<title>` from resolved SEO and exactly one JSON-LD `@graph` script, no EmDash generic JSON-LD, no toolbar markup; every page response carries the configured security headers; EmDash `Image` markup has `srcset`, `sizes`, `width`, `height`, `alt`, `fetchpriority="high"` on the hero only; media file responses carry `Cache-Control: public, max-age=3600` with no `stale-while-revalidate`; `/sitemap.xml` is one flat `urlset` with `/` and no `/home`, `/sitemap-<collection>.xml` 404s for every collection including the empty one; after a publish into the empty collection, a noindex page write and a family-entry delete (each through the REST API) the next `/sitemap.xml` shows the change; the hyphenated offer slug serves via `entryIds.offers[toSchemaSlug(slug)]`; unknown URLs return real 404; sitemap URLs, canonical, `robots.txt` and the anonymous `/_emdash/admin` redirect name the local origin while `wrangler.jsonc` stays byte-identical (hash before/after); a second `startLocalEmDash` with `localId e2e-kit-2` plus `dev-bypass?token=1&content=0` yields `GET /_emdash/api/content/pages` with `total: 0`; `/_emdash/admin` shows site name, logo, favicon, footer label and `GET /_emdash/api/admin/core-update` returns `latest: null`.
- U8.2: `stop()` removes `.emdash/wrangler.local.jsonc` and the daemon; after the run `git status` shows no `.emdash/`, no `node_modules/`, no evidence files (evidence dir ignored).
- U8.3: Report records the trace path, the REST auth mechanism discovered (try `Authorization: Bearer <dev-bypass token>` first), and the actual dev-bypass query contract observed versus the `?token=1` / `&content=0` hypothesis.

## 3. Read-first list

- `plan.md` D7, D8, AC7, N3, N4 (leaf folder, read-only reference)
- Landed: `test/emdash-kit/site/**`, `kit/emdash/local-dev.ts`, `kit/emdash/schema-slug.ts`
- U7 report values: full URL list, entry IDs (A pastes them below before spawn; if absent, read them from `site/src/emdash/entry-ids.json` and the seeds)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mpa.spec.ts` (Playwright style) and its `package.json` invocation shape.

## 4. Change list and needed interfaces

This unit owns: `test/emdash-kit/e2e.spec.ts` and `test/emdash-kit/.gitignore` (under `.claude/skills/dev-build-astro/`). Prerequisites landed: U2, U7.

Run with: `bunx playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence` (browsers already installed). Fixture bugs found here are fixed in `site/` files only when the fix is a slot value or data typo; pattern-shaped failures go back as a mismatch with the failing output and trace path.

## 5. Do-not, reasons and exceptions

- Do not print or write the dev-bypass token: it is a live admin credential. Exception: none; hold it in a variable.
- Do not run against the deployed `EMDASH_SITE_URL`: local runs never read the deployed value (probe-recorded leak). Exception: none; all assertions use the `startLocalEmDash` origin.
- Do not weaken an assertion to green: each pins a probe-recorded failure. Exception: a mismatch with the failing output and trace.
- Do not edit patterns, checkers, or pure modules: other units own them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: token stays in memory; local origin only; no weakened assertions; no other units' files; mismatches come back to A.

## 6. Ordered steps

1. Install site deps from the lockfile, start the fixture manually once, and confirm dev-bypass fill works before writing assertions. (~4 files, under 40 turns; the run itself is minutes-long.)
2. Write the spec in assertion groups (routing+SEO, headers, images, sitemap, sitemap refresh via REST, offer slug, 404, origin naming, fresh-ID empty site, admin branding), running the file after each group.
3. Full green run; confirm trace files exist under `.e2e-evidence/`; confirm `wrangler.jsonc` hash unchanged and `git status` clean of runtime artifacts (U8.2); then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: the `bunx playwright test` invocation from section 4. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U8.1-U8.3 hold with pasted results. Record the trace path, REST auth mechanism, dev-bypass contract observed, wall time of the e2e run, and the U7 values used.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
