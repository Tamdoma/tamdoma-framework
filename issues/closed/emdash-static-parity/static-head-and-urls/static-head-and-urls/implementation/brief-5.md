# Sub-brief 5 — W2U5 astro config, worker slash redirect, sitemap, layout JSON-LD (static-head-and-urls)

## 1. Goal

Implement plan decisions D1 (reader half), D4, D12 and the sitemap slash carry of the static-head-and-urls leaf: the kit astro config reads `static-build.json` and runs `'ignore'` on always-slash sites, the worker turns slashless GET/HEAD 200 HTML answers into a 307 to the slash form, the sitemap locs carry the slash, the layout's JSON-LD lookup ignores the trailing slash, and the kit test site gains its `static-build.json` fixture. Plan decision IDs: D1, D4, D12. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. Create `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-static-build.json` — NO: the file is converter-written per project, not a kit pattern. Instead: create the fixture `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/static-build.json` with content `{"version": 1, "trailing_slash": "never", "title_form": "suffixed"}` plus trailing newline (2-space indent). The e2e fixture site is a never-slash suffixed site, so this records its truth.
2. `pattern-emdash-astro-config.mjs`: import the build record (`import staticBuild from './src/emdash/static-build.json'` — verify the relative path from the project-root config) and set `trailingSlash` to `'ignore'` when `staticBuild.trailing_slash` is `'always'`, `'never'` otherwise. Mirror the same edit into `test/emdash-kit/site/astro.config.mjs`.
3. `pattern-emdash-worker.ts`: after the EmDash handler answer (inside `fetch`, before or inside `wrapResponse` — your choice of smallest correct diff, but the redirect response must still carry the security headers/CSP/noindex wrapping), implement the slash redirect, active only when the static-imported `static-build.json` `trailing_slash` is `"always"`:
   - condition: request method GET or HEAD; response status 200; response Content-Type HTML (`text/html`); request pathname does NOT end with `/`; pathname is not `/` itself; pathname does not start with `/_emdash` (exact or `/` prefix), `/_image` or `/_astro` (same prefix rule); pathname's last segment carries no `.` (file extension);
   - action: 307 with a RELATIVE `Location` header — `<pathname>/` plus the original query string (`?` + search without the leading `?` handling — keep exactly `url.search`), built by hand (`new Response(null, {status: 307, headers: {...}})` or header mutation), NEVER `Response.redirect` (its headers are immutable);
   - the redirect carries no page cache headers: do not add `Cache-Control`; if the EmDash response carried one it must NOT be copied onto the redirect (build the redirect fresh, then pass it through the same wrapResponse path);
   - `worker-redirects.ts` may host the pure decision function if that is the smaller diff (the worker already imports from it); unit-testable pure logic is preferred by the repo style.
4. `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — all green (14 tests): the three new tests cover the redirect shape (`/about?utm=x` → 307, Location `/about/?utm=x`, no max-age cache-control, CSP present), the exclusions (HEAD same; POST 200; `/_emdash/api/ping`, `/_image`, `/` `_astro/chunk.js` answer 200 even though the stub answers them HTML; `/style.css` 200; `/missing` 404 passthrough; non-html passthrough) and the never-slash negative. The pre-existing 11 tests must stay green — the base boot uses the shared site fixture, whose static-build.json you create in step 1.
5. Sitemap slash carry: `kit/emdash/sitemap-builder.ts` and/or `pattern-emdash-sitemap-route.ts` — when `trailing_slash` is `"always"`, every emitted URL path other than `/` gains the trailing slash (collection-resolved paths, static routes). Smallest correct home: normalize in `buildSitemapUrls` with the policy passed in, or in the route before renderUrlset — pick one, no double-slashing. Static routes with a file extension (none expected) are not the concern of this change. Mirror into the site copies.
6. Layout JSON-LD: `pattern-emdash-layout.astro` — the `JSON_LD_BY_ROUTE` lookup normalizes `Astro.url.pathname` by stripping one trailing slash (except root `/`) before lookup, so slashed and unslashed pathnames hit the same keys. Mirror into the site copy (`site/src/layouts/BaseLayout.astro` — verify byte-identity expectations by reading whatever test pins them).
7. All mirrored site copies stay byte-identical to their kit patterns where a test pins that (inspect `fixture.test.ts`/`baseline.test.ts` for the rule). Files under `test/emdash-kit/site/` are test paths — your commit needs one `Test-Change:` trailer per such file, naming what changed and that the kit pattern is the canonical surface (format in recent git log).
8. Never-slash byte-identity: with `trailing_slash: "never"` (the fixture default) no behavior changes — redirect never fires, sitemap unchanged, config `'never'` exactly as today.

You write and edit no test logic. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` — whole file: `wrapResponse`, `fetch`
- `.claude/skills/dev-build-astro/kit/emdash/worker-redirects.ts` — the pure-logic home pattern
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — the contract: bootWorker/bundleWorker harness, the ADAPTER_STUB routes, the three new tests at the end (search `bootWithStaticBuild`)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (trailingSlash key at the bottom)
- `.claude/skills/dev-build-astro/kit/emdash/sitemap-builder.ts` + `pattern-emdash-sitemap-route.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — the JSON_LD_BY_ROUTE lookup
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — fixture site layout; `src/worker.ts`, `astro.config.mjs`, `src/emdash/`, `src/layouts/`, `src/pages/sitemap.xml.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts`
- `.claude/skills/dev-build-astro/kit/emdash/worker-redirects.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`
- `.claude/skills/dev-build-astro/kit/emdash/sitemap-builder.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/static-build.json` (new fixture file)
- the site's mirrored copies: `src/worker.ts`, `src/emdash/worker-redirects.ts`, `astro.config.mjs`, `src/emdash/sitemap-builder.ts`, `src/pages/sitemap.xml.ts`, `src/layouts/BaseLayout.astro`

Interface contract (shared with W2U4, pinned): `static-build.json` shape `{"version":1,"trailing_slash":"never"|"always","title_form":"suffixed"|"bare"}`, static JSON import at module scope, cast like the other kit JSON imports. The worker import path is `./emdash/static-build.json` (beside worker-redirects.json).

Chunks that must land first: none within wave 2 (your static-build.json fixture makes the site bootable for everyone).

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts`/`.spec.ts` file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch adapters.ts or any route `.astro` besides the layout — U4 owns those. Do not touch the `sitemap-[collection].xml.ts` 404-shape or `verify-sitemap.js` — other units.
- Do not change `max-age` behavior on cached pages or the redirect table semantics — out of scope.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Create the site's static-build.json fixture.
2. Implement the worker redirect (+ worker-redirects pure logic if chosen). Run the worker-response suite; iterate to green.
3. Astro config trailingSlash + site mirror.
4. Sitemap slash carry + site mirror.
5. Layout JSON-LD normalization + site mirror.
6. Run any other emdash-kit suites that exercise your files: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts` and the fixture/baseline tests — keep green (adjust no test; a red is a mismatch).

Advisory size: ~12 files, under 60 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts
bun test ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/fixture.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

The targeted suites green. Commit exactly one commit containing all unit work, message naming the unit, with `Test-Change:` trailers for every file under `test/` touched. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
