# Plan: href-gate

Slot A synthesis, `debate: no`. Source: `brief.md`, `design.md`, live checkout at `/home/ivan/.akrogon/worktrees/framework/href-gate`.

## Acceptance criteria (from brief, verbatim scope)

1. A built site whose body or breadcrumb link points at a page the build never produced fails the check, naming the page and the href; the same site with that page built passes.
2. Relative, same-site absolute, base-path and trailing-slash links to a built page, a link to a built PDF, and a link through `_redirects` whose final target is built all pass. A `_redirects` chain whose final target is missing fails.
3. A link matched only by a `prerender = false` route pattern does not fail and is reported once per pattern with count and examples. A link into a prerendered `getStaticPaths` family resolves as a built file (a missing member fails). A link into an integration-injected server route (`/_emdash/api/media/file/...`) is reported not-proven and does not fail.
4. Zero built pages where pages were expected fails; a missing dist or input fails with a named reason; a page with zero links passes; no network request is made.
5. The nav-closure `dangling-target` fixture (built page emits `<a href="/missing">`) fails the new check naming `/missing`; a nav link through a redirect to a built page passes; a nav redirect to a missing terminal fails; nav-closure no longer emits `NAV_CLOSURE_DANGLING_TARGET` and still reports orphan-page and intent-manifest findings.
6. Both gate files run the new check everywhere nav-closure runs, each entry stating the prevented defect and accepted variations; docs naming the removed code name the new check.
7. The implementation report records the check's measured wall time on one real built site.

## Decisions

- **D1 — Script and shape.** New CJS script `.claude/skills/dev-build-astro/scripts/verify-href-gate.js`, mirroring `verify-nav-closure.js`: args `<project-path> --dist-root <abs>`, `--self-test` runs all cases, `--self-test <case>` runs one case (needed so each criterion has one direct invocation). Reuses `lib/dist-dir` (`parseDistRoot`, `assertDistRoot` — missing dist fails `DIST_ROOT_NOT_FOUND`), `walkHtmlFiles` from `_shared/libraries/meta-slice` (zero HTML fails `EMPTY_DIST`), and `node-html-parser` (already a dep) for `<a href>` extraction from every built page including noindex pages.
- **D2 — URL form.** `normalizePathname` imported from `scripts/sitemap-slice.js` — verified byte-identical to the kit finalizer's embedded copy. The kit `pattern-sitemap-finalizer.cjs` is not exported (its consumer copies are byte-checked by `sitemap-finalizer-check.js`; touching it touches every consumer and the drift gate), so the existing slice copy is imported, satisfying the one-copy rule. Built-route set = `normalizePathname(new URL(fileUrl(rel, policy)).pathname)` for each built file `rel`, where `policy` comes from `readUrlPolicy(dist)` — the same base/format/trailing-slash canonicalization `verify-sitemap.js` `expectedPages` uses. Agreement enforced by self-test case `url-form-agreement`, which extracts both `normalizePathname` function sources and asserts byte equality.
- **D3 — Resolution order per href.** Skip `#`-only and non-http(s) schemes (`mailto:`, `tel:`, `javascript:`, `data:`) → `new URL(href, canonicalPageUrl)` → skip other hosts → strip `policy.base` when the pathname starts with it (bare `/x` is still evaluated; a base-prefixed pathname is the canonical form) → normalize + lowercase → (a) built route set: pass; (b) decoded pathname exists as a real file in dist (PDFs and other assets, case-sensitive): pass; (c) `_redirects` chain: external terminal = pass, 404/410 or missing terminal = missing finding, loop = missing finding; (d) server-route pattern match = unproven report; (e) otherwise `HREF_TARGET_MISSING`.
- **D4 — Server-route patterns.** Read `output` from `astro.config.mjs` (`output: 'server'` → SSR project). A `src/pages/**` file with `[param]` segments is prerendered when its frontmatter contains `export const prerender = true` (its members resolve as built files; `getStaticPaths` families covered); otherwise it is a server pattern. Under `output: 'server'` every `src/pages` file also emits its literal/pattern route. EmDash crawl: a built page = an HTML file in `dist_root`; routable collections are `src/pages` patterns, matching the design (EmDash 404s unknown slugs → unproven, never a pass).
- **D5 — Integration-injected routes.** No hand-kept list: when `astro.config.mjs` calls `emdash(`, patterns are parsed from the integration's own copied files — `src/middleware.ts` `MEDIA_PATH_PREFIXES` (`/_emdash/api/media/file/`, `/_image`) and `src/worker.ts` `/_emdash` ownership check. `/_image` is also emitted as a server pattern whenever `output: 'server'`. If those project files are absent, no injected patterns exist (honest failure, no fallback).
- **D6 — `_redirects`.** Parse `dist/_redirects` inside the new script (the TS strict parser in `verify-redirect-continuity.ts` is not importable and over-rules for this need): trim, skip blanks and `#` comments, three fields `source target status`, exact-source match on the normalized pathname. Follow chains up to 32 hops with a visited set. Limitation stated for review: splat/placeholder sources are not matched — a link whose only evidence is a splat rule falls through to unproven/missing, never silently passes.
- **D7 — Finding names.** `HREF_TARGET_MISSING:<page-route>:<href>:<detail>` where detail ∈ `no-built-file | redirect-terminal-missing | redirect-loop`; `HREF_TARGET_UNPROVEN:<pattern>:<count>:<example-1,example-2,example-3>` once per pattern (≤3 examples); missing input via `DIST_ROOT_NOT_FOUND`/`EMPTY_DIST` from shared libs. Exit 1 iff any `HREF_TARGET_MISSING`; unproven never fails.
- **D8 — nav-closure surgery.** Delete only the `NAV_CLOSURE_DANGLING_TARGET` emission loop and its self-test case `['dangling-target', ...]`. `internalNavigationEntries`, `navByHref`, `resident` stay — orphan and intent-stale checks still need residency. Fixture `nav-closure/dangling-target/project/dist/index.html` gains `<a href="/missing">` (real source: `libraries/typed-nav-rendering.md` — the renderer emits every spec item); the spec json and build records stay, and the new check's self-test reads this fixture. Nav-closure never reads page hrefs, so the anchor cannot affect its cases.
- **D9 — Gate entries.** `href-gate` entry added in `dev-build-astro/verification-gates.json` (routes `default`, `build-verify`, `page-assembly-finalize`, script `scripts/verify-href-gate.js`, args `[${project_path}, --dist-root, ${dist_root}]`, timeout 15000) and `dev-build-emdash/verification-gates.json` (phase `development`, script `../dev-build-astro/scripts/verify-href-gate.js`). Both descriptions state the prevented defect (a link to a page the build never produced sends visitors to a 404, #201) and accepted variations (relative/absolute/base/trailing-slash links to built pages, file links, redirects resolving to built targets; `prerender = false`-only and integration routes reported not-proven). The `nav-closure` descriptions in both files drop the dead-link claim. Blueprints (`ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md`) need no change: they reference the nav-closure script path, which stays.
- **D10 — Docs.** `.claude/docs/validation.md` (row + findings paragraph), `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (gate bullet + co-equal list + nav-closure paragraph), `.claude/docs/canonical-data-sources.md` (line 33 drops the dead-link clause). `NAV_CLOSURE_DANGLING_TARGET` grep-clean outside history after the change.
- **D11 — Wall time (criterion 7).** Primary: `bunx astro build` inside `.claude/skills/dev-build-astro/test/mpa-navigation` (`bun install` there first; its `run.js` does the same), then `time node scripts/verify-href-gate.js <fixture> --dist-root <fixture>/dist`; seconds recorded in `implementation/report.md`.
- **D12 — Wiring.** `package.json`: `"test:href-gate": "node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test"`; append `test:href-gate` to `framework:verify:rest-a` beside `test:nav-closure`.
- **D13 — Held disagreement (leaf-drafts-C D1).** Input stays built pages only. A spec href rendering nowhere sends no visitor to a 404; spec-to-render drift is owned by `NAV_COVERAGE_FAILED`/`NAV_PARITY_DRIFT` per `libraries/typed-nav-rendering.md`. No spec href found that those gates miss; nothing to report to the operator.

## Answers to "Open for the plan"

- URL form → D2 (sitemap-slice copy + agreement test; kit finalizer untouched).
- `prerender = false` patterns → D4 (Astro frontmatter + `output`; EmDash identical mechanism over `src/pages`, crawl files = built files).
- Integration routes → D5 (parsed from the integration's own `src/middleware.ts`/`src/worker.ts`, not a hand-kept list).
- `_redirects` → D6 (own lenient parser; loop = `HREF_TARGET_MISSING:...:redirect-loop`).
- Non-page hrefs → D3 skip list.
- Wall-time site → D11 (mpa-navigation astro build).
- Other `NAV_CLOSURE_DANGLING_TARGET` readers → D10 list; none found beyond the two gate files and three docs.

## Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — shape to mirror, code to remove.
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` — `normalizePathname` source.
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileRoute`, `fileUrl`, `readUrlPolicy`.
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `walkHtmlFiles`, `MetaSliceDistError`.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `parseDistRoot`, `assertDistRoot`.
- `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/dangling-target/` — fixture to anchor.
- `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-emdash/verification-gates.json` — `nav-closure` entries to copy.
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` — embedded `normalizePathname` for the agreement case.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts`, `pattern-emdash-worker.ts` — the route lists the check parses in projects.
- `.claude/skills/dev-build-astro/libraries/emdash-runtime-guide.md`, `typed-nav-rendering.md` — why EmDash pattern-only is unproven; why nav spec drift is out of scope.

## Interfaces

- CLI: `node verify-href-gate.js <project-path> --dist-root <abs>` exit 0/1; `--self-test [case]`.
- Input: dist root (built or crawled HTML + assets + optional `_redirects`), project root (`astro.config.mjs`, `src/pages/**`, `src/middleware.ts`, `src/worker.ts`).
- Output: stderr `HREF_TARGET_MISSING`/`HREF_TARGET_UNPROVEN` lines; stdout `href-gate: ok` or `href-gate: <n> missing, <m> unproven patterns`.
- Fixture shape: `scripts/fixtures/href-gate/<case>/project/{.build-published.json,astro.config.mjs,src/**,dist/**}` with dist `.build-origin.json` carrying matching `build_id` (assertDistRoot requirement).

## Test cases (committed red before product code)

Skeleton `verify-href-gate.js` carries real CLI/self-test plumbing; `verifyProject` is a stub returning ok. Every case expecting a finding or a failure runs red now.

| Case | Expected | Proves |
|---|---|---|
| `missing-target` | exit 1; `HREF_TARGET_MISSING:/:/gone`, `HREF_TARGET_MISSING:/products/widget-a:/gone-sub` | C1 |
| `ok-variations` | exit 0 | C1 pass, C2 relative/absolute/trailing-slash/file/mailto/tel/js/#/external, C4 no-fetch |
| `base-pass` | exit 0 | C2 base form |
| `redirect-missing-terminal` | exit 1; `.../old:redirect-terminal-missing`, no other missing | C2 redirect pass + terminal fail |
| `redirect-loop` | exit 1; `redirect-loop` | D6 loop |
| `ssr-pattern` | exit 0; `HREF_TARGET_UNPROVEN:/locations/[slug]` | C3 pattern-only |
| `ssr-missing` | exit 1; `HREF_TARGET_MISSING:/:/gone` | C3 unmatched literal still fails under server output |
| `getstaticpaths-family` | exit 1; `HREF_TARGET_MISSING:...:/products/zz` | C3 prerendered family = built file |
| `emdash-media` | exit 0; `HREF_TARGET_UNPROVEN:/_emdash/api/media/file/`, `HREF_TARGET_UNPROVEN:/_emdash` | C3 integration routes |
| `zero-pages` | exit 1; `EMPTY_DIST` | C4 |
| `missing-input` | exit 1; `DIST_ROOT_NOT_FOUND` | C4 |
| `no-links` | exit 0 | C4 zero-link page |
| `dangling-target` | exit 1; `HREF_TARGET_MISSING:/:/missing` | C5 (reads the nav-closure fixture) |
| `url-form-agreement` | exit 0 | D2 single-copy rule |

## Waves

### Wave 1

- **U1 — the check.** Paths: `scripts/verify-href-gate.js`, `scripts/fixtures/href-gate/**`, `scripts/fixtures/nav-closure/dangling-target/project/dist/index.html`, `package.json`. Owns all fixtures; runs `bun run test:href-gate`. Must land before U2 (criterion 5's fixture anchor and the new case must exist before the old code is deleted).
- **U3 — gates and docs.** Paths: both `verification-gates.json`, `.claude/docs/validation.md`, `.claude/docs/canonical-data-sources.md`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`. Disjoint from U1; no dependency.

### Wave 2

- **U2 — nav-closure surgery.** Path: `scripts/verify-nav-closure.js` only (delete the dangling-target loop + case). Depends on U1. Runs `bun run test:nav-closure`.

Wave 1 holds two units; wave 2 holds one — not serial-solo.

## Criterion → observation map

| C | Boundary | Before → after | Failure caught | Proof command | Size | Rerun |
|---|---|---|---|---|---|---|
| 1 | `verify-href-gate.js` on `missing-target` vs `ok-variations` fixtures | stub exits 0 on missing target → real impl exits 1 naming page+href | dead body/breadcrumb link ships (#201) | `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test missing-target` (exit 1) and `--self-test ok-variations` (exit 0) | seconds | any resolution-code edit |
| 2 | same, `ok-variations`/`base-pass`/`redirect-missing-terminal`/`redirect-loop` | no redirect/base handling → all forms resolve | false failures on valid link forms; undetected broken redirect | the four `--self-test <case>` invocations above | seconds | same |
| 3 | same, `ssr-pattern`/`ssr-missing`/`getstaticpaths-family`/`emdash-media` | no pattern tier → unproven reported per pattern, no fail | blocking on routes a pattern match cannot prove; missing dynamic members passing | the four `--self-test <case>` invocations | seconds | pattern-code edit |
| 4 | `walkHtmlFiles`/`assertDistRoot` + `no-links` | stub exits 0 → `EMPTY_DIST`, `DIST_ROOT_NOT_FOUND`; `no-links` exits 0 | silent pass on empty/missing input; fetching externals | `--self-test zero-pages`, `--self-test missing-input`, `--self-test no-links` (plus `ok-variations` passing with external hrefs proves no fetch is needed) | seconds | input-validation edit |
| 5 | `dangling-target` fixture + `verify-nav-closure.js` | spec-only `/missing` invisible → emitted anchor fails new check; nav-closure emits no DANGLING code | losing the only reader of `/missing` when the old code is deleted | `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test dangling-target` (exit 1); `bun run test:nav-closure` (exit 0, orphan/stale cases still proven); `grep -c NAV_CLOSURE_DANGLING_TARGET` on script + gate files = 0 | seconds | nav-closure edit |
| 6 | the two `verification-gates.json` | no entry → `href-gate` bound everywhere nav-closure is | check installed but never run on one runtime | `bun -e` comparing `routes`/`phases` arrays and script fields of `nav-closure` vs `href-gate` entries in both files (exit 0 on equal) | seconds | gate-file edit |
| 7 | wall clock on a real astro build | unmeasured → seconds recorded in `implementation/report.md` | a check too slow to run per build | `cd .claude/skills/dev-build-astro/test/mpa-navigation && bunx astro build` then `time node <repo>/.claude/skills/dev-build-astro/scripts/verify-href-gate.js . --dist-root <repo>/.claude/skills/dev-build-astro/test/mpa-navigation/dist` | unknown (first measure) | performance-suspect edits |

Every criterion is proven by the check's own fixtures and a `checks`-style invocation; no `merge_checks` addition beyond `test:href-gate` inside the existing `framework:verify:rest-a`.

## Open limitations for review

- `_redirects` splat/placeholder sources are not matched (exact sources only) — D6.
- `/_emdash` and `/_image` patterns require the kit `src/middleware.ts`/`src/worker.ts` to be present; a non-kit EmDash setup reports them as missing rather than unproven — D5.
- No doc other than the three listed names the removed code; blueprints keep valid script paths.

## Implementation notes (2026-10-16)

Implementation-only refinements, binding where they name behavior the self-test asserts; they refine D1–D7 and change none of them.

- Unproven pattern matching is longest-prefix-first so `/_emdash/api/media/file/k` groups under the media prefix, not `/_emdash`; each `HREF_TARGET_UNPROVEN` line carries at most 3 comma-separated examples.
- `src/pages` pattern conversion: only `.astro`/`.ts` files; `[name]` and `[...name]` segments each match one-or-more-segments; `index` files map to their directory route; frontmatter is the text between the first `---` fences — `export const prerender = true` inside it marks a dynamic file prerendered.
- EmDash detection is a literal `emdash(` call in `astro.config.mjs`; `MEDIA_PATH_PREFIXES` is read as a quoted-string array from `src/middleware.ts`; `/_emdash` is emitted when `src/worker.ts` contains `"/_emdash"`. `/_image` is also emitted whenever `output` is `server`.
- `_redirects` source match is on the base-stripped, normalized, lowercased pathname, exact sources only.
- The committed `--self-test`/CLI/report plumbing in `verify-href-gate.js` stays unchanged; U1 replaces only the `verifyProject` resolution stub.

- 2026-10-16 check.repair: classify routes using output-mode prerender defaults and explicit exports, as brief criterion 3 and design Href gate 2a require static getStaticPaths members to resolve only as built files.
