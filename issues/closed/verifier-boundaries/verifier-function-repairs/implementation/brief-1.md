# Brief U1: shared file-to-route projection + build-origin record fields

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u1`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decisions D1, D2, D3. This is plan wave 1, unit U1.

## 1. Goal

Create the single shared file-to-route projection module that the sitemap verifier (unit U2, later wave) and meta-slice consume, extend `.build-origin.json` with `format` and `trailing_slash`, and re-point every duplicate `routeFromFile` copy except the explicitly excluded one.

## 2. Acceptance criteria

1. `.claude/skills/_shared/libraries/file-route/index.js` exists as a CommonJS module exporting `fileRoute`, `fileUrl`, `readUrlPolicy`, `formatPolicy` — one module, no other file-route projection survives anywhere it is in scope.
2. `fileRoute('index.html')` → `/`; `fileRoute('x/index.html')` → `/x`; `fileRoute('x.html')` → `/x`; trailing slash stripped except `/`; query/hash stripped. Backslashes tolerated on input.
3. `fileUrl(rel, policy)` produces the canonical absolute URL. File-shape rules first: `index.html`→base-root, `x/index.html`→`/x/` (shape route `/x/` before slash policy), `x.html`→`/x`. Then `trailing_slash` applies: `'never'` → `/x/` collapses to `/x` (`/` never collapses); `'always'` and `'ignore'` keep shape (`ignore` defers to emitted shape, matching Astro `shouldAppendForwardSlash(ignore, format)`). `policy.format` (`file|directory|preserve`) is required and validated; when `format==='file'` AND `trailing_slash==='never'` AND the file is `x/index.html`, the page-shape is unprojectable from shape (Astro emits `x/index.html` for `/x/index` in that mode) → map to `/x/index`. Base joins under `site` via `new URL`, exactly as `verify-sitemap.js::expectedPageUrl` does today (leading-slash base normalization included).
4. `readUrlPolicy(distRoot)` reads `distRoot/.build-origin.json`, returns `{ policy: {site, base, trailing_slash, format} }` or `{ error: { code, detail } }` with `code` in `'SITEMAP_ORIGIN_MISSING'` | `'SITEMAP_ORIGIN_MALFORMED'`. Missing/unparseable file → MISSING/MALFORMED; `site` must parse as http(s) URL, `base` non-empty string, `format` in `file|directory|preserve`, `trailing_slash` in `always|never|ignore`. A non-string or out-of-vocabulary `format`/`trailing_slash` is MALFORMED, not defaulted.
5. `pattern-build-origin.cjs` records `format` (`String(config.build.format ?? '')`) and `trailing_slash` (`String(config.trailingSlash ?? '')`) from `astro:config:done`. Byte-identical copies at `.claude/skills/dev-build-astro/test/emdash-kit/site/build-origin.cjs` and `.claude/skills/dev-build-astro/test/mpa-navigation/build-origin.cjs` get the same change.
6. `meta-slice/index.js::routeFromFile` delegates to `fileRoute` (its own copy removed). `image-slot-coverage/scripts/lib/html-files.ts::routeFromFile` delegates to `fileRoute` via a sibling `index.d.ts` type surface — write `file-route/index.d.ts` declaring the two functions so `skills:typecheck` stays green.
7. Every committed `.build-origin.json` and `.build-published.json` fixture file under `.claude/skills/` that parses as a build record gains `"format": "file", "trailing_slash": "never"`, EXCEPT files that are intentionally malformed (e.g. `sitemap/origin-malformed`, `origin-bad-site`) — those stay untouched. Writers: `image-slot-coverage/scripts/verify-fixtures.ts` `buildRecord` object and `render-paragraph-coverage/scripts/verify-fixtures.ts` `buildRecord` object gain the two fields. A new fixture `sitemap/origin-missing-format` (copy of `origin-missing` shape but record present and lacking `format`) is added only if it helps U2 later — do NOT create it; that belongs to U2.
8. A `bun:test` file `.claude/skills/_shared/libraries/file-route/index.test.js` covers: root file, directory-format `x/index.html`, standalone `x.html`, base-path joining, `trailing_slash` never/always/ignore on `x/index.html` vs `x.html`, `format:'file'` + `never` `x/index.html` → `/x/index`, query/hash strip, missing origin file, malformed record (bad json, bad site, missing/invalid format, missing/invalid trailing_slash). Run it green.
9. New `package.json` script `test:file-route` wired: `"test:file-route": "bun test ./.claude/skills/_shared/libraries/file-route/"` and the same name appended into `framework:verify:core`'s run list near `test:sitemap-shape`.
10. `meta-slice/meta-slice.md` one line updated to name the shared `file-route` module as the route-key authority.

## 3. Read-first

- Plan `plan.md` D1–D3 in the leaf folder.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` lines 70-140 (`readBuildOrigin`, `expectedPageUrl`) — copy the base/`new URL` behavior verbatim.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs`, `kit/pattern-page-url.ts`, `kit/pattern-sitemap-finalizer.cjs` (`routeForHtml`, must stay byte-stable — do NOT edit it).
- `.claude/skills/_shared/libraries/meta-slice/index.js:43-47`, `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/html-files.ts:25-32`.
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owns (edit/create only these):
- `.claude/skills/_shared/libraries/file-route/index.js`, `index.d.ts`, `index.test.js` (new)
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/build-origin.cjs`
- `.claude/skills/dev-build-astro/test/mpa-navigation/build-origin.cjs`
- `.claude/skills/_shared/libraries/meta-slice/index.js` (routeFromFile delegation only)
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` (one line)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/html-files.ts` (routeFromFile delegation only)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` (buildRecord fields)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (buildRecord fields)
- Every `**/.build-origin.json` and `**/.build-published.json` under `.claude/skills/` that parses as `{site, base, built_root, build_id, built_at, routes}` (bulk mechanical edit; intentionally malformed files excluded — check `sitemap/origin-malformed`, `sitemap/origin-bad-site` before touching)
- `package.json` (one script + one name in `framework:verify:core`)

Interfaces other units consume:
```js
// .claude/skills/_shared/libraries/file-route/index.js (CommonJS)
module.exports = { fileRoute, fileUrl, readUrlPolicy, formatPolicy }
// fileRoute(distRelativePath: string): string            // '/x'
// fileUrl(distRelativePath, policy): string              // 'https://example.com/x/'
// readUrlPolicy(distRoot): { policy } | { error: {code, detail} }
// formatPolicy(): { formats: [...], slashes: [...] }     // exported vocab for callers' validation
```

`readUrlPolicy` detail strings name the bad field (e.g. `invalid format "x"`, `missing trailing_slash`) so `verify-sitemap.js` prints `SITEMAP_ORIGIN_MALFORMED:<detail>`.

TS import shape for `html-files.ts`:
```ts
import { fileRoute } from '../../../file-route/index.js';
// or relative equivalent; index.d.ts must declare fileRoute/fileUrl/readUrlPolicy
```

## 5. Do-not, reasons, exceptions

- Do NOT edit `kit/pattern-sitemap-finalizer.cjs` or its `.test` copies — byte-pinned by Check 26; its `routeForHtml` is inside the shipped file and out of scope (the shared rule applies to verifier/meta reads, not the emitter's internal copy). No exception.
- Do NOT touch `render-paragraph-coverage/scripts/lib/html-files.ts` routeFromFile — plan D3 excludes it explicitly (owned by a different leaf). Only its `verify-fixtures.ts` buildRecord object is in scope.
- Do NOT add `format`/`trailing_slash` defaults or fallbacks — the design requires named errors for wrong records.
- Do NOT change `meta-slice` to require `.build-origin.json` — route keys derive from file shape only.
- Do NOT refactor `expectedPageUrl` inside `verify-sitemap.js` — that file is U2's owned path; leave it.
- Conflicting requirement or wrong interface → return a mismatch with evidence; exception is a revised brief from A.

Reasons restated: the finalizer is a consumer-shipped byte-pinned file; render-paragraph's twin copy is a different leaf's surface; the record must fail closed on missing fields.

## 6. Ordered steps (≈12 files of real code + bulk fixture JSONs; ~25 turns)

1. Read `verify-sitemap.js:70-140`, `pattern-build-origin.cjs`, both test build-origin copies, `meta-slice/index.js`, `image-slot-coverage/.../html-files.ts`.
2. Write `file-route/index.js` + `index.d.ts` + `index.test.js`; run `bun test` red→green until every rule in criterion 2-4 passes.
3. Edit `pattern-build-origin.cjs` + two byte-copies (same lines in each).
4. Edit `meta-slice/index.js` routeFromFile → `fileRoute`; edit `html-files.ts` routeFromFile → `fileRoute`; check sibling `.d.ts` resolves (`bun run skills:typecheck` may already skip these files — verify with a manual `bunx tsc --noEmit` on the file only if cheap; otherwise run the module under `bun` to prove runtime wiring).
5. Bulk-edit fixture `.build-origin.json`/`.build-published.json` files (script it with `find`+`node -e` or `jq`-style edit; verify malformed files untouched).
6. Edit `verify-fixtures.ts` buildRecord objects (both files).
7. `package.json`: add `test:file-route` and wire into `framework:verify:core`.
8. `meta-slice.md` one-line doc update.
9. Run `bun run test:file-route`, `bun run test:sb-h1-meta`, `bun run test:sb-archetype-intent`, `bun run test:sb-nav-closure` (nav-closure script name may differ — check package.json for `test:nav-closure`/`test:sb-nav-closure`), `bun run validators:verify-image-slot-coverage-fixtures`, `bun run validators:verify-render-coverage-fixtures`. All green before commit.
10. Commit. These commits change existing fixture/test-path files matched by `src/test-files.ts` (paths under `fixtures/`, `test/`), so end the commit message with one `Test-Change:` trailer per changed existing test/fixture-typed file — for the 200+ mechanical `.build-origin.json` edits, trailers may name the directories (one trailer per directory touched, e.g. `Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/**/.build-origin.json plan D2 origin-record schema extension; no expectation changed`), or list the few individually edited test files (verify-fixtures.ts × 2, html-files.ts, meta-slice/index.js is not a test file). Report the commit id.

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
bun run test:file-route
bun run test:sb-h1-meta
bun run test:sb-archetype-intent
bun run validators:verify-image-slot-coverage-fixtures
bun run validators:verify-render-coverage-fixtures
```

## 8. Done-when, evidence and report

All commands exit 0; `bun run test:file-route` green; h1-meta and image/render coverage self-tests still green after the delegation switch; commit id reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
