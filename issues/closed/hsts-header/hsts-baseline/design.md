# Design: hsts-baseline

## Binding decisions, verbatim

### HSTS baseline value (issues/chart/hsts-header/forks/hsts-value.md)

A's pick under autopilot, 2026-10-21: **1a**, `Strict-Transport-Security: max-age=31536000` with no includeSubDomains and no preload, added as the fourth `BASELINE_HEADERS` pair after X-Frame-Options.

Reason: the framework owns only the serving host, which is HTTPS-only already, so the header can break nothing it does not own, and the audit's presence check passes. Simplicity and removing risk over adding scope.

Rejected: 1b includeSubDomains (year-long lock on subdomains the framework does not control; OWASP, RFC 6797 §11.4); 1c short ramp (no state to raise it later); preload (near-permanent, opt-in by owner only); opt-in-only (ordinary builds keep failing their own audit).

Binding avoidance: the definition carries a "no preload, no includeSubDomains: the framework does not own client subdomains" note; override through `security.headers` stays the only way to change or zero it (`max-age=0`); `csp-security-guide.md` HSTS section and the docs naming the baselines change in the same leaf.

### Chart Off route (issues/chart/hsts-header/CHART.md), carried as exclusions

- Media (audio/video) worker-first responses: no change. Cloudflare's asset worker applies `_headers` on the `env.ASSETS.fetch` path and `media-range.mjs` copies those headers, so this leaf changes no media behavior and adds no media test.
- `/_emdash` admin/API responses, upload and Lens review workers: unchanged.
- No `preload`, no zone-level HSTS, no audit severity or Spider export change, no other new headers.
- No rebuild or redeploy of consumer sites; this leaf does not claim the reporter's site repaired.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is pure generation logic, so each criterion is proven at the real boundary already used by the existing suites: the `write-policy.ts` CLI run (as `csp-compiler.test.ts` does), `write-profile.ts` output (as `write-profile.test.ts` does) and the `verify-csp-freshness.ts` CLI (as `csp-headers-freshness.test.ts` does). Criterion 1 is shown red on the base commit, then green. No browser, live call, model run or deployment is needed; no machinery is built. Tests that pin the exact header list change their expectation in the same diff with the reason "fourth baseline header added"; no test keeps a hand-copied list where it can read `mergeSecurityHeaders`' output instead, but existing literal expectations that state the contract (exact `_headers` text) stay literal. No test is deleted.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`: `BASELINE_HEADERS` gains `['Strict-Transport-Security', 'max-age=31536000']` last, with the binding note beside it; the header comment and the `BASELINE_HEADERS` comment say four headers. `mergeSecurityHeaders` and `renderHeaders` code stay as they are; HSTS is not added to `RESERVED_HEADERS`.
- Tests pinning the baseline list: `.claude/hooks/tests/csp-compiler.test.ts` (`write-policy CLI` `/*` rule expectations), `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (baseline map expectations), and the committed fixture `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json`, which gains the HSTS pair so it matches what conversion now writes.
- `.claude/hooks/tests/csp-headers-freshness.test.ts`: one new case beside the existing `reason=drift` case, using the suite's existing project, ship and verify helpers: the shipped `_headers` is the current render with the `Strict-Transport-Security` line removed, and `verify-csp-freshness.ts` exits non-zero with `HEADERS_STALE` and `reason=drift`. This proves criterion 4; the existing append-line drift case alone does not show the missing-HSTS case. (A,C)
- Docs: `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (Pre-build CSP policy paragraph), `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (Project CSP contribution-model text and the Strict Transport Security section, which now says static builds get HSTS from `_headers` with the host-only value and that a client opts into includeSubDomains through `security.headers`).

Consumers of the changed state:

- `renderHeaders` (static `_headers`) and `dev-build-emdash/scripts/write-profile.ts` (EmDash map) both read `mergeSecurityHeaders`; `pattern-emdash-worker.ts` `wrapResponse` applies the map outside `/_emdash` unchanged.
- `dev-build-astro/scripts/verify-csp-freshness.ts` `run` re-renders through `renderHeaders`, so every site built before the change exits `HEADERS_STALE` until rebuilt; that is the intended route. `dev-cf-workers-deploy/scripts/deploy-core.ts` prep only compares `public/_headers` with `dist/_headers` and is unchanged.
- Derived suites (`csp-spine.test.ts`, the other `csp-headers-freshness.test.ts` cases, `csp-build-materialization.test.ts`, `dev-build-astro/test/emdash-kit/*.test.ts`, `dev-cf-workers-deploy/test/deploy-core.test.ts`) render from the writer or read the fixture. Open for the plan: confirm each passes unchanged or name the expectation that pins the old list.

Exclusions: media, upload and Lens workers, `/_emdash` paths, `kit/pattern-middleware.template.ts`, the technical SEO audit files and `integrations/seo-spider/shared.ts` are not touched.
