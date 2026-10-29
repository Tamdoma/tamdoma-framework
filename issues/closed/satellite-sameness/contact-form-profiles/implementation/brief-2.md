# Unit 2 — design-prep contact_profile spec, upgrade selection, renderer bump

## 1. Goal

Plan decisions D5 + D6 + D7's version bump (leaf `contact-form-profiles`): the site-design spec carries the site's drawn `contact_pair` as `contact_profile`; `upgradeSiteIds` selects emitted design units pinned below `RENDERER_VERSION`; `RENDERER_VERSION` moves to `1.13.0` and the SKILL.md line follows.

## 2. Numbered acceptance criteria

1. `homepage-design-specs/<site>.yaml` gains `contact_profile`: `{field_profile, layout, fields}` where `fields` is the resolved profile's `ContactFieldDef[]`; `null` when the site has no contact page or an unresolvable `field_profile`.
2. `SITE_KEYS` in `check-design-instructions.ts` contains `contact_profile`.
3. `upgradeSiteIds` selects `designedSiteIds` whose build record pins below `RENDERER_VERSION` — a package on disk alone no longer selects a site, and a below-`PACKAGE_MIN_RENDERER` designed site is still selected. `PACKAGE_MIN_RENDERER` is not touched.
4. `RENDERER_VERSION = "1.13.0"` in `render-sites.ts`; `dev-render-satellite/SKILL.md` line "New sites use 1.12.1" becomes "New sites use 1.13.0".

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — spec object ~line 602, `writeSpec` ~387, `loadSitemap` import ~52, `upgradeSiteIds` block ~644-657, `designedSiteIds`.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS` ~line 23.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:81` — `RENDERER_VERSION`.
- `.claude/skills/dev-render-satellite/SKILL.md` — line ~141.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the committed tests this unit turns green: "the spec carries the site's drawn contact profile", "an unadmitted packaged site keeps its pin whatever its version", "an admitted site pinned below RENDERER_VERSION is listed for upgrade", plus the existing "admitted below-floor" test that must stay green.
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `CONTACT_FIELD_PROFILES` (currently 8 profiles; a parallel unit adds 8 more — your code must not assume a count).
- Skill folder `ponytail.md` in your instructions folder.

## 4. Change list and needed interfaces

**`design-prep.ts`**

- Import `CONTACT_FIELD_PROFILES` and type `ContactFieldProfile` (or `ContactFieldDef`) from `../../../workspaces/seo/satellite-network/lib/satellite-vocabulary` (match the existing `loadSitemap` import style).
- Where the spec is built (~602): resolve the site's sitemap — `loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'))` is already imported and used later at ~672 for chrome migration. Resolve `contact_profile` as:
  ```
  const contactPage = sitemap.pages.find((page) => page.page_kind === 'contact');
  const pair = (contactPage as (SitemapPage & { contact_pair?: ContactPair }) | undefined)?.contact_pair;
  const profile = pair === undefined ? undefined : CONTACT_FIELD_PROFILES.find((entry) => entry.id === pair.field_profile);
  ```
  Emit `contact_profile: pair === undefined || profile === undefined ? null : { field_profile: pair.field_profile, layout: pair.layout, fields: profile.fields }`. A second `loadSitemap` call at spec time is fine (it is already loaded later for chrome; reuse is acceptable but not required).
- `upgradeSiteIds` (~647-654): replace the `readPackage(siteRoot) === null && !designedSiteIds.has(siteId)` clause with `!designedSiteIds.has(siteId)` alone, and the bound from `versionLt(record.renderer_version, PACKAGE_MIN_RENDERER)` to `versionLt(record.renderer_version, RENDERER_VERSION)`. Update the preceding comment to say: only an emitted design unit selects a site, whose pin must sit below `RENDERER_VERSION`; a package on disk alone selects nothing; `PACKAGE_MIN_RENDERER` unchanged.

**`check-design-instructions.ts`** — add `"contact_profile"` to `SITE_KEYS`.

**`render-sites.ts:81`** — `export const RENDERER_VERSION = "1.13.0";`

**`SKILL.md`** — `New sites use 1.13.0.` (one-line change; the 1.12.0 paragraphs stay — they describe the package-floor mechanism).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: a planned test that is wrong or red returns a mismatch.
- Do not bump `PACKAGE_MIN_RENDERER` or touch `site-dist.ts`'s constant — frozen-bundle gating stays.
- Do not run `freeze-renderer.ts` — the bundle is a later unit; the bumped constant is intentional before the bundle exists.
- Do not add spec keys beyond `contact_profile`; do not reorder existing keys.
- Do not change the spec's other values or the handoff/prune logic.
- A mismatch names the conflict + evidence and returns instead of changing scope.

## 6. Ordered steps

1. `design-prep.ts`: profile resolution + `contact_profile` in the spec (criterion 1); `upgradeSiteIds` selection + comment (criterion 3).
2. `check-design-instructions.ts`: `SITE_KEYS` (criterion 2).
3. `render-sites.ts` + `SKILL.md` (criterion 4).
4. `bun install` in your worktree if `node_modules` is absent, then run the section-7 commands.

Advisory size: ~4 files, ~20 turns.

## 7. Commands

- `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — all green, including the three new tests.
- `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — green (the spec-shape test admits the new key).

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

All criteria green on the commands above; commit only the listed product files with a `feat(contact-form-profiles): ...`-style message (no Test-Change trailer — product files only). Return commit ID + report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
