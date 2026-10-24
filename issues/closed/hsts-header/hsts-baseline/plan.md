# Plan: hsts-baseline

Direct synthesis (`debate: no`); built from brief, design and live surfaces.

## Decisions

- D1. Add `['Strict-Transport-Security', 'max-age=31536000']` as the fourth `BASELINE_HEADERS` pair in `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, last after `X-Frame-Options`, with a note "no preload, no includeSubDomains: the framework does not own client subdomains". Header comment and the `BASELINE_HEADERS` comment say four headers. `mergeSecurityHeaders`, `renderHeaders` and `RESERVED_HEADERS` are untouched — the merge already replaces any baseline name case-insensitively, so the new pair inherits the override path with zero code there.
- D2. `write-profile.ts` needs no change: it already writes `Object.fromEntries(mergeSecurityHeaders(headers))`, so the EmDash map gains the pair through D1 alone. The worker's `wrapResponse` applies the map outside `/_emdash` unchanged.
- D3. The committed kit fixture `security-headers.json` gains `"Strict-Transport-Security": "max-age=31536000"` (done in the test commit) so worker-response assertions read the same map conversion now writes. Its `X-Frame-Options: SAMEORIGIN`/`Permissions-Policy` entries stay.
- D4. Criterion 4 is proven by one new case in `csp-headers-freshness.test.ts` beside the existing drift case: ship the render, strip the HSTS line, expect exit 1 `HEADERS_STALE` `drift`. No changes to `verify-csp-freshness.ts`; the whole-file compare already catches any missing line.
- D5. Docs: `setup.md` pre-build paragraph and `csp-security-guide.md` contribution-model text say "four baseline headers" and name `Strict-Transport-Security: max-age=31536000`; the guide's Strict Transport Security section drops `includeSubDomains` as the framework value and says static builds get HSTS from `_headers` while a client opts into `includeSubDomains` through `security.headers`. The `write-policy.ts` header comment is covered by D1.
- D6. No `merge_checks` or whole-suite additions beyond the brief. Derived suites confirmed unchanged (see "Derived-surface check").

## Read first

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `BASELINE_HEADERS`, `mergeSecurityHeaders`, `renderHeaders`, header comment.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` line ~440 — `put(security-headers.json)` via `mergeSecurityHeaders`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` — `wrapResponse` applies the map outside `/_emdash`.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` — re-renders `renderHeaders` and whole-file compares `dist/_headers`.
- `.claude/hooks/tests/csp-compiler.test.ts`, `.claude/hooks/tests/csp-headers-freshness.test.ts` — CLI test helpers (`runWritePolicy`, `headerBlocks`, `writeProject`, `shipRendered`, `runVerify`).
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` line ~88 — pre-build CSP paragraph.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` lines ~46-78 (contribution model) and ~228-236 (HSTS section).

## Interfaces

None new. `mergeSecurityHeaders` is the single seam both materializations read; HSTS rides it.

## Derived-surface check (design "Open for the plan")

- `csp-spine.test.ts` — reads rendered `_headers` into a string and asserts CSP content only; passes unchanged.
- `csp-build-materialization.test.ts` — fixture `_headers` is written literally and only the CSP line is read for `header`; its doc assertions (`X-Robots-Tag`, `workers.dev`, `security.headers`) stay true; passes unchanged.
- `deploy-core.test.ts` — byte-compare of `public/_headers` vs `dist/_headers` with hand-written fixtures; passes unchanged.
- `emdash-kit/worker-response.test.ts` — iterates `securityHeaders` map entries, so it inherits HSTS via the fixture; its literal scratch map (reserved-names case) is untouched and still proves ordering.
- `emdash-kit/cache-response.test.ts` — asserts X-Frame-Options/X-Content-Type-Options/Referrer-Policy are null on `/_emdash`; asserts no HSTS key, so no expectation pins the old list. (The fixture's HSTS must NOT leak onto `/_emdash` responses — the wrapper does not apply the map there; unchanged behavior.)
- `csp-compiler.test.ts`, `write-profile.test.ts`, `csp-headers-freshness.test.ts`, kit fixture — the four pinned surfaces listed in the design; updated in the committed test change.

## Waves

All three units have disjoint owned paths, share no test resource, and depend on nothing — one wave.

### Wave 1

- U1 — `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`: add the `['Strict-Transport-Security', 'max-age=31536000']` pair last in `BASELINE_HEADERS` with the binding note; update the header comment ("four baseline security headers … Strict-Transport-Security") and the `// The three non-CSP headers` comment to four.
- U2 — `.claude/skills/dev-build-astro/subroutines/phases/setup.md`: the pre-build CSP paragraph lists `Strict-Transport-Security: max-age=31536000` after `X-Frame-Options: DENY` and says security.headers overrides the four baseline names.
- U3 — `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`: contribution-model text says four baseline headers with the HSTS line; the Strict Transport Security section states the framework value `max-age=31536000` (no `includeSubDomains`, no `preload` — host-only), that static builds get it from `_headers`, and that `includeSubDomains` is a client opt-in via `security.headers`. The SSR middleware example in that section keeps illustrating middleware but no longer presents `includeSubDomains` as the framework value.

## Done-criteria → proof

| # | Criterion | Test/command | Observation (boundary, before→after, failure caught) | Size | Rerun trigger |
|---|-----------|--------------|------------------------------------------------------|------|---------------|
| 1 | `/*` block holds CSP, nosniff, Referrer-Policy, X-Frame-Options DENY, HSTS `max-age=31536000` in order; workers.dev rule holds only noindex | `bun test --test-name-pattern "whole _headers|no contribution inputs" ./.claude/hooks/tests/csp-compiler.test.ts` | write-policy.ts CLI run; before: `/*` rule ends at X-Frame-Options → after: fifth line HSTS; catches missing/misordered baseline pair | seconds | any change to `BASELINE_HEADERS`/`renderHeaders` |
| 2 | `strict-transport-security: max-age=0` override writes exactly one HSTS line `Strict-Transport-Security: max-age=0` in baseline position | `bun test --test-name-pattern "strict-transport-security" ./.claude/hooks/tests/csp-compiler.test.ts` | CLI run with analytics headers override; before: `strict-transport-security: max-age=0` written as an *addition* (wrong spelling/order, two-name risk) → after: canonical `Strict-Transport-Security` at baseline position; catches override-match and ordering regressions | seconds | change to `mergeSecurityHeaders` or `BASELINE_HEADERS` |
| 3 | `security-headers.json` holds `"Strict-Transport-Security": "max-age=31536000"` after X-Frame-Options by default and `max-age=0` with the override | `bun test --test-name-pattern "happy path converts|security.headers entries merge" ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | write-profile.ts conversion output file; before: map has 3 pairs → after: HSTS pair in place (default and override); catches EmDash/static map divergence | minutes (fixture copy + conversion) | change to `mergeSecurityHeaders` or `write-profile` put() |
| 4 | pre-HSTS shipped `_headers` exits `HEADERS_STALE` `reason=drift` | `bun test --test-name-pattern "pre-HSTS" ./.claude/hooks/tests/csp-headers-freshness.test.ts` | verify-csp-freshness.ts CLI against a dist whose `_headers` is the render minus the HSTS line; before: no HSTS in render so no missing-line case is observable → after: drift detected; catches a stale-deploy site passing the gate | seconds | change to `renderHeaders` or the freshness compare |
| 5 | `write-policy.ts` header comment, `setup.md` paragraph, and `csp-security-guide.md` (contribution model + HSTS section) name four baselines and `max-age=31536000`, no `includeSubDomains` as framework value | `grep -n "Strict-Transport-Security: max-age=31536000" .claude/skills/_shared/libraries/csp/scripts/write-policy.ts .claude/skills/dev-build-astro/subroutines/phases/setup.md .claude/skills/dev-build-astro/libraries/csp-security-guide.md` plus `grep -n "includeSubDomains" .claude/skills/dev-build-astro/libraries/csp-security-guide.md` (must show only the client-opt-in mention, not the framework value) | doc files; before: "three baseline headers", guide shows `max-age=31536000; includeSubDomains` → after: four headers, host-only value; catches docs pinning the old list | seconds | change to baseline list or value |

## Red evidence on base (recorded)

- c1 `check-c1-headers-shape` (exit 1): `/*` rule lacks `Strict-Transport-Security: max-age=31536000` — both shape tests fail, exactly criterion 1's "HSTS line is absent on the base commit".
- c2 `check-c2-hsts-override` (exit 1): override renders as addition `strict-transport-security: max-age=0` — no baseline pair to replace.
- c3 `check-c3-emdash-map` (exit 1, both cases): default map lacks the HSTS pair; override map emits `strict-transport-security` as a sorted addition.
- c4 `check-c4-prehsts-drift` (exit 1): `preHsts === built` — the current render contains no HSTS line, so the removal has nothing to remove; post-change the render gains it and drift is real.

Logs: `implementation/check-c1-headers-shape-*.log`, `check-c2-hsts-override-*.log`, `check-c3-emdash-map-*.log`, `check-c4-prehsts-drift-*.log` under the leaf folder.

## Doc checklist

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — header comment (four baselines).
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — pre-build CSP paragraph.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — contribution-model text, HSTS section.
- No agent doc, README or other doc pins the three-header list (grep-verified); test-audit-technical-seo files are chart exclusions and untouched.

## Environment

`env: []`, `env_names: []` — no credentials named by the design; pure generation logic, no live calls.
