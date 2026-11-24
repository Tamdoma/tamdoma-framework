# Leaf recheck, slot C (page-data-by-script, 2026-11-24, HEAD cd021adb3d)

Disagreements only.

## 1. Intermediate state breaks page assembly and the blocking `composition-coverage` gate while the later issue waits on N3

**Scope:** `page-data-derivation`, `custom-and-status-page-data`, `page-data-build-entry`.

**Evidence:**
- `page-data-derivation/brief.md` (Done-criteria 3) and `design.md` (Taken Q1): derived entries emit typed props with no `blocks[]` beside them; each bound writer text unit appears once.
- `.claude/skills/dev-build-astro/kit/section-content.ts`: `sectionParts(entry)` returns `[]` whenever `!Array.isArray(entry.blocks)`. `sectionBody(entry)` and `sectionProse(entry)` delegate solely to `sectionParts(entry)` and therefore return `""` and `[]` whenever `entry.blocks` is absent. No kit helper reads `entry.body`, `entry.lead`, `entry.trailing`, or a typed prose-units field under another key.
- `.claude/skills/dev-assemble-batch/SKILL.md` (`Work`) and `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (`Branch on Resolved Membership`, `CUSTOM Pages`, `Named Template Types`): mandate `src/utils/section-content.ts` (`sectionParts`, `sectionBody`, `sectionProse`, `itemText`, `firstLink`), forbid direct `entry.body` reads ("never read `block.items`, `block.intro`, `block.outro`, or `entry.body` in a page file"), tell workers each entry carries `blocks[]`, and in atom mode filter `data[consumerId].blocks` by `block.shape`.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (`SECONDARY Pages`): renders legal pages via `<Fragment set:html={md(data.content)} />` reading top-level `data.content`. `custom-and-status-page-data/brief.md` (Done-criteria 2) emits `privacy` and `terms` as prose units (`{heading?, content}` array), not `data.content`.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (template JSON loop): treats a missing `entry.blocks` array on any template section as a strict-mode **blocking violation** (`missing required blocks[] array`). That script is a blocking gate (`composition-coverage`) in `.claude/skills/dev-build-astro/verification-gates.json` on routes `default`, `build-verify`, and `page-assembly-finalize`. (On CUSTOM pages missing `entry.blocks` is a warning; on TEMPLATE pages it blocks.)

**Consequence:** After `page-data-build-entry` lands and while `section-reader-walk-port` / `page-data-spine-rerecord` wait on N3, every new walk fails in two ways: (1) `dev-assemble-batch` follows current guidance and calls `sectionParts`/`sectionBody`/`sectionProse` (all requiring `entry.blocks`), rendering empty prose/lead/trailing/atom sections, and renders `md(data.content)` as empty/broken on `privacy` and `terms`; (2) `verify-composition-coverage.js` blocks every template page at `build-verify` and `page-assembly-finalize` because `entry.blocks` is absent. Either the intermediate state keeps a single-writer reader/coverage bridge (or keeps `page-data-build-entry` behind the reader + guidance switch) rather than shipping broken walks indefinitely.

## 2. `page-data-build-entry` criterion 5 deadlocks every website and landing blueprint walk at `development-data-extraction`

**Scope:** `page-data-build-entry`.

**Evidence:**
- `page-data-build-entry/brief.md` (Done-criteria 5): `prep/compute-content-batch-assignments.md` assigns no unit to a derived page, so no `dev-extract-batch` dispatch and no extraction outcome record exists for a derived page.
- `page-data-build-entry/design.md` (`Leaf architecture`): does not own blueprints or `advance-phase.ts` (`dev-extract-batch` removal waits for `remove-agent-extraction`).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (frontmatter `phases`): all still schedule `development-data-extraction` with `skill: dev-extract-batch`, `parallelizable: true` (in a cohort with `development-component-build`), followed by `development-data-extraction-finalize` and `development-foundation-data-verify` (`repairs_with: dev-extract-batch`).
- `.claude/workflow/scripts/advance-phase.ts`: for any `fromPhase.parallelizable === true` without `repairs_with`, it refuses if `--manifest` is omitted (`phase <from> is parallelizable: pass --manifest <path>`), and `checkManifestRule` refuses unless at least one admitted generation dispatch record after `phase_entered_at` carries `inputs.manifest_path === manifestAbs` (`--manifest <arg> matches no admitted record's inputs.manifest_path for phase <from>`).
- `.claude/skills/dev-build-astro/SKILL.md` (`routes:` frontmatter): `data-extraction-finalize` still runs `finalize/completion-check` (which requires `manifest_path`) before `phases/media-asset-integration`, `phases/site-media-publish`, `phases/image-prop-wiring`, `phases/team-data-integration`, and `finalize/coverage`.

**Consequence:** With zero units assigned and zero `dev-extract-batch` dispatches, `advance-phase.ts --from development-data-extraction` permanently refuses to leave the `{development-data-extraction, development-component-build}` cohort slot. Every new walk deadlocks before reaching `development-data-extraction-finalize`.

## 3. Stopping `site-media-publisher.ts` `rewriteDataFiles` breaks `site-chrome.json` logos and fails `hooks:selftest`

**Scope:** `page-data-build-entry`.

**Evidence:**
- `page-data-build-entry/brief.md` (Done-criteria 3) and `design.md` (`Leaf architecture`): stop `site-media-publisher.ts` `rewriteDataFiles` from writing page data files ("the derivation reads the committed `site-media-map.json` instead of the publisher rewriting `src/data`").
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (`Step 5: Site Chrome Generation`, Logo resolution order item 1): writes `design-system.md`'s recorded `logo:` path verbatim into `src/data/shared/site-chrome.json` `logo.src` and relies on `site-media-publisher.ts publish` rewriting it to `/media/brand/<file>`.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` (`Step 2: What publish does`, `Output`, `Validation`): explicitly documents `site-chrome.json` `logo.src` and page-data keys as rewritten by `publish`, and is absent from `page-data-build-entry` `Owned`.
- `.claude/hooks/tests/site-media-publisher.test.ts` (`"design-system-declared logo enters the brand lane without a chrome basename"`, `"filled design-system template preserves the commented logo declaration in a fresh build"`, `"a reviewed assignment written by image-slot-assign keeps its bundle file in closure, publishes and rewrites data"`, `"a reviewed fill naming the photo-map output_path publishes the recorded derivative"`, `"publish copies each destination once, rewrites data files and sweeps only owned media"`) and `.claude/hooks/tests/media-intake-spine.test.ts` (stage 6: `shared/site-chrome.json`, `pages/home.json`, `pages/landing.json`, `shot.json`) all run in `bun run hooks:selftest` (`hooks:verify:core`).

**Consequence:** Deleting `rewriteDataFiles` breaks `src/data/shared/site-chrome.json` logo URLs on every site with a design-system logo; even scoping `rewriteDataFiles` to `src/data/shared/` (which the draft does not state) breaks `site-media-publisher.test.ts` and `media-intake-spine.test.ts` at merge verify and leaves `site-media-publish.md` contradicting the script.

## 4. `page-data-build-entry` omits active data-mutating/build subroutines, conflicts with `phases/rebuild.md` and satellite `image-prop-wiring.md`, and contradicts its own criteria in "Open for the plan"

**Scope:** `page-data-build-entry`.

**Evidence:**
- Active build call sites omitted from `Owned`: `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` (`Pre-Build CSP Policy Compile`, `Step 1: Run Production Build`), `phases/rebuild.md` (`Step 1: Run Production Build`), and `phases/whole-skill-default.md` all invoke `npm run build` directly.
- `.claude/skills/dev-build-astro/subroutines/phases/rebuild.md` (`Input` frontmatter, `Purpose`): takes only `project_path` ("A redirect-only rebuild or another dispatch needs the project rebuilt with project_path alone"). It has no `writer_content_path`, `composition_maps_path`, or `secondary` input to invoke derivation.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (`Step 4: Map Photos to Service Pages`, `Step 4B: Map Photos to General Pages`) still writes `heroImage`, `backgroundImage`, `galleryImages` into `src/data/` on the `data-extraction-finalize` route (`dev-build-astro/SKILL.md` `routes:`), and is not listed in `Owned`.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (`Step 3: Resolve Sources` -> `Satellite Adapter`, `Step 5: Normalize And Write Back`): satellite sites (`image_slots_path` set) have no website compositions and rely on Step 5 writing `source: "image-manifest-v1"` entries (`test:image-prop-wiring` case `satellite-page-slots`, which runs in `hooks:verify:core`). Criterion 3 says Step 5 "no longer write[s] page data files" without preserving the satellite adapter.
- `page-data-build-entry/design.md` (`Leaf architecture` -> `Consumers`): "Open for the plan: whether any committed model recording reads `content-extraction.md` or `image-prop-wiring.md`; if one does, that change moves to page-data-spine-rerecord." Recordings under `.claude/hooks/tests/fixtures/composition-spine/` and `client-voice-spine/` are frozen transcripts (not live prompt-hashed runs), and deferring `content-extraction.md` or `image-prop-wiring.md` edits would directly violate criteria 3 and 5.
- `page-data-build-entry/design.md` (`Leaf architecture` -> `Owned`): leaves open "whether publish must run before the derivation or the derivation resolves URLs from the map alone", and never names the build entry script's path/CLI contract. Note `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js` (`validateImagePropWiring` -> `publicAssetExists`) requires the published files under `public/` on disk, so `site-media-map.json` suffices to derive URL/width/height/candidates, while `publish` must run before `verify-composition-coverage` and `astro build`.

**Consequence:** Leaving `media-asset-integration.md` writing page data recreates the two-writer race; wiring `rebuild.md` to the build entry command breaks redirect-only rebuilds that lack derivation inputs; removing `image-prop-wiring.md` Step 5 unconditionally breaks the satellite lane; and following the "Open for the plan" escape hatch makes criteria 3 and 5 unprovable.

## 5. `page-data-derivation` breaks 5 `hooks:selftest` tests outside its `Owned` list and risks breaking `check-extracted-entries.js` via `splitTitleDescription`

**Scope:** `page-data-derivation`.

**Evidence:**
All five test files run under `bun run hooks:selftest` (`package.json` -> `hooks:verify:core`):
1. `.claude/hooks/tests/extract-template-family-spine.test.ts`: runs `extract-template-family.ts`, compares byte-for-byte against `fixtures/composition-spine/extract-script/{drain-cleaning,plumbing}.json` (old `blocks[]` + typed fields shape, no `route`/`slug`), and runs strict `verify-composition-coverage.js` (blocks on missing `blocks[]`).
2. `.claude/hooks/tests/heading-only-extraction.test.ts`: runs `extract-template-family.ts` -> strict `verify-composition-coverage.js` (blocks on missing `blocks[]`) -> `check-extracted-entries.js`.
3. `.claude/hooks/tests/reader-consistency.test.ts` (`"batching boundary: resolver families -> _content-batch-assignments.yaml script_families -> extractor --members"`): runs `extract-template-family.ts` and asserts byte-equality against committed `fixtures/reader-consistency/project/src/data/service/*.json` (old `blocks[]` shape, no `route`/`slug`).
4. `.claude/hooks/tests/template-shared-source.test.ts`: copies `pass-template-shared-source-slices/expected` from `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/` and runs strict `verify-composition-coverage.js` (blocks on missing `blocks[]` once goldens are regenerated).
5. `.claude/hooks/tests/media-intake-spine.test.ts` (`"by_page family..."`, `"recorded template repair..."`, `"two-member template family..."`): invokes `extract-template-family.ts` on minimal sections with no `binding` and no `shape` (only `variant: 'image'`, `content_mapping: 'hero'`), asserts `data.hero.images` holds raw `{ slot, alt, media_path }`, and passes the output to strict `verify-composition-coverage.js`. (`.claude/hooks/tests/website-writer-context.test.ts` also runs `extract-template-family.ts` on an unbound `shape: 'hero'` section.)
- Additionally, `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` imports `splitTitleDescription` from `lib/composition/section-contract.js` and expects `{ title, description: '' }` (checking `if (description.length === 0) continue;`).

**Consequence:** `page-data-derivation` criterion 9 passes `test:extract-template-family` and `composition-spine.test.ts`, then fails merge verify on all 5 `hooks:selftest` files above; modifying `splitTitleDescription` in place to throw/halt also breaks `test:check-extracted-entries`.

## 6. `family-membership.ts` stem gate (`template-files-are-stems`, landed since `154753429c`) rejects snapshots carrying `compositions/manifest.yaml` without wireframes

**Scope:** `page-data-derivation`.

**Evidence:**
- `.claude/skills/_shared/scripts/family-membership.ts` (`stemGateOf`, `check`, landed in `a864344a34`..`79ddb36cf2`): in `--writer-manifest` mode, whenever `<compositions>/manifest.yaml` exists and any unit carries a non-null `wireframe_path` matching `<root>/wireframes/<name>.md`, `check` resolves `<root>` via `resolveRepoPathField` and calls `readWireframes(root)`, failing `WIREFRAME_PATH_INVALID` if no readable wireframe set exists at that repo path.
- `page-data-derivation/brief.md` (Done-criteria 2) lists snapshot contents ("writer pages, writer manifest, page-planner secondary unit list, template and custom compositions, assignment manifest, meta lookup") without wireframes and without excluding `compositions/manifest.yaml`.

**Consequence:** Copying Buffalo's compositions folder with its `manifest.yaml` intact makes `family-membership.ts check` exit 1 (`WIREFRAME_PATH_INVALID`) on the snapshot.

## 7. `check-review-edit.ts` design is stale after `review-edit-guards` and under-specified for workspace discovery and `--units`

**Scope:** `page-data-derivation`.

**Evidence:**
- `page-data-derivation/design.md` (`2026-11-22 correction`, Q4 inputs): states `#808 (one-home-per-fact) changes the same script; that chart orders its leaf after this one.` On main now, `review-edit-guards` (`59d68b02f7`, `1082461610`) already landed in `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, adding `workspaceRootFromTarget`, `projectRootFromTarget`, `collectWebsiteInputs`, `input_hashes`, `section_blank`, and `.claude/hooks/tests/review-edit-guards.test.ts`.
- `check-review-edit.ts` takes `<lane> <target> <before.json> [--units <id>[,<id>...]]` and supports four lanes (`website`, `landing`, `pitch`, `satellite` — `satellite` is omitted from criterion 8 / `design.md`).
- `<target>` is only the writer pages directory (e.g. `.spec/workspaces/website/deliverables/writing/pages/<project>`). `family-membership.ts check` requires `--secondary <file>` (exits 2 if omitted) and fails `UNASSIGNED_PAGE` if secondary units are omitted. Neither `brief.md` nor `design.md` specifies how `check-review-edit.ts` resolves `<compositions>` and `_secondary-units.txt` from `<target>`, what happens if compositions exist without `_secondary-units.txt`, or how `--units` (used by `.claude/workflow/orchestrator/parallel.md` `Selected-page rewrite` and tested in `check-review-edit-selection.test.ts`) scopes the composition check.

**Consequence:** Without a defined discovery rule and `--units` scoping, `check-review-edit.ts` either fails with exit 2 / unrelated-page findings during Selected-page rewrite or silently misses compositions in real workspaces; the stale `#808` note hides landed `input_hashes`/`section_blank` invariants that `review-edit-guards.test.ts` enforces.

## 8. `custom-and-status-page-data` omits required contracts for `StatusPanel.astro`, `generate-status-pages.mjs`, offer `loadCensus`, and snapshot scope

**Scope:** `custom-and-status-page-data` (and snapshot boundary with `page-data-derivation`).

**Evidence:**
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (`Step 8: Emit Status Pages`) and `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs`: `StatusPanel.astro` reads `data.hero` (`eyebrow`, `title`, `lead`), `data.block` (`heading`, `body`), `data.home`, and `data.meta` (`title`, `description`) — not the typed-prop section schema from `page-data-derivation`. Moreover, `generate-status-pages.mjs` checks `wanted = ['title', 'description', ...requiredLayoutProps]` against `data.<prop>` then `data.meta.<prop>` and skips page generation (`STATUS_PROP_UNSATISFIED`) if an existing `src/data/pages/thank-you.json` lacks `meta.title`/`meta.description` (which happens when `--meta-lookup` is omitted, allowed by `page-data-derivation` criterion 7).
- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (`STATUS_COPY`, self-tests A and G): un-authored offer receipts (`/offers/a/thanks`, `/offers/b/thanks`) use `target.kind === 'thank-you'`. Dropping `STATUS_COPY['thank-you']` breaks offer receipts and self-tests A and G; the guard must distinguish root `src/pages/thank-you.astro` and `src/pages/form-error.astro` from offer receipt targets.
- `custom-and-status-page-data/brief.md` (Done-criteria 3): hardcodes `custom-pages/thank-you.md` and `form-error.md` instead of resolving writer paths from `manifest.yaml` `units[].path`.
- `custom-and-status-page-data/brief.md` (Done-criteria 4): "A planned status route with no writer page halts naming the missing unit" names no input declaring planned status routes at derivation time (`forms.yaml` is only written later by `finalize/forms-declaration`).
- `custom-and-status-page-data/brief.md` (Done-criteria 5): offer data roots take members from `family-membership.ts --landing-census --offer-slug`. In `.claude/skills/_shared/scripts/family-membership.ts` (`loadCensus`), landing copy folders have no `manifest.yaml` on disk (manifest is built in-process), whereas `extract-template-family.ts` (`parseArgs`, `discoverPages`) requires `--writer-manifest <file>`. The draft does not add `--landing-census` / `--offer-slug` CLI flags to the derivation script.
- Snapshot mismatch: `custom-and-status-page-data/brief.md` (Done-criteria 1–2) requires `homepage`, `about-us`, `contact`, `services`, `locations`, `commercial-pest-control`, `privacy`, `terms`, `thank-you`, and `form-error` in the Buffalo snapshot, whereas `forks/page-data-design.md` (Taken Q7) only names `homepage`, `about-us`, `privacy`, `thank-you`, `form-error`. Neither `page-data-derivation` nor `custom-and-status-page-data` records the filesystem path to Buffalo's local working tree (its `.spec/` is gitignored and not in this repo, and `/home/ivan/Work/clients/buffalo-exterminators` does not exist).

**Consequence:** An implementer cannot satisfy criteria 1–5 without inventing the status-page JSON schema, planned-route input, offer `--landing-census` CLI mode, and finding an unnamed external Buffalo working tree twice across two leaves.

## 9. Draft contract defects: missing 2026-11-24 observation, wrong `Owned` paths, script name in criterion 9, and `#837` checklist shape

**Scope:** `page-data-derivation`, `custom-and-status-page-data`, `page-data-build-entry`.

**Evidence:**
- All three `design.md` files paste `forks/page-data-design.md` starting with a truncated line (`` ` (1a, 2a, 3a, 5a, 6a binding here). ``) and omit the 2026-11-24 charting observation that measures the 39 `#837` title-only items; `page-data-derivation/brief.md` (Done-criteria 5) then cites `forks/page-data-design.md` (a chart-local path absent from a standalone leaf).
- `page-data-derivation/design.md` (`Leaf architecture` -> `Owned`) names `scripts/verify-extract-template-family-fixtures.ts`, `test/extract-template-family-fixtures/`, `lib/composition/section-contract.js`, and `n1-source.js` without the `.claude/skills/dev-build-astro/` prefix (repo-root `scripts/verify-extract-template-family-fixtures.ts` and `test/extract-template-family-fixtures/` do not exist). `page-data-build-entry/design.md` (`Owned`) writes `post-build-gate.md` instead of `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`.
- `page-data-derivation/brief.md` (Done-criteria 9) names a specific test script (`bun run test:extract-template-family`).
- `page-data-derivation/brief.md` (Done-criteria 5) relies on distinguishing collections "whose item needs a body" (`{title, description}[]` cards) from plain checklist/string-list collections (which `#837` expects to stay valid lists, never halted as misfits), while `brief.md` criterion 1 lists only one `collection` prop kind. Also note `lib/composition/section-contract.js` `splitTitleDescription` currently splits on em-dash (`—`) in addition to `:`; criterion 5 only mentions `**Lead** rest` or `Title: rest`.

**Consequence:** Handed-off leaves contain broken references and unprefixed paths; without separating plain-list vs titled-card collection kinds in the schema module, either plain bullet checklists falsely halt or `#837` title-only cards slip through.

## 10. Signpost 5a test-deletion duty is empty in all three drafts

**Scope:** `page-data-derivation`, `custom-and-status-page-data`, `page-data-build-entry`.

**Evidence:** Every `design.md` quotes Signpost 5a ("the leaf deletes every test its new proof makes redundant and names the test that still catches each bug"), yet none of the three drafts names any existing test to delete.

**Concrete tests each leaf makes redundant and must delete (with the test that still catches each bug):**
- **`page-data-derivation`:**
  - Delete `.claude/hooks/tests/extract-template-family-spine.test.ts` and `.claude/hooks/tests/fixtures/composition-spine/extract-script/`:
    - `"a child-links table extracts as child-listing items"` -> caught by `page-data-derivation` criterion 4's collection-form test in `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` + Buffalo snapshot.
    - `"by_page members extract their own alt and manifest image"` -> still caught by `.claude/hooks/tests/media-intake-spine.test.ts` (`"by_page family: real assign, extraction and check bind member images with reuse and no shared_identity"`).
    - `"extracted data matches the recorded goldens and passes render coverage"` -> golden determinism is caught by `verify-extract-template-family-fixtures.ts`, and render coverage is caught by `.claude/hooks/tests/composition-spine.test.ts` (stages 11–12).
  - Prune redundant/obsolete cases under `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/` that duplicate Buffalo snapshot coverage or assert legacy `blocks[]`-alongside-typed-fields / warning-only `ORPHAN_CONTENT` behavior (e.g. `synthetic-faq-lead-ins`), keeping only distinct edge-case proofs not covered by the snapshot.
- **`custom-and-status-page-data`:**
  - Delete `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/` (whose runner message in `verify-extract-template-family-fixtures.ts` asserts `"CUSTOM pages are not script-extracted"`): exclusion of custom pages from a family's output folder is still caught by `.claude/hooks/tests/reader-consistency.test.ts` (`"batching boundary: resolver families -> _content-batch-assignments.yaml script_families -> extractor --members"`).
- **`page-data-build-entry`:**
  - Delete the page-data `rewritten` assertions in `.claude/hooks/tests/site-media-publisher.test.ts` (`src/data/hero.json` and `src/data/meta.json` rewrite checks in `"publish copies each destination once, rewrites data files and sweeps only owned media"`, `"a reviewed assignment written by image-slot-assign keeps its bundle file in closure, publishes and rewrites data"`, and `"a reviewed fill naming the photo-map output_path publishes the recorded derivative"`) and the page-data `rewritten` assertions in `.claude/hooks/tests/media-intake-spine.test.ts` stage 6 (`pages/home.json`, `pages/landing.json`, `shot.json`), keeping the `shared/site-chrome.json` rewrite tests in both files -> image URL/width/height/candidates resolution into page data is caught by `page-data-build-entry` criterion 3's derivation proof.

**Consequence:** Without explicitly scheduling these deletions inside each leaf's ownership, the suite grows with duplicate coverage in violation of Signpost 5a and the superseded `hooks:selftest` tests fail at merge.
