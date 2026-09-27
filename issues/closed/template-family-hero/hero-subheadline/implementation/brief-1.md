# Implementation brief-1: hero split plus negative fixtures

## 1. Goal

Implement the hero lead split in `extract-template-family.ts` and the two negative fixtures so `fail-shape-mismatch` reaches its FAQ mismatch and the new empty-hero case halts on `subheadline`. Plan decisions D1, D2, D3, D4 (fail-shape-mismatch part), D6, D8 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/template-family-hero/hero-subheadline/plan.md`.

## 2. Numbered acceptance criteria

1. `case 'hero'` sets `heading` from H1, `subheadline` to the first lead paragraph or `""`, `body` to remaining paragraphs joined with `\n\n` or `""`, using `(lead?.body ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0)`. Inline markdown is kept verbatim.
2. `case 'hero'` overwrites `entry.blocks` with one `{ content, shape: "body-prose" }` per remaining paragraph in order and no heading, plus preserved H3 blocks after them. Zero remaining yields no paragraph blocks. The generic `units.map` builder is unchanged.
3. `fail-shape-mismatch/compositions/service.json` hero section carries `"props": { "eyebrow": "Acme Home Services" }` and no `subheadline` prop.
4. New case `fail-hero-no-subheadline/` exists with `fixture.json` (family `services`, `expectStatus: fail`, `expectIncludes: ["SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline"]`), `compositions/service.json` (one hero section with the D4 eyebrow prop, no `subheadline` prop), and `writer/service-pages/plumbing.md` (H1 present, empty hero section, standard service frontmatter).
5. `bun run test:extract-template-family` prints `[PASS]` for `fail-field-empty`, `fail-hero-no-subheadline`, and `fail-shape-mismatch`. `pass-three-families` still fails at this point; that is owned by brief-2, not this worker.
6. `fail-field-empty` files are untouched and its run still halts on `plumbing/hero:hero:heading`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/template-family-hero/hero-subheadline/plan.md` (D1, D2, D3, D4, D6, D8 — binding)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (hero case ~316-319; generic blocks ~436-443; prop merge ~450-453; required-field loop ~461-467)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero entry 123-131; halt order is `required_fields` order)
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (case-dir contract)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/` (composition, writer, fixture shapes to copy)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/writer/service-pages/plumbing.md` (frontmatter shape to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `extract-template-family.ts`: edit only `case 'hero'` inside `applyRoleProjection`. Signature is `applyRoleProjection(entry, role, sectionMarkdown, units, sectionHeading, heroHeading)`; lead is `units.find(u => !u.h3)`, H3 units are `units.filter(u => u.h3)`. Paragraph blocks use literal shape `"body-prose"`.
- `fail-shape-mismatch/compositions/service.json`: add `props` to the order-1 hero section only; leave the faq section untouched.
- `fail-hero-no-subheadline/fixture.json`: `{ "families": [{ "family": "services", "composition": "service.json", "expectStatus": "fail", "expectIncludes": ["SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline"] }] }`.
- `fail-hero-no-subheadline/compositions/service.json`: `{ "$schema": "template-composition-v1", "templateType": "service", "contentArea": { "sections": [{ "order": 1, "component": "comp-hero-service", "shape": "hero", "content_mapping": "hero", "props": { "eyebrow": "Acme Home Services" } }] } }`.
- `fail-hero-no-subheadline/writer/service-pages/plumbing.md`: frontmatter `page_type: service`, `slug: plumbing`, `route: /services/plumbing/` plus the standard header lines; H1 `# Plumbing Services in Harrison`; `<!-- section: hero -->` immediately followed by no paragraph text, then `<!-- METADATA -->` and a handoff note. Empty lead yields `subheadline: ""` so the required-field loop halts on `subheadline` after heading and eyebrow pass.

## 5. Do-not, reasons and exceptions

- Do not touch `pass-three-families/`, `package.json`, or `section-shape-contract.ts` — owned by brief-2 or frozen by D8; exception: revised brief from B.
- Do not edit other `applyRoleProjection` cases, `detectShapeKind`, `splitUnits`, or the generic blocks builder — criterion 6 requires non-hero output byte-identical; exception: revised brief.
- Do not add a `subheadline` composition prop anywhere or a writer-only check — D3 keeps the uniform prop rule and the held boundary stays excluded; exception: revised brief.
- Do not add hero CTA projection — trailing CTA lines stay unprojected per D8; exception: revised brief.
- Do not weaken `expectIncludes` or delete fixtures to pass — repair the data; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: scope stays in this brief so brief-2 lands cleanly; non-hero bytes stay identical so criterion 6 holds; the prop rule and CTA exclusion are locked design, not worker choice.

## 6. Ordered steps

1. Run `bun run test:extract-template-family`; capture the red output (`fail-shape-mismatch` halting on `hero:eyebrow`) per criterion 5 baseline. Paste output.
2. Edit `case 'hero'` per criteria 1-2.
3. Edit `fail-shape-mismatch/compositions/service.json` per criterion 3.
4. Create the three `fail-hero-no-subheadline/` files per criterion 4.
5. Run `bun run test:extract-template-family`; expect `[PASS] fail-field-empty`, `[PASS] fail-hero-no-subheadline`, `[PASS] fail-shape-mismatch`, then a `pass-three-families` failure naming a hero field. Paste output. Confirm no `hero:` code appears in the `fail-shape-mismatch` output and `fail-field-empty` still names `hero:heading`.
6. Run the §7 changed-test command.

Advisory size: about 5 files and under 25 turns.

## 7. Commands

Changed tests: `AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

Criterion checks: `bun run test:extract-template-family`.

## 8. Done-when, evidence and report

Criteria 1-6 verified; red output from step 1 and partial-green output from step 5 pasted; changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
