# Review A: root-route-spelling

Base `fcea18c252`, reviewed head `1cd4de7d8` (2 commits: `4594e3a17` tests red-first, `1cd4de7d8` product fix).

## Diff judged

- `site-capture.ts`: `|| entry === ""` deleted; refusal detail renamed to `route entries must be strings`. Matches plan D1/D2 exactly; `typeof`, `Array.isArray`, dedupe and normalization untouched (Q5=5a, binding).
- `site-capture.test.ts`: three planned cases added, no existing expectation changed; `Test-Change` trailer present and accurate.

## Criteria

1. `""` → `/`, kit record `/` first: T2 drives the real `pattern-build-origin.cjs` hooks (`astro:config:done`, `astro:build:done`) in a temp dist, asserts the emitted record `routes: ["", "/about"]` and reader output `["/", "/about"]`. T1 covers dedupe `["", "/", "about/", "/about"]` → `["/", "/about"]`. Green on head: `check criterion-tests: 0` (`implementation/check-criterion-tests-1793270241905-1437988.log`).
2. Non-string, missing, non-array still halt `BUILD_ORIGIN_ROUTES_MISSING`: T3 green on the same run; deliberate-break E2 at planning showed the guard's removal turns it into a raw TypeError, so the test pins the refusal, not just any throw.
3. No-`""` records unchanged: existing `/404.html` and six-route fixture cases pass; `file-format-capture` green (`check file-format-capture: 0`, `...-1793270242108-1438319.log`). Independently confirmed: grep over every committed `.build-origin.json` fixture shows no `""` entries and no other caller of `readBuildOriginRoutes` beyond `finished-site-review.test.ts` (fixture enumeration, `"/"`-spelled routes only).
- `akrogon verify` on `1cd4de7d8`: green.

## Other checks

- Consumers: `captureFinishedSite`/`run-site-capture.ts` receive `/`, `resolveStaticFile` + `captureSlug("home")` already handle it; `measure-text-contrast.ts collectRoutes` unchanged per design.
- No AREA.md in diff; no doc describes the `""` rejection or quotes the old detail string (grep over `*.md`), matching the plan's "none affected".
- `" "` or other non-empty odd spellings normalize as before (e.g. `" "` → `"/ "`); the change only admits `{""}`, pre-existing behavior otherwise untouched.

## Findings

None. No Fix, no Nit.

## Verdict

ready
