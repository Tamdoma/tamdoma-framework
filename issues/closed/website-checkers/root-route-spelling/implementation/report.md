# Report: root-route-spelling

Serial-solo implement (one unit, per plan D5). Base `fcea18c2521792f916fe9596ee98c6331b13d7a1`, head `1cd4de7d8`.

## Changed files

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `readBuildOriginRoutes`: deleted `|| entry === ""` so `""` flows into existing normalization (`""` → `"/"`, deduped, first occurrence wins); renamed the refusal detail to `route entries must be strings` (plan D1+D2). Committed `1cd4de7d8` (+2/−2).
- `.claude/skills/test-verify/test/site-capture.test.ts` — three plan-synthesis cases committed red-first in `4594e3a17` (`Test-Change` trailer): `""` → `/` with dedupe; kit-emitted record via real `pattern-build-origin.cjs` hooks returning `/` first; non-string / missing / non-array refusals.

No producer change (`kit/pattern-build-origin.cjs` untouched), no doc changes (plan: none affected).

## Proof results (head `1cd4de7d8`)

- Criterion 1 (`""` → `/`, `/` first on kit record): `akrogon run-check --name 'criterion-tests' -- bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts` → 15 pass, 0 fail. `check criterion-tests: 0` → `implementation/check-criterion-tests-1793270241905-1437988.log`. T1 asserts `["", "/", "about/", "/about"]` → `["/", "/about"]`; T2 drives `astro:config:done`/`astro:build:done` in a temp dist, asserts the written record `routes: ["", "/about"]` and `readBuildOriginRoutes` → `["/", "/about"]`.
- Criterion 2 (non-string, missing, non-array still halt): same run — T3 asserts `["/", 42]`, absent `routes`, and `routes: "nope"` each throw `BUILD_ORIGIN_ROUTES_MISSING`.
- Criterion 3 (no-`""` records unchanged): same run — existing `/404.html` and six-route fixture cases pass unchanged; plus `akrogon run-check --name 'file-format-capture' -- bun test --isolate ./.claude/skills/test-verify/test/file-format-capture.test.ts` → 2 pass, 0 fail, `check file-format-capture: 0` → `implementation/check-file-format-capture-1793270242108-1438319.log` (`["/thank-you"]` flat-`.html` leg).
- Deliberate-break evidence (planning, product edit since reverted): E1 `entry === ""` → `continue` red on T2 (`check ...1793270160719-1383098.log`); E2 `typeof` guard removal red on T3 + existing reject case with raw `TypeError` (`check ...1793270175877-1401237.log`); E3 `.html` strip red on `/404.html` cases (`check ...1793270185762-1410270.log`).

## Refresh and verify

- Shared context refresh: `git fetch origin` clean; branch already on `origin/main` = `AKROGON_BASE` `fcea18c2`; rebase no-op.
- `akrogon verify` on head `1cd4de7d8f83f8d906ab691aa78fb4a50577c5ff`: **green** (`verify leaf 1cd4de7d8f83f8d906ab691aa78fb4a50577c5ff: green`).

## Known limitations

None. All three done-criteria proven on the committed head. The `""` spelling is consumed before `captureFinishedSite`'s `resolveStaticFile`/`captureSlug` path, both of which already handle `"/"`.
