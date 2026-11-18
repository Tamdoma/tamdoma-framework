# Sub-brief 2 (U2): link-resolution lib + nav-closure reachability rewrite

## 1. Goal

Implement plan decisions D1, D2, D3 for leaf `built-link-orphans`: extract the
anchor/link machinery from `verify-href-gate.js` into a new import-safe lib
shared with `verify-nav-closure.js`, and rewrite nav-closure to judge
indexable-page reachability from `/` over built `<a href>` edges instead of
navigation-spec residency. Worktree: `/home/ivan/.akrogon/worktrees/framework/built-link-orphans-u2`.

## 2. Acceptance criteria

1. `bun run test:href-gate` exits 0 — `verify-href-gate.js` keeps every
   verdict, finding line and self-test identical after the move.
2. `bun run test:nav-closure` exits 0 — the rewritten self-test cases (already
   committed) pass: `spec-absent` fails `NAV_CLOSURE_ORPHAN_PAGE:/unlinked`,
   `spec-absent-linked` and `base-relative` pass, `self-link` and
   `mutual-island` orphan, `stale-exclusion` reports
   `NAV_CLOSURE_INTENT_STALE:/old:reachable`, spec-invalid cases unchanged.
3. `bun test ./.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts`
   exits 0 — the real CLI passes the `base-relative` fixture.
4. `bun run test:canonical-data-sources` exits 0 — `lib/navigation/index.js`
   still serves `verify-canonical-data-source-fixtures.js`.
5. `lib/link-resolution.js` is import-safe: `require()`-ing it runs no CLI
   and exits nothing. `verify-nav-closure.js` never imports
   `verify-href-gate.js`.
6. Requiring `verify-nav-closure.js` still runs its CLI tail (existing
   behavior: parseArgs + self-test/exit at module bottom) — module.exports
   keeps `{ verifyProject }` with the same signature
   `(projectPath, compositionMapsPath, intentRelativePath, distPath)`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — source of the moved code
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — script to rewrite
- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` — keep `loadNavigationSpec`, `normalizeRouteHref`, `projectRelatedPageRoutes`; `collectNavigationClosureHrefs`, `classifyNavigationHref` become dead — remove them
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` — `expectedRoutes`, `normalizePathname`
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `extractMetaSlice`, `walkHtmlFiles`, `MetaSliceDistError`
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileUrl`, `readUrlPolicy`
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Existing pattern to copy: `lib/dist-dir.js` and `lib/navigation/index.js` —
small CommonJS lib modules with `module.exports`.

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/scripts/lib/link-resolution.js`:
  move verbatim out of verify-href-gate.js — constants `REDIRECT_HOP_LIMIT`,
  `EXAMPLE_LIMIT`, `HREF_SCHEME`, `HTTP_SCHEME`; functions `basePathname`,
  `builtPageSet`, `builtFileSet`, `foldCandidates`, `foldedMatch`,
  `readRedirectRules`, `fileServed`, `terminalAccepted`, `walkChain`,
  `redirectOutcome`, `resolveHref`, `routePattern`, `prefixPattern`,
  `matchPattern`, `pageAnchors`, `hrefTarget`. Its requires: `fs`, `path`,
  `node-html-parser`, `meta-slice` (`walkHtmlFiles`, `MetaSliceDistError`),
  `file-route` (`fileUrl`, `readUrlPolicy`), `../sitemap-slice`
  (`normalizePathname`) — adjust relative paths for the `lib/` depth
  (`../../../_shared/...` — check how other lib files require `_shared`).
  `module.exports` the full list.
- `verify-href-gate.js`: delete the moved functions, `require` them from
  `./lib/link-resolution`; keep `readServerPatterns`, `routeFromPageFile`,
  `frontmatterPrerendered`, `walkPageFiles`, `readMediaPathPrefixes`,
  `workerOwnsEmdash` local (page-source scanning is href-gate-only); keep
  `verifyProject`, `captureRun`, `expectCase`, `functionSource`,
  `runAgreementCase`, `SELF_TEST_CASES`, `selfTest`, CLI tail, exports
  identical.
- `verify-nav-closure.js` rewrite of `verifyProject` internals:
  - Keep `parseArgs`, `readIntentManifest`, `lowerRouteSet`,
    `normalizedIntentEntries`, `reportFindings`, `captureRun`,
    `expectStatus`, `selfTest`, the CLI tail and `module.exports`.
  - Drop `internalNavigationEntries`, `firstEntriesByNormalizedHref` and the
    `collectNavigationClosureHrefs`/`classifyNavigationHref` imports.
  - New flow inside `verifyProject`:
    a. spec: if `<compositionMapsPath>/_navigation-spec.json` exists,
       `loadNavigationSpec` must succeed — `NAV_CLOSURE_SPEC_INVALID` and
       report, exactly as today. No spec → no early return.
    b. intent manifest via `readIntentManifest` (unchanged, malformed →
       report).
    c. `records = extractMetaSlice(distPath)` (unchanged error handling).
    d. `htmlFiles = walkHtmlFiles(distPath)` (same dist).
    e. `policy = readUrlPolicy(distPath)`; on `.error` push
       `<code>:<detail>` to findings and report (new hard-stop; mirrors
       href-gate).
    f. Graph: `pageRecords` per html file → `{ rel, route: fileRoute-like
       via expectedRoutes normalization, pathname:
       new URL(fileUrl(rel, policy)).pathname }`. Nodes keyed by pathname.
       `builtPages`/`builtFiles`/`redirects` via the lib; context
       `{ base: basePathname(policy), builtPages, builtFiles, redirects:
       rules, patterns: [] }`.
    g. Edges: for each page, `pageAnchors(htmlFile)` → `hrefTarget(href,
       fileUrl(rel, policy), policy.site)` → on `status: 'target'`,
       `walkChain(target.pathname, context)` → edge when
       `kind === 'terminal' && accepted && builtPages.has(terminal.pathname)
       && terminal.pathname !== pagePathname` (self-links and non-page
       landings make no edge).
    h. Reachable set: BFS from the root entry `new URL(fileUrl('index.html',
       policy)).pathname` (when built) — computed WITHOUT intent seeds.
    i. Orphans: for each indexable route (expected set, existing
       `expectedRoutes`/`lowerRouteSet` shape, 404 already excluded) find
       its node by `pathname` of the route; if none reachable →
       `NAV_CLOSURE_ORPHAN_PAGE:<route>` where `<route>` is the existing
       normalized route string. Build a pathname→route map from
       pageRecords; expected routes are `normalizePathname(fileRoute(rel))`
       — walk the same records so keys cannot diverge.
    j. Intent: resolve `entry.route` to a pathname through the same mapping
       (`normalizeRouteHref` + base join — compare against node
       `normalizePathname(pathname)` lowercased, the way `lowerRouteSet`
       already normalizes; base `/docs` intent `/grid` matches node
       `/docs/grid`). Landing not built → `:not-built`; built but noindex →
       `:noindex`; reachable → `:reachable`; else seed the landing node for
       the orphan walk. IMPORTANT: orphan judgment uses
       reachable-from-`/` ∪ intent-seeded nodes; stale is judged on the
       `/`-only set (CC1).
  - `noindex` handling unchanged (exempt from orphan findings, still nodes
    for `:noindex` intent checks; noindex pages DO contribute edges).
  - The `spec-absent` console.log early-return branch and its
    `internalNavigationEntries` path are deleted.
- `lib/navigation/index.js`: remove `collectNavigationClosureHrefs` and
  `classifyNavigationHref` (dead after this change; `verify-canonical-data-source-fixtures.js`
  uses only `normalizeRouteHref` + `projectRelatedPageRoutes`).

Interfaces consumed by the gate dispatch are unchanged: gate id
`nav-closure`, argv `--composition-maps-path`,
`--navigation-closure-intent-path`, `--dist-root`.

- Chunks that must land first: none (wave 1, parallel with U1).
- Owned paths: the three files above + nothing else.
- Shared test resource: none.
- Creation commit: 1f9002f596602d03cb7943024e46539966243d2b

## 5. Do-not, reasons and exceptions

- Do not edit `verify-href-gate.js`'s self-test cases, fixtures under
  `scripts/fixtures/`, `test/nav-closure-cli.test.ts`, or any committed
  fixture — tests are committed and owned by A; a red planned test after
  correct code is a mismatch, return it.
- Do not change `href-gate` verdicts, finding strings, or `resolveHref`/
  `walkChain` semantics — the move is verbatim.
- Do not edit `verification-gates.json`, `package.json`, or docs — A's U4.
- Do not import `verify-href-gate.js` anywhere — importing runs its CLI.
- Do not run `git stash` — shared across worktrees; commit WIP and
  `git reset --soft <creation commit>` for one returned commit.
- Return a mismatch with evidence instead of changing scope/interface; the
  exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Create `lib/link-resolution.js` with the moved code.
3. Update `verify-href-gate.js` to require it; run
   `bun run test:href-gate` — expect 0.
4. Rewrite `verify-nav-closure.js`; update `lib/navigation/index.js` exports.
5. Run `bun run test:nav-closure` — expect 0; run the CLI test — expect 0;
   run `bun run test:canonical-data-sources` — expect 0.
6. Commit your chunk on the current branch.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `bun run test:href-gate`
- `bun run test:nav-closure`
- `bun test ./.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts`
- `bun run test:canonical-data-sources`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the
`check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All four commands exit 0 and `git status` is clean except your one commit.
Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
