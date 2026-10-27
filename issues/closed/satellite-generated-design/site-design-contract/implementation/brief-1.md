# Brief U1: shared site-design validator, token-key import, save-check CLI, fixture packages

## 1. Goal

Build the single rule definition the whole-site design package uses (plan D1, D2, D9–D15, D8, D16-AREA): `site-design.ts` module, `tokens-css.ts` key-set import, `check-site-design.ts` CLI, and the two committed fixture packages.

## 2. Numbered acceptance criteria

From plan.md criteria 1, 2 (validator side), 3, 4, 7:

1. `validateSitePackage(packageDir, requiredKinds)` returns `SitePackageViolation[]` (`{rule, detail}`). A palette key outside `PALETTE_KEY_SETS` → `SITE_PACKAGE_PALETTE_KEY` naming the key and scheme. `sitePackageToTokensYaml(pkg)` runs the same palette validation and throws `SitePackageViolation` with the same rule id — the save check and the build-side conversion share one key definition.
2. `tokens-css.ts` `hexMap` calls and surface/foreground role literals import `TOKEN_SURFACE_KEYS`, `TOKEN_TEXT_KEYS`, `TOKEN_BORDER_KEYS`, `TOKEN_BRAND_KEYS`, `TOKEN_FOREGROUND_ROLES` from `site-design.ts`; its exported types/behavior (`parseTokensYaml`, `resolveHex`, `TokenHalt`) unchanged.
3. Scheme set exactly equals `meta.theme_mode`'s set: missing → `SITE_PACKAGE_THEME_MODE` naming the scheme; extra → `SITE_PACKAGE_THEME_MODE`. `theme_mode` ∈ `light|dark|both`, else `SITE_PACKAGE_MANIFEST`.
4. Font faces: basename must match `^(.+)-([a-z0-9]+)-(\d{3})-(normal|italic)\.woff2$` → else `SITE_PACKAGE_FONT_NAME` naming the file. Decoded weight/style are authoritative; manifest `files[]` entries declare `path`, `sha256` (verified → `SITE_PACKAGE_FONT_SHA`), `first_screen`; declared `weight`/`style` that disagree with the decode → `SITE_PACKAGE_FONT_NAME`. `FontFace` type carries `weight: number`, `style: 'normal'|'italic'`, `first_screen: boolean`, `path`, `sha256`.
5. Template coverage: each `requiredKinds` entry without `manifest.templates[kind]` → `SITE_PACKAGE_TEMPLATE` naming the kind. Manifest template keys may include only known kinds is NOT required — only sitemap coverage is.
6. Bindings: `{{name}}` text, `{{{name}}}` renderer-owned HTML. Every `{{…}}`-shaped occurrence must match the allowlist for that template (`PAGE_KIND_BINDINGS`) else `SITE_PACKAGE_BINDING` naming template file and binding text; unclosed/stray braces → same rule. Allowlist: chrome `{nav,body}`(html) + `{site.name,page.title}`(text); home `{body}`(html) + `{page.title,site.name}`; service/service_city/blog_post/about same as home; comparison/provider_review/topn_list home + `{items}`(html); contact `{body}`(html) + `{page.title,site.name}`; thank_you same as contact. Unknown kind → generic set `{body}`(html) + `{page.title,site.name}`.
7. Safety scan over every template and the two SVGs: `<script` in raw text → `SITE_PACKAGE_SCRIPT` naming file; attribute matching `/^on/i` → `SITE_PACKAGE_HANDLER` naming attribute + file; external reference (`http:`, `https:`, `//`, `javascript:`) in `href`/`src`/`xlink:href`/`data`/`cite`/`poster`/`formaction` attributes or `url(`/`@import` in text → `SITE_PACKAGE_EXTERNAL` naming file + reference. Exception: `<form action>` allows any value (B-contact; a `javascript:` action still trips nothing — noted for review).
8. Contact rule: the template for kind `contact` must hold exactly one `<form>` whose named `name`, `email`, `message` fields all exist → else `SITE_PACKAGE_CONTACT_FORM` naming the fault. Non-contact templates: forms unconstrained.
9. SVGs: `logo`/`mark` files must have `viewBox` → `SITE_PACKAGE_VIEWBOX` naming file; `<text` in `mark.svg` → `SITE_PACKAGE_MARK_TEXT`.
10. Structural: manifest parse/type errors → `SITE_PACKAGE_MANIFEST` naming the field (this includes `manifest_version !== 2`); every declared file (templates, chrome, stylesheet, logo, mark, font files, licence_path) that is absent → `SITE_PACKAGE_FILE_MISSING` naming path. Run palette/binding/safety/contact/svg checks only on files that parse/exist; a malformed manifest returns the manifest violation(s) alone.
11. Values: non-`#rrggbb` palette entries and `surface_foreground` refs outside the token key set → `SITE_PACKAGE_PALETTE_VALUE` naming the field; unknown palette group name (outside surface/text/border/brand/surface_foreground) → `SITE_PACKAGE_PALETTE_KEY`.
12. Contrast: per emitted scheme run `checkSatellitePairs` from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` over a doc `{meta:{theme_mode: scheme}, semantic:{colors:{[scheme]: row}}}`; findings → `SITE_PACKAGE_CONTRAST` naming scheme + pair detail. Skip contrast on schemes with palette violations.
13. `sitePackageHash(siteRoot)`: sha256, length-prefixed `name:len:bytes` over `manifest.json` then every declared file in canonical sorted order, missing declared file → throw `SitePackageViolation SITE_PACKAGE_FILE_MISSING`. Undeclared files ignored.
14. `parseSitePackage(jsonText)`: parse + shape-check, throws `SitePackageViolation` `SITE_PACKAGE_MANIFEST`, returns `SitePackage` where `files[]` entries carry decoded `weight`/`style` (decoded from basename).
15. `check-site-design.ts <site_root>`: package dir = `<site_root>/05-design-system/site-design`; reads `<site_root>/03-ia/sitemap.json` `pages[].page_kind` distinct set (missing → print `SITE_PACKAGE_SITEMAP` + path, exit 1); prints `rule: detail` per violation to stdout, exit 1; exit 0 quiet on pass.
16. Fixture packages at `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/` (theme_mode light) and `site-2/` (theme_mode dark, dark-only palette): full manifest_version 2 package, one template per sitemap kind (site-1: home service service_city about contact blog_post thank_you; site-2: home about comparison provider_review topn_list contact thank_you), logo/mark SVGs, `fonts/` woff2 stub + `OFL.txt`, `HAND-WRITTEN.md` label (undeclared). Palettes must pass `checkSatellitePairs` — lift rows verbatim from the real generator output (see Steps).
17. `.claude/skills/AREA.md`: one line for `site-design.ts` + `check-site-design.ts`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.test.ts` (the spec — your acceptance test, already committed red)
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts` (import target)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (`checkSatellitePairs`, `YamlValue`)
- `.claude/skills/_shared/libraries/homepage-design.ts` (pattern to copy: halt/error class, canonicalJson, length-prefixed push in `homepageDesignHash`)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (CLI pattern) and `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` (CLI exit pattern)
- `node-html-parser` usage: `.claude/skills/_shared/libraries/csp/effective-policy.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/site-design.ts` (new), `.claude/skills/dev-render-satellite/scripts/tokens-css.ts` (import swap), `.claude/skills/_shared/scripts/check-site-design.ts` (new), `test/fixture-network/homepage-chain/site-packages/` (new), `.claude/skills/AREA.md` (one line). Must land first: none. Shared test resource: fixture packages are also consumed by U4 (later wave) — do not move them.

Interfaces to export (exact names the test file imports): `parseSitePackage(jsonText: string): SitePackage`, `validateSitePackage(packageDir: string, requiredKinds: readonly string[]): SitePackageViolation[]`, `sitePackageToTokensYaml(pkg: SitePackage): string`, `sitePackageHash(siteRoot: string): Promise<string>`, `class SitePackageViolation extends Error { rule: string; detail: string }` (message should read `rule: detail`), `type SitePackage`, `type ThemeMode`, `PALETTE_KEY_SETS`, `TOKEN_SURFACE_KEYS`, `TOKEN_TEXT_KEYS`, `TOKEN_BORDER_KEYS`, `TOKEN_BRAND_KEYS`, `TOKEN_FOREGROUND_ROLES`, `PAGE_KIND_BINDINGS`.

`SitePackage` shape (manifest_version 2): `{manifest_version: 2, cycle, revision, repairs_used, theme_mode, direction, palette: Record<scheme, row>, fonts: [{family, role, licence, licence_path, files: FontFace[]}], templates: Record<kind,path>, chrome, stylesheet, logo, mark, acceptance}`.

`sitePackageToTokensYaml` emits the semantic shape `parseTokensYaml` reads: `meta.name` (use manifest `direction` or a fixed label), `meta.theme_mode`, `semantic.colors.<scheme>` = the palette row.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. `site-design.test.ts` is committed; if a case looks wrong after your code is correct, return a mismatch naming the case, why it's wrong, and the smallest correction.
- Do not build rendering, rendered checks, favicon, or font emission — renderer-package-cutover's scope.
- Do not touch `satellite-tokens.*`, `generate-satellite-tokens.ts`, `unit-outcomes.ts`, `record-homepage-chain.ts`, `run-fixture-network.ts` — other units.
- Do not add dependencies; `node-html-parser` and `js-yaml` are installed.
- Exception to any exclusion: a revised brief from A.

## 6. Ordered steps

1. Read the test file end to end; it is the contract.
2. `site-design.ts`: types, violation class, `PALETTE_KEY_SETS` (values from tokens-css.ts literals: surface base/card/elevated, text primary/secondary/muted/inverse, border default/subtle, brand accent/accentHover/onAccent, foreground roles body/heading/muted/link/inverse), `parseSitePackage` (structural only; weight/style decoded into FontFace), `validateSitePackage` (order: manifest → declared-file existence → scheme set → palette groups/keys/values → fonts → template coverage → bindings → safety → contact → svg shape → contrast), `sitePackageToTokensYaml`, `sitePackageHash`.
3. `tokens-css.ts`: replace the five literal lists with imports; keep behavior identical.
4. `check-site-design.ts` CLI.
5. Fixture packages: generate palette rows by running the real generator once (`bun -e "import {generateSatelliteTokens} from './.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts'; console.log(generateSatelliteTokens(<persona object with persona_id 'p00000011'>))"` — shape in `site-design.test.ts`), lift `semantic.colors.light` (site-1) / `dark` (site-2, dark-derived id `p00000006`) rows into the manifests, and copy the emitted `tokens.yaml` shape for reference only — do not commit tokens.yaml.
6. `AREA.md` line; run the targeted test; fix failures.

Advisory size: ~5 files + 2 fixture dirs, under 40 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

`akrogon run-check --name site-design -- bun test ./.claude/skills/_shared/libraries/site-design.test.ts`

## 8. Done-when, evidence and report

All tests in `site-design.test.ts` green via the command above; commit everything on this worktree's HEAD with message naming the unit; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
