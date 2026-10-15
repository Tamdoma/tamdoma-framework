# Rebuttal: `botpoison-csp` merge — Slot C

## Q2 `form-action`, bullet 4 (`botpoison-csp-merged.md:17`)

1. **Disputed line:** Q2 `form-action`, bullet 4 (`Checked: Formspark accepts a path in _redirect ... The site sends Referrer-Policy: strict-origin-when-cross-origin (dev-build-astro/kit/pattern-middleware.template.ts:64), so Formspark receives the page origin. This makes path redirects plus 'self' work on every host with no hostname in the policy (A).`)
2. **What is wrong:**
   - Static sites (`output: 'static'`) do not run Astro middleware at request time; `.claude/skills/dev-build-astro/kit/pattern-middleware.template.ts:64` is an unused SSR auth template, and `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:378-383` writes only `Content-Security-Policy` to `_headers`. While browsers default to `strict-origin-when-cross-origin`, privacy modes (`Referer` stripped) leave Formspark with no referrer to resolve a relative path against.
   - `.claude/skills/_shared/libraries/formspark/INDEX.md:94` explicitly requires absolute URLs (`_redirect and _error must be absolute URLs`), and as bullet 4 notes, Formspark's docs do not document path resolution for `_error`.
   - Every Formspark form already ships the load-time script `.claude/skills/_shared/libraries/formspark/source-fields.html:29-35` (`fillSourceFields()`), which rewrites `input[name="page_url"]` from build-time `<site_url><route>` to `location.href`.
3. **What it should say:**
   - Keep build-time `<site_url>` in `_redirect` and `_error` as the static fallback, and have `fillSourceFields()` in `.claude/skills/_shared/libraries/formspark/source-fields.html:29-35` rewrite `_redirect` and `_error` origins to `location.origin` at page load (or compare that against path-only `_redirect` + `_error` in the live review-host proof). That keeps `_redirect` and `_error` as absolute URLs (`INDEX.md:94`), works for both `_redirect` and `_error` even when `Referer` is stripped, and matches `form-action 'self'` on both `*.workers.dev` review hosts and production.
