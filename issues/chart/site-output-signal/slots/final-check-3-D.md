# Final-shape check, round 3: site-output-signal, slot D

Checked 2026-11-18 against head. Paths are relative to the framework root. Round-3 text only.

Verdicts: Q2 one defect. Q3 one defect.

## Q2 consent-ad-signals: one defect

**D2.1. With the accept pin deleted, nothing checks that accept grants `analytics_storage` on an ads-off site.**
- Lines: "its in-callback literal pin `hasSimpleBannerAcceptWiring` (`:206-216`) is deleted, because the behavioural gate catches a wrong accept", and "With `ad_signals` absent or false it clicks accept as today and asserts no queued update grants an ad signal".
- Why it breaks: the deleted pin is today's only check that the accept handler sends a consent update granting `analytics_storage` and persists the choice (`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:206-216`). "Clicks accept as today" asserts only that the control exists and that the container global and loader request appear (`verify-script-execution.js:463-493`). A deny-first site that loads its provider on first paint passes that with a harmless click, and the script's own case says so (`:658-668`, `banner-firstpaint-pass`). On such a site an accept button that sends no update passes both verifiers, and "no queued update grants an ad signal" is true of it. Lock 2a asks what still catches the failure. For ads-off sites the answer is nothing.
- Smallest repair: the ads-off branch also asserts that the queued commands after the click hold a consent update granting `analytics_storage`. Installed sites already satisfy this, because the pin required it of them, so lock 5a holds. Persistence on ads-off sites then has no check either. State that as a limit or keep that one substring test.

Holds otherwise. `mintBrowserRuntime` exists and the named precedent uses it with real `blepsis` (`.claude/skills/dev-build-emdash/test/simple-banner.test.ts:7,38-45`).

## Q3 headers-cache-region: one defect

**D3.1. The authorship set leaves out `X-Robots-Tag`, so every adoption of a current file exits.**
- Line: "every header name in those blocks must be in the writer-authorship set (`Content-Security-Policy`, the baseline names, the current `security.headers` names)."
- Why it breaks: "those blocks" includes the workers.dev rule, and the old writer puts `X-Robots-Tag: noindex` in it (`.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:432-451`). `X-Robots-Tag` is not a baseline name. The baseline holds four: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Strict-Transport-Security` (`:55-61`). It also cannot be a `security.headers` name, because it is reserved (`:64-68`). Read as written, every unmarked file that has the workers.dev rule fails the set and the writer exits on every existing site.
- Smallest repair: the set is stated per block. The `/*` block allows `Content-Security-Policy`, the baseline names and the current `security.headers` names. The workers.dev block allows `X-Robots-Tag` only.

Holds otherwise. The disjointness rule refuses some safe paths, such as an upper-case first segment, and lets no unsafe one through.
