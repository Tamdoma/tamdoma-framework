# Brief: botpoison-csp-origins

## What
Make a Formspark form with Botpoison submit and return under the generated CSP on every static site:
- `formsContributions` in `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` keeps `https://unpkg.com` in script-src, adds `https://api.botpoison.com` to connect-src and drops `https://unpkg.com` from connect-src. Every declared form contributes form-action `'self'` beside its Formspark origin.
- The static CSP checker (`effective-policy.ts`) treats a form carrying `data-botpoison-public-key` as a fetch to `https://api.botpoison.com`, and reads the form's `_redirect` and `_error` targets as form-action requests.
- The existing load-time fill script of `forms/formspark`, which today fills only source fields, gains a step that rewrites the origin of `_redirect` and `_error` to `location.origin`, keeping absolute URLs.

## Why
Tamdoma/tamdoma-framework#246: the generated policy blocks the Botpoison SDK's call to `https://api.botpoison.com`, so Formspark rejects every submission as spam, and form-action blocks the post-submit redirect to the site's own thank-you and error pages. Projects work around it today with hand-written embed notes that hardcode a staging origin. With `'self'` and the origin rewrite, one build works on the workers.dev review host and on production with no domain in the policy.

## Done-criteria
1. For a forms.yaml with a Formspark entry using `spam_protection: botpoison`, the generated `_headers` policy has `https://unpkg.com` in script-src, `https://api.botpoison.com` and not `https://unpkg.com` in connect-src, and `'self'` beside the Formspark origin in form-action.
2. The static checker fails a built page whose form has `data-botpoison-public-key` when connect-src lacks `https://api.botpoison.com`, and fails a page whose `_redirect` or `_error` target is not covered by form-action. Both pass once the grants are present. Each check is shown failing on the code before the change.
3. In headless Chromium, a form emitted by `forms/formspark` and served from a non-production origin, with its Formspark POST answered by a real 302 to the rewritten `_redirect` (never a 200 stub), ends on `<that origin>` plus the emitted `_redirect` path (`/thank-you/?form=<form_key>` by default) with zero CSP violations, and its `_redirect` and `_error` fields hold that origin before submit.
