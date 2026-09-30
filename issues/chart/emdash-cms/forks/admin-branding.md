# Admin branding

## Question
Q1. Whose brand shows in the admin (agency or client), given only `admin {logo, siteName, footerLabel, favicon}` exist and the setup wizard still says "Welcome to EmDash" (#3599) with a static tab title (#3476)?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- A,B,C: accept #3599 and #3476 gaps in iteration one.
- Field reports (A,B): no Croatian admin translation, and select fields show raw keys. Check real admin labels before writing the client guide (B F21).
- Merged round: `../slots/admin-branding-merged.md`, peer rounds `../slots/admin-branding-{B,C}.md`, rebuttals `../slots/admin-branding-rebuttal-{B,C}.md`.

## Taken
Operator 2026-09-29, verbatim: "1a | 2a |"
- 1a: `admin.siteName` is the business name, and `admin.logo` and `admin.favicon` point at the kit's `public/images/brand/` files. `admin.footerLabel` is the confirmed agency name, set once for the framework. The extension asks for a missing logo or favicon before writing the config. The light-background logo is used, with a contrast check and a browser check for an SVG favicon. The welcome pop-up's "EmDash" text is accepted. Foreclosed: 1b agency brand, 1c no credit.
- 2a: EmDash's own language resolution (cookie, then browser language, then English). The conversion writes collection, block and field labels in the client's working language. Dropdown options are readable values unless a probe proves value-and-label pairs show labels in the admin. `updateCheck: false`. Labels are checked in the dropdown, the selected value and list views before the client guide is written. Foreclosed: 2b Croatian catalog, 2c forced locale.

Operator 2026-09-29, verbatim: "n7 - yes, ok", answering the footer text "Built by MD Consulting".
- 1a refined: `admin.footerLabel` is per agency, since there are several agencies. It comes from the agency env variable `<LABEL>_EMDASH_FOOTER_LABEL`, for the first agency "Built by MD Consulting".

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - `select` with `validation.options` as value-label objects: seed validate and apply accept it, but every later `PUT` of that entry fails `VALIDATION_ERROR day_pair: Invalid input: expected [object Object]`. Result: 2a's default holds. Dropdowns use readable string values only, and value-label pairs are foreclosed.
- S2 Admin branding and toolbar. Local (2026-09-30). Identity: dev admin session and API tokens on copies of the probe fixture served by `astro dev` on 127.0.0.1, and `wrangler dev --local` for the built Worker. Versions: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro 7.3.5, wrangler 4.143.1, bun 1.4.2, Playwright 1.63.0. All tokens were revoked afterwards (list read-back empty) and the servers stopped.
  - `admin.logo` and `admin.favicon` render: `<link rel="icon" href="/probe-favicon.svg">` and `adminBranding {logo, siteName}`. Playwright found the logo `img` in the sidebar.
  - `toolbar: false` removes the toolbar for a signed-in admin. Signed-in Editor and anonymous pages were identical. `updateCheck: false` makes `GET /_emdash/api/admin/core-update` return `latest: null`, `checkedAt: null`.
  - Limits: `updateCheck: true` was not compared, because it makes a network call.
- S3 Labels in the admin views (2026-09-30). Setup: local `astro dev --host 127.0.0.1` on the probe fixture `scratchpad/a13b898fb051bd5b3/site-c`, the dev-bypass admin (role 50, token never printed), bun 1.4.2, no deploy and no Cloudflare call. Evidence: `scratchpad/a3dc3e6134a7f2328/evidence/`, no tokens.
  - Method: Playwright headless Chromium with locale `hr-HR` and trace on. Every request not to `127.0.0.1` was aborted, and none was attempted. The session came from `dev-bypass?redirect=/_emdash/admin`.
  - The fill seed labels are in Croatian. The `day_readable` select has options as a plain string array `["Ponedjeljak","Utorak"]`.
  - Results:
    - The sidebar showed "Stranice" and the "Offers" group with "Offer A".
    - The pages list view loaded (no "Collection not found") with columns Title, Status, Date and rows "O nama" and "Početna", both Published.
    - "Add block" opened the picker with "Tekstni odjeljak".
    - The select "Dan (tekst)" showed "Utorak". Its dropdown listed "Ponedjeljak" and "Utorak", and choosing "Ponedjeljak" made that the shown value. The change was not saved.
    - Screenshots: `evidence/lbl-1-sidebar.png`, `lbl-4-list-loaded.png`, `lbl-5-picker.png`, `lbl-6-options.png`, `lbl-7-selected.png`. The script is `evidence/labels2.mjs`.
  - Finding: a modal "Get Started" welcome dialog opens on each fresh page load. Until it is dismissed, role queries find only its buttons (the rest of the page is `aria-hidden`). The check must click "Get Started" first.
  - Supports: fork a13b898's run (#40) failed on the pages list when the seed held a value-label option object (`day_pair`). With string options only, the list loads.
  - Limits:
    - Local only. The traces were deleted because they held session cookies.
    - No admin UI string outside the seed labels was checked for locale.
  - Cleanup: dev servers stopped with `astro dev stop`, the fixture's `package.json`, `bun.lock`, seed and `astro.config.mjs` restored, probe routes, the local config and all `local-*` state deleted. Full list: `scratchpad/a3dc3e6134a7f2328/probes.md`.
