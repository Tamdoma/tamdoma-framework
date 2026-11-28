# Plan: custom-and-status-page-data

Slot A synthesis, 2026-11-24, on worktree HEAD 571f7de572 (page-data-derivation merged: vocabulary, item grammar, check mode, Buffalo snapshot all live).

## Decisions

- D1. CLI surface: `extract-template-family.ts` keeps `--family --composition --members --writer-manifest --writer [--meta-lookup] ( --out --site-media-map --component-map [--assignment-manifest] | --check )`. Page kind resolution: `--composition` whose `$schema` is `composition-v1` takes the custom path (`composition.sections` top level, `pageType: 'CUSTOM'`); `--kind secondary|status` replaces `--composition` (the two flags together are `INVALID_INPUT`) and `--members` still lists the unit ids. `--kind status` requires `--meta-lookup` (its meta check has no source otherwise). All three non-template kinds write at `src/data/pages/<slug>.json` via `--family pages` — the caller convention the build-entry and spine-rerecord leaves invoke; `--family` stays required in every mode.
- D2. Custom page derivation reuses `derivePage` and the whole claim/grammar/misfit pipeline unchanged: `resolveSharedSourceSlices` (CUSTOM N:1) is page-kind blind and carries over. Slice resolution and N1_SOURCE_UNRESOLVED are proven by fabricated composition-v1 + writer fixtures; the snapshot's six custom compositions hold no N:1 binding.
- D3. Image fold gains the page kind: custom slots read `alt` from `images[].alt` (K5; `by_page` is template-only). `IMAGE_ALT_MISSING` naming page, section and slot fires on a custom slot with no `alt`. The `image = images[0]` singular rule already writes for exactly one folded image (M2), unchanged.
- D4. `client-gallery`: grammar `headingItem` on a `gallery`-kind spec already emits `{heading, caption}`; the gallery merge in `derivePage` rewrites `entry.photos[i]` to `{heading, caption, src, alt, width, height, candidates}` taking the image fields from the folded `entry.images[i]` by position (live data drops `slot`/`treatment`/`source` on photos); `entry.images[]` is kept as the fold writes it. Count mismatch is `GALLERY_IMAGE_COUNT` naming page and section.
- D5. Two grammar gaps this leaf closes for custom sections: `headingItem` gets a `tv-appearances` branch (`{heading, linkText, href}` when the H3 body is exactly one link — the shape live data and `item_fields` declare); `OFFICE_LABELS` gains `google-rating` -> `rating` (`Google rating:` labels on Buffalo `locations` write `item.rating`, matching live data). No template member binds `tv-appearances` in the snapshot, so both proofs ride the custom page tests.
- D6. Route-to-kind module: `_shared/scripts/status-kind.js`, plain CJS (`module.exports`), no imports, no fs/env — `statusKindForRoute(route)` returns `'thank-you'`, `'form-error'` or `null` (leading-slash + trailing-slash normalization only). Importers: `generate-status-pages.mjs` (kind of the shared `/thank-you` and `/form-error` targets resolves through the module; offer `thank_you_path` targets keep their literal kind — their routes are arbitrary), `extract-template-family.ts` (`--kind status`). `family-membership.ts`'s `status` bucket lands in page-data-spine-rerecord (locked order).
- D7. Status binding (fixed archetype): `deriveStatusPage` in `lib/page-data/status.ts` writes `{meta, hero, block?, home, homeHref}` — keys matching the panel contract. `hero` = `{title: first heading, lead: section-1 paragraphs joined}`; `block` only when a second section exists: `{heading: its first heading, body: raw section text after the heading line}`; `home`/`homeHref` = the lone-link unit's text/target (form-error gives `/contact`). Slug, route and pageType are deliberately absent — live status data carries none. Codes: `STATUS_ROUTE_UNMAPPED` (unit route maps to no kind), `STATUS_META_MISSING` (meta row absent; detail names the route), `STATUS_FIELD_MISSING` (missing `hero` heading, `home`/`homeHref` link; detail names `slug/<section>:status:<field>`), `ORPHAN_CONTENT` per unit of a third or later section. `writer-units.ts` gains the raw line slice (`rawLines`) for `block.body` — reconstructed unit text would break list formatting.
- D8. Secondary: `{slug, route, pageType: 'CUSTOM', meta?, content}`. `content` is the truncated-at-metadata-boundary body with `<!-- section -->`/`<!-- /section -->` marker lines stripped — live `privacy.json` content is the verbatim body, and `terms.json` carries no pageType, so pageType lands `CUSTOM` for parity with privacy and custom pages. `meta` from the lookup when it hits (template rule kept; the brief's `{meta, content}` is met on the snapshot where both rows exist).
- D9. Snapshot fixture edits (listed in `test/buffalo-snapshot/README.md`): copy `core-pages/{homepage,contact}.md`, `custom-pages/{about-us,locations,services,commercial-pest-control}.md`, `legal-pages/{privacy,terms}.md` from the same Buffalo working tree; role edits per the Q2 member-item census — `homepage` comp-section-testimonials `shape: testimonials`, `contact` and `locations` comp-section-office-directory `shape: office-directory`, `about-us` comp-section-tv-appearances `shape: tv-appearances`; `expected-outcomes.yaml` gains a `custom:` block. The criterion-7 rows (2 status units, 18 `images[].alt`) landed under page-data-derivation; an integrity case asserts they hold.
- D10. Locked custom misfits: `core-pages/contact.md:32` `OFFICE_ROWS_UNLABELED` (unlabeled office paragraphs; the plain paragraph lines break the office-rows form, first offense at line 32) and `core-pages/homepage.md:29` `COLLECTION_MIXED_UNITS` section `services-grid` — the section's `## What we treat` H2 heading is the locked anchor (check.fix F1).
- D11. Run shape: serial-solo. Every wave holds one unit (see Waves); implement-issue's rule has A implement the plan with no workers.

## Read-first

- `brief.md`, `design.md`, sibling `issues/open/page-data-by-script/page-data-derivation/plan.md` (D4 grammar, D6 misfit codes, D7 fold, D13 snapshot).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (792; `main()` schema gate, `derivePage`, meta attach).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/{derive,images,item-grammar,writer-units}.ts` (engine to extend).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (roles: `client-gallery`, `office-directory`, `tv-appearances`, `cta`, `hero`).
- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (STATUS_COPY seed rule; self-test = criterion 5 gate).
- `.claude/skills/_shared/scripts/{family-membership.ts,route-key.ts}` (manifest loader, route normalization style).
- `.claude/skills/dev-build-astro/test/{buffalo-snapshot,buffalo-snapshot.test.ts}` (fixture layout, oracle helpers to mirror).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` Step 8 (panel data contract).
- Buffalo live `website/src/data/pages/*.json` (target shapes: custom `sections`, legal `{meta, content}`, status `{meta, hero, block, home, homeHref}`).

## Waves

- W1 U1 (engine): `_shared/scripts/status-kind.js`; `generate-status-pages.mjs` (module import only); `extract-template-family.ts` (schema/kind dispatch, secondary + status members, status meta check); `scripts/lib/page-data/status.ts` (new), `images.ts` (custom alt), `derive.ts` (gallery merge), `item-grammar.ts` (tv branch, `google-rating`), `writer-units.ts` (`rawLines`). The extractor's status path imports U1's module — module lands first in the same unit's commit order.
- W2 U2 (snapshot + tests): `test/buffalo-snapshot/` fixture edits of D9, `expected-outcomes.yaml` `custom:` block, README edit list, `test/buffalo-pages.test.ts`, `package.json` `test:extract-template-family` gains `buffalo-pages.test.ts`. Depends on U1.

## Criterion -> observation map

| # | Observation | Command | Size |
|---|---|---|---|
| 1 | Each custom member yields `src/data/pages/<slug>.json` or the locked misfit; `data.sections[<cid>]` present per composition; check mode reports the two locked misfits with file, line and code | `bun test --isolate ./.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` (custom check + write cases) | seconds |
| 1 | Custom N:1 slices resolve or halt `N1_SOURCE_UNRESOLVED` | same file: fabricated composition-v1 with two sections sharing one writer source (pass slices; fail unresolved) | seconds |
| 2 | `privacy`/`terms` output `{slug, route, pageType, meta, content}`; content equals the marker-stripped writer body (every line present exactly once, nothing else) | same file: secondary case | seconds |
| 3 | `statusKindForRoute` maps `/thank-you`, `/form-error`, null elsewhere; module source carries no imports/fs/env; `generate-status-pages.mjs` and `extract-template-family.ts` import it | same file: module case (function map + source scan + importer grep); `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` | seconds |
| 4 | Status data writes `meta` (lookup), `hero`, `home`, `homeHref` (`/contact` on form-error), `block` for the second section; missing meta row misfits `STATUS_META_MISSING` naming the route; editing the writer page changes the next run's output | same file: status case (fixture + temp writer copy rerun) | seconds |
| 5 | `STATUS_COPY` seeding preserved where no derived data exists | `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` (unchanged self-test) | seconds |
| 6 | about-us `client-gallery`: `photos[]` items carry `{heading, caption}` plus `src/alt/width/height/candidates` by position; count mismatch `GALLERY_IMAGE_COUNT`; custom alt from `images[].alt` (`IMAGE_ALT_MISSING` when absent); singular `image` alias rule | same file: gallery + custom-alt cases on temp compositions | seconds |
| 7 | Manifest `units[]` holds `thank-you`/`form-error` rows (`unit_type: status`, paths, routes); all 18 custom `images[]` slots carry `alt`; edits listed in README | same file: fixture-integrity case + README diff | seconds |

Rerun triggers: all commands are local and free — any change to the listed files reruns the mapped command; no model or outside stage exists, so no recording or paid grant is needed.

## Conditions traced (decision vs criterion conditions)

- C4 "a status unit with no meta row halts naming the route": tmp meta-lookup without `/thank-you` -> `STATUS_META_MISSING` detail names the route. Red today: no status path exists (unimplemented).
- C4 "after a status writer page changes, the next run's data shows the change": temp writer copy with an edited `## Call Us` -> `## Reach Us`; second run's `block.heading` changes. Red today: no status path.
- C4 "`block` when the page has a second section" and "writes `hero`, `home`, `homeHref`": fabricated one-section status page -> no `block`; missing lone link -> `STATUS_FIELD_MISSING` `...:status:home`. Red: unimplemented.
- C3 "nothing else": module source scan for `require(`/`import`/`fs`/`env` and route probes (`/404`, `/privacy`, `/offers/x/thanks`) -> null. Red: module absent.
- C1 "CUSTOM N:1 slices resolved or halted": pass fixture slices one source into two sections; fail fixture's unmatchable heading -> `N1_SOURCE_UNRESOLVED`. Red: `INVALID_INPUT $schema` today.
- C6 "a count mismatch halts": temp about-us composition with 5 `images[]` slots against 4 H3 units -> `GALLERY_IMAGE_COUNT`. Red: unimplemented.
- C6 "an image with none halts `IMAGE_ALT_MISSING`": temp contact composition with `alt` removed -> `IMAGE_ALT_MISSING` naming contact hero slot. Red: fold reads only `by_page`.
- C6/"same singular image rule as templates": temp single-image and two-image custom compositions -> `image` alias iff one. Red: unimplemented.
- C1 "every writer unit lands in one prop or halts": custom pages reuse the template orphan sweep — any unclaimed unit reports `ORPHAN_CONTENT`; checked by the locked-misfit and per-line parity cases on the snapshot.
- C2 "every writer unit once": content equals the marker-stripped body verbatim — subtraction diff, not a line count.
- D7 "keys the panel contract reads": status data asserts exactly `{meta, hero, block?, home, homeHref}` — no `slug`/`route`/`pageType`/`sections`.
- "--meta-lookup required for status" and "--kind + --composition refused": flag-validation runs in the test file. Red: flags unknown today.
- Snapshot may reveal further misfits on `about-us`/`locations`/`services`/`commercial-pest-control` (template `about-story` content claim, `stats` literal, list item forms): the fixture locks what the first run reports; anything beyond D10's two locked misfits is checked against its writer line in review (brief's rule).

## New tests written at planning (red evidence)

All run through `akrogon run-check`; `check <label>: <exit> <path>` cited.

- `check page-snapshot: 1` — `implementation/check-page-snapshot-1795551090974-1914069.log`: `buffalo-pages.test.ts`, 23 fail / 2 pass. Failing: all custom runs (`INVALID_INPUT $schema must be "template-composition-v1"`), the N:1 and image-fold conditions (`IMAGE_ALT_MISSING`/`GALLERY_IMAGE_COUNT` unimplemented), secondary and status runs (`missing required --composition` — `--kind` unknown), `status-kind.js` absent. Passing: the flag-validation case (INVALID_INPUT fires today for the wrong reason) and the fixture-integrity case (proves the criterion-7 snapshot edits carried).
- `check status-selftest: 0` — `implementation/check-status-selftest-1795551092381-1914965.log`: generator self-test green at baseline (it must stay green through the import edit; recorded as the unchanged pass).

## Affected docs

- `extract-template-family.ts` header docstring — `--kind` and custom mode (U1).
- `.claude/skills/dev-build-astro/test/buffalo-snapshot/README.md` — new fixture edits (U2).
- `test/buffalo-pages.test.ts` header — new file.
- `generate-status-pages.mjs` docstring — one line naming the shared status-kind module (U1).
- No human documentation is affected: `page-assembly-finalize.md` Step 8 text (`homeHref`, optional `block`) lands in page-data-spine-rerecord per the locked order.

## Limitations (open)

- `check-review-edit.ts` website lane still skips custom/secondary/status units (derivation-leaf limitation carried forward); `derive --check` covers them.
- `homeHref` is written on `thank-you` (`/` target) where live data omits it — brief's binding list is authoritative; recorded for review.
- `block.body` is a raw slice of the writer section minus its heading line; `<!-- approved -->` comments inside a section would survive into `body` (none in the snapshot).
- Brief locks `homepage.md:29`; the anchor line is settled at first run (D10).

## Implementation notes

- N1 (2026-11-24): `statusKindForRoute` requires the leading slash (bare `'thank-you'` maps to `null`); trailing slashes normalize. Refines D6 — routes arrive via writer manifest `units[]`, which stores the `/`-prefixed form.
- N2 (2026-11-24): `groupStructures` now excludes `Label:`-led children — office-directory H3s whose `Label:` values hold links (e.g. `Phone: [716-…](tel:…)`) are office rows, not group labels. Fixes a false `GROUP_WITHOUT_PROP` on `locations`; a label containing a link (`[x](y): desc`) is never an office row (services-grid form preserved).
- N3 (2026-11-24): scalar claim — only pre-headline props (`eyebrow`, `subhead`, `subheadline`) take the first free unit when no collection is bound; `lead`-spec props (`body`, `ctaText`) keep the original positional window (golden `body` swallowing the link unit and the dedupe deleting `ctaText` is template behavior and stays). Unbound H3+ headings now fold into scalar props (`claimableText`), fixing the lost about-story H3 under a scalar-only binding.
- N4 (2026-11-24): `mergeGalleryPhotos` compares `photos[]` against the declared `images[]` count, not the folded array — a slot missing its assignment halts `IMAGE_IDENTITY_MISSING` first, and the merge would otherwise mask the drift.
- N5 (2026-11-24): `pass-three-families` golden `harrison.json` regenerated — template `client-gallery` photos now carry `src/alt/width/height` (K2 merge is page-agnostic); `plumbing`, `electrical`, `restaurants` goldens unchanged.
- N6 (2026-11-24): secondary pages write `pageType: 'CUSTOM'` — parity with live `privacy.json` (live `terms.json` lacks the key; the brief's `{meta, content}` contract is met).
- N7 (2026-11-24, check.fix F1): `COLLECTION_MIXED_UNITS` anchors the section's H1/H2 heading (homepage.md:29 `## What we treat`), falling back to the first heading item then the first non-group unit. The earlier anchor was the first mixing list line (33); oracle and README corrected in `6a7b9ac12`, product fix in `a71c8f101`.
- N7 (2026-11-24). C7 and design K5 require four authored alt texts for the about-us gallery slots. Replace the four copied values from the earlier snapshot and record their source in the fixture README.
