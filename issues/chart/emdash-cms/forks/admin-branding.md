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
