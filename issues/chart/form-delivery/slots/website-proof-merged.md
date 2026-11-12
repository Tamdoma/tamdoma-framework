# Merged notes: website-proof (from the blind map returns map-A/B/C/D.md)

## Q1 Which browser submit transports does the website lane support?
- Static POST with the Botpoison SDK as sole submitter, as today: AJAX was retired by `issues/closed/formspark-static-lead/ajax-mode-retirement` (C,D; A agrees on inspection). No transport field, no `connect-src` grant for submit-form.com, no script-loaded Botpoison detector (C,D). The #587 consumer's AJAX came from a free-text handoff objective, off contract.
- Two transports, static plus a kept AJAX branch with its own CSP contribution (B). Reason: existing consumer AJAX forms keep their behavior. Cost: a schema branch and a doubled matrix for every CSP and validation change (C).

## Q2 What proves a submit before production, and where is it attached?
- One browser run over the built `dist` served with the shipped `_headers` (not a plain static server), headless Chromium: fail on any `securitypolicyviolation`, and submit each form with the provider request intercepted, asserting exactly one request leaves to the declared action (A,B,C,D). Reuse the existing Playwright fixture under `_shared/subroutines/validation/fixtures/formspark/`, with the policy taken from the shipped headers instead of a copied literal (B).
- Attachment: at the deploy preflight every route passes before production (A); on the built site for any route leading to handoff (D); on every form-bearing build and targeted form edit (C); a shared completion closure for full and targeted routes (B).
- Targeted route: a trigger list forcing write-policy and csp-freshness (C) or a shared closure (B), against no classifier, with the run as the single catch whose failure names the declaration to fix (D, A).
- Pitfall: Chromium may apply CSP before the interception point, so a blocked request never reaches the handler (D): the leaf confirms which layer sees it and counts violations from the page event, not from interception.
- Pitfall: a live submission every run spends quota and Formspark ignores an exact repeat within 60 seconds (D): the standing run never submits live.

## Q3 What about `no-raw-formdata` (multipart discarded)?
- The library rule is `observed-behavior` pinned 2026-07-02; the vendor troubleshooting page now lists multipart as accepted (C,D, read 2026-11-12). Settle with one urlencoded and one multipart POST to the N3 test form before any check relies on it (B,C,D). Until then, nothing new asserts encoding.
- C proposes a separate leaf that re-pins `INDEX.md` from the recorded replies; D likewise (L3), and says the browser run does not depend on it.

## Other
- Baseline `form-action 'self'` (C): rejected by A because the browser run already catches a declared policy blocking an undeclared form, and without a declaration nothing blocks in production.
- `form-integration.md` Step 6a "do not submit live" and its fallback split may go once the intercepted run exists; check what reads the fallback verdict first (D, B).

## Where slots differ
- Q1: static only (A,C,D) against two transports (B).
- Q2 attachment: deploy preflight (A), any handoff route (D), build plus targeted edit (C), shared closure (B).
