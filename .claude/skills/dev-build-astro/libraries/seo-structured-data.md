# SEO & Structured Data Guide

## Purpose

Optimize pages for search engines with meta tags, OpenGraph, JSON-LD structured data, sitemaps, and robots.txt.

For JSON-LD / structured-data generation, use this guide as fallback guidance only when no schema recommendations artifact is bound through the handoff. Meta tags, OpenGraph, sitemap, and robots.txt guidance remain primary.

## Meta Tags

### Basic SEO Component

**src/components/SEO.astro:**
```astro
---
import { pageUrl } from '../scripts/page-url';

interface Props {
  title: string;
  description: string;
  image?: string;
  canonicalURL?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
}

const {
  title,
  description,
  image = '/media/brand/og-default.jpg',
  canonicalURL = pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD),
  type = 'website',
  publishedTime,
  modifiedTime,
  noIndex = false,
} = Astro.props;

const siteName = 'Acme Corp';
const twitterHandle = '@acmecorp';
---

<!-- Primary Meta Tags -->
<title>{title}</title>
<meta name="title" content={title} />
<meta name="description" content={description} />
{noIndex && <meta name="robots" content="noindex" />}
{!noIndex && <link rel="canonical" href={canonicalURL} />}

<!-- Open Graph / Facebook -->
<meta property="og:type" content={type} />
{!noIndex && <meta property="og:url" content={canonicalURL} />}
<meta property="og:title" content={title} />
<meta property="og:description" content={description} />
<meta property="og:image" content={new URL(image, Astro.site).href} />
<meta property="og:site_name" content={siteName} />

{publishedTime && <meta property="article:published_time" content={publishedTime} />}
{modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}

<!-- Twitter -->
<meta property="twitter:card" content="summary_large_image" />
{!noIndex && <meta name="twitter:url" content={canonicalURL} />}
<meta property="twitter:title" content={title} />
<meta property="twitter:description" content={description} />
<meta property="twitter:image" content={new URL(image, Astro.site).href} />
<meta property="twitter:site" content={twitterHandle} />
```

### Usage in Layout

```astro
---
import SEO from '../components/SEO.astro';
---

<html>
<head>
  <SEO
    title="Home | Acme Corp"
    description="Building the future with innovative solutions"
    image="/media/brand/og-home.jpg"
  />
</head>
</html>
```

## OpenGraph Images

### Requirements

- **Minimum size:** 1200 x 630 pixels
- **Aspect ratio:** 1.91:1
- **Format:** JPG or PNG
- **Max file size:** 8MB (recommended < 300KB)

### Default Card

The default card `/og-image.jpg` is generated at `phases/site-media-publish` from the design tokens by `scripts/social-card.ts` (site name on the brand accent color, 1200x630). The blocking `sitemap-shape` gate checks every non-404 page's `og:image`/`twitter:image`: present, absolute, identical within each page, same-site, and resolving to a real JPEG/PNG at least 1200x630 and at most 8 MB.

### Dynamic OG Images

For dynamic pages, consider generating images at build time or using a service.

## JSON-LD Structured Data

### Organization Schema

```astro
---
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Acme Corp',
  url: 'https://acme.com',
  logo: 'https://acme.com/logo.png',
  sameAs: [
    'https://twitter.com/acmecorp',
    'https://linkedin.com/company/acmecorp',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+1-555-555-5555',
    contactType: 'customer service',
  },
};
---

<script type="application/ld+json" set:html={JSON.stringify(organizationSchema)} />
```

### Article Schema (Blog Posts)

```astro
---
const articleSchema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: post.data.title,
  description: post.data.description,
  image: post.data.heroImage,
  datePublished: post.data.pubDate.toISOString(),
  dateModified: post.data.updatedDate?.toISOString() || post.data.pubDate.toISOString(),
  author: {
    '@type': 'Person',
    name: post.data.author,
  },
  publisher: {
    '@type': 'Organization',
    name: 'Acme Corp',
    logo: {
      '@type': 'ImageObject',
      url: 'https://acme.com/logo.png',
    },
  },
};
---

<script type="application/ld+json" set:html={JSON.stringify(articleSchema)} />
```

### LocalBusiness Schema

**Important:** Use the most specific Schema.org subtype (e.g., `Plumber`, `Electrician`, `Dentist`) instead of generic `LocalBusiness`. See https://schema.org/LocalBusiness for the full list.

```astro
---
// Use specific type: Plumber, Electrician, HVACBusiness, Dentist, BeautySalon, etc.
const localBusinessSchema = {
  '@context': 'https://schema.org',
  '@type': 'Plumber',  // Not 'LocalBusiness' - use specific subtype
  name: 'Acme Plumbing',
  image: 'https://acme-plumbing.com/storefront.jpg',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '123 Main St',
    addressLocality: 'Springfield',
    addressRegion: 'IL',
    postalCode: '62701',
    addressCountry: 'US',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 39.7817,
    longitude: -89.6501,
  },
  telephone: '+1-555-555-5555',
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '08:00',
      closes: '17:00',
    },
  ],
};
---

<script type="application/ld+json" set:html={JSON.stringify(localBusinessSchema)} />
```

### FAQ Schema

```astro
---
import { md } from '../utils/markdown';

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: md(faq.answer),
    },
  })),
};
---

<script type="application/ld+json" set:html={JSON.stringify(faqSchema)} />
```

## Sitemap

### Install Integration

```bash
npm install @astrojs/sitemap
```

### Configure

**astro.config.mjs:**
```javascript
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://acme.com',
  integrations: [sitemap()],
});
```

### Indexability Coupling

A page's robots indexability and sitemap membership are one contract. Pages that
carry `<meta name="robots" content="noindex" />` in built HTML must not be listed in
the built sitemap. The consumer-local sitemap finalizer runs once inside
`astro:build:done`, reads rendered robots meta, removes noindex routes, and collapses
an unnecessary one-chunk sitemap index before the build completes.

Do not hand-edit `sitemap({ filter })` for page-level noindex exclusions. Declare
indexability with `noIndex={true}` on `BaseLayout`, let
the config/finalizer pair remove it from the built sitemap, and let
`verify-sitemap.js` fail if sitemap membership drifts.

`noIndex={true}` on `BaseLayout` is the sole declaration path for page-level
noindex. The layout emits the bare `<meta name="robots" content="noindex" />`
directive and suppresses the canonical link, `og:url` meta, and `twitter:url` meta. Page-level robots
meta through `slot="head"` is prohibited.

## Robots.txt

### Static Robots.txt

**public/robots.txt:**
```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: https://acme.com/sitemap.xml
```

### Dynamic Robots.txt

**src/pages/robots.txt.ts:**
```typescript
import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const robotsTxt = `
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${import.meta.env.SITE}/sitemap.xml
`.trim();

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
```

## Testing Tools

### Validation

- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Schema.org Validator](https://validator.schema.org/)
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
- [Twitter Card Validator](https://cards-dev.twitter.com/validator)

### Best Practices

1. **Unique titles per page** - Include primary keyword
2. **Descriptions under 160 chars** - Compelling with call to action
3. **One H1 per page** - Match with title tag
4. **Test OG images** - Use social debuggers
5. **Validate JSON-LD** - Use Schema.org validator
6. **Submit sitemap** - In Google Search Console
