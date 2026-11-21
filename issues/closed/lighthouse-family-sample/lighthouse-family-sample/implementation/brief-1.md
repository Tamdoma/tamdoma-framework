# Brief U1 — lighthouse-floor page-map selection

Worktree: /home/ivan/.akrogon/worktrees/framework/lighthouse-family-sample-u1 (detached at 62603e3071). Run `bun install --frozen-lockfile --backend=copyfile` there before tests.

## 1. Goal

`selectPages` in `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` samples from `<project>/.page-map.json` through `routeFileFor` instead of raw dist sorting (plan D1–D4); `.page-map.json` row-shape validation moves to the shared resolver as `validateEntries` (plan D2). There is no first-five fallback: a missing or invalid map fails the gate.

## 2. Acceptance criteria

- C1: home (`/`, else the first candidate) sampled first, then the first route by path of every page file resolving to ≥2 built routes, then single-pool routes by path until 5; `/` appears once even when its page file is multi-route; `evaluatePage`/`decidePageRun` unchanged.
- C2: every built route outside 404 (any depth) is a candidate; valid rows with 0 or >1 `src/pages/` sources (or no map entry) join the single-route pool, never a family, never an invalid map.
- C3: missing file → `{error:{code:'PAGE_MAP_MISSING'}}`; unparseable JSON or shape-failing rows → `{error:{code:'PAGE_MAP_SHAPE_MISMATCH', detail}}` reusing the page-map gate's exact finding text; `main` prints that one line via `fail(code, detail)` and exits 1 before any Playwright/Chrome/server work.
- D4: `main` uses `selected.pages` routes directly (`origin + route`); ok line is `lighthouse-floor: ok (<N> pages, <M> routes, <K> page files)` where N=sampled, M=candidates, K=distinct resolved page files in the sample.
- Tests: `test/lighthouse-floor.test.ts` is already committed; make every case in it pass except the `registry` test (owned by unit U2 — leave it failing).

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — whole file; `selectPages`, `routeFor`, `fail`, `main` are the edit surface.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `normalizeRoute`, `readPageMap`, `entryForRoute`, `routeFileFor`; new home of `validateEntries`.
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` — current `validateEntries` (lines ~28-52) to move verbatim into the resolver and export; keep this script's CLI behavior identical by requiring the moved function.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — the committed contract; read every case before coding.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.
- Pattern to copy: `assertDistRoot`'s `{error:{code,message}}` return and `fail(code, detail)` call in `verify-lighthouse-floor.js`.

## 4. Change list and needed interfaces

Owned paths (do not touch anything else):
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js`

Changes:
1. Move `validateEntries(map)` (unchanged logic, same `PAGE_MAP_SHAPE_MISMATCH:…` strings) into the resolver and add it to `module.exports`; `verify-page-map.js` requires it and deletes its local copy.
2. `selectPages(projectPath, distRoot)`:
   - `fs.existsSync` missing → `{error:{code:'PAGE_MAP_MISSING', detail:<abs map path>}}`; `JSON.parse` throw → `{error:{code:'PAGE_MAP_SHAPE_MISMATCH', detail:<abs path> + ': ' + err.message}}`; `validateEntries` findings → `{error:{code:'PAGE_MAP_SHAPE_MISMATCH', detail:<findings.join('; ')>}}`. (Detail text is the implementer's choice except it must carry the map path or the finding text the tests match: `/entry\[0\]\.route/` for a bad row.)
   - Candidates: dist `**/*.html` minus any basename `404.html`, each mapped through `routeFor(rel)`, sorted ascending.
   - Resolve each candidate: `entryForRoute(entries, route)` then `routeFileFor(entry)`; finding (no entry, or ≠1 `src/pages/` source) → single pool.
   - Families: page file → its candidate routes (dedupe routes by `normalizeRoute` for counting); ≥2 routes = family; representative = its first candidate; families emitted ordered by representative's index/path.
   - Sample: home (`'/'` if a candidate, else first candidate), then family representatives in order, then remaining candidates in order; dedupe; cap `PAGE_LIMIT` (5).
   - Return `{pages, candidates, pageFiles}` where `pageFiles` = distinct resolved page files across `pages`; `null` on zero candidates; `{error:{code,detail}}` on map failure.
3. `main`: keep `parseDistRoot`/`assertDistRoot` first, then `selectPages(projectPath, distRoot)`; on `{error}` call `fail(code, detail)` and return 1 before the Playwright block; on `null` keep `LIGHTHOUSE_NO_ROUTES`. `selected` holds routes already — use them for `origin + route` and drop the `routeFor(rel)` call there (keep `routeFor` for candidate enumeration + export). Ok line per D4. Update the file's header comment's selection paragraph.
4. `module.exports`: unchanged list (signature change of `selectPages` only).

Prerequisites: none. Shared test resource: the committed `lighthouse-floor.test.ts` (worker runs it, never edits it). Creation commit: `62603e3071`.

## 5. Do-not

- Do not edit `test/lighthouse-floor.test.ts` or any test: a planned test that is wrong or red is a mismatch returned to A, never a test fix.
- Do not touch `verification-gates.json`, `post-build-gate.md`, `page-map.schema.json`, hooks, or `dist-dir.js` — owned by U2 or out of scope.
- Do not change `evaluatePage`, `decidePageRun`, `resolveLighthouseCli`, `runLighthouse`, FLOOR/PAGE_LIMIT/MAX_PAGE_RUNS constants, or `routeFor`'s logic.
- Do not add route-coverage or data-route checks — the `page-map` gate owns those; shape validation only.
- Never run `git stash` (shared across worktrees); to set work aside commit as WIP and `git reset --soft 62603e3071` before the single return commit.
- Return a mismatch (conflict, evidence, smallest brief correction) instead of changing an interface or scope.

## 6. Ordered steps (about 3 files, ~15 turns)

1. Move `validateEntries` to the resolver; update `verify-page-map.js` to require it. Run `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` → `[PASS]`.
2. Rewrite `selectPages` + `main` + header comment per section 4.
3. Run `bun test --isolate --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`; expect all green except the registry test (U2). Iterate on your code only.
4. Commit the unit's changes in one commit on the detached HEAD. Red evidence already recorded at planning; no test commits from you.

## 7. Commands

- `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test`
- `bun test --isolate --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` (contains real Lighthouse launches; allowed and expected once)

## 8. Done-when, evidence and report

Suite green except `registry lists lighthouse-floor blocking on the first-paint routes and binds the page map`; page-map self-test passes; one commit on top of `62603e3071`. Report the commit ID, pasted results, and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
