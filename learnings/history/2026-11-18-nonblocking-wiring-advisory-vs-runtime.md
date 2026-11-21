# Wiring advisory versus observed behavior

Date: 2026-11-18. Judgment Nit from consent-ad-signals review B (N1).

## Case

The runtime verifier emitted `CONSENT_LIFECYCLE_OPEN ... lacks data-consent-reject marker` for the committed accept-pass page. Its inline handler uses `[data-consent-reject]`, while `hasDataConsentReject` compares a StringLiteral with bare `data-consent-reject`. The actual DOM control and reject behavior work. The diagnostic is nonblocking.

## Evidence

Source: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:197` and `.claude/skills/dev-build-astro/test/consent-ad-signals/accept-pass/dist/index.html`.

Initial head: b7d843f316805371047adabc365de425287df261. Repair re-check head: 42a855bc812edef8161ccba9d9d609d3f078a0c6.

`check review-b-saved-banner: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/consent-ad-signals/consent-ad-signals/implementation/check-review-b-saved-banner-1795023114206-1237185.log` records the advisory and real accept/reject interactions. Read with `akrogon log`. F1's separate saved-banner defect was repaired; the warning remains a distinct nonblocking concern.

`check fix-f1-consent-ad-signals: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/consent-ad-signals/consent-ad-signals/implementation/check-fix-f1-consent-ad-signals-1795023867829-1656682.log` passes 16 tests including the repaired behavior.

## Learning

Judge a wiring advisory against the emitted control, actual handler construction, and runtime outcome before treating it as a lifecycle failure. A source-literal finding can disagree with working DOM behavior. This lesson concerns the review decision and its evidence, rather than a fixed-pattern guard. The advisory did not refuse valid work, so no removal intake is filed. Promotion requires evidence of a blocking consumer or incorrect repair driven by the warning.

Applied 2026-11-21 by .claude/skills/dev-build-astro/scripts/verify-script-execution.js:413: the local-dist branch ends after the HTML existence check. Removing hasDataConsentReject and its CONSENT_LIFECYCLE_OPEN marker print stops the advisory on every reachable path.
