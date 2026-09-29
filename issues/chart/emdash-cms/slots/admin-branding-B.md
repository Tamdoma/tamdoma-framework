# Admin branding B

Evidence paths use `A` = EmDash `packages/admin/src/`, `C` = `packages/core/src/`, `D` = `docs/src/content/docs/`. Inspected relevant source matches 1.0.1. No deployment or browser proof performed.

## Q1: Brand

**O1, recommended:** client identity with an agency credit. Generate `admin.siteName` from the same approved business name used by the site, `admin.logo` and `admin.favicon` from its existing public asset paths, and `footerLabel` from the confirmed agency name. Keep these four build-time values in the EmDash config. No duplicate uploads or branding database. Later branding changes follow the agency code/Builds path.

**O2:** agency logo/name/favicon throughout, supplied from agency branding assets rather than inferred from client files. Appropriate when the agency wants a common CMS identity.

**O3:** client identity without agency credit, using `footerLabel:false`.

**F1:** An SVG site-file logo works through the ordinary `<img src={logoUrl}>` path, bypassing media-upload restrictions (`A/components/Logo.tsx:156–164`). Verify correct MIME, unauthenticated availability, sizing and dark/light contrast. SVG favicon is a separate browser check: configured `admin.favicon` does not receive an explicit MIME type (`C/astro/routes/admin.astro:59–61`).

**F2:** The cited gaps are partly outdated. The tab title uses `${admin.siteName} Admin` (`C/astro/routes/admin.astro:29,98`). Setup uses the configured logo and generic setup headings (`A/components/SetupWizard.tsx:620–629`). `WelcomeModal.tsx:102` still says EmDash. Accept residual product text; do not fork the admin for complete white-labeling. Branding does not change public identity (`D/reference/configuration.mdx:614–636`).

## Q2: Language, labels and updates

**O4, recommended:** supported admin language plus deliberately written collection, block, field and option labels. Disable the core notice with `updateCheck:false`; agency upgrade checks belong in operations (`D/reference/configuration.mdx:638–654`).

Enabled locale codes: `en`, `ar`, `eu`, `bn`, `ca`, `zh-CN`, `zh-TW`, `cs`, `da`, `nl`, `en-GB`, `fa`, `fr`, `ka`, `de`, `hi`, `hu`, `id`, `ja`, `nb`, `pl`, `pt-BR`, `sr-Latn`, `es-419`, `es-ES`, `sv`, `th`, `tr`, `uk`. Korean exists but is disabled; pseudo is development-only. Croatian is absent (`A/locales/locales.ts:34–72`).

**F3:** Selection is browser-local: supported `emdash-locale` cookie, then matching Accept-Language, then English. It is not a per-user database preference or the site's content locale. Croatian-only preferences fall through to English; another supported browser preference can win (`A/locales/config.ts:123–145`, `useLocale.ts:7–25`).

Select labels are supported in entry and block controls; raw keys are not inevitable (`A/components/ContentEditor.tsx:2299–2316`, `BlockKitFieldWidget.tsx:101–110`). Seed stable machine values with readable labels and help text in the client's working language. These authored labels are separate from shell translations. Check dropdown, selected value and list view before writing the guide.

**O5:** commission a Croatian catalog separately if English/another supported language is unacceptable. This adds translation maintenance, so it should not become an implicit extension dependency.
