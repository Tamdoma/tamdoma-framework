# CSP Security Guide

## Purpose

Configure Content Security Policy (CSP) headers to protect against XSS, clickjacking, and other injection attacks.

## Astro Native CSP (stable since Astro 6, baseline 7.3.3)

### Enable CSP

`security.csp` is the stable config key (verified against astro@7.3.3 types). `script-src` and `style-src` defaults come from Astro; list only additional directives plus any resource overrides.

**astro.config.mjs:**
```javascript
import { defineConfig } from 'astro/config';

export default defineConfig({
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https:",
        "font-src 'self'", // local, Fontsource, and system sources; a google <link> adds https://fonts.gstatic.com, provider-embed adds its origins
        "connect-src 'self'",
        "frame-ancestors 'none'",
      ],
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'"],
      },
    },
  },
});
```

### CSP with Adapters

For prerendered pages, enable static headers:

```javascript
import node from '@astrojs/node';

export default defineConfig({
  adapter: node({
    mode: 'standalone',
    staticHeaders: true,
  }),
  security: {
    csp: true,
  },
});
```

## Project CSP: the Contribution Model

Sites built by this pipeline do not hand-author a CSP header. Each producer declares typed CSP contributions — `{ producer, origin, directive, source, request_kind, applicability }` — and one pure compiler turns them into the production header:

- `analytics-config.yaml` carries `security.csp_contributions` (GTM, GA4, Clarity as declared)
- `forms.yaml` contributes each form's `action` origin and `'self'` to `form-action`, plus the Botpoison `unpkg.com` `script-src` and `api.botpoison.com` `connect-src` origins
- `font-delivery.json` (project root) and `src/offers/<slug>/font-delivery.json` contribute google `<link>` and provider-embed origins to `style-src`/`font-src` — the writer discovers them by name
- provider-embed notes contribute iframe/script/fetch origins; each note is written as `<project>/csp-embed-<provider>.json` and the writer discovers it by name
- `applicability: review` contributions never reach the output; review origins come only from the serve-time overlay

Before `astro build`, the build owner runs write-policy.ts on every static build with whichever contribution inputs exist (the sample lists all of them; an omitted flag is skipped). Font delivery notes and the output paths are not flags: the script discovers `font-delivery.json` at the project root and under `src/offers/*/`, and always writes `<project>/public/_headers` plus `<project>/csp-policy.json` (and `src/emdash/csp-policy.json` when `src/emdash/` exists). Passing one of the removed flags exits 2 naming it.

```bash
bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts \
  --project <project> \
  --analytics <analytics-config.yaml> \
  --forms <forms.yaml>
```

The `_headers` write owns only the marked region of `public/_headers` between `# tamdoma:headers:begin` and `# tamdoma:headers:end`: under `/*` the compiled CSP line plus the four baseline security headers `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Strict-Transport-Security: max-age=31536000`, then a separate `https://:version.:subdomain.workers.dev/*` rule holding only `X-Robots-Tag: noindex`, which keeps version and preview hosts on the workers.dev domain out of indexes, then a `/_assets/*` rule holding only `Cache-Control: public, max-age=31536000, immutable`. Lines outside the region are kept byte-exact; a file without markers is adopted by dropping its complete legacy signature blocks (the three rules above), and a foreign rule that collides with the region is refused before anything is written. An analytics-config `security.headers` map overrides those four baseline names, matched case-insensitively one line per name; `Content-Security-Policy`, `Content-Security-Policy-Report-Only`, `X-Robots-Tag`, and `Cache-Control` are refused with an error naming the file and the key. `csp-policy.json` holds `{ contributions, contributions_sha256, header }`. `astro build` copies `public/_headers` into `dist/` verbatim; deploy ships the built `dist/_headers` and recompiles nothing. The completed-build record binds `csp.header` from the built file and `csp.contributions_sha256` from the policy file. The `csp-freshness` check (`bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <project> --dist-root <dist> [--analytics <...>] [--forms <...>]`) runs through the gate registry on the build-verify route, which passes the bound analytics/forms inputs while the script discovers notes by name; it recomputes the fingerprint from the current inputs and exits `CSP_STALE` when it differs from the record. It also renders the expected `_headers` region from the current inputs and compares it with the marked region of `<dist_root>/_headers`, exiting `HEADERS_STALE` when the file is absent (reason `missing`), carries no markers (reason `no_region`), malformed markers (reason `malformed_markers`) or a differing region (reason `drift`); noncolliding foreign changes outside the region pass, and the compare runs even on a site with no inputs and no recorded `csp` block. Both mark the build evidence stale and return the site to the build owner. On EmDash projects the same run also writes `src/emdash/csp-policy.json` when `src/emdash/` exists; the worker imports it and sets `Content-Security-Policy` on every response it generates (redirects, 410s, handler fallthrough), except on `/_emdash` paths where an upstream CSP survives and the site policy is set only when the response carries none.

## Manual CSP Headers

Hand-rolled headers apply outside the pipeline; pipeline-built sites ship `public/_headers` per the section above.

### Middleware Approach

**src/middleware.ts:**
```typescript
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();

  // Add security headers
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self'", // local, Fontsource, and system sources; a google <link> adds https://fonts.gstatic.com, provider-embed adds its origins
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
});
```

### Platform-Specific Headers

**Vercel (vercel.json):**
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        }
      ]
    }
  ]
}
```

**Netlify (_headers):**
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
```

## CSP Directives Reference

| Directive | Purpose | Example |
|-----------|---------|---------|
| `default-src` | Fallback for other directives | `'self'` |
| `script-src` | JavaScript sources | `'self' 'unsafe-inline'` |
| `style-src` | CSS sources | `'self' 'unsafe-inline'` |
| `img-src` | Image sources | `'self' data: https:` |
| `font-src` | Font sources | `'self'` for local, Fontsource, and system; add `https://fonts.gstatic.com` for a google `<link>` (with `https://fonts.googleapis.com` in `style-src`); add provider origins for provider-embed |
| `connect-src` | Fetch/XHR sources | `'self' https://api.example.com` |
| `frame-src` | iframe sources | `'none'` |
| `frame-ancestors` | Who can embed this page | `'none'` |
| `object-src` | Plugin sources | `'none'` |
| `base-uri` | Base URL | `'self'` |
| `form-action` | Form submission targets | `'self'` |

## Common Configurations

### Strict CSP

```
Content-Security-Policy:
  default-src 'none';
  script-src 'self';
  style-src 'self';
  img-src 'self';
  font-src 'self';
  connect-src 'self';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
```

### With Third-Party Services

Compiled by write-policy.ts from producer contributions; not edited by hand. The rendered header is an output, never a source. Illustrative contributions (producers declare these; the compiler renders the header):

```yaml
security:
  csp_contributions:
    - { producer: gtm, origin: analytics-config, directive: script-src, source: "https://www.googletagmanager.com", request_kind: script, applicability: production }
    - { producer: gtm, origin: analytics-config, directive: frame-src, source: "https://www.googletagmanager.com", request_kind: iframe, applicability: production }
    - { producer: ga4, origin: analytics-config, directive: connect-src, source: "https://www.google-analytics.com", request_kind: fetch, applicability: production }
```

## Environment Variables

### Secure Storage

**Never commit secrets. Use environment variables:**

```bash
# .env (not committed)
DATABASE_URL=postgresql://...
API_SECRET=...
```

**Access in Astro:**
```typescript
const dbUrl = import.meta.env.DATABASE_URL;
```

### Server vs Client Variables

```bash
# Server-only (default)
SECRET_KEY=...

# Client-accessible (prefix with PUBLIC_)
PUBLIC_API_URL=https://api.example.com
```

## Other Security Headers

### Recommended Headers

```typescript
// Middleware
response.headers.set('X-Content-Type-Options', 'nosniff');
response.headers.set('X-Frame-Options', 'DENY');
response.headers.set('X-XSS-Protection', '1; mode=block');
response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
```

### Strict Transport Security (HTTPS)

Static builds get HSTS from `_headers`: `write-policy.ts` writes
`Strict-Transport-Security: max-age=31536000` as the fourth baseline header, with
no `includeSubDomains` and no `preload`, because the framework does not own client
subdomains. A client that owns its subdomains opts into `includeSubDomains`
through `security.headers`.

```typescript
response.headers.set(
  'Strict-Transport-Security',
  'max-age=31536000'
);
```

## CSRF Protection

Built-in CSRF protection in Astro 5.0+:

```javascript
// astro.config.mjs
export default defineConfig({
  security: {
    csrfProtection: true, // Default: true
  },
});
```

## Best Practices

1. **Start strict, loosen as needed** - Begin with `default-src 'none'`
2. **Avoid `unsafe-inline`** - Use nonces or hashes when possible
3. **Test with Report-Only first** - `Content-Security-Policy-Report-Only`
4. **Use HTTPS everywhere** - Enable upgrade-insecure-requests
5. **Audit third-party scripts** - Know what you're allowing
6. **Monitor CSP violations** - Use report-uri directive
