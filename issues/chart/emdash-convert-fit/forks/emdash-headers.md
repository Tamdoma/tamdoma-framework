# EmDash headers

## Question
Who sets the security headers and the preview noindex on EmDash pages, and from which values?

### Carries
- [workers-deploy-run headers owner](../../workers-deploy-run/forks/headers-owner.md) Taken Q2 2a (#254): EmDash header parity is this chart's work. Static sites get CSP, baseline security headers and workers.dev noindex from the build's single `_headers` writer, whose baseline values come from the csp library export made by workers-deploy-run leaf headers-single-writer.

## Findings
- EmDash pages are made by the Worker, so `_headers` never reaches them. write-profile writes `security-headers.json` as `{}` today (`dev-build-emdash/scripts/write-profile.ts:570-571`).
- Fit round 2026-10-16 [fit-merged](../slots/fit-merged.md) Q4: a conversion deliverable in this chart, not a fit refusal (A,B,C). Proof is local, with kit Worker tests on fake requests for the canonical, workers.dev and version hosts, covering pages, redirects, 404, admin and media (B,C).
- Owner differs: B and A, the Worker's response wrapper `withCsp` (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:42-69`), which already wraps every response including redirects and 410s; C, the middleware (`pattern-emdash-middleware.ts:20-36`), which misses Worker redirects.
- Canonical host differs: B and A, deploy.yaml `worker.canonical_host` written into generated output; C, `Astro.site`, which can be a workers.dev origin for a site first launched there.
- Precedence (B rebuttal F3, A agrees): the wrapper sets the framework-owned security headers to baseline plus analytics overrides, replacing any upstream value instead of skipping present ones (the middleware skips present ones today, `pattern-emdash-middleware.ts:29-33`), keeps unrelated headers and the compiled CSP, and adds noindex on non-canonical hosts. The existing `/_emdash` exclusion for the security headers stays as the one named exception, proven by a test (`pattern-emdash-middleware.ts:6-9`).
- Observed (A, 2026-10-16): `withCsp` already sets the site CSP on every response including `/_emdash`, while the middleware comment says a strict site CSP must not apply there. Not proven harmful; the leaf's admin test shows which holds.

## Taken
Operator 2026-10-16: "1a"

Q1, 1a: the Worker's response wrapper is the one owner of security headers and preview noindex on EmDash sites. Reason: every response passes through it, redirects and 410s included, so the preview host cannot be indexed through a path the middleware never sees. Binding:
- `withCsp` in `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:42-69` (renamed as the plan sees fit) sets, on every response: the compiled CSP as today; the framework-owned security headers as baseline plus analytics overrides, replacing any upstream value, on every path outside `/_emdash` (B); and noindex on every response whose host is not the canonical host (B). Unrelated headers are kept.
- The `/_emdash` exclusion for the security headers stays as the one named exception, with its existing reason (`pattern-emdash-middleware.ts:6-9`), proven by a test. The header merge leaves the middleware; its media cache and 404 rules stay. (A,B)
- The canonical host comes from deploy.yaml `worker.canonical_host`, written into generated output by write-profile; `Astro.site` is not used, because a site first launched on workers.dev can carry a workers.dev origin (B, A).
- Baseline values come from the csp library export made by workers-deploy-run leaf headers-single-writer, so static and EmDash sites share one list; this chart's leaf is blocked by that leaf (C, A).
- Proof is local: kit Worker tests with fake requests on canonical, workers.dev and version hosts, covering pages, redirects, 410, 404, admin and media (B,C). No outside call.
- Foreclosed: middleware as owner (C); `Astro.site` as the canonical source (C); absence-only header merge (B).
