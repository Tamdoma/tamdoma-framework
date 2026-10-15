# botpoison-csp: merged notes

Main 28d1f011c, 2026-10-15. Tags name the slots whose blind notes hold the line. "Checked" lines were verified by A after the merge.

## Q1 SDK source

- SDK 1.1.0 (the current unpkg redirect target) calls only `https://api.botpoison.com` (`/challenge`, `/session`), and needs no worker, blob, eval, wasm, iframe or style grant (A,B,C). Checked: A's SRI hash and B's SHA-256 are the same digest. C's byte count (4,358) differs from A and B (4,257) and decides nothing.
- Keep the SDK on unpkg in script-src, add `connect-src https://api.botpoison.com`, and remove unpkg from connect-src (A,B,C). Self-hosting is rejected: it adds a vendored file and build wiring and still needs the API origin (A,B,C).
- Disputed: pin the exact SDK version in the URL (A with SRI, B), or keep the floating URL Botpoison and Formspark document (C). C's reason: the SDK throws "Upgrade @botpoison/browser" when Botpoison rotates its challenge algorithm, so a pinned copy can stop every built site's forms until the pin moves. A and B's reason: the floating URL changes live site code with no review, and a new release could need a new origin that CSP blocks with no warning.
- The static CSP checker does not see Botpoison's runtime fetch, so a policy missing api.botpoison.com still passes (`effective-policy.ts:297-352` collectHtmlRequests, C). Fix: a form with `data-botpoison-public-key` adds a fetch request to the API origin, with a red test (C).

## Q2 form-action

- form-action has no default-src fallback, so the post-submit redirect needs its own grant (A,B,C). Chromium 154 test confirms a cross-origin redirect is blocked (A).
- `'self'` for every declared form, independent of Botpoison (B,C).
- Trap: `_redirect` and `_error` are built from site_url (`formspark.md:76-85`). On a workers.dev review host the redirect then goes to the production origin, which `'self'` does not match (A,B). C's claim that `'self'` works the same on review and production misses this.
- Checked: Formspark accepts a path in `_redirect` and "resolves it against the page the form was submitted from" (https://documentation.formspark.io/customization/redirection.html, read 2026-10-15). `_error` inherits `_redirect` when absent. The page does not say whether `_error` takes a path. The site sends `Referrer-Policy: strict-origin-when-cross-origin` (`dev-build-astro/kit/pattern-middleware.template.ts:64`), so Formspark receives the page origin. This makes path redirects plus `'self'` work on every host with no hostname in the policy (A).
- The static checker ignores `_redirect` and `_error` targets (`effective-policy.ts:347-349`, C). A browser test must answer the Formspark POST with a real 302, not a 200 stub (`INTAKE.md:340-343`, C).

## Proof before handoff (A,B,C)

A real browser submit with the generated headers on a review host and a production-like host: challenge and session calls succeed, the POST reaches Formspark, the redirect lands on the same host. Plus one rejected submit for `_error`, and one deliberately missing API origin that must fail (B). Use a disposable Formspark form with `_append=false` and no client notification (B). Firefox and Safari behavior: LOW CONFIDENCE (A).

## Not in this fork

- Who updates a pinned SDK version (B Q3), if pinning is chosen.
- Upload work must declare its own same-origin connect-src once an explicit connect-src exists (B Q4).
- Which disposable Formspark and Botpoison identity the proof uses, and its cleanup grant (B Q6).
