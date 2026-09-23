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

## Manual CSP Headers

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

### Relaxed for Third-Party Services

Derived from the analytics phase's `security.csp_hints`; edit that source, then reconcile this example.

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com https://lens.tamdoma.ai;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.googletagmanager.com; # fonts.googleapis.com only for a google <link> source
  img-src 'self' data: https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com *.workers.dev;
  font-src 'self' https://fonts.gstatic.com; # gstatic only for a google <link> source; provider-embed adds its own origins
  connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com https://lens.tamdoma.ai *.pages.dev *.workers.dev;
  frame-src 'self' https://www.googletagmanager.com;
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

```typescript
response.headers.set(
  'Strict-Transport-Security',
  'max-age=31536000; includeSubDomains'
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
