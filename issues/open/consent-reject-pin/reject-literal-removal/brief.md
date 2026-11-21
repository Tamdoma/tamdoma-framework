# Brief: reject-literal-removal

## What

Delete `hasDataConsentReject` from `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`, the `CONSENT_LIFECYCLE_OPEN: ... simple_banner lacks data-consent-reject marker` print that calls it, and each require used only by it (`parseHtml`, `babelParser`, `traverse`, `isExecutableInlineScript` as of main). Retire the 2026-11-18 lesson that recorded this false line. The browser reject cases stay as they are.

## Why

The line prints on correct banners that wire reject as `'[data-consent-reject]'`, including the framework's own passing fixtures (#756), and the operator explains it at every finalize. It is a source-literal pin the consent-ad-signals design rejected. Where a reader of the marker exists (ad signals on), the browser probe already clicks the control and fails a missing or dead one; with ad signals off nothing reads the marker and the consent-ad-signals design lets such banners pass. (D L2)

## Done-criteria

1. The gate run on the consent-ad-signals `accept-pass` fixture (its script wires reject only through `closest('[data-consent-reject]')`) passes and its stderr holds no `lacks data-consent-reject marker`. Red on main. Proof: the leaf's own test of that fixture run. (B F5, D X1)
2. Every consent-ad-signals fixture with a missing or dead reject control, or a broken saved choice, still fails the gate under its existing named case or reason; the gate self-test and the emdash simple-banner gate run still pass. (B F5, D X1)
3. With ad signals off, the installed banner without a reject marker (`adsoff-pass`) still passes, with no `lacks data-consent-reject marker` line. (D X1)
4. `verify-script-execution.js` no longer parses inline scripts with Babel and requires no module that only `hasDataConsentReject` used.
5. `learnings/LESSONS.md` no longer holds the 2026-11-18 line about the reject-marker scanner, and `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md` ends with `Applied <YYYY-MM-DD> by <file:line>: <what stops it>`, in the same diff. (B F5, D L3)
