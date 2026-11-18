# Final-shape check: site-output-signal, round 3 (Q2, Q3), slot C

## Q2 — `consent-ad-signals` (#648)

1. **Defect — Deleting `hasSimpleBannerAcceptWiring` with no `gtag('consent', 'update')` presence check breaks `deferred-gates-enable.test.ts` and `verify-consent-lifecycle.js --self-test`:**
   - **Line (`forks/consent-ad-signals.md:25`):** `"- verify-consent-lifecycle.js keeps its default-block, region/mode and mode: none with ad_signals: true checks; its in-callback literal pin hasSimpleBannerAcceptWiring (:206-216) is deleted, because the behavioural gate catches a wrong accept and the pin fails correct shared-helper banners (C round 2, lock 2a)."`
   - **Why it breaks:**
     1. `.claude/hooks/tests/deferred-gates-enable.test.ts:152-160,250,255-274` runs the four static build-verify gates (`liveFour`, without `script-execution`), strips `acceptAnalytics` so zero `gtag('consent', 'update', ...)` calls remain on `simple_banner` pages, and asserts `verify-consent-lifecycle.js` fails with `CONSENT_LIFECYCLE_OPEN` (same for `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:357` `simple_banner-denied-fail`, and for `mode: plan` configs without a container where `verify-script-execution.js:303-310` returns `noop`). Deleting `:301-303` outright makes `verify-consent-lifecycle.js` exit `0` when a `simple_banner` page has no `gtag('consent', 'update', ...)` call at all, failing `deferred-gates-enable.test.ts:250` and `simple_banner-denied-fail`.
     2. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:358-360` (`simple_banner-cosmetic-marker-fail`, `simple_banner-reject-only-fail`, `simple_banner-expression-listener-fail`) directly pin the deleted `hasSimpleBannerAcceptWiring` in-callback heuristics and fail `--self-test` once `:206-216` is removed unless named as collateral.
   - **Smallest repair:** Replace `hasSimpleBannerAcceptWiring` (`:206-216`) with a Babel AST check (reusing the `CallExpression` walk at `verify-consent-lifecycle.js:74-86`) that at least one executable script calls `gtag('consent', 'update', ...)` — which passes shared-helper banners while keeping `CONSENT_LIFECYCLE_OPEN` green for `deferred-gates-enable.test.ts:250`, `simple_banner-denied-fail`, and containerless `plan` configs — and retire the three in-callback literal-pin self-test cases at `verify-consent-lifecycle.js:358-360` (lock 4a).

---

## Q3 — `headers-cache-region` (#681)

1. **Defect — Round-3 adoption wording ("or any other shape, makes the writer exit") dropped keeping foreign path blocks, rejecting #681's own `/images/*` rule:**
   - **Line (`forks/headers-cache-region.md:22,25`):** `"Any other line in those blocks, or any other shape, makes the writer exit before writing either output, naming the line and the move (B,C,D,E round 2)."` / `"Proof: script fixtures — fresh write, adoption of the seed's unmarked shape with drifted CSP inputs..."`
   - **Why it breaks:** The seed's unmarked `public/_headers` (`forks/headers-cache-region.md:15`; `issues/chart/site-output-signal/INTAKE.md:197-199`) carries a fourth block `/images/*` (`Cache-Control: public, max-age=604800`) alongside `/*`, `workers.dev`, and `/_assets/*`. Round 3's rewrite dropped round 1's *"other lines kept"*, so literal implementation treats any unmarked file containing `/images/*` or `#` comments as *"any other shape"* and exits non-zero instead of adopting it.
   - **Smallest repair:** State in line 22 that other valid path blocks (such as `/images/*`) and `#` comments outside the single `/*`, optional `workers.dev`, and optional exact `/_assets/*` blocks are kept byte-exact outside the new region (and checked by line 23's refusals), while extra `/*` / `workers.dev` rules, non-writer headers inside those blocks, or stray header lines before a path rule exit non-zero.

2. **Defect — Lowercase-only `^[a-z0-9._~-]+$` falsely refuses uppercase literal path segments (e.g., `/PDFs/*`, `/Downloads/*`):**
   - **Line (`forks/headers-cache-region.md:23`):** `"Provably disjoint means exact /, or a path whose first segment matches ^[a-z0-9._~-]+$ and is not _assets, . or .., with no .. segment anywhere and no absolute URL (C, E F6 round 2)."`
   - **Why it breaks:** RFC 3986 `unreserved` path characters (`https://www.rfc-editor.org/rfc/rfc3986#section-2.3`, checked 2026-11-18) include uppercase `A-Z`; a foreign rule like `/PDFs/*` or `/Media/*` cannot match `/_assets/*` on Cloudflare Workers Static Assets, yet `^[a-z0-9._~-]+$` rejects it as overlapping `/_assets/`.
   - **Smallest repair:** Use `^[A-Za-z0-9._~-]+$` and exclude `segment.toLowerCase() === '_assets'`, `.` and `..`.
