## D1 · E6 defers a browser prerequisite without establishing how it will be met

E6-A says the other browsers “are covered by implementation verification” (`e2e-proof-merged.md:30`), but no executor or available Safari/macOS/iOS test environment is identified. P1 requires evidence on the agreed floor and explicitly treats an unavailable browser as missing evidence (`issues/chart/design-homepage-variants/forks/pre-selection-review.md:22`). Playwright WebKit cannot substitute for branded Safari ([Playwright browser documentation](https://playwright.dev/docs/browsers#webkit), read 2026-09-23).

**Correction:** E6-A must explicitly settle two scopes: a Chrome-only prototype exception, and a production compatibility requirement whose remaining verification is pending. Name the owner and required environment for the deferred targets before implementation handoff. Report the prototype as passing its limited scope, not the full production P1 gate. Record exact tested versions when checks run. Do not phrase deferred verification as established coverage.

## D2 · E5 silently reduces local Lens simulation to an unspecified overlay

E5-A calls a “stand-in annotation overlay” P3-B and attributes that recommendation to both slots (`e2e-proof-merged.md:26`). My recommendation explicitly distinguished overlay coexistence from widget-contract testing (`e2e-proof-B.md:58`). The locked P3-B requires an environment mimicking the prefix **and widget** (`forks/pre-selection-review.md:24`). The inspected contract includes separate script, stylesheet, API and inline-style requirements (`integrations/lens/review-csp-contract.ts:1–33`), none of which follows from drawing an overlay.

**Correction:** Specify the local fixture's relevant behaviour and CSP: annotation controls, pointer/focus interaction with page motion, and whichever widget loading behaviours are actually represented. Record omitted behaviour as untested. An overlay-only experiment may be useful, but must be labelled as that limited check rather than full execution of P3-B. This does not reopen the decision against a live Lens smoke test.
