# Final-shape check: site-output-signal, round 2 (Q1 to Q4), slot C

## Q1 — `hero-photo-width` (#632)

holds

---

## Q2 — `consent-ad-signals` (#648)

1. **Defect — `verify-script-execution.js --self-test` runs a non-JS regex stub (`blepsis.mjs`), which cannot execute inline consent scripts, `localStorage`, reloads, or `dataLayer`:**
   - **Line (`forks/consent-ad-signals.md:23`):** `"Proof is behaviour, not source patterns (B Q2b, D2.1): verify-script-execution.js, which already runs built scripts, clicks accept and reject, reloads with each stored value, and reads the queued consent commands, with one good and one broken built fixture for: accept with ads on, reject, scope change, legacy 'granted'."`
   - **Why it breaks:** `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:625-634` (`--self-test`) prepends `fixtures/script-execution-gate/bin` to `PATH`, shadowing real `blepsis` with `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs:85-161` — an HTTP/string stub (`state.accept = html.includes('data-consent-accept')`) that never runs inline `<script>` code, `localStorage`, page reloads, or `window.dataLayer`. Proving the four consent fixtures through `--self-test`'s stub would test stub string matching rather than built script execution (lock 4a, `forks/signposts.md:40,54`).
   - **Smallest repair:** Run the good/broken consent behavioral fixtures through `verify-script-execution.js` against real `blepsis` in a dedicated Bun test (isolating `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` via `mintBrowserRuntime` as in `.claude/skills/dev-build-emdash/test/simple-banner.test.ts:7,45-57`), updating `blepsis.mjs` only enough for existing `--self-test` adapter/retry cases.

2. **Defect — Unconditional reject-click, scope-change, and legacy-`'granted'` checks in `verify-script-execution.js` fail `ad_signals: false` head fixtures and installed sites:**
   - **Line (`forks/consent-ad-signals.md:23`):** `"verify-script-execution.js, which already runs built scripts, clicks accept and reject, reloads with each stored value, and reads the queued consent commands... The restore check applies only when ad_signals: true; ads-off pages without a restore call still pass, so installed sites are not migrated (C Q2-2, lock 5a)."`
   - **Why it breaks:** Head `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md:169` never defined a `data-consent-reject` marker or required a `gtag('consent', 'update', ...)` call on reject. Existing passing `ad_signals: false` fixtures lack `[data-consent-reject]` altogether (`.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/banner-firstpaint-pass/dist/index.html:9-11`; `banner-deferred-pass/dist/index.html:8-10`; `.claude/hooks/tests/fixtures/deferred-gates-enable/project/build/index.html:22`), and both scope-change and legacy-`'granted'` checks exercise load-time restore logic that `ad_signals: false` installed sites lack. In addition, `Taken` line 20 does not yet name `data-consent-reject` in `consent-lifecycle.md` so `verify-script-execution.js` has a deterministic reject selector when `ad_signals: true`.
   - **Smallest repair:** Name `data-consent-reject` alongside `data-consent-accept` in `consent-lifecycle.md`, and run the reject-click, reload-restore, scope-change, and legacy-`'granted'` checks in `verify-script-execution.js` only when `ad_signals: true`; when `ad_signals` is absent/`false`, click `[data-consent-accept]` as today and assert that no queued `consent` `update` command grants `ad_storage`, `ad_user_data`, or `ad_personalization` (preserving lock 5a).

3. **Defect — Keeping existing non-default static checks in `verify-consent-lifecycle.js` false-fails shared helper functions on `Taken` line 20 builds:**
   - **Line (`forks/consent-ad-signals.md:20,23,27`):** `"On load, a stored choice with the same scope is restored as given..."` / `"The static default-block checks in verify-consent-lifecycle.js stay."` / `"Rejected: ... literal prescribed snippet with static checks (E F4: behavioural proof needs no literal pin)."`
   - **Why it breaks:** `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:206-216,301-303` (`hasSimpleBannerAcceptWiring`) statically slices the `{ ... }` body of `addEventListener('click', ...)` and requires literal `gtag('consent', 'update'`, literal `localStorage`/`document.cookie`/`analytics_consent`, and literal `'analytics_storage': 'granted'` inside that callback body. A banner script implementing `Taken` line 20 with a shared `applyConsent(accepted)` helper called from both load-time restore and the `click` listener (or using variables instead of literal `'granted'`) fails `verify-consent-lifecycle.js:301` (`CONSENT_LIFECYCLE_OPEN`) even when its runtime behavior passes `verify-script-execution.js`.
   - **Smallest repair:** Scope `verify-consent-lifecycle.js` to its static `default`-block, region/mode, `mode: none` + `ad_signals: true`, and AST-level `gtag('consent', 'update')` + opener-marker presence checks, removing `hasSimpleBannerAcceptWiring`'s in-callback literal string pin (`:206-216`).

---

## Q3 — `headers-cache-region` (#681)

1. **Defect — Replacing an unmarked `/*` block whole solely because it holds `Content-Security-Policy` silently deletes hand-added headers inside `/*`:**
   - **Line (`forks/headers-cache-region.md:22-23`):** `"the /* rule holding a Content-Security-Policy line and the workers.dev rule are the old generated blocks and are replaced whole..."` / `"a foreign /* rule setting any header the region sets (D3.1)"`
   - **Why it breaks:** In `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:442-446`, the old writer emitted a single `/*` block. If an operator previously hand-added a custom header (e.g., `Cache-Control: no-store` or `Permissions-Policy: ...` not declared in `security.headers`) directly inside that unmarked `/*` block rather than as a second `/*` block, matching the block only by `Content-Security-Policy` presence and replacing it whole silently deletes the operator's line instead of refusing or preserving foreign state (lock 5a, `forks/signposts.md:55`).
   - **Smallest repair:** Classify an unmarked `/*` block as the old generated block only when every header key inside it is `Content-Security-Policy`, a `BASELINE_HEADERS` key, or a key present in `security.headers`; if any other header line is inside `/*` (including `Cache-Control`), exit non-zero before writing, naming the line and edit.

2. **Defect — Disjointness wording rejects exact `/` `Cache-Control` rules even though `/` cannot match `/_assets/*`:**
   - **Line (`forks/headers-cache-region.md:23`):** `"(disjoint = a plain path whose first segment is a literal other than _assets, no placeholder before it, no absolute URL)"`
   - **Why it breaks:** In Cloudflare `_headers` (`https://developers.cloudflare.com/workers/static-assets/headers/`, checked 2026-11-18), exact `/` matches only the root path, never `/_assets/...`, but `/` has no non-empty first segment, so requiring a non-empty first literal segment falsely refuses a foreign `/` `Cache-Control` rule.
   - **Smallest repair:** Define disjoint from `/_assets/` as exact `/` or a plain `/`-rooted path whose first path segment is a non-empty literal (no `*` or `:`) other than `_assets`.

---

## Q4 — `pagespeed-lcp-diagnosis` (#679)

holds
