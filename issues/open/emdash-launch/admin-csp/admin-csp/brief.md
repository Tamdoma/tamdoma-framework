# Brief: admin-csp

## What
The kit Worker wrapper keeps a Content-Security-Policy the upstream response already carries on `/_emdash` and `/_emdash/...`, and sets the site CSP only when that response has none. Everything outside that namespace and the preview noindex are unchanged (A,B).

## Why
`wrapResponse` sets the site CSP on every response after the app runs (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:68`), so it replaces the CSP EmDash core 1.0.1 sets on admin responses (`node_modules/emdash/src/astro/middleware/auth.ts:304-338`) and the sandbox CSP on media files (`node_modules/emdash/src/astro/routes/api/media/file/[...key].ts:82-89`). On the kit test site that drops `img-src https: data: blob:`, `form-action 'self'` and the storage and registry origins (#274). Core leaves some responses without a CSP (setup HTML, public APIs, early errors, `auth.ts:100-303`), and those keep today's site CSP.

## Done-criteria
1. A `/_emdash/...` response that already has a CSP keeps it byte-identical, including a media response with `sandbox; default-src 'none'`.
2. A `/_emdash/...` response with no CSP gets the site CSP, as today.
3. `/_emdash-other`, `/` and other site paths get the site CSP and security headers as today. A non-canonical host still gets noindex.
4. In the existing Miniflare wrapper test, an upstream `/_emdash/admin` response carrying the pinned core's real `buildEmDashCsp` output (imported from `node_modules/emdash`) leaves the wrapper with that exact policy, `form-action 'self'` included.
