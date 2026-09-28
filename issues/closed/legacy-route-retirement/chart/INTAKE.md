# Intake: legacy-route-retirement

## Scope
The legacy Astro plus anonymizer route is retired instead of repaired. Owns #69, #70, #73, #74, #85 (anonymizer items 1-5). #85's effort items were delivered through #86 by effort-evidence-lag. Its logs/dev item is off route.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#69
- GitHub: Tamdoma/tamdoma-framework#70
- GitHub: Tamdoma/tamdoma-framework#73
- GitHub: Tamdoma/tamdoma-framework#74
- GitHub: Tamdoma/tamdoma-framework#85
- Operator: 2026-09-28 "go, create the handoff structure", "for everything needed"

## Source: Tamdoma/tamdoma-framework#69
# satellite-network per-site-build is blocked by the internal-parallel mandate for dev-build-astro

Source: Tamdoma/tamdoma-framework#69
URL: https://github.com/Tamdoma/tamdoma-framework/issues/69

Unverified intake.

## Observation
The satellite-network blueprint (`.claude/workspaces/seo/blueprints/satellite-network.md`) declares `per-site-build` as a single `dev-build-astro` phase (skill `dev-build-astro`, scope `satellite-network`, no route). `dev-build-astro`'s manifest is `parallelizable: true`, `parallel_mode: internal`, and its default route is `phases/whole-skill-default`.

The PreToolUse skill hook (`.claude/hooks/validation/validate-parallel-execution.ts`) blocks that dispatch with:

```
[tamdoma][BLOCK][internal-parallel-required] dev-build-astro violates PARALLEL_EXECUTION_MANDATE_VIOLATION: parallel_mode: internal skills must enter their internal parallel lane instead of phases/whole-skill-default. Offending subroutines: phases/whole-skill-default.
```

The website blueprints (e.g. `local-business-website.md`) declare the internal lane as separate phases (`development-data-extraction-prep`, `dev-extract-batch`, component-build, `data-extraction-finalize`, `page-assembly-prep`, `dev-assemble-batch`, `page-assembly-finalize`, ...). The satellite blueprint and its runbook row 22 ("Resolve handoff inputs with `orchestrator-wrapper.ts dev-build-astro-handoff-inputs` ... before dispatch") do not, so every satellite site's build is blocked unless the handoff carries `options.parallel_override`.

## Location
Satellite-network blueprint, phase `per-site-build` (skill `dev-build-astro`); hook `.claude/hooks/validation/validate-parallel-execution.ts`; runbook row 22.

## Reproduction
Follow the satellite-network runbook to `per-site-build`, write the handoff from the wrapper's inputs, dispatch `dev-build-astro`. Seen on network my-aesthetic-doctor-2026-q3, site-1, 2026-09-24.

## Expected behavior
Not provided

## Urgency
Blocks every satellite build (10 sites per network) at the build phase. Workaround in use: `options.parallel_override` with user authorization, per site.

## Source: Tamdoma/tamdoma-framework#70
# dev-build-astro kit layout emits .html canonical and og:url URLs under build.format file

Source: Tamdoma/tamdoma-framework#70
URL: https://github.com/Tamdoma/tamdoma-framework/issues/70

Unverified intake.

## Observation
`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` defaults `canonicalUrl = Astro.url.href`, and `kit/pattern-astro-config-template.mjs` sets `build.format: 'file'` with `trailingSlash: 'never'`. Under that format `Astro.url` carries the output file name, so built pages emit:

```
<link rel="canonical" href="https://lainjectableinsight.com/index.html">
<link rel="canonical" href="https://lainjectableinsight.com/family-owned-topic-hub-brow-18.html">
<meta property="og:url" content="https://lainjectableinsight.com/family-owned-topic-hub-brow-18.html">
```

while the sitemap (`@astrojs/sitemap` plus `sitemap-finalizer.cjs`) and internal links use `/` and `/family-owned-topic-hub-brow-18`. The 404 page also emitted a self canonical (`/404.html`). The same `canonicalURL = Astro.url.href` default appears in `libraries/seo-structured-data.md` (line 30) and in `test/mpa-navigation/src/layouts/BaseLayout.astro`.

None of the build's verification gates (composition-coverage, architecture-compliance --strict, h1-meta-content, sitemap-shape, default-404, schema-conformance and others) reported it; all passed.

## Location
dev-build-astro kit layout template and SEO library; seen in a satellite-network build (network my-aesthetic-doctor-2026-q3, site-1, `seo/satellite-network/my-aesthetic-doctor-2026-q3/site-1/07-build`), 2026-09-24.

## Reproduction
Build any site from the kit layout and astro config templates with `SITE` set, then `grep '<link rel="canonical"' dist/index.html dist/<page>.html`. Every page reproduces it.

## Expected behavior
Not provided

## Urgency
Canonical and og:url disagree with the sitemap and internal links on every page of every site built from the kit. Workaround in use: derive the canonical from `Astro.url.pathname` with `.html` and `/index.html` stripped, resolved against `Astro.site`, and mark 404 `noindex`.

## Source: Tamdoma/tamdoma-framework#73
# Satellite image prompts carry no subject, so sibling sites get near-identical images and no gate detects it

Source: Tamdoma/tamdoma-framework#73
URL: https://github.com/Tamdoma/tamdoma-framework/issues/73

Unverified intake.

## Observation
Image generation for a satellite network produces near-identical images across sibling sites.

`design-bootstrap-image-slots/data/prompt-components.json` builds every slot's `descriptive_prompt` from four interchangeable descriptor lists: archetype, page_kind subject, geo and design system. The result is a phrase that names no subject, for example:

> credible independent brand overview in a recognizable local setting in Hoboken, NJ clean studio-like light using restrained commercial composition

The `page_kind_subjects` for `home` are "brand overview", "service introduction" and "local homepage image". None of them is a subject either.

Observed on network `hoboken-nj-aesthetics-2026-q3`:
- **Home heroes:** 7 of 10 (sites 1, 2, 3, 5, 6, 7 and 9) show the same tree-lined brownstone street with a dark storefront.
- **Home inline images:** the `inline_1` image on the same 7 sites shows a woman with a tablet at a café table every time.
- **Hub images:** earlier on the same network, all 24 hub images generated in one pass came out as the same practitioner-and-client consultation, with each hero and `og_card` near-identical.

The failure mode is already documented. `design-fill-image-slots/subroutines/backends/codex.md` lists "Streetscapes instead of subject matter — Subject anchor missing or too weak". Even so:
- `subject_anchor` is optional.
- Nothing derives a subject from the page content.
- No step compares images across sites.
- Neither `design-fill-image-slots` nor `test-audit-satellite-network` has a perceptual near-duplicate check.

As a result the duplicates pass every gate. They were caught only when the operator looked at the sites on localhost.

## Location
- Blueprint: satellite-network, release 44612466
- Backend: codex / gpt-image
- `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json`
- `.claude/skills/design-fill-image-slots/subroutines/backends/codex.md`
- `test-audit-satellite-network`

## Reproduction
1. Bootstrap image slots for a 10-site satellite network.
2. Fill the slots with the codex backend, without per-slot subject overrides.
3. Compare the home heroes and inline images across sites.

The operator reported it during localhost review on 2026-09-25: "some of the homepage hero images really look alike ... the ones showing the storefronts". It had also happened earlier on the same network with the hub images.

## Expected behavior
- Each slot gets a concrete subject derived from its page (topic, persona, page kind).
- Sibling sites get distinct subjects for the same page kind.
- A network-level near-duplicate check fails the run before operator review.

## Urgency
Every network built with this scaffold ships visibly cloned imagery. That is both a quality problem readers can see and a cross-site footprint.

**Workaround:**
1. Hand-write per-slot subjects in `.claude/workspaces/seo/satellite-network/subject-overrides.json`, which the workspace script `scripts/generate-images.ts` reads.
2. Move the duplicate rasters aside.
3. Regenerate.

## Source: Tamdoma/tamdoma-framework#74
# Satellite builds use the image-generation prompt template as image alt text on every site

Source: Tamdoma/tamdoma-framework#74
URL: https://github.com/Tamdoma/tamdoma-framework/issues/74

Unverified intake.

## Observation
Built satellite sites use the image-generation prompt template as their image alt text.

- **No alt field in the manifest.** The image manifest slots (`image-manifest.json`, from `design-bootstrap-image-slots`) have no alt-text field. They only have `descriptive_prompt`, which is assembled from the interchangeable descriptor lists in `design-bootstrap-image-slots/data/prompt-components.json`.
- **No other source in the build.** dev-build-astro has nowhere else to get alt text. The per-site extractors therefore write:
  ```
  alt: `${pageTitle} — ${slot.descriptive_prompt}`
  ```
  For example, site-1 `07-build/scripts/extract-content.mjs:153`.

Rendered example from the site-6 home page:

> alt="One Question at a Time — credible independent local homepage image in a recognizable local setting in Weehawken, NJ soft overcast light with clean editorial lighting"

**Scale:** across the 10 built dists, 223 of 649 non-empty alt attributes contain the template phrases:
- "recognizable local setting"
- "regional context"
- "nearby audience"
- "restrained commercial composition"
- "editorial lighting"
- "brand colors"

Per site, sites 1 to 10: 16, 18, 15, 11, 12, 73, 13, 14, 18, 33.

**Impact:**
- The alt text describes neither the image nor the page.
- The same descriptor vocabulary repeats on every site in the network.
- This is an accessibility defect and a cross-site text footprint, and neither the anonymizer nor the audits catch it.

## Location
- Network: hoboken-nj-aesthetics-2026-q3 (satellite-network blueprint, release 44612466)
- `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json`
- `image-manifest.json` slot schema (no alt field)
- dev-build-astro per-site extractors, e.g. site-1 `07-build/scripts/extract-content.mjs:153`

## Reproduction
1. Build a satellite network through `per-site-build`.
2. Grep the dist HTML for `alt="` attributes that contain the descriptor phrases listed above.

The orchestrator found this on 2026-09-25 while investigating duplicate home images during the localhost review.

## Expected behavior
- Each image slot carries a real alt description of what the image actually shows. It could be written or checked after generation, or derived from the slot's concrete subject.
- The build uses that description.
- A check fails when alt text contains prompt-template vocabulary or is duplicated across sites.

## Urgency
It affects every image on every satellite site that uses a manifest prompt, with both accessibility and footprint impact. No workaround has been applied yet. The alt text would have to be rewritten for each image, by hand or with a vision pass.

## Source: Tamdoma/tamdoma-framework#85
# dev-anonymize-dom fails or silently breaks layout on all 10 dev-build-astro satellite builds; effort guard blocks dispatch after synchronous fork completion

Source: Tamdoma/tamdoma-framework#85
URL: https://github.com/Tamdoma/tamdoma-framework/issues/85

Unverified intake.

## Observation
`dev-anonymize-dom` could not produce a correct anonymized dist for any of the 10 satellite builds made by `dev-build-astro` (network `my-aesthetic-doctor-2026-q3`, 2026-09-26). The operator patched the skill locally (uncommitted; 69/69 skill tests pass) to finish the phase. Reported behaviours before the patch:

1. The asset directory name is hardcoded to `_astro`, but the `dev-build-astro` config template (`kit/pattern-astro-config-template.mjs`) sets `build.assets: '_assets'`. `hash-asset-filenames.ts` crashed with a raw ENOENT instead of a typed halt, so no `anonymizer-failure.json` was written, the dist was not quarantined, and passes 1-2 had already mutated it in place.
2. The strip pass removes `data-astro-cid-*` attributes from HTML but leaves `[data-astro-cid-x]` selectors in external and inline CSS. Scoped styles were silently orphaned on 4 sites: mobile nav drawers and overlays, a visible form honeypot field, and focus rings. The verifier still reported `astro_references_absent: true` and status `ok`.
3. The class hasher halted with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` on minifier output: static template literals (``classList.remove(`x`)``), `classList.replace`, and the `toggle(cls, force)` flag.
4. It also halted on selectors that name no class: ``querySelector(`[data-error-for="${id}"]`)``, `querySelectorAll(e)` where `e` is a const selector string, and `closest('a')`.
5. Tailwind Typography `[class~=not-prose]` attribute selectors were not renamed along with the `not-prose` class. Prose styles leaked into figures (one site's page was 73px taller), with every verifier check green.

Also observed in the hooks:
- The effort guard records `unverified` / `incomplete-transcript` (source `early-stop`) for forked skills that complete synchronously. The resulting `effort_failures` entry blocks every later Skill dispatch.
- `effort-evidence-reconcile.ts` re-flagged an older, finished dispatch (`design-create-compositions`, site-7 compositions prep) whose transcript was truncated. That new failure blocked all dispatch until it was cleared manually.
- Handoff `log_path` under `logs/dev/` is rejected by the write hook ("Unknown agent dev"); only `logs/development/` is accepted.

Items 2 and 5 were found only by comparing the rendered layout and computed styles of every page before and after anonymizing.

## Location
- `.claude/skills/dev-anonymize-dom/scripts/`: `hash-asset-filenames.ts`, `strip-generator-fingerprints.ts`, `hash-css-classes.ts`, `re-salt-inner-content-hashes.ts`, `verify-post-anonymization.ts`
- Satellite-network blueprint phase `per-site-dom-anonymize`
- `.claude/hooks/infrastructure/effort-guard.ts` and `effort-evidence.ts`, and `.claude/hooks/scripts/effort-evidence-reconcile.ts`

## Reproduction
1. Build a satellite site with `dev-build-astro`, using the kit config with `build.assets: '_assets'`, a scoped `<style>` in a component, a minified inline script, and Tailwind Typography.
2. Run `dev-anonymize-dom` with the full pipeline.

Frequency: all 10 sites were affected by at least one item. For the guard, dispatch several forked skills in one message; any fork that completes synchronously produced the blocking flag. This happened 3 times in one session.

## Expected behavior
- The anonymizer handles the output of the framework's own build template.
- Scoped styles keep applying after the strip.
- Safe static or classless selectors do not halt.
- Any residual Astro scope selector or visual change fails verification instead of passing.
- Finished skill runs do not leave effort flags that block unrelated dispatches.

## Urgency
This blocks the `per-site-dom-anonymize` phase for every satellite network built with `dev-build-astro`. Worse, a run can report `ok` while shipping visibly broken pages. Workaround: the operator's local patch to the anonymizer, plus manually clearing the stale `effort_failures` entries.

## Agent findings
Full drain maps: [merged](../legacy-route-retirement/slots/drain-map-merged.md), with A, B, C maps and rebuttals beside it. Framework read at 2708b59f1 on 2026-09-28. All reports came from legacy Astro runs.
- The runbook still supports legacy rebuilds (runbook.md:106-114,156). Lock Q12 keeps the anonymizer for old-contract networks. legacy-scoped-style criterion 8 repeats the rebuild step. (B,C)
- #69: validate-parallel-execution.ts:240,292 blocks per-site-build on every legacy rebuild. (B,C)
- #70: legacy canonical from Astro.url.href (pattern-layout-template.astro:32). v2 canonical is correct except the 404 residue, which renderer-nav-chrome carries. (A,B,C)
- #73, #74: v2 ships no raster photos. Legacy generic prompts and prompt-as-alt remain (build-image-model.mjs:51-69). (A,B,C)
- #85.1: hash-asset-filenames.ts:7 assumes _astro while the kit writes _assets. #85.3-4: hash-css-classes.ts:191-230 halts on dynamic class forms. #85.5: no [class~= rewrite. #85.2 is covered by legacy-scoped-style. The operator's patch is in a consumer tree. (A,B,C)
- v2 live-replay is failed at content-prep, so no end-to-end v2 run exists yet. (B,C)
