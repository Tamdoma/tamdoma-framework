# Sub-brief 4 — W2U4 kit SEO helper, routes, 404s, q=80 (static-head-and-urls)

## 1. Goal

Implement plan decisions D3, D5 (routes half), D10 and D11 of the static-head-and-urls leaf: one kit SEO helper in `adapters.ts` wrapping `getSeoMeta`, the five content routes plus the 404 route adopting it and passing the carried menu policy, missing entries answering `Astro.rewrite("/404")`, and `/_image` delivery URLs carrying `q=80`. Plan decision IDs: D3, D5, D10, D11. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. New exported helper in `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (name it yourself, e.g. `kitSeoMeta`) wrapping `getSeoMeta` with the same call shape the routes use today, plus: it reads `../emdash/static-build.json` relative to the importing route — NO, correct form: the helper itself imports `./static-build.json` (it lives beside the file in `src/emdash/` after conversion and in the test site) at module scope as a static JSON import. It passes `siteTitle` to `getSeoMeta` only when `title_form` is `"suffixed"` (never under `"bare"`). When the entry's seo fold carries `noIndex: true` the returned seo has `robots: "noindex"` and `canonical: null` — no canonical at all, even when an explicit canonical was written on the entry (check how getSeoMeta expresses noindex today and override after the call; the layout renders canonical only when seo.canonical is set, so null is sufficient).
2. The five content routes (`pattern-emdash-home-route.astro`, `pattern-emdash-entry-route.astro`, `pattern-emdash-rest-route.astro`, `pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`) replace their direct `getSeoMeta` call with the helper, replace every `getMenuWithCacheHint(..., { trailingSlash: "never" })` literal with the carried policy from the static-imported `static-build.json` (`trailing_slash` value passed as `trailingSlash`), and replace `return new Response("Not Found", { status: 404 })` with `return Astro.rewrite("/404")`. `pattern-emdash-404.astro` gets the carried menu policy too (it has no getSeoMeta/404 change).
3. `imageDeliverySrc` in adapters.ts gains `&q=80` in the generated URL.
4. `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` — all green (16 tests).
5. Byte-identity: the converted copies of these kit files are written verbatim by write-profile, so the kit files are the only edit surface. Also mirror the same edits into `.claude/skills/dev-build-astro/test/emdash-kit/site/` copies: `src/emdash/adapters.ts`, `src/pages/index.astro` (home), `[...route].astro` or whichever copies exist there, `src/pages/404.astro` — inspect the site's actual layout; the kit-copy test requires byte identity between pattern files and site copies where such copies exist. IMPORTANT: the site copies import `./static-build.json`/relative paths — U5 creates `site/src/emdash/static-build.json`; it does not exist yet at your stage, so TypeScript/bundles in your targeted tests may not resolve it. Your targeted suite (adapters.test.ts) does not boot the site — verify. If the kit-copy byte test exists and covers these files, run it.
6. Never-slash behavior is byte-identical for menu policy: passing `"never"` when the file says `"never"` — same value as today's literal, no behavior change.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` — whole file; `imageDeliverySrc` near the top
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro` — the canonical route structure all five share
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-{home,rest,offer,offer-variant,404}*.astro`
- `node_modules/emdash/src/seo/index.ts` (:108-141 getSeoMeta — how noindex/robots/canonical come out today)
- `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` — the q=80 contract
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` — read the 404/noindex assertions at the end (the contract your routes must satisfy; you cannot run this suite — it boots the dev server and needs U5's static-build.json — note as unverified)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — the fixture site whose copies you mirror
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-home-route.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-rest-route.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-variant-route.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-404.astro`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/adapters.ts` and the site's matching route copies (byte-identity mirrors)
- If the byte-identity requirement forces `Test-Change` trailers for files under test/: the leaf's rule requires one trailer per test-path file your commit changes, naming the change and that the kit copy is the canonical surface (see git log for the exact format used before). Fixture/non-test files under `test/emdash-kit/site/` count — include the trailer.

Interface contract (pinned by the leaf plan, wave 2 shares it):
- `src/emdash/static-build.json` shape `{"version":1,"trailing_slash":"never"|"always","title_form":"suffixed"|"bare"}`. Read it as a static JSON import at module scope. In route frontmatter the import path is `../emdash/static-build.json` or `../../emdash/static-build.json` depending on route depth — follow how `entry-ids.json` is imported in the same file. In adapters.ts it is `./static-build.json`.
- JSON module types widen strings; cast like the worker does for the other kit JSON files (`as { trailing_slash: "never" | "always"; title_form: "suffixed" | "bare" }`).

Chunks that must land first: W1U1's writer is concurrent in wave 1 and already landed before your wave — the writer only matters for converted projects, not your kit edits.

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts`/`.spec.ts` file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch the worker, astro config, sitemap builder/route, layout, or `worker-redirects.ts` — U5 owns those. Do not create `static-build.json` in the test site — U5 owns that file.
- Do not touch anything under `dev-build-emdash/scripts/` — wave 1 owns those.
- `Astro.rewrite` returns a Promise<Response> — check exact usage in Astro docs/source already in node_modules if unsure; the routes are async frontmatter so `return Astro.rewrite("/404")` (possibly awaited) is the design's literal requirement.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Read adapters.ts and one route fully; read getSeoMeta in node_modules.
2. Implement the helper in adapters.ts (check how routes pass `defaultOgImage` — the helper must accept the same options bag).
3. Edit the five routes + 404 route.
4. Add q=80.
5. Mirror into the test site copies.
6. Run the targeted tests; iterate.

Advisory size: ~12 files (mostly small repeated edits), under 50 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts
```

Also run any kit-copy byte test you find covering these files (search `.claude/skills/dev-build-astro/test/emdash-kit/` for a copy/identity test). Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

adapters.test.ts green and the kit copies mirrored. Commit exactly one commit containing all unit work, message naming the unit, with `Test-Change:` trailers for any test-path file touched. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
