# Brief 3: finalize declared outputs + BaseLayout noIndex + LBW prose removal

## 1. Goal

Criteria 3 and 4. Criterion 3: declare JSON-LD (from schema-recommendations), `public/robots.txt` with the Sitemap line, and the 404 noindex rule as outputs of `finalize/page-assembly-finalize.md`; delete the prose bullets at `local-business-website.md` lines 936-941. Criterion 4: kit `BaseLayout` suppresses canonical and `og:url` under `noIndex`; robots meta lives only in the layout, never in page-level `slot="head"`.

## 2. Acceptance criteria

1. `page-assembly-finalize.md` frontmatter gains `outputs_written:` entries (path + description, the shape `validate-handoff-schema.ts` consumes) for `[output_path]/src/pages/404.astro`, `[output_path]/public/robots.txt`, `[output_path]/.indexability-intent.json`; the `outputs:` list gains `robots_txt`, `indexability_intent`, and `json_ld_routes` keys.
2. Finalize gains a step writing `public/robots.txt` (`User-agent: * / Allow: / / Disallow: /admin/ / Disallow: /api/` + `Sitemap: <site>/sitemap.xml`, site URL read from `astro.config.mjs` `site`) unless the file already exists (project override wins, same rule as 404).
3. Finalize gains a JSON-LD verification step: when `schema_recommendations_path` is bound, grep `src/pages/**` for `application/ld+json` and log per-route presence; emission stays in page assembly via `libraries/schema-graph-rendering.md` (SCHEMA_SPEC_UNCONSUMED halt unchanged).
4. `pattern-layout-template.astro`: `noIndex` emits `<meta name="robots" content="noindex" />` (bare, no `nofollow`) and suppresses the canonical `<link>` and `og:url` meta. Other OG tags stay.
5. Finalize 404 writer and archetype stamping switch from `<meta name="robots" content="noindex" slot="head" />` to `noIndex={true}` on `BaseLayout`; the "Do not use noIndex={true}" instructions invert to "always use `noIndex={true}`; never emit robots meta through `slot="head"`".
6. `libraries/seo-structured-data.md` Indexability Coupling section updated: `noIndex={true}` is the declaration path; page-level robots meta is prohibited.
7. `local-business-website.md`: delete the six bullets at lines 936-941 (JSON-LD, canonical tags, robots.txt/sitemap.xml, GTM, dataLayer, CSP headers); keep the `**Developer implements (across sub-phases):**` heading and the title-tags bullet at line 935.
8. `bun run test:sitemap-finalizer`, `test:nonindexable-archetypes`, `verify-404.js --self-test`, `verify-archetype-intent.js --self-test` pass (robots readers match `includes('noindex')`, so bare noindex stays on-contract).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (all steps; frontmatter `outputs:`)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` lines 25-95 (props, robots meta, canonical, og:url)
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` lines 236-275 (Indexability Coupling, robots.txt example)
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` lines 19-27 (`outputs_written` shape to copy)
- `.claude/workspaces/website/blueprints/local-business-website.md` lines 923-945
- `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js` + `scripts/verify-sitemap.js` (robots readers)
- `implement-issue/ponytail.md`

## 4. Change list

- `page-assembly-finalize.md`: frontmatter `outputs_written` (3 entries) + `outputs:` keys; new robots.txt step after Step 3; new JSON-LD verification step; Steps 3/5 rewritten to `noIndex={true}`; validation checklist updated.
- `pattern-layout-template.astro`: `{noIndex && <meta name="robots" content="noindex" />}`; wrap canonical link and `og:url` in `{!noIndex && ...}`.
- `seo-structured-data.md`: rewrite the coupling paragraph — `noIndex={true}` on BaseLayout is the sole declaration; it emits bare `noindex` and suppresses canonical/og:url; page-level `slot="head"` robots meta is prohibited.
- `local-business-website.md`: delete lines 936-941 bullets only.

## 5. Do-not

- Do not emit `noindex, nofollow` anywhere; the contract is bare `noindex` and the sitemap finalizer's `includes('noindex')` reader depends on it.
- Do not delete the `**Developer implements**` heading or the title-tags bullet; only the six listed bullets go.
- Do not add `outputs_written` for `forms.yaml` (it lives outside `output_path` and would break deliverable_dir parity).
- Do not touch `ecommerce-website.md`/`national-brand-website.md` prose — out of leaf scope; note it in the report.
- Return a mismatch instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Edit `pattern-layout-template.astro` (noIndex block + canonical/og:url suppression).
2. Edit `page-assembly-finalize.md` (frontmatter, robots.txt step, JSON-LD step, noIndex rewrite, checklist).
3. Edit `seo-structured-data.md` coupling section.
4. Delete the six LBW bullets.
5. Run the commands in §7.

Advisory size: 4 files, under 20 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`
`bun run test:sitemap-finalizer && bun run test:nonindexable-archetypes && node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test && node .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js --self-test`

## 8. Done-when, evidence and report

Frontmatter declares the outputs, robots.txt step exists with override rule, layout suppresses canonical/og:url under bare `noindex`, finalize uses `noIndex={true}` exclusively, LBW bullets gone, listed fixture tests pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
