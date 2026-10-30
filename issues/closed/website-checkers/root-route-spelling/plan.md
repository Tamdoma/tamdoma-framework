# Plan: root-route-spelling

## Decisions

- D1: In `readBuildOriginRoutes` (site-capture.ts:122-149) delete `entry === ""` from the refusal so the empty string flows into the existing normalization (`entry.startsWith("/")` fails → `route = "/"`, the `route.length > 1` trailing-slash trim skips it) and first-occurrence dedupe. `typeof entry !== "string"`, the `!Array.isArray(origin.routes)` refusal, `readJson` null-record handling, and the dedupe `seen` set are untouched. (Q5 = 5a, binding.)
- D2: Rename the refusal detail string from `route entries must be non-empty strings` to `route entries must be strings` so the halt message matches the surviving refusal; the code `BUILD_ORIGIN_ROUTES_MISSING` and its two throw sites are unchanged. No doc or test quotes the old detail.
- D3: The kit-shaped case drives the real `kit/pattern-build-origin.cjs` integration in the test: `createRequire` the `.cjs`, call `astro:config:done` with a stub config, then `astro:build:done` in a `mkdtempSync` dist dir with `pages = [{pathname: ""}, {pathname: "/about"}]`, and feed that written record's directory to `readBuildOriginRoutes`. No mapping is hand-copied; the producer file is unchanged. (C-13, binding.)
- D4: All new cases extend `site-capture.test.ts` (same file as the existing `readBuildOriginRoutes` cases); no new test file, no new runner machinery.
- D5: Serial-solo run — one implementation unit owns every changed path, so A implements it directly; no workers.

## Read-first

1. `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `readBuildOriginRoutes` (lines ~113-149), `BuildRecord`, `readJson`.
2. `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — `astro:build:done` writes `routes: pages.map(p => p.pathname).sort()`; Astro spells the root `pathname` `""`, which sorts first.
3. `.claude/skills/test-verify/test/site-capture.test.ts` — existing `readBuildOriginRoutes` cases (criterion-3 base).
4. `.claude/skills/test-verify/test/file-format-capture.test.ts` — `captureFinishedSite` over the `format: "file"` fixture whose `.build-origin.json` routes are `["/thank-you"]` (flat `.html` leg of criterion 3).
5. `.claude/skills/test-verify/test/meta-content-coverage.test.ts` — `createRequire` pattern for loading a `.cjs` from a Bun test.

## Interfaces

- `readBuildOriginRoutes(distRoot: string): string[]` — unchanged signature; return set gains `""` → `"/"`.
- `integration.hooks["astro:config:done"]({ config })` / `["astro:build:done"]({ dir, pages })` — driven in-process in the test; `config` needs `site`, `base`, `build.format`, `trailingSlash`, `root` (file URL); `dir` is a file URL of the temp dist; `pages` is `{pathname: string}[]`.
- `.build-origin.json` `routes[]` — accepts `""` (root), keeps refusing non-strings and non-arrays.
- `captureFinishedSite` — unchanged; after `""` → `"/"`, `resolveStaticFile` serves the root page and `captureSlug("/")` = `home`, both existing behavior.

## Criterion checks traced through D1

| Condition | Decision that could break it | Case or trace |
| --- | --- | --- |
| C1 `""` becomes `/` (and sorts first when the producer emits it first) | D1 deleting the wrong lines, or normalization skipping `""` | New tests T1/T2 at HEAD are red as missing behavior; deliberate-violation edit E1 (`entry === ""` → `continue`) shows them red at planning — output below. |
| C2 non-string still refused; `routes` missing/non-array still refused | Widening the edit to the `typeof` guard or `Array.isArray` check | New T3; deliberate-violation edit E2 (drop `typeof` guard → `TypeError`, not `BUILD_ORIGIN_ROUTES_MISSING`) shows red — output below. |
| C3 records without `""` unchanged incl. `/404.html`, flat `.html` | Changing normalization beyond `""` | Trace: the removed disjunct is `false` for every non-`""` entry, so the removed condition cannot alter their path. Deliberate-violation edit E3 (strip `.html` suffix) shows the existing + new tests red — output below. |

## Waves

Wave 1 — unit U1 (serial-solo): all changes in one unit.

- Owns: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (D1 + D2 message), `.claude/skills/test-verify/test/site-capture.test.ts` (new cases).
- Shared test resource: none (temp dirs only; the `.cjs` module is loaded read-only per test).
- Prerequisites: none.

## Tests (written at plan.synthesis, committed before product code)

In `.claude/skills/test-verify/test/site-capture.test.ts`:

- T1 `readBuildOriginRoutes maps "" to "/" and dedupes": routes ["", "/", "about/", "/about"]` → `["/", "/about"]` (criterion 1, first half).
- T2 `readBuildOriginRoutes accepts the kit-emitted record with "" root": drive `pattern-build-origin.cjs` `astro:config:done` then `astro:build:done` in a temp dir with pages `[{pathname: ""}, {pathname: "/about"}]`, assert the written `.build-origin.json` `routes` are `["", "/about"]` and `readBuildOriginRoutes(distDir)` returns `["/", "/about"]` — `"`/`/` first (criterion 1, second half; C-13 kit-shaped case).
- T3 `readBuildOriginRoutes still refuses non-string and non-array routes": `routes: ["/", 42]` → throws `BUILD_ORIGIN_ROUTES_MISSING`; `routes` absent → throws; `routes: "nope"` → throws (criterion 2).

Run: `akrogon run-check --name 'criterion-tests' -- bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`

## Verification per done-criterion

1. `""` → `/`, kit record yields `/` first.
   - Observation: return value of `readBuildOriginRoutes` at its real boundary (in-process function); before: `SiteCaptureHalt BUILD_ORIGIN_ROUTES_MISSING` on `""`; after: `["/", "/about"]` with `/` first on the kit-emitted record. Catches the #491 halt before screenshots. Command: T1+T2 via the `bun test` run above. Size: seconds. Rerun trigger: any edit to `readBuildOriginRoutes`, `pattern-build-origin.cjs`, or `site-capture.test.ts` (all local, replayed by the same command; no model or outside stage).
2. Non-string and missing/non-array `routes` still halt.
   - Observation: thrown `SiteCaptureHalt.code === "BUILD_ORIGIN_ROUTES_MISSING"` in-process; before/after identical. Catches a widened acceptance swallowing corrupt records. Command: T3 in the same run. Size: seconds. Rerun trigger: same as criterion 1.
3. Records without `""` unchanged, including `/404.html` and flat `.html`.
   - Observation: `["about/", "/404.html", "/about", "/"]` → `["/about", "/404.html", "/"]` (existing case, unchanged), the acceptable fixture's six routes including `/404.html` (existing case), and `captureFinishedSite` over the `format: "file"` fixture returning `["/thank-you"]` (`file-format-capture.test.ts`). Catches normalization drift on shapes the producer emits today. Commands: `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts` and `akrogon run-check --name 'file-format-capture' -- bun test --isolate ./.claude/skills/test-verify/test/file-format-capture.test.ts`. Size: seconds. Rerun trigger: any edit under the same owned paths.

## Docs affected

None — no doc, skill, or contract file quotes the refusal detail or describes the `""` rejection (grep `BUILD_ORIGIN_ROUTES`/`non-empty strings`/`readBuildOriginRoutes` over `*.md` finds only unrelated manifest wording in `design-satellite-homepage`).

## Red evidence

- Missing-behavior red (HEAD, `check criterion-tests: 1`, log `implementation/check-criterion-tests-1793270152620-1375665.log`): T1 fails `SiteCaptureHalt: HALT: BUILD_ORIGIN_ROUTES_MISSING ... route entries must be non-empty strings` at site-capture.ts:138 on `routes: ["", "/", "about/", "/about"]`; T2 fails identically on the record `pattern-build-origin.cjs` wrote in a temp dist (`routes: ["", "/about"]`, read back and asserted). This is the #491 reproduction. T3 passes at HEAD (refusals intact).
- E1 (temporary `entry === ""` → `continue`, reverted): `check criterion-tests: 1`, log `implementation/check-criterion-tests-1793270160719-1383098.log` — T2 fails `["/", "/about"]` minus `"/"` → received `["/about"]`. T1 also relies on the skipped `""` deduping into existing `"/"`, so T2 is the discriminator; both run in the same file.
- E2 (temporary removal of the `typeof` guard, reverted): `check criterion-tests: 1`, log `implementation/check-criterion-tests-1793270175877-1401237.log` — T3 fails `toThrowError(/BUILD_ORIGIN_ROUTES_MISSING/)` with `entry.startsWith is not a function`, and the existing normalize/reject case fails the same way.
- E3 (temporary `.html` suffix strip, reverted): `check criterion-tests: 1`, log `implementation/check-criterion-tests-1793270185762-1410270.log` — the existing `/404.html` cases fail `/404.html` → `/404`, proving normalization drift is caught.
- Criterion-3 flat-`.html` leg green at HEAD: `check file-format-capture: 0`, log `implementation/check-file-format-capture-1793270192656-1415655.log` — `captureFinishedSite` returns `["/thank-you"]` over the `format: "file"` fixture.

## Proof commands

- Criteria 1, 2, 3 (route-reader legs): `akrogon run-check --name 'criterion-tests' -- bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`
- Criterion 3 (flat `.html` leg): `akrogon run-check --name 'file-format-capture' -- bun test --isolate ./.claude/skills/test-verify/test/file-format-capture.test.ts`
