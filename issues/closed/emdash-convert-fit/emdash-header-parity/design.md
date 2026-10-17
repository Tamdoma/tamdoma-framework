# Design: emdash-header-parity

## Binding decisions, verbatim
Source chart: issues/chart/emdash-convert-fit (CHART.md, INTAKE.md sources #186 and #233). Line numbers are from main 35ac65ec9 unless the verbatim text says otherwise.

Exclusions for this leaf: the fit check and its findings belong to leaf convert-fit-check, route families to convert-route-families, block rows to project-block-rows. This leaf runs no fit check and adds no finding. The static `_headers` writer belongs to workers-deploy-run leaf headers-single-writer, which has merged.

### Fork: EmDash headers (issues/chart/emdash-convert-fit/forks/emdash-headers.md)

#### Taken
Operator 2026-10-16: "1a"

Q1, 1a: the Worker's response wrapper is the one owner of security headers and preview noindex on EmDash sites. Reason: every response passes through it, redirects and 410s included, so the preview host cannot be indexed through a path the middleware never sees. Binding:
- `withCsp` in `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:42-69` (renamed as the plan sees fit) sets, on every response: the compiled CSP as today; the framework-owned security headers as baseline plus analytics overrides, replacing any upstream value, on every path outside `/_emdash` (B); and noindex on every response whose host is not the canonical host (B). Unrelated headers are kept.
- The `/_emdash` exclusion for the security headers stays as the one named exception, with its existing reason (`pattern-emdash-middleware.ts:6-9`), proven by a test. The header merge leaves the middleware; its media cache and 404 rules stay. (A,B)
- The canonical host comes from deploy.yaml `worker.canonical_host`, written into generated output by write-profile; `Astro.site` is not used, because a site first launched on workers.dev can carry a workers.dev origin (B, A).
- Baseline values come from the csp library export made by workers-deploy-run leaf headers-single-writer, so static and EmDash sites share one list; this chart's leaf is blocked by that leaf (C, A).
- Proof is local: kit Worker tests with fake requests on canonical, workers.dev and version hosts, covering pages, redirects, 410, 404, admin and media (B,C). No outside call.
- Foreclosed: middleware as owner (C); `Astro.site` as the canonical source (C); absence-only header merge (B).

Reading for this leaf: headers-single-writer reached phase `merged` 2026-10-16 (`b5fc2dc47`), so `blocked-by` is empty. On main the baseline list is the module constant `BASELINE_HEADERS` in `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:55-59` and is not exported; this leaf makes it the shared export (see Leaf architecture), which is the "csp library export" the binding names.

### Fork: workers-deploy-run headers owner (issues/chart/workers-deploy-run/forks/headers-owner.md), Q2 only
Q2, 2a: EmDash header parity goes to [emdash-convert-fit](../../emdash-convert-fit/CHART.md). Reason: EmDash pages are made by the Worker, so `_headers` cannot reach them; that chart already promises conversion "without losing site behaviour". Binding: this chart's destination covers static sites and review serving only. The EmDash middleware work (noindex on hosts other than `canonical_host`, falling back to the csp library's baseline when `security.headers` is absent; `write-profile.ts:570-571` writes `{}` today) is recorded in that chart's Fog. EmDash asset responses gain the new `_headers` lines as a side effect, which is harmless.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Proofs are local Worker runs in `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`, which bundles the test site's `src/worker.ts` with the EmDash adapter stubbed and serves it through miniflare (`bootWorker`). Fake requests set the host per case: the canonical host, a `*.workers.dev` host and a version preview host. The stubbed adapter returns the page, 404, admin and media responses each case needs, including upstream header values the wrapper must replace or keep.
- Middleware rules (criterion 5) are proven where the real middleware runs, not through the stubbed adapter: `dev-build-astro/test/emdash-kit/cache-response.test.ts` bundles the kit middleware (`:28`, 404 rule at `:47`), and media caching is covered in `test/emdash-kit/e2e.spec.ts` (`:303`, `:327`); extend the existing real-middleware case for media if needed. (B)
- Criterion 4's admin case gives the stub a distinct upstream CSP and asserts the compiled value. (B)
- write-profile's generated header and host files are proven through `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (`runWriteProfile`). That test file is frozen by headers-single-writer; its happy path asserts `security-headers.json` is `{}` for today's fixture. When this leaf changes that file's contents, the changed assertion carries a `Test-Change:` trailer citing the Q1 binding "baseline plus analytics overrides".
- Criteria 1 and 2 are the proven gap (#186 handover, headers-owner Q2) and are shown failing on the base revision first. The others are new or kept behaviour, each shown by one deliberate break.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`: export the baseline list and one merge function that applies a parsed `security.headers` map to it (baseline overrides replace values, other keys are added), returning the header list. `renderHeaders` (`:405-434`) uses that function, so static `_headers` text is byte-unchanged. The reserved-key refusal stays inside `renderHeaders` only, so EmDash keeps accepting the keys static refuses (headers-single-writer design C F1, its criterion 5).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (`:570-571`): writes `src/emdash/security-headers.json` as the merged map from that function instead of the overrides alone, and writes the canonical host read from `--deploy-config` `worker.canonical_host` into generated output. Open for the plan: the generated file for the host (a small JSON beside `security-headers.json` is the expected form). The deploy config is read untyped today (`:390`); the plan parses `worker.canonical_host` as a required non-empty string and refuses the run with a named code when it is missing.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts`: the wrapper, applied to the redirect, 410 and EmDash responses as today, sets in this order: the merged security headers on paths outside `/_emdash`, replacing upstream values; then the compiled CSP from `csp-policy.json` exactly as today; then `X-Robots-Tag: noindex` when the request host is not the canonical host. This order means a `security.headers` key for CSP or `X-Robots-Tag` (accepted on EmDash) can never undo the CSP or the preview noindex. Headers the wrapper does not own are kept.
- `.claude/skills/dev-build-emdash/scripts/export.ts` `computeWrittenPaths` (`:128-150`): adds the generated host file beside `security-headers.json` and `csp-policy.json`, so the receipt lists it. (B)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts`: the security header merge and its `security-headers.json` import leave; the media cache and 404 rules stay; the header comment says the Worker wrapper owns security headers and keeps the `/_emdash` reason.
- Test site copies under `.claude/skills/dev-build-astro/test/emdash-kit/site/src/` (`worker.ts`, `middleware.ts`, `emdash/` JSON files): the worker test bundles the site copy, not the kit file, so the copies match the kit files. Today `site/src/worker.ts` equals the kit worker and `site/src/middleware.ts` is an older copy without the `/_emdash` exclusion.
- Docs: `dev-build-emdash/subroutines/convert.md` (write-profile writes the merged headers and the canonical host) and the EmDash kit doc that describes the worker and middleware (the plan names it).

Consumers of the changed state:
- Converted sites' `src/emdash/security-headers.json` changes from overrides-only to the full merged map. Its only reader after this leaf is the Worker wrapper.
- A converted rerun regenerates the worker, middleware and both JSON files; leaf convert-fit-check's "generated file changed since generation" check compares against what write-profile recorded, so a kit update between runs is not a site edit.
- Static `_headers` output is unchanged (`renderHeaders` keeps its text).

Known limit for the implementation report: the wrapper sets the compiled site CSP on `/_emdash` responses today, which may replace EmDash core's own admin CSP. The binding keeps "the compiled CSP as today", so this leaf does not change it; the door offered it to the operator as a separate report.
