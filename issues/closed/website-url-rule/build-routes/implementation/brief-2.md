# Brief 2: U2 dev-build-astro route instructions (plan D1-D7)

## 1. Goal
The dev-build-astro instructions write one root rest route file per named template family, `src/pages/[...<param>].astro`. Each file emits the family's members at their writer-manifest IA routes, and step 8 records that IA route. No owned link builds a `/services/` href from a slug. Route examples show root service slugs and the hub at `/services` (plan D1-D7, criteria 1, 2 and 6).

## 2. Numbered acceptance criteria
1. In `page-assembly.md`, Named Template Types step 2 and the Page File Strategy Gate named-family row name `src/pages/[...<param>].astro`, with this definition:
   - `<param>` is the family key `family-membership.ts check` prints (the template composition's `templateType`, lowercased) with every character outside `[A-Za-z0-9]` replaced by `_`. Example: `service-location` gives `[...service_location].astro`.
   - Params are assigned over the family keys in sorted order. A param already taken gets the first free numeric suffix from 2 (`service_location2`).
   - One family per route file.
   - Astro refuses a hyphen in a param name, which is why hyphens become `_`.
2. Step 2 continued: `getStaticPaths` inlines the family's resolved members (template composition `pages[]`) as `{ unit_id, route }` pairs. `route` is that unit's writer-manifest `route` (`loadWriterManifest`). It returns `params: { <param>: <route without leading and trailing slashes> }`. Data loads by `unit_id` from the approved mirror. Rewrite the worked `.astro` example below step 8 to this shape, with imports relative to `src/pages/` (`../layouts/`, `../components/`, `../data/`). Also fix the `_section-map` usage example's import depth (`../data/services/_section-map`).
3. Step 8: `route` is the member's writer-manifest route verbatim, not derived from the collection prefix. `sources` holds the root rest route file, the data file and the template (non-null, sorted).
4. Add one line near step 3: collection names and `src/data/<family>/` folder names are data names and say nothing about routes.
5. In `whole-skill-default.md`:
   - The Membership branching named-family bullet says to write the family's root rest route file per page-assembly Named Template Types step 2. Use a relative link `[page-assembly subroutine](page-assembly.md)`. Do not tell it to use `[slug].astro`.
   - The Post-Page-Write Render Coverage Audit item 2 lists dynamic-route template pages as `[...<param>].astro`.
6. Service Page Template in `whole-skill-default.md` (around line 915-1060):
   - The file becomes `src/pages/[...service].astro`, with imports `../layouts/Layout.astro` and `../data/services/_registry`.
   - `getStaticPaths` reads registry `{ slug, route }` pairs taken from the writer manifest, for example `listServiceRoutes()`, and emits `params: { service: route.replace(/^\/+|\/+$/g, '') }` with `props: { slug }`. It loads the service by slug.
   - The Related Services section imports `serviceRoutes from '../data/shared/service-family-routes.json'` (shape `Array<{ id, slug, label, href, isFeatured? }>`). It renders `serviceRoutes.filter((r) => service.relatedServices.includes(r.slug))` with `href={r.href}` and `{r.label}`.
   - No href is built from a slug anywhere.
   - Keep the registry section of the file consistent: if it shows `listServiceSlugs` and the `_registry.ts` example, add or adjust the route-pair export so the example works.
7. Examples, root slugs, hub at `/services`:
   - `whole-skill-default.md` manifest example `route: /services/exhaust-fan-installation` becomes `/exhaust-fan-installation`.
   - `content-separation-patterns.md` line 36 "`/services/[slug]/`" becomes "dynamic route families (members at their IA routes)". The hrefs `/services/plumbing/`, `/services/electrical/` and `/services/hvac/` become `/plumbing/`, `/electrical/` and `/hvac/`, keeping their trailing-slash style.
   - `shared-data-prepass.md` href `/services/plumbing` becomes `/plumbing`. The page-route-slug example becomes `` (`/bed-bugs/amherst-ny` -> `bed-bugs-amherst-ny`; ...) ``.
   - `src/data/services/...` data folder paths stay as they are.
8. No URL rule prose is added anywhere. Data folder names stay.
9. Planned test (committed; do not edit): `.claude/hooks/tests/build-routes.test.ts` describe "criteria 1, 2, 6: owned instruction text". After U2 alone, the cases "no owned file names a collection-prefix family route file", "no owned file builds a /services/ href from a slug" and "page-assembly step 2 and the Page File Strategy Gate name src/pages/[...<param>].astro" must pass. The case "Q4 example files show no main service under /services/<service>" may still list hits only in write-content and design-create-compositions files, which another worker owns. It must list no hit in your four files.

## 3. Read-first list
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` lines 130-150 and 233-332
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` lines 157-162, 380-392, 515-600 (registry), 915-1080
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` lines 80-100 and 160-175
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` lines 20-150
- `.claude/skills/_shared/scripts/family-membership.ts` lines 194-226
- `.claude/hooks/tests/build-routes.test.ts` (the proof)
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owned paths: `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md`, `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`. No prerequisite. No shared test resource. The U4 stage-10 re-record later loads `page-assembly.md`, so the step-2 text must be clear enough for a model to write `src/pages/[...service].astro` from a spec with per-member routes.

## 5. Do-not, reasons and exceptions
- Do not edit `kit/emdash/*`, `kit/README.md`, `kit/quickref.md` or `test/route-source-fixtures/*`. They belong to leaf emdash-routes or are a deliberate bad case (LR-6).
- Do not change any script or blocking check (`DUPLICATE_ROUTE`, `checkCompositionParity`, Check 18, href gate). Signpost 4a says this leaf changes no blocking check.
- Do not edit tests or fixtures. They are locked, and a red planned test is a mismatch you return to A.
- Do not write URL rule prose (how the IA chooses routes). It belongs only in arch-create-ia `kit/contracts.md` (Q4).
- Do not touch files outside the four owned paths.
- Exception: a revised brief from A.
Reasons restated: other leaves own emdash, the leaf changes no checks, tests are locked, rule prose has one home, and paths are owned. The only exception is a revised brief from A.

## 6. Ordered steps
1. `page-assembly.md`: gate row, step 2, data-name line, step 8, worked example (criteria 1-4).
2. `whole-skill-default.md`: Membership branching, manifest example, Service Page Template plus registry, audit item 2 (criteria 5-7).
3. `content-separation-patterns.md`, `shared-data-prepass.md` examples (criterion 7).
4. Run section 7. Read your diff once for criteria 3, 4, 6 and 8.
5. Commit with the message `docs(dev-build-astro): root rest route file per named family (build-routes D1-D7)`. Do not add a co-author line.
Advisory size: 4 files, under 20 turns.

## 7. Commands
- `bun install --frozen-lockfile --backend=copyfile` once in your worktree.
- `akrogon run-check --name u2-text -- bun test ./.claude/hooks/tests/build-routes.test.ts -t "criteria 1, 2, 6"` (the Q4 case may still fail only on write-content and design-create-compositions files, see criterion 9).

## 8. Done-when, evidence and report
Done when criteria 1-9 hold and the commit exists. Return the commit ID, the `check u2-text:` line, and the remaining Q4 hits, if any, with their file names.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
