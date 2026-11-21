# Plan: lighthouse-family-sample

Scope: `verify-lighthouse-floor.js` `selectPages` samples from `<project>/.page-map.json` via `routeFileFor`; registry entry gains the artifact + 600000 ms timeout; docs state the rule. No first-five fallback anywhere; a missing or invalid map fails the gate on one line naming `page-map`.

## Decisions

- **D1 — Selection input and fail-closed order.** `main` keeps `parseDistRoot`/`assertDistRoot` first (dist records still gate), then `selectPages(projectPath, distRoot)` reads `.page-map.json`: absent → `PAGE_MAP_MISSING:<abs-path>`; `JSON.parse` throws → `PAGE_MAP_SHAPE_MISMATCH:<abs-path>:<err.message>`; wrong entry shape → each finding verbatim. All three print exactly one line to stderr through `fail()` and exit 1, before any Playwright/Chrome/server work. Codes reuse the `page-map` gate's vocabulary so the line names that gate; no new error family.
- **D2 — Shape validation is `validateEntries` moved into `scripts/lib/architecture/composition-page-map-resolver.js`** and exported; `verify-page-map.js` calls the shared copy (deleting its local function) and `verify-lighthouse-floor.js` requires the same. One definition of "valid row" — the design's "rows failing main's page-map validation" must not fork. `verify-page-map.js` CLI and `--self-test` behavior are unchanged.
- **D3 — `selectPages` algorithm** (signature `selectPages(projectPath, distRoot)`):
  1. Enumerate dist `**/*.html`, map each to its route via `routeFor`, drop any whose POSIX basename is `404.html`, sort routes. This is the ordered candidate set — a built route with no page-map entry is still a candidate (finding → single-route pool).
  2. Per candidate route: `entryForRoute(entries, route)` → `routeFileFor(entry)` → resolved `src/pages/` file or finding (absent entry, 0 `src/pages/` sources, or >1 source all yield finding).
  3. Families = resolved page files counting ≥2 candidate routes, keyed by normalized route for dedupe. Each family's representative is its first route by candidate (route-path) order; families are emitted ordered by that representative path.
  4. Sample = home (`'/'` if present, else first candidate — current no-index behavior preserved), then family representatives in order, then single-pool routes (all remaining candidates) in candidate order, deduped, capped at `PAGE_LIMIT = 5`.
  - Return shape: `{ pages: string[], candidates: string[], pageFiles: number }` — sampled routes, the full ordered candidate set, and distinct resolved page files across the sample. `null` when zero candidates (main prints `LIGHTHOUSE_NO_ROUTES`); `{ error: { code, detail } }` on missing/invalid map.
- **D4 — `main` consumes routes directly.** `selected` entries are already routes, so `origin + rel` replaces `routeFor(rel)` at the launch site; `routeFor` stays exported and feeds step 1. Ok line: `lighthouse-floor: ok (<pages> pages, <candidates> routes, <pageFiles> page files)`.
- **D5 — Registry entry.** `artifacts: ["${project_path}/.page-map.json"]` (map-only change invalidates the receipt under the runner's bound-artifact rule, `gate-input-scope.test.ts` c2, unchanged); `timeout_ms: 600000` with the Bash 10-minute maximum named in the description; description rewritten to state the selection rule (home, first route of every multi-route page file, single-route pool to five, ambiguous sources pooled, page-map fail-closed).
- **D6 — Test harness.** `makeProject` gains an optional `mapEntries` param (default: one entry per page with `sources: ['src/pages/<basename>.astro']`, `unit_id/template` null) plus a `writePageMap` helper; existing real-Lighthouse cases stay two launches.
- **D7 — Standalone spawn for CLI boundary.** The three map-failure criteria spawn the gate directly (no Lighthouse launch; fails before it). The launched script is itself the product behavior, so the invocation is the proof.

## Read-first

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — `selectPages`, `routeFor`, `evaluatePage`, `main`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `readPageMap`, `entryForRoute`, `routeFileFor`, `normalizeRoute`.
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` — `validateEntries`, `PAGE_MAP_*` codes.
- `.claude/skills/dev-build-astro/verification-gates.json` — `lighthouse-floor` entry (currently `artifacts: []`, `timeout_ms: 300000`).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — lighthouse-floor bullets (lines ~113, ~242).
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — harness + existing proofs.
- `.claude/hooks/tests/gate-input-scope.test.ts` — bound-artifact rule (criterion 2), unchanged.
- `.claude/skills/dev-build-astro/kit/page-map.schema.json` — row shape.
- `learnings/LESSONS.md` — no lesson matches this mechanism.

## Interfaces

- `validateEntries(map) → string[]` — moved to `composition-page-map-resolver.js`, same `PAGE_MAP_SHAPE_MISMATCH:…` output.
- `selectPages(projectPath, distRoot) → {pages, candidates, pageFiles} | {error:{code,detail}} | null` (D3).
- `routeFileFor(entry) → {file} | {finding}` — consumed as-is; finding means single-route pool, never invalid map.
- `.page-map.json` row: `{route, unit_id, data_file, template, sources}` (schema).

## File/criterion checklist — waves

**Wave 1 (parallel, disjoint paths):**

- **U1 — gate + selection + tests.** Owns: `scripts/verify-lighthouse-floor.js`, `scripts/verify-page-map.js`, `scripts/lib/architecture/composition-page-map-resolver.js`, `test/lighthouse-floor.test.ts`. Criteria C1, C2, C3 (+C5 harness).
- **U2 — registry + doc.** Owns: `verification-gates.json` (lighthouse-floor entry), `subroutines/phases/post-build-gate.md` (sample line at ~113 and checklist line ~242). Criterion C4 (entry shape; its test lands in U1's file but only needs the JSON edit, no ordering).

No doc beyond `post-build-gate.md` states the rule (`SKILL.md`, `kit/README.md`, `docs/browser-default.md` name the gate but not sampling) — one-line statement: no other agent or human doc is affected.

## Done-criteria → observations

| # | Observation proving the criterion | Command / test | Size | Rerun trigger |
|---|-----------------------------------|----------------|------|---------------|
| C1 | `selectPages` on a map whose `src/pages/{product,category,brand,blog}.astro` rows each render several routes sorted after single pages returns `/` + one route per family (first-by-path), capped at 5; `evaluatePage` emits `LIGHTHOUSE_FLOOR:/products/a/:score=…` on the committed below-floor fixture | `bun run test:lighthouse-floor` — 'selection' test + existing 'floor verdict' test (committed LHRs) | seconds | any change to selection, `routeFileFor`, or fixtures |
| C2 | Candidates = every built route minus 404 at any depth, in route order; rows with empty `sources`, layout-only `sources`, and two `src/pages/` sources appear in `pages` only via the single pool (a multi-source family-member row does not add its page file's other routes); a built route with no map entry stays a candidate | same suite — 'selection' test cases | seconds | same |
| C3 | Spawned gate exits 1 with exactly one stderr line: `PAGE_MAP_MISSING:` (no file), `PAGE_MAP_SHAPE_MISMATCH:` (unparseable; bad row shape); ambiguous-sources row still pools (C2 test) | same suite — 'map failure' test via `runGate` | seconds | map-read order, codes, or validation change |
| C4 | Registry entry `artifacts` = `['${project_path}/.page-map.json']`, `timeout_ms` = 600000, description names the Bash maximum | same suite — extended 'registry' test | seconds | entry edit |
| C5 | Two real-Lighthouse cases pass on fixture projects carrying a valid `.page-map.json` | same suite — 'real run' + 'real runner failure' + 'launches exactly two' | minutes (~1-2) | selection or harness change |

## Condition checks traced from D1–D5

- D1 map-before-Lighthouse ordering → C3 spawn asserts the only output is the `PAGE_MAP_*` line (no `lighthouse-floor:` run lines precede it; a violation would print them).
- D2 single validation source → C3's wrong-shape case exercises the shared function through the lighthouse path; `verify-page-map.js`'s own `--self-test` (unchanged expectations) plus `test:lighthouse-floor` keep both callers honest.
- D3 dedupe/home-once → C1 selection assertion: `/` appears exactly once even though its row belongs to a family (fixture sets `index.html`'s sources into a multi-route page file or counts it in the pool — asserted by exact array equality).
- D3 candidate completeness ("no built route outside 404 dropped") → C2 asserts `candidates` equals the full non-404 route list including the no-entry route.
- D4 ok-line counts → asserted in the 'real run' output regex `(1 pages, 1 routes, 1 page files)` on the single-page project.
- D5 artifact binding → C4 asserts literal `${project_path}/.page-map.json` (the runner's bound-artifact rule is upstream and unchanged).

Each such case fails on the violation at the same boundary that owns the state (`selectPages` result, spawned stderr, registry JSON). Red evidence: on the current head every new assertion fails — `selectPages(projectPath, distRoot)` returns dist paths not routes and never reads the map; no `PAGE_MAP_*` line exists; `artifacts` is `[]`. Recorded below.

## Red evidence (pre-implementation)

Observed `check lighthouse-floor-plan-red: 1` (full suite, `bun run test:lighthouse-floor`): 6 fail / 6 pass — registry, both selection tests, map-failure, real-run ok-line regex, and the two-launch budget all red for missing behavior; floor-verdict, run-policy, fixture, and runner-failure stay green. One real Lighthouse launch ran inside the nomap spawn case on the old head (old code has no map check); the implemented map check exits before any launch, so the green suite keeps the two-launch budget.
Observed `check lighthouse-floor-plan-red2: 1` (map-failure tests alone, `-t "map failure"`): both fail — unit case gets `dist/index.html` array not `{error}`, spawn case exits 0 with no PAGE_MAP line.

## Verification

- Planned red run: `akrogon run-check --name lighthouse-floor-plan-red -- bun run test:lighthouse-floor` — expected red on new cases, recorded beside criteria above.
- Post-implement: `bun run test:lighthouse-floor` (suite incl. real launches) via `akrogon run-check`; `verify-page-map.js --self-test` unchanged path covered by `checks.cheap` / suite run at implement end.
- No model or outside stage; no paid launch; no env (`env: []`, `akrogon status` shows no `Missing:` lines).

## Notes for review

- Design wins over brief where they touch: the taken `lighthouse-sample.md` pick (4a) is the brief's wording; the two final-check corrections (ambiguous sources → pool; artifact binding) are folded into C2/C4 as locked.
- `readPageMap`'s `{missing}` collapse of absent-vs-unparseable is not used; D1 distinguishes per criterion 3.

## Implementation notes

- 2026-11-20 — Select home and one representative of every multi-route page file before using single-route pages to fill to five, as required by the brief's observable outcome (line 7) and its 11-page Buffalo example (line 11).
