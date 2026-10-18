# Intake: check-accuracy

## Scope
Template extraction keeps FAQ headings and bold lead-ins, and every check this chart names passes correct producer output and fails a planted defect: render coverage, the meta plan summary, the schema guide, font delivery, mockup dependencies, mockup fidelity, the motion probe, candidate bindings, Gate 12 references, site media lookup, extracted entries, satellite body links and the Workers all-noindex scan.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #265 added by the new-seed grouping answer "1a | 2a |" the same day.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #270, #271, #272, #276, #278, #286, #287, #288 and #289, one leaf each. B's standing dissent (rebuttal R8): #270 should be its own chart so its acceptance criteria stay distinct. A keeps it here as its own leaf with its own criteria, because it is a local check that passes on missing evidence, the same class as this chart.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#242
- GitHub: Tamdoma/tamdoma-framework#243
- GitHub: Tamdoma/tamdoma-framework#252
- GitHub: Tamdoma/tamdoma-framework#253
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#265
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#270
- GitHub: Tamdoma/tamdoma-framework#271
- GitHub: Tamdoma/tamdoma-framework#272
- GitHub: Tamdoma/tamdoma-framework#276
- GitHub: Tamdoma/tamdoma-framework#278
- GitHub: Tamdoma/tamdoma-framework#286
- GitHub: Tamdoma/tamdoma-framework#287
- GitHub: Tamdoma/tamdoma-framework#288
- GitHub: Tamdoma/tamdoma-framework#289
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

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

## Source: Tamdoma/tamdoma-framework#270
# Suspected: dev-cf-workers-deploy all-noindex detection reads the wrong folder for subfolder projects (project_root joined with repo-relative output_dir)

Source: Tamdoma/tamdoma-framework#270
URL: https://github.com/Tamdoma/tamdoma-framework/issues/270

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Found by code reading on 2026-10-16 while charting `issues/chart/workers-deploy-run`. It has not been run or seen in a real deploy.

Both static callers of `detectAllNoindexDist` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` build the dist path as `path.join(project_root, output_dir)`:
- `runPrep`: `detectAllNoindexDist(path.join(handoff.inputs.project_root, handoff.inputs.output_dir), "validation/preflight")`
- static `runBringUp`: `detectAllNoindexDist(path.join(handoff.inputs.project_root, config.worker.output_dir), "validation/sitemap-host")`

For a subfolder project (`repo_subdirectory: website`, `output_dir: website/dist`), `project_root` is already the `website` folder, so the path read is `<repo>/website/website/dist`. `detectAllNoindexDist` returns `{allNoindex: false, pageCount: 0}` on `ENOENT`/`ENOTDIR` with no warning.

## Location

`dev-cf-workers-deploy` prep (`validation/preflight`) and static bring-up (`validation/sitemap-host`), `scripts/deploy-core.ts` (`runPrep`, `runBringUp`, `detectAllNoindexDist`). Read at main 84a74f148 and 7190ac4b6.

## Reproduction

Not run. Expected steps: prep, then bring-up, a static project with `repo_subdirectory: website`, `output_dir: website/dist` and a build where every page is noindex.

## Expected behavior

The all-noindex check reads the built output that `output_dir` names, and a missing dist folder is not silently treated as "not all noindex".

## Urgency

Low to medium. This only affects all-noindex sites built in a subfolder. Expected effects, not observed:
- Prep runs `assertSitemapFinalizerPair` and can halt `INVALID_CONFIG`.
- Prep records `finalizer_contract_version` and no `sitemap_skip`.
- Bring-up runs `verifyDeployedSitemap` and can halt `SITEMAP_MISSING` or `SITEMAP_EMPTY`.

Workaround: Not provided.

## Suspected cause

Supported hypothesis: two path bases are mixed. `output_dir` is relative to the repo clone root. Closed leaf `issues/closed/workers-subfolder-deploy/workers-subfolder-deploy/plan.md` D3 says it is the "static-assets directory inside the connected repo clone", and `assetsDirectoryFor` makes it relative to `repo_subdirectory` for `wrangler.jsonc`, halting when it escapes. `project_root`, by D2 of the same plan, is "the local build root" (the subfolder). The existing test "prep anchors the local build root to project_root and derives assets.directory from repo_subdirectory" writes `wrangler.jsonc` into `project_root` with `assets.directory: "dist"` for those inputs. The two noindex callers join the subfolder root with the repo-relative path. Contributing condition: `detectAllNoindexDist` treats a missing folder as "not all noindex", so the wrong path never fails loudly.

Whose view: agent.

Files read: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`detectAllNoindexDist`, `assertSitemapFinalizerPair`, `projectConfigFromPrep`, `assetsDirectoryFor`, `runPrep`, `runBringUp`), `issues/closed/workers-subfolder-deploy/workers-subfolder-deploy/plan.md` D2 and D3, and `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (subfolder prep test).

Not inspected, or would disprove:
- Whether any real blueprint run passes a `project_root` equal to the repo clone root for subfolder projects. That would make the join correct and the D2 reading wrong.
- Whether all-noindex subfolder sites occur in practice.

Related reports:
- Tamdoma/tamdoma-framework#176: the same `output_dir` base confusion, seen as a prep halt and unclear docs. Different code path.
- Tamdoma/tamdoma-framework#254: preview noindex headers dropped at prep. Different mechanism.

Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-14` (limit 30), `noindex output_dir` (limit 10), `detectAllNoindexDist` (limit 10).

## Source: Tamdoma/tamdoma-framework#271
# select-mockup refuses mockups that link to other pages: href="./" and href="privacy-policy" are read as missing file dependencies

Source: Tamdoma/tamdoma-framework#271
URL: https://github.com/Tamdoma/tamdoma-framework/issues/271

Unverified intake.

## Observation
`select-mockup.ts select` refuses an operator-approved landing-page mockup with:

```
SELECT_MOCKUP_UNRESOLVED: /…/.spec/workspaces/landing-pages/deliverables/design/mockups/pazimojrep-signup is missing under /…/deliverables/design/mockups
```

`mockupDependencyFiles` (`.claude/skills/_shared/scripts/mockup-dependencies.ts`) treats every local `href` as a file the mockup depends on. The mockup has normal page links that are not files: `<link rel="canonical" href="./">`, a logo link `href="./"`, and footer/form links `href="privacy-policy"`. `./` resolves to the mockup directory itself, which fails the `isFile()` check. All three variants produced in this run (V1, V4, V6) contain the same links, so no variant can be selected.

## Location
Release 02952c8ef. `bun .claude/workflow/scripts/select-mockup.ts select pazimojrep-signup/variant-06-oglasna-deska-2.html --words "…"`, workspace landing-pages, blueprint advertising-landing-page, design mockups phase.

## Reproduction
1. Have a mockup HTML under the mockups dir that contains `href="./"` or `href="privacy-policy"` (a link to another page of the site).
2. Run `select-mockup.ts select <that file> --words "<approval>"`.
3. The refusal above happens every time.

## Expected behavior
Page navigation links (anchors to other pages, canonical) are not treated as asset dependencies, so a mockup that links to the home page or the privacy page can be selected.

## Urgency
Blocks recording the operator's mockup choice for any landing page that links to a privacy policy or home page. Workaround: change those links in the mockup to absolute URLs or `#` before selecting, which alters the approved file.

## Source: Tamdoma/tamdoma-framework#272
# motion-probe reports control_no_effect for every controlled item on pages with html { scroll-behavior: smooth }

Source: Tamdoma/tamdoma-framework#272
URL: https://github.com/Tamdoma/tamdoma-framework/issues/272

Unverified intake.

## Observation
In the `rendered-variants` review (`mockups-impeccable-audit`), `kit/scripts/lib/motion-probe.mjs` recorded `control_no_effect` for all 11 FAQ `<details>` items on a mockup whose CSS sets `html { scroll-behavior: smooth; }`. The probe's `scrollIntoView({block: "center"})` calls (motion-probe.mjs lines 172, 195, 218) pass no `behavior`, so the page's CSS makes the scroll smooth and the target is measured mid-scroll (`scroll_y` 2510 vs target at about 7560). The probe's own `check_visibility` flipped false to true, so the details did open. A rerun with `scroll-behavior: auto` opened all 11 and showed each answer in the viewport. The auditing agent had to judge the false failures manually.

## Location
`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`, called from `kit/scripts/review-variants.mjs` during `phases/rendered-variant-review` (advertising-landing-page blueprint, phase `mockups-impeccable-audit`).

## Reproduction
1. Author a variant with `html { scroll-behavior: smooth; }` and several `<details>` items below the fold.
2. Map them as `controlled` toggle items in `probe-map-variant-NN.json`.
3. Run `review-variants.mjs`. Every item far from the start position reports `control_no_effect`.

Seen on every run with smooth scrolling. Release 02952c8ef, 2026-10-16.

## Expected behavior
The probe measures the target after it has scrolled into place, regardless of the page's `scroll-behavior`. For example, it could use `behavior: "instant"` or override `scroll-behavior` during probing.

## Urgency
Medium. Smooth scrolling is common on landing pages. False functional failures appear in every such review and need manual rechecking. Workaround: rerun the check with `scroll-behavior: auto` injected and judge manually.

## Source: Tamdoma/tamdoma-framework#276
# design-create-compositions: check-candidate-bindings.js crashes with EISDIR when astroComponent is empty

Source: Tamdoma/tamdoma-framework#276
URL: https://github.com/Tamdoma/tamdoma-framework/issues/276

Unverified intake.

## Observation
`check-candidate-bindings.js` crashes with EISDIR during the design-create-compositions validation. In `_component-map.json` from design-create-components, all 31 components have `"astroComponent": ""`. The script checks only `typeof mapEntry.astroComponent === 'string'` (`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:274`). It then joins the empty string onto the component dir (`:275`) and tries to read that directory as a file.

## Location
`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:274-275`, advertising-landing-page blueprint, phase composition-maps (3d).

## Reproduction
1. Run design-create-components for a landing-page project. It writes `astroComponent: ""` for every component.
2. Run design-create-compositions. The candidate-bindings check fails with EISDIR.
Reproduced 2026-10-16 on release 02952c8ef.

## Expected behavior
An empty `astroComponent` means the component has no Astro file to read props from, and the binding check runs without crashing.

## Urgency
Every run of this blueprint fails composition validation. Workaround: run the check on a temp copy of the map with the empty fields removed.

## Source: Tamdoma/tamdoma-framework#278
# design-create-compositions Gate 12: mockup anchor ids are unresolved-ref and landing-copy H2 labels are unbound-unit

Source: Tamdoma/tamdoma-framework#278
URL: https://github.com/Tamdoma/tamdoma-framework/issues/278

Unverified intake.

## Observation
Two Gate 12 findings in `check-candidate-bindings.js` block the advertising-landing-page blueprint even when the copy and composition are correct:
1. `unresolved-ref` on CTA hrefs `#prijava-varuh` and `#prijava-lastnik` (`custom/landing-page.json:44, :49, :544, :549`). Once the copy declares `route: /`, the checker only knows anchors made from copy headings. These ids are form section ids from the approved mockup, and they exist on the page.
2. `unbound-unit` on the H2 layout labels that write-draft-landing-copy writes (`## Hero Section`, `## Sitter Form`, and so on, 10 lines). These labels never appear on the page. The visible heading is the bound `**Heading:**` line. Binding the labels instead causes a step-order `broken-relation`.

## Location
design-create-compositions Step 5, finalize/composition-validator, Gate 12/13 (`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`). The copy comes from write-draft-landing-copy.

## Reproduction
Run design-create-compositions on a landing page whose copy is write-draft-landing-copy output, with section markers and slug/route frontmatter added, and whose CTAs link to form section ids from the mockup. Reproduced 2026-10-16 on release 02952c8ef. Related: #248, #273, #276.

## Expected behavior
Section ids declared by the composition or mockup count as valid in-page anchors. Section label headings in landing copy are not treated as content units that need binding.

## Urgency
Composition validation can't pass for this blueprint. No clean workaround. The operator has to accept a FAILED validation.

## Source: Tamdoma/tamdoma-framework#286
# site-media-map halts SITE_MEDIA_DERIVATIVE_MISSING for every reviewed mockup-bundle photo: assignment source_identity is repo-relative, bundle lookup is bundle-relative

Source: Tamdoma/tamdoma-framework#286
URL: https://github.com/Tamdoma/tamdoma-framework/issues/286

Unverified intake.

## Observation
`phases/site-media-map` halts with `SITE_MEDIA_DERIVATIVE_MISSING` for every reviewed (mockup-bundle) photo assignment. Two framework scripts use different forms for the same photo identity:

- `design-create-compositions` `build/page-composition.md:116` says image `media_path` is a repo-relative path, e.g. `/.spec/workspaces/landing-pages/deliverables/design/mockups/pazimojrep-signup/assets/photos/master/sitter-street.webp`.
- `_shared/scripts/image-slot-assignment.ts:328-337` copies that `media_path` verbatim into `assignment-manifest.json` as `source_identity`, with `pool_revision: 'reviewed'`.
- `dev-build-astro/scripts/site-media-publisher.ts:334` keys `bundleByPath` by the provenance `delivered_path`, which is bundle-relative (`assets/photos/master/sitter-street.webp`). Lines 390-392 look up the repo-relative identity in that map, so it never matches.

The derivative hashes in `assignment-manifest.json` and `assets/provenance.json` match for all 6 slots. Only the path form differs.

A bundle-relative `media_path` does not avoid the problem. `resolveMediaBytes` (`image-slot-assignment.ts:233-244`) resolves against the compositions-dir ancestors and cwd, so it finds no bytes and drops the slot.

## Location
`advertising-landing-page` blueprint, phase `development-data-extraction-prep` (dev-build-astro route `data-extraction-prep`), subroutine `phases/site-media-map`. Later `phases/site-media-publish` in data-extraction-finalize.

## Reproduction
1. Stage the mockup bundle with `bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <repo> --output-path <mockups/pazimojrep-signup>`.
2. Run `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map --project-path landing-pages --spec-root . --bundle-root <mockups/pazimojrep-signup> --compositions <compositions/pazimojrep-signup> --design-system <tokens.yaml>`.
3. Exit 1: `SITE_MEDIA_DERIVATIVE_MISSING:/.spec/.../assets/photos/master/sitter-street.webp reviewed assignment is not in the reviewed bundle (or no --bundle-root was given)`.

This happens on every run where compositions bind mockup-bundle photos. Reproduced 2026-10-16 on release 02952c8ef.

## Expected behavior
A reviewed assignment whose photo exists in the staged bundle with a matching derivative hash resolves in the site media map.

## Urgency
It blocks data-extraction-finalize (`site-media-publish`), so the page cannot be built with its photos. Proposed workaround, not yet tested: run `map` on a scratch copy of the compositions dir with `source_identity` rewritten to the bundle-relative `delivered_path`.

## Source: Tamdoma/tamdoma-framework#287
# verify-mockup-fidelity library-authority check reports a tag mismatch for every section: contract puts comp-* ids on div.comp-wrapper

Source: Tamdoma/tamdoma-framework#287
URL: https://github.com/Tamdoma/tamdoma-framework/issues/287

Unverified intake.

## Observation
The dev-build-astro component-build fidelity gate fails with 13 "Library authority: tag mismatch" errors (library `<div>` vs component `<section>`/`<header>`/`<footer>`), although the built components match the library markup.

design-create-components `kit/contracts.md:134-149` (also `subroutines/build/component-construction.md:88,103,127`) requires each component as `<div id="comp-section-{root}" class="comp-wrapper">` with the real `<section data-section="{root}">` inside. `dev-build-astro/scripts/verify-mockup-fidelity.js:102-111` (`extractCompSections`) records the tag of the element that carries the `comp-*` id, which is always the wrapper `div`. `:324-326` then compares that tag with the Astro component root tag. Every contract-conforming section or header/footer component therefore fails.

## Location
dev-build-astro route component-build, phases/fidelity-gate (Gate 1), `verify-mockup-fidelity.js` with a component library path. advertising-landing-page blueprint, phase development-component-build.

## Reproduction
Build a component library that follows `kit/contracts.md`, build Astro components from it, run the fidelity gate. Happens on every section-level component. Reproduced 2026-10-16 on release 02952c8ef.

## Expected behavior
A library that follows the contract and components that match it pass the tag check.

## Urgency
The component-build phase always logs FAILED, which blocks the later phases. Workaround: an operator waiver for the tag mismatches.

## Source: Tamdoma/tamdoma-framework#288
# check-extracted-entries.js: false positives on correct data, halts on secondary units, resolves components from the map folder

Source: Tamdoma/tamdoma-framework#288
URL: https://github.com/Tamdoma/tamdoma-framework/issues/288

Unverified intake.

## Observation
In dev-build-astro `finalize/coverage`, `check-extracted-entries.js` reported 46 findings on a landing page whose extracted data holds all writer copy. Because the count is non-zero, `src/data/_approved/` is never saved. The reported problems:

1. It halts `INVALID_INPUT "no composition for unit privacy-policy"` on secondary units (legal pages with no composition), so the whole run cannot cover them.
2. It resolves each `astroComponent` path relative to the component-map file's directory, not the project root. Against the deliverable map at `/.spec/workspaces/<ws>/deliverables/design/components/<project>/_component-map.json`, every section reports `props-unavailable`. A scratch copy of the map next to a `src` symlink to the project was needed to get real results.
3. After `phases/image-prop-wiring`, each `SectionImage` field (`slot`, `url`, `alt`, `source`) is matched against the writer inventory, giving 4 `unresolved-ref` per image section.
4. Markdown-bearing fields give false findings: `blank-shown consentLabel`, `blank-shown items` (FAQ) and `unresolved-ref <section>#link-1 -> /privacy-policy`, although the values are present and the route matches the IA.
5. `unbound-unit` is reported for writer units that are in the data, e.g. `problem#paragraph-4` and `problem#paragraph-5` (the two `### ` note bodies and the `**Bridge line:**` text are all present under `notes[]` and `bridge`), plus one `<section>#<section-heading>` per section.
6. `props-misfit blocks` on every section and `props-misfit heading/images` on image sections, for keys that dev-extract-batch writes by design.

## Location
`.claude/skills/dev-build-astro` route `data-extraction-finalize`, subroutine `finalize/coverage`, script `check-extracted-entries.js`. Blueprint advertising-landing-page, standalone site (no offer_slug), 1 custom page + 2 secondary pages.

## Reproduction
Run 4a extraction (dev-extract-batch), 4b component build, then dev-build-astro `data-extraction-finalize`. Every run on this project. Release 02952c8ef, 2026-10-16.

## Expected behavior
Correct, complete extracted data passes with zero findings, secondary units are checked or skipped without a halt, and component paths resolve against the project root.

## Urgency
Blocks saving the approved data revision (`src/data/_approved/`) on every page, so finalize ends PARTIAL. Workaround: run on the custom page only with a scoped manifest copy and a scratch map beside a `src` symlink, then accept the remaining findings by hand.

## Source: Tamdoma/tamdoma-framework#289
# write-satellite-content: bodyLinks cuts Markdown link URLs at the first ')', so dilutor URLs with parentheses fail assembly

Source: Tamdoma/tamdoma-framework#289
URL: https://github.com/Tamdoma/tamdoma-framework/issues/289

Unverified intake.

## Observation
`bodyLinks` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (around line 988) matches Markdown links with `(?<!!)\[([^\]]*)\]\(([^)]*)\)`. The `[^)]*` URL group stops at the first `)`, so a URL that contains parentheses never matches as a whole link.

The dilutor pool picked `https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)`. Every page that was assigned this dilutor failed assembly with `dilutor_link_missing`, even though the body contained the link. Workers recorded a refusal and reran once as the skill says, and it still failed. 4 of 284 pages in one network had no assembled page.

## Location
satellite-network-v2 blueprint, content-writing phase. `write-satellite-batch` → `assemble-page.ts` → `bodyLinks` in `content-weaver-contract.ts`. The URL came from the network citation pool (`00-network/citations.json`) into each site's `04-content/dilutors.json` and its briefs.

## Reproduction
1. A dilutor URL contains `(` and `)`. Wikipedia disambiguation titles such as `Eastside_(King_County,_Washington)` are common.
2. A worker writes `[anchor](https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington))` in the body.
3. Assembly returns `dilutor_link_missing`.

Happened on every page that had this URL (4 of 4).

## Expected behavior
Assembly finds the link, or the pool picker never offers URLs the parser can't read.

## Urgency
Blocks every page that gets an affected dilutor until someone steps in. Workaround: percent-encode the parentheses (`%28`, `%29`) in citations, dilutors and briefs, then rerun the affected pages.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #242 (A,B,C): the skip list at `data-extractor.ts:158-165` lacks image and treatment metadata, and typed values bypass MIN_PROSE_CHARS (C). Label and body: `blocks[].content` keeps the colon while the component renders separate elements (C). A real fixture must prove it (B). A negative fixture with real body text removed must still fail (B).
- #243 (A,B,C): splitMarkdownRow in `meta-mapping.js:8-10` splits escaped pipes. parsePageMappingTables (`:31-58`) adds rows from detail blocks, and backticked routes are not normalized (C). The summary table owns page membership and detail blocks only enrich (B,C).
- #252 (A,B,C): `extract-template-family.ts:389-391` builds faq without a heading, and `:301-306` strips `**` before splitting on `:` or em dash. Set the heading and split a leading bold title first.
- #253 (A,B,C): `schema-structured-data-guide.md:202` lists MedicalSpa. https://schema.org/MedicalSpa returned 404 (B, 2026-10-15). Remove it with no blanket substitute (B).

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #265 (A,B,C): see [font variables](forks/font-variables.md).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #270 (A,B): the prep step scans `path.join(project_root, output_dir)` (`dev-cf-workers-deploy/scripts/deploy-core.ts:2172-2174`) while the deploy resolves the assets folder against `repo_subdirectory` (`:409`). A missing folder reads as not all-noindex (`:752-757`), so the check passes on absent evidence.
- #271 (A,B): mockup-dependencies reads page links (`href="./"`, `href="privacy-policy"`) as file dependencies (`mockup-dependencies.ts:11`, `:58`).
- #272 (A,B): motion-probe measures mid-scroll under `scroll-behavior: smooth` (`motion-probe.mjs:172`, `:195`, `:218`).
- #276 (A,B): an empty `astroComponent` resolves to a folder and crashes with EISDIR (`check-candidate-bindings.js:274-279`).
- #278 (A,B): Gate 12 reads mockup anchor ids as unresolved references and landing-copy H2 labels as unbound units.
- #286 (A,B): the assignment's source identity is repo-relative and the bundle lookup is bundle-relative (`page-composition.md:116` against `site-media-publisher.ts:334`, `:390-392`).
- #287 (A,B): the contract puts `comp-*` ids on the wrapper div, and the library-authority check compares the wrapper tag (`verify-mockup-fidelity.js:103`, `:121`, `:324-326`).
- #288 (A,B): false positives on correct data, halts on secondary units, and component lookup from the map folder (`check-extracted-entries.js:464`, `:508`, `:536`).
- #289 (A, B agreed in rebuttal R10): bodyLinks cuts Markdown link URLs at the first `)` (`write-satellite-content/scripts/content-weaver-contract.ts:982-988`). Independent parser leaf, with no wait on satellite citation policy.
- False-gate loop (A,B): a check that fails correct work leads to waivers and hand edits, and alarm fatigue then lets real defects through. A check that passes on missing evidence (#270) lets defects ship.
