Paths under the EmDash clone (`packages/`, `docs/`) or `.claude/skills/`, read 2026-09-29.

### 1 · Whose brand shows in the admin, and where do the values come from?

Research: better-than-training · reference/configuration.mdx:614-634 (`admin { logo, siteName, footerLabel, favicon }`, admin only), routes/admin.astro:29 (tab title is `${siteName} Admin`, #3476), packages/admin/src/components/Logo.tsx:156-167 (`BrandLogo` is a plain `<img src={logoUrl}>`, so an SVG site file works, it is a static asset, not media), LoginPage.tsx:216-228 (same logo on login), media Taken (logo and favicon are site files).

- **1a (recommended)** Client brand with an agency credit. `siteName` is the site name the build already has, `logo` and `favicon` point at the brand files the kit copies to `public/images/brand/` (media-asset-integration.md:129), and `footerLabel` is the agency name. All values come from `site-chrome.json` and the brand assets, so no new inputs.
- **1b** Agency brand everywhere. Editors log into "Agency CMS" for their own site.
- **1c** EmDash default. The one thing the operator asked to count in is missing.

Pitfalls: the wizard still says "Welcome to EmDash" (#3599), seen only by the agency admin. `logo` is a URL path into `public/`, which the brand copy step guarantees. One slot for light and dark, so the light-background variant is used.

### 2 · Admin language, labels and the update banner

Research: better-than-training · packages/admin/src/locales/locales.ts (32 locales, `sr-Latn` present, no `hr`), locales/config.ts:129-144 (locale cookie, then `Accept-Language` by base language, then English), useLocale.ts:8-36 (the picker writes a browser cookie, not a user field), field-types.mdx:239 (`select` options are plain values, no labels), configuration.mdx:636-654 (`updateCheck` on by default, `false` turns it off).

- **2a (recommended)** Leave locale resolution alone: a Croatian client gets English unless they pick Serbian Latin, which reads close enough. Collection, field and block labels are written in the client's language by the conversion script, since seed labels are free text. Select options are the value the visitor sees, so the mapping uses readable values ("Ponedjeljak", not `mon`) and templates render them as-is. `updateCheck: false` in the kit config, because updates are a framework release, not a client action.
- **2b** Ship a Croatian admin locale. It is a contribution upstream, not a kit file, and it slips.
- **2c** Force one locale per site through the cookie at login. Custom code for a choice the picker already gives.

Pitfalls: the locale cookie is per browser, so a new device shows English until chosen again. Select values are stored as entered, so renaming one later is a content migration.

Recommend 1a, 2a.
