This round settles whose brand the admin shows, what language it speaks, and how labels read to a client. Paths under the EmDash clone (`packages/`, `docs/`) or `.claude/skills/`, read 2026-09-29.

### 1 · Whose brand shows in the admin?

EmDash has four admin-only settings: `admin { logo, siteName, footerLabel, favicon }`. They don't change the public site (reference/configuration.mdx:614-636). The logo is a plain `<img>`, so an SVG site file works because it isn't served from media (admin/src/components/Logo.tsx:156-167, LoginPage.tsx:216-228, B,C). The tab title already uses `siteName` (core/src/astro/routes/admin.astro:29,98), so #3476 is fixed. The setup wizard uses the logo, and only the welcome pop-up still says "EmDash" (SetupWizard.tsx:620-629, WelcomeModal.tsx:102, B).

Research: operator · INTAKE "If the dashboard is customizable, for example logo of the agency that we are building this for, this also has to be counted in." · better-than-training · sources above · both peers chose client brand with an agency credit.

- **1a (recommended, A,B,C)** Client brand with an agency credit. `siteName` is the business name the build already has. `logo` and `favicon` point at the brand files the kit copies to `public/images/brand/` (media-asset-integration.md:129). `footerLabel` is the confirmed agency name, set once for the framework. The brand copy step can skip missing files with a warning (media-asset-integration.md:127-129), so the extension asks for a missing logo or favicon before writing the config (B). Changes go through code and Builds.
- **1b** Agency brand everywhere. Clients log into your brand, not their own.
- **1c** Client brand, with the agency credit hidden (`footerLabel: false`).

Pitfalls: there's one logo slot, so the light-background variant is used, and a check confirms it reads on the admin's colors (B,C). An SVG favicon gets a browser check (admin.astro:59-61, B). The leftover "EmDash" text in the welcome pop-up is accepted. Nobody forks the admin.

### 2 · Admin language, labels and the update banner

EmDash 1.0.1 has 29 enabled admin languages, including Serbian Latin but not Croatian (admin/src/locales/locales.ts:34-72). The language comes from a browser cookie, then the browser's language, then English. It isn't per user or per site (locales/config.ts:123-145, useLocale.ts:7-36, B,C). Field schemas declare dropdown options as plain strings (core/src/api/schemas/schema.ts:82,104,297, field-types.mdx:239, C). The editor can render a label (ContentEditor.tsx:2299-2316, B), but nothing found turns a string option into a label pair, which matches the field report's raw keys. The update banner is on by default (configuration.mdx:638-654).

- **2a (recommended, A,B,C)** Keep EmDash's language choice. The conversion writes collection, block and field labels in the client's working language. Dropdown options use readable values ("Ponedjeljak", not `mon`) that templates render as-is (C). A probe seeds one dropdown with value-and-label pairs, and if the admin shows the labels, fixed values with labels replace readable values (B). `updateCheck: false`, because upgrades are an agency release, not a client action (B,C). A Croatian client sees English, or picks Serbian Latin once per browser (C).
- **2b** Build and maintain a Croatian admin translation. It's an upstream contribution with ongoing upkeep, not a kit file (B,C).
- **2c** Force one language per site at login. That's custom code for a choice the picker already gives (C).

Pitfall: the language cookie is per browser. On a new device EmDash follows the browser's language list and falls back to English only when nothing matches (config.ts:125-143, B). Labels are checked in the dropdown, the selected value and list views before the client guide is written (B).

Reply `1a 2a`, or a numbered free-text answer.

Challenge check
- Dropdown labels: B found the editor renders labels. C showed the field schema only takes plain strings. Readable values are the default, and a probe decides whether labels work.
- Rebuttals (`admin-branding-rebuttal-{B,C}.md`) corrected: new-device language follows the browser (B), confirmed agency name and missing brand files (B), dropdown labels unproven (C).
- #3476 (tab title) is fixed in 1.0.1. Only the welcome pop-up text remains (B).
