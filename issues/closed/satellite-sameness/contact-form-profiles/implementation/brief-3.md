# Unit 3 — profile-aware contact-form contract, gates, instructions, fixture templates

## 1. Goal

Plan decisions D1 + D2 + the instruction side of D5 + D8 (leaf `contact-form-profiles`): `checkContactForm` checks the form against the site's drawn `ContactFieldProfile` (field names + required state); both gates resolve the profile from the sitemap contact page; the published rule text and its verbatim copies move together; the three committed fixture templates match their drawn profiles.

## 2. Numbered acceptance criteria

1. `validateSitePackage(packageDir, requiredKinds, contactProfile?)` — a contact template whose form carries exactly the profile's fields (present, `required` attribute iff `field.required`, no other `[name]` element, no duplicates) produces no `SITE_PACKAGE_CONTACT_FORM` violation.
2. Each difference produces `SITE_PACKAGE_CONTACT_FORM` naming it: `missing field <id>`, `unexpected field <name>`, `<name> appears more than once`-style duplicate detail, `field <id> must carry the required attribute` / `must not carry the required attribute`; `contactProfile === undefined` with a declared contact template produces a `SITE_PACKAGE_CONTACT_FORM` detail naming the profile (contains "profile").
3. Exactly-one-form and no-action-attribute violations keep their existing details and order (they precede profile checks).
4. `check-site-design.ts` resolves the profile from the sitemap contact page's `contact_pair.field_profile` and passes it; `site-package-render.ts` resolves it from `loaded.sitemapPages` and passes it — unresolvable/absent → `undefined` (validator emits the rule violation).
5. `SITE_PACKAGE_RULES` contact line is exactly: `SITE_PACKAGE_CONTACT_FORM: the contact template carries exactly one form matching the site's drawn contact field profile — every field the profile names present with its required state and no other named field — and no action attribute.` `CONTACT_FIELDS` and `SitePackageRuleFacts.contactFields` are removed.
6. `units/site-design.md` and `repairs/site-design-repair.md` re-embed the printed `SITE_PACKAGE_RULES` verbatim and gain a Reading-inputs line for `contact_profile` (`field_profile`, `layout`, `fields` with `id`/`label`/`type`/`required`: render `name`=<id>, `type` as the `type` attribute, `<textarea>` for `type: "textarea"`, `required` as the attribute's presence, `label` text beside the control, and no other named field).
7. Fixture templates match drawn profiles: `site-packages/site-1/templates/contact.html` fields `name`, `email`, `phone`, `message` (required on name/email/message only — `standard`); `site-packages/site-2/templates/contact.html` and `site-packages/site-2-repair/templates/contact.html` fields `name`, `email`, `phone`, `subject`, `message` (required on name/email/message only — `detailed`).

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.ts` — `CONTACT_FIELDS` ~86, `SitePackageRuleFacts` ~103, `ruleFacts` ~108, rule array ~155, `checkContactForm` ~475, `validateSitePackage` ~502 (contact hookup ~579).
- `.claude/skills/_shared/scripts/check-site-design.ts` — sitemap read ~27-51.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `validateSitePackage` call ~510, `loaded.sitemapPages`.
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `CONTACT_FIELD_PROFILES`, `ContactFieldProfile` (type-only import).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `repairs/site-design-repair.md` — fenced `SITE_PACKAGE_RULES` block + "Reading inputs".
- Fixture templates: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/{site-1,site-2,site-2-repair}/templates/contact.html`; sitemaps: `homepage-chain/seed/sites/site-{1,2}/03-ia/sitemap.json` (`standard` / `detailed`).
- Committed tests to satisfy: `_shared/libraries/site-design.test.ts`, `_shared/scripts/check-site-design.test.ts`, `dev-render-satellite/test/site-package-render.test.ts`, `design-satellite-homepage/test/design-instructions.test.ts`, `workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`.
- Skill folder `ponytail.md` in your instructions folder.

## 4. Change list and needed interfaces

**`site-design.ts`**

- Type-only import: `import type { ContactFieldProfile } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';`
- Delete `CONTACT_FIELDS`, `contactFields` from `SitePackageRuleFacts` and `ruleFacts`.
- Rule line replacement at the `SITE_PACKAGE_CONTACT_FORM` entry (exact text in criterion 5).
- `checkContactForm(rel, content, push, profile?: ContactFieldProfile)`: keep form-count and action checks first and unchanged; then `profile === undefined` → push `SITE_PACKAGE_CONTACT_FORM` with detail containing the word `profile` (e.g. `rel + ': contact page declares no resolvable contact field profile'`) and return; else per criterion 2 — for each profile field find elements with that `name`: none → `missing field <id>`; else check `hasAttribute('required')` against `field.required` with the named details; every `[name]` element whose name is not a profile field id → `unexpected field <name>`; any name value occurring on more than one element → a detail containing both the name and that it appears more than once (e.g. `rel + ': field ' + name + ' appears more than once'`). Keep details in the existing `rel + ': ...'` format.
- `validateSitePackage` gains optional third param `contactProfile?: ContactFieldProfile`; pass it into the existing `checkContactForm` call.

**`check-site-design.ts`** — after `kinds` is computed: find `page.page_kind === 'contact'`, read `contact_pair.field_profile` via a narrow cast (`page` elements are already validated objects), resolve `CONTACT_FIELD_PROFILES.find((entry) => entry.id === profileId)` (`typeof profileId === 'string'` guard), pass to `validateSitePackage`.

**`site-package-render.ts`** — same resolution from `loaded.sitemapPages` before the `validateSitePackage` call; pass the def.

**Both `.md` files** — replace the fenced rules block content with the printed new `SITE_PACKAGE_RULES` (generate with `bun -e 'import { SITE_PACKAGE_RULES } from "<abs path>/site-design.ts"; console.log(SITE_PACKAGE_RULES)'` after the library change); add the `contact_profile` Reading-inputs line (criterion 6) at each file's inputs section.

**Fixtures** — rewrite the three `contact.html` files, keeping each file's existing `<main>{{page.title}}{{{body}}}{{site.name}}` wrapper and `<form><label>…` structure: add/remove inputs so the field order matches the profile and `required` appears exactly on required fields.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: a planned test that is wrong or red returns a mismatch.
- Do not alter any other rule line, fact, or rule id — `SITE_PACKAGE_RULES` changes exactly one line.
- Do not add steering tokens to the `.md` files — the forbidden-token scan rejects `style_hints`, `section_list`, `layout_catalog`, wireframe/house-style wording; describe `contact_profile` mechanically.
- Do not change the validator's other checks or the render/`checkPackageRender` path.
- Do not touch `contactPair` draw code, `design-prep.ts`, `RENDERER_VERSION`, or frozen `renderers/` — other units own them.
- A mismatch names the conflict + evidence and returns instead of changing scope.

## 6. Ordered steps

1. `site-design.ts`: import, facts removal, rule line, `checkContactForm` profile logic, signature (criteria 1,2,3,5).
2. `check-site-design.ts` + `site-package-render.ts`: resolution + pass-through (criterion 4).
3. Fixture `contact.html` rewrites (criterion 7).
4. Both `.md` files: verbatim block + Reading-inputs line (criterion 6).
5. `bun install` if `node_modules` is absent, then run section 7.

Advisory size: ~7 files, ~35 turns.

## 7. Commands

- `bun test ./.claude/skills/_shared/libraries/site-design.test.ts` — all green.
- `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-content.test.ts` — all green.
- `bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts` — all green.
- `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — all green.
- `bun test ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` — all green (browser-backed; allow a couple of minutes).

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

All criteria green on the commands above; commit only the listed product/fixture/doc files with a `feat(contact-form-profiles): ...`-style message (no Test-Change trailer). Return commit ID + report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
