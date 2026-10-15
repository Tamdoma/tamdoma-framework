# Intake: check-accuracy

## Scope
Template extraction keeps FAQ headings and bold lead-ins, and render coverage, the meta plan summary, the schema guide and the font delivery check report only real defects.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #265 added by the new-seed grouping answer "1a | 2a |" the same day.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#242
- GitHub: Tamdoma/tamdoma-framework#243
- GitHub: Tamdoma/tamdoma-framework#252
- GitHub: Tamdoma/tamdoma-framework#253
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#265
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#242
# render-coverage reports image manifest fields and split label/body items as missing paragraphs

Source: Tamdoma/tamdoma-framework#242
URL: https://github.com/Tamdoma/tamdoma-framework/issues/242

Unverified intake.

## Observation
Observed 2026-10-13 on archival-aesthetics, test-verify route `render`, subroutine `verify/render-coverage`, release 02d7fcb8.

The runner exits 1 with `RENDER_PARAGRAPH_MISSING` on 13 of 15 routes (404:16, about:34, contact:30, home:88, services:33, each service page 37 to 43; 517 misses in total). Most misses are not prose:
- Image fields of the section data files are extracted as paragraphs: `16/9`, `center 55%`, `media-manifest-v1`, `none`, `cover`, and `linear-gradient(...)` overlay strings from `images[].treatment` and `images[].source`.
- Writer items of the form `Label: body` never match, because the component renders the label and the body as separate elements.

These two sources alone fail every route and hide the real text drops in the same report.

## Location
`.claude/skills/test-verify/subroutines/verify/render-coverage.md` and its runner. Output: `.spec/workspaces/website/logs/testing/test-verify/2026-10-13-archival-aesthetics-render-verify.md.render-coverage.json`.

## Reproduction
Run test-verify route `render` against a built site whose section data files carry `images[]` with `treatment` and `source` fields, and writer content with `Label: body` list items.

## Expected behavior
Image metadata fields are not treated as prose, and label/body items match when label and body render as adjacent elements, so only real text drops are reported.

## Urgency
The render phase cannot pass on a site using media-manifest images. Workaround: operator triage of every finding by hand.

## Source: Tamdoma/tamdoma-framework#243
# meta-plan-summary.js splits titles on escaped pipes and reads per-page detail blocks as extra plan rows

Source: Tamdoma/tamdoma-framework#243
URL: https://github.com/Tamdoma/tamdoma-framework/issues/243

Unverified intake.

## Observation
Observed 2026-10-13 on archival-aesthetics, test-verify route `render`, subroutine `verify/meta-content-coverage`, release 02d7fcb8.

`meta-plan-summary.js` produces an invalid plan from `.spec/workspaces/website/deliverables/testing/seo-planning/archival-aesthetics/meta-mapping.md`:
- It splits table cells on the escaped pipe `\|` inside titles such as `Botox in Fort Lauderdale \| Archival Aesthetics`.
- It reads the per-page detail blocks below the summary table (the table is lines 52 to 69) as 16 additional plan rows, which then contradict the summary rows.

The verifier fell back to parsing the summary table by hand.

## Location
`meta-plan-summary.js`, used by `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`.

## Reproduction
Run meta-content-coverage against a meta-mapping.md whose summary table escapes pipes in titles and which also carries per-page detail sections.

## Expected behavior
Escaped pipes stay inside their cell, and the plan has one row per page.

## Urgency
The meta coverage check cannot run unattended on this mapping format. Workaround: manual comparison against the summary table.

## Source: Tamdoma/tamdoma-framework#252
# extract-template-family drops faq heading and empties descriptions for "**Lead-in.** body" list items

Source: Tamdoma/tamdoma-framework#252
URL: https://github.com/Tamdoma/tamdoma-framework/issues/252

Unverified intake.

## Observation
Two projection gaps in `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, still present in release 54fb57865e2dd475e487320456f73af47f2a7e2b:

1. `case 'faq'` sets only `entry.items`. `.claude/skills/_shared/schemas/section-shape-contract.ts` lists `heading` for role `faq` in both `fields` and `component_props`, so every FAQ section renders with an empty title.
2. `splitTitleDescription` strips `**` first and then splits on `:` or `—`. Writer list items commonly have the form `**Lead-in.** body text`, with no colon. The whole item ends up in `title` and `description` is `''`.

A consumer patched both locally. For FAQ it sets `entry.heading = sectionHeading`. For list items it reads a leading `**...**` segment as the title and the rest as the description before falling back to the colon split.

## Location
`dev-build-astro` template-family data extraction (`scripts/extract-template-family.ts`, `applyRoleProjection` and `splitTitleDescription`).

## Reproduction
1. Write content with an FAQ section (H2 plus H3 questions) and a list section whose bullets are `**Title.** description`.
2. Run template-family extraction.
3. The FAQ entry has no `heading`. Each list item has the full text in `title` and an empty `description`.

## Expected behavior
FAQ entries carry the section heading as the contract requires. Bold lead-in items split into title and description.

## Urgency
Visible on built pages: FAQ sections lose their titles, and step or checklist items lose their descriptions or show the whole sentence as a title. Workaround: patch the script locally, which then shows up as a local edit on each framework update.

## Source: Tamdoma/tamdoma-framework#253
# SEO schema library recommends MedicalSpa, which is not a schema.org type

Source: Tamdoma/tamdoma-framework#253
URL: https://github.com/Tamdoma/tamdoma-framework/issues/253

Unverified intake.

## Observation
`.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` line 202 lists `MedicalSpa` as a schema.org type, and `https://schema.org/MedicalSpa` returns 404.

On archival-aesthetics:
- seo-planning chose `MedicalSpa` from that guide.
- dev-build-astro rendered it in `src/utils/schema.ts` on all 14 indexable pages.
- seo-validation flagged the organization entity as unrecognized (finding SCHEMA-001, High).

## Location
- Library: `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md`, line 202.
- Project: archival-aesthetics, observed 2026-10-14.
- Log: `.spec/workspaces/website/logs/testing/test-audit-technical-seo/2026-10-13-archival-aesthetics-seo-validation.md`

## Reproduction
1. Run SEO planning for a med-spa business, which picks `MedicalSpa` from the guide.
2. Build the site.
3. Validate the JSON-LD against schema.org.

## Expected behavior
The guide lists only valid schema.org types for med-spa businesses, e.g. `MedicalBusiness`, `HealthAndBeautyBusiness`, `MedicalClinic`, `DaySpa`.

## Urgency
Every page carries an organization entity that search engines don't recognize.

Workaround: the operator chose `["MedicalBusiness","HealthAndBeautyBusiness"]`, and the build was changed by hand.

## Source: Tamdoma/tamdoma-framework#265
# check-font-delivery reads font-family: var(--x) as a font name and halts mockup finalize with FONT_NOTE_STALE

Source: Tamdoma/tamdoma-framework#265
URL: https://github.com/Tamdoma/tamdoma-framework/issues/265

Unverified intake.

## Observation
The blocking font-delivery gate in design-create-mockup finalize (Step 6.6) fails with `FONT_NOTE_STALE` when a variant sets fonts through CSS custom properties. The checker regex `font-family\s*:\s*([^;}]+)` (`.claude/skills/_shared/scripts/check-font-delivery.ts:43`) captures `var(--font-body)` as the family name.

Output:
```
FONT_NOTE_STALE file=variant-01-oglasna-deska.html family=var(--font-body)
FONT_NOTE_STALE file=variant-01-oglasna-deska.html family=var(--font-heading)
FONT_NOTE_STALE file=variant-03-pismo-sosedom.html family=var(--f-read)
FONT_NOTE_STALE file=variant-03-pismo-sosedom.html family=var(--f-ui)
```
The variables resolve to families that are declared in each file's font-delivery note (Young Serif, Atkinson Hyperlegible Next, Literata, Schibsted Grotesk). No font is missing or swapped. A variant using literal family names passes.

## Location
`design-create-mockup` route `variant-finalize`, `check-font-delivery.ts`, advertising-landing-page blueprint, phase mockups-finalize.

## Reproduction
`bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir <mockups dir>` on any variant HTML whose CSS uses `font-family: var(--name)`. Reproduced 2026-10-15 on release 02952c8ef, 2 of 3 variants built by design-variant-batch.

## Expected behavior
The checker resolves `var()` to the custom property's value, or skips `var()` values, instead of treating them as family names.

## Urgency
Finalize halts for any variant that uses CSS variables for fonts, which builders produce on their own. Workaround: hand-edit the variants to literal family names, then rerun the gate.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #242 (A,B,C): the skip list at `data-extractor.ts:158-165` lacks image and treatment metadata, and typed values bypass MIN_PROSE_CHARS (C). Label and body: `blocks[].content` keeps the colon while the component renders separate elements (C). A real fixture must prove it (B). A negative fixture with real body text removed must still fail (B).
- #243 (A,B,C): splitMarkdownRow in `meta-mapping.js:8-10` splits escaped pipes. parsePageMappingTables (`:31-58`) adds rows from detail blocks, and backticked routes are not normalized (C). The summary table owns page membership and detail blocks only enrich (B,C).
- #252 (A,B,C): `extract-template-family.ts:389-391` builds faq without a heading, and `:301-306` strips `**` before splitting on `:` or em dash. Set the heading and split a leading bold title first.
- #253 (A,B,C): `schema-structured-data-guide.md:202` lists MedicalSpa. https://schema.org/MedicalSpa returned 404 (B, 2026-10-15). Remove it with no blanket substitute (B).

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #265 (A,B,C): see [font variables](forks/font-variables.md).
