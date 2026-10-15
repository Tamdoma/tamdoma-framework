# botpoison-csp: slot A view

Main 28d1f011c, 2026-10-15. Written before reading B and C.

## Q1 SDK source

- The SDK has one outside origin. `@botpoison/browser@1.1.0` (unpkg redirect target, published 2026-10-13, 4257 bytes) calls only `https://api.botpoison.com` (POST `/challenge`, `/session`). No worker, blob, eval, wasm, iframe or inline style (read in scratch, 2026-10-15). So the page needs `connect-src https://api.botpoison.com` in both options.
- Current policy allows the SDK script from unpkg (`write-policy.ts:48` BOTPOISON_ORIGIN) and also puts unpkg in connect-src, which the SDK does not need.
- The unversioned unpkg URL floats. A new SDK release changes the code on live sites without review. The SDK throws "Upgrade @botpoison/browser" on an unknown challenge algorithm, so a pinned old copy can also break when Botpoison changes its server. Botpoison docs recommend NPM install and give no CSP or self-host guidance (botpoison.com docs, read 2026-10-15). No practitioner write-up found.
- Lean: keep unpkg, pin the exact version in the URL with SRI, and add `connect-src https://api.botpoison.com`. Drop unpkg from connect-src. Self-hosting removes one script origin but adds a vendored file the framework must update by hand, with the same break risk as a pin. Pinning with SRI gives the same review control with no new file.
- Risk of the pin: a Botpoison server change breaks submit until the pin moves. A failed challenge is visible as a form error, and the update is one URL and hash.

## Q2 form-action

- A Chromium 154 test (scratch, 2026-10-15) showed `form-action 'self'` blocks a cross-origin redirect after a same-origin POST, and form-action does not fall back to default-src. Firefox and Safari: LOW CONFIDENCE.
- Formspark redirects to `_redirect = <site_url>/thank-you/?form=…` and `_error = <site_url>/form-error/` (`_shared/subroutines/forms/formspark.md:76-85`). The POST itself goes to Formspark, so form-action must allow the Formspark submit origin and the redirect origin.
- write-policy writes one `/*` policy for every host (`write-policy.ts:380`). On the workers.dev review host, `'self'` is the workers.dev origin, while site_url is the production origin. So `'self'` alone breaks review-host submits, and the writer has no site_url to add (forms.yaml has no site_url field per `forms-config.md`).
- Lean: form-action lists the Formspark origin and the site_url origin, and the policy writer reads site_url from the project config that already holds it. Alternative: make `_redirect` relative so it lands on whatever host served the form. Formspark docs would need to confirm a relative `_redirect` works. Not checked.

## Carries

- "Ordering: analytics security-hints runs before forms exist" looks stale against the current blueprint. Not rechecked.
- Directive model has no worker-src (`directive-model.ts:31-43`). Not needed per the SDK read.

## Proof needed before handoff

One real submit on a review host and on a production-like host with the final policy: the challenge runs, the POST lands in Formspark, the browser follows the redirect. Chromium plus one of Firefox or Safari.
