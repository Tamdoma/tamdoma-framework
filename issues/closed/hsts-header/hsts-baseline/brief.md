# Brief: hsts-baseline

## What

`write-policy.ts` adds `Strict-Transport-Security: max-age=31536000` as the fourth baseline security header, after `X-Frame-Options`, with no `includeSubDomains` and no `preload`. Static builds write it in the `/*` block of `public/_headers`; EmDash builds write it into `src/emdash/security-headers.json` through the same `mergeSecurityHeaders`, so Worker responses outside `/_emdash` carry it. An analytics-config `security.headers` entry for that name, in any letter case, replaces the value as it does for the other baseline headers. The docs that list the baseline headers name the fourth one and its host-only value.

## Why

A site built and deployed by the framework serves no HSTS header, so the framework's own technical SEO audit (`test-audit-technical-seo`, Spider filter `Security:Missing HSTS Header`) rates every URL an `error` and calls it auto-fixable "using exact framework/config values" (#329). `BASELINE_HEADERS` holds only three headers, and the build guide shows HSTS only as SSR middleware code that never runs for a static Workers-assets site.

## Done-criteria

1. Running `write-policy.ts` for a project with no `security.headers` writes a `_headers` whose `/*` block holds, in order, the CSP line, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and `Strict-Transport-Security: max-age=31536000`, and whose workers.dev rule still holds only `X-Robots-Tag: noindex`. On the base commit the HSTS line is absent.
2. Running `write-policy.ts` with an analytics `security.headers` entry `strict-transport-security: max-age=0` writes exactly one HSTS line, `Strict-Transport-Security: max-age=0`, in the baseline position.
3. `write-profile.ts` writes `src/emdash/security-headers.json` holding `"Strict-Transport-Security": "max-age=31536000"` after `X-Frame-Options` when no override is given, and the override value from criterion 2 when one is.
4. `verify-csp-freshness.ts` run against a built project whose shipped `_headers` was written before this change (no HSTS line) exits `HEADERS_STALE` with `reason=drift`.
5. The `write-policy.ts` header comment, the pre-build CSP policy paragraph in `dev-build-astro/subroutines/phases/setup.md`, and `dev-build-astro/libraries/csp-security-guide.md` (Project CSP contribution-model text and the Strict Transport Security section) name the four baseline headers and the value `max-age=31536000`, and no longer present `includeSubDomains` as the framework value.
