# Territory Map: lens-publish-set (Seat D)

## Systems Framing (1a)
- **Stocks:** (1) Source mockup trees (`variants_dir` with `variant-*.html`/`final.html`/`imported/*`, plus outside page-mockup roots like `deliverables/design/page-mockups/<project>/`); (2) durable publish-set & review state (`state.md` selection, `_variant-assignments.yaml`, `_lens-review/session.json`, `_lens-review/round-NNN/publish.json`); (3) staged serving tree (`<deliverable_dir>/_lens-publish/round-NNN/`); (4) remote mirrored R2 set under `/<client_slug>/`.
- **Flows:** Publish-set resolution (`intendedHtmlFiles`, duplicate `galleryVariantFiles`, gallery `--files`) → gallery generation (`generate-gallery.ts` writing `index.html` + `_font-delivery.json`) → staging (`stage-publish-set.ts` copying HTML + `mockupDependencyFiles` closures + `localAssetRefs` gallery assets) → gates (`check-review-evidence.ts`, `check-font-delivery.ts`) → mirror upload (`upload.ts` writes batches then prunes remote paths absent locally) → `ensure-review-link` → identity check → `publish.json` + `session.json` writes.
- **Broken loop:** In loop rounds (`round > 1`), `intendedHtmlFiles()` hardcodes `['final.html']` under `variants_dir` while `generate-gallery.ts` also accepts `--files`. Deriving the publish set twice means extra pages added via `--files` are linked in `index.html` but omitted from `_lens-publish/round-NNN/`, so `upload.ts` prunes them remotely. To stop pruning, the operator hand-stages files and hand-writes `publish.json`/`session.json`—a reinforcing bypass loop outside the skill's evidence and font gates.

## 1. Material Forks

### F1 · Where is the publish set recorded once and how does it persist across loop rounds?
- **F1a (pick): Single publish-set authority in `intendedHtmlFiles` backed by a durable `_lens-review/` record + optional handoff input, with `galleryVariantFiles` deleted.**
  - Add optional `extra_pages` (or `publish_set`) to `data/lens-connector-handoff.schema.json`, `SKILL.md`, and `subroutines/connectors/publish.md`, persisted to `<deliverable_dir>/_lens-review/` (or read from the prior completed round's `publish.json` when omitted on a later loop round). `generate-gallery.ts`, `stage-publish-set.ts`, and `check-review-evidence.ts` all call `intendedHtmlFiles`; delete `galleryVariantFiles` in `generate-gallery.ts` (keep `--files` solely for `restyle-prepare.ts`'s temp-dir invocation).
  - *Reason:* Satisfies 1a (one stock read by gallery, stager, evidence, `publish.json`) and 7a (an existing session with extra pages in `round-NNN/publish.json` keeps them on round N+1 without re-specifying or hand-staging).
  - *Cost:* Schema + subroutine + shared resolver updates across 3 scripts.
- **F1b: Add `--files <json>` to `stage-publish-set.ts` and `check-review-evidence.ts`.**
  - *Reason:* Minimal diff per script.
  - *Cost:* Violates 1a; caller must pass parallel `--files` flags to three commands, leaves `galleryVariantFiles` duplication intact, and loses state on round N+1 if omitted.
- **F1c: Auto-scan `deliverables/design/page-mockups/` on loop rounds.**
  - *Reason:* Zero handoff change.
  - *Cost:* Violates 1a/3a (directory census stages unapproved/draft pages and cannot disambiguate subfolder roots like `korvat-pdp-plp/`).

### F2 · How are pages outside `variants_dir` rooted, dependency-closed, and mapped to served paths?
- **F2a (pick): Explicit `{ root, path, served_path }` (or `{ source_dir, files, served_prefix }`) contract staged directly into `_lens-publish/round-NNN/<served_path>` via `mockupDependencyFiles(entryAbs, root)` (with prior-round `_lens-publish/` fallback for 7a).**
  - Each outside page declares its containment `root` (e.g. `design/page-mockups/korvat-pdp-plp`) and POSIX relative `served_path` (e.g. `korvat-pdp-plp/santoku-nozevi.html`, forbidding `/`, `..`, `index.html`, `final.html`, and collisions). `stage-publish-set.ts` runs `mockupDependencyFiles(entryAbs, root)` (not shallow `localAssetRefs`) so CSS/JS transitive refs are staged under the same `<served_prefix>/` and any escape/missing ref halts before copy. When carrying forward an existing round (like Korvat round 3 where `publish.json` has `korvat-pdp-plp/*.html` without a separate source-root record), resolve against the prior active round's hash-verified `_lens-publish/round-NNN/` closure if absent from `variants_dir`.
  - *Reason:* Preserves relative asset links (`assets/...` → `<served_prefix>/assets/...`), avoids mutating `variants_dir`, matches `restyle-round.ts` `classifyRoundFiles` closure rules, and repairs existing sessions on rerun (7a).
  - *Cost:* Stager and evidence checker must map `(root, entry) -> served_prefix` instead of assuming a single `variantsDir` root.
- **F2b: Pre-import outside pages into `<variants_dir>/imported/<slug>-<hash8>/` (reusing `mockup-import.ts` `stageImport`).**
  - *Reason:* Keeps `variants_dir` as the single filesystem root for stager and evidence checks.
  - *Cost:* Mutates `variants_dir` with copies of `page-mockups/`, changes served URLs to `imported/<slug>-<hash8>/...` (breaking Korvat's existing `korvat-pdp-plp/...` URLs and annotations on round 4), and goes stale when page mockups are edited.
- **F2c: Allow `../` paths relative to `variants_dir` without a separate root/served-path contract.**
  - *Reason:* Simple string list.
  - *Cost:* Rejected by `mockupDependencyFiles` (`ESCAPE`), `generate-gallery.ts`, and `upload.ts`, and collides when both `variants_dir` and outside pages have `assets/`.

### F3 · How do `check-review-evidence.ts` and `check-font-delivery.ts` enforce 3a over every published page?
- **F3a (pick): Full publish-set closure + order check in `check-review-evidence.ts` (round > 1) and recursive `.html` scan with per-file `dirname(filePath)` asset-root resolution in `check-font-delivery.ts`.**
  - In `check-review-evidence.ts` (`round > 1`): require `final.html` AND every intended HTML page from the publish set to exist in `publishDir`, verify each page's `mockupDependencyFiles(abs, publishDir)` closure is present and matches source hashes with zero unreferenced drift files, and emit `files[]` preserving intended HTML order (so `restyle-prepare.ts` never reorders cards).
  - In `check-font-delivery.ts`: replace the top-level `index.html | final.html | variant-*.html` filter with a recursive `.html` walk (excluding `_variant-review`, `_lens-review`), and resolve embedded `<script id="font-delivery">` `note.assets_root` against `dirname(filePath)` (falling back to `dir`) plus directory-level `_font-delivery.json`.
  - *Reason:* Enforces 3a across every published page and guarantees `restyle` compatibility.
  - *Cost:* Must verify all 23 `check-font-delivery.ts --self-test` fixtures (including `nested-path-components/button.html`) still pass.
- **F3b: Keep `check-review-evidence.ts` checking only `staged.includes('final.html')` in loop rounds and `check-font-delivery.ts` top-level filter.**
  - *Reason:* No gate edits.
  - *Cost:* Violates 3a: extra pages bypass both evidence completeness and font-delivery verification, and `restyle-prepare.ts` can later fail on missing transitive dependencies or reorder gallery cards.

## 2. What Each Option Could Break or Invite Later
- **F1a / F2a:** Once extra pages appear in the client gallery, clients will annotate them in Lens. `whole-skill-mockup-refine` (`Step 3: Page-Scope Filter` and `Step 8`) currently scopes refine to one `chosen_variant_path` and always writes `final.html`, marking annotations on other `pageUrl`s as `out_of_scope`. Operators may later expect multi-page refine; keeping refine single-target for now is fine, but the boundary must be clear. Also, `check-review-evidence.ts` currently sorts `files[]` lexicographically while `restyle-prepare.ts` reads card order from `publish.json` `files[]`; if `publish.json` sorts `catalog/x.html` before `final.html`, a later `restyle` silently flips card 01 and `final.html`.
- **F1b:** Invites agents to pass different `--files` arrays to `generate-gallery.ts` and `stage-publish-set.ts`, recreating the exact prune hazard.
- **F2b:** Content-hash directory names (`imported/<slug>-<hash8>/`) change on every edit to an extra page, orphaning prior Lens annotation `pageUrl`s across rounds.
- **F3a:** Walking all `.html` in `check-font-delivery.ts` when called on `variants_dir` (`variant-assembler.md`) will also scan any stray or imported `.html` under `variants_dir`; excluding `_variant-review`/`_lens-review` and retired designs prevents false halts.

## 3. Practitioner Questions, Pitfalls & External Operations
- **Pitfall 1 (`localAssetRefs` vs `mockupDependencyFiles`):** `INTAKE.md` notes the operator used `localAssetRefs` when hand-staging. In code, `stage-publish-set.ts` uses `localAssetRefs` *only* for `index.html` and uses `mockupDependencyFiles` for all other HTML. `localAssetRefs` does not recurse into CSS `url()`/`@import` or JS `import` and does not filter `<a href>` navigation links. Extra pages must use `mockupDependencyFiles` for transitive closure (matching `restyle-round.ts` `classifyRoundFiles`), while `localAssetRefs` stays on `index.html`.
- **Pitfall 2 (`check-font-delivery.ts` nested `assets_root`):** `check-font-delivery.ts` currently resolves embedded `<script id="font-delivery">` `note.assets_root` as `join(dir, note.assets_root)`. For a page staged at `_lens-publish/round-003/korvat-pdp-plp/page.html`, its fonts live at `korvat-pdp-plp/assets/...` (`join(dirname(filePath), note.assets_root)`), so `join(dir, ...)` would falsely halt `FONT_INPUT_MISSING`.
- **Pitfall 3 (Page-mockup font notes):** `whole-skill-page-mockups` loads fonts from `_font-delivery.json` and may omit embedded `<script id="font-delivery">` unless carried from the template; either the staged directory's `_font-delivery.json` (from `gallery_presentation.font_delivery`) or the page's embedded/subfolder note must cover all non-system families used in extra pages.
- **External operations:** None added. `bun run integration lens upload` and `ensure-review-link` are existing guarded Lens API writes (forbidden without an operator grant under 4a). Local proof calls required before handoff: `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`, `bun test .claude/skills/dev-lens-connector/test/`, and `bun .claude/workflow/scripts/contracts-verify.ts`.

## 4. Evidence
- **Operator:** `issues/chart/lens-publish-set/INTAKE.md` (`Scope`, `Observation`, `Reproduction`, `Suspected cause`), `issues/chart/lens-publish-set/forks/signposts.md` (`Questions`, `Findings`, `Taken`), read 2026-11-05.
- **Better-than-training (inspected code, 2026-11-05):**
  - `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`: `intendedHtmlFiles`, `localAssetRefs`, `isNeverStaged`, CLI main.
  - `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`: `galleryVariantFiles`, `parsePresentation`, `parseDisplayNames`, `deriveVariantDisplay`, `generateGalleryHtml`, CLI main (`--files`).
  - `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`: `stagedFiles`, CLI main (round 1 vs `round > 1` check).
  - `.claude/skills/_shared/scripts/check-font-delivery.ts`: `checkDir`, `gateEntry`, `SELF_TEST_CASES`.
  - `.claude/skills/_shared/scripts/active-set.ts`: `readActiveSet`, `selectedArtifactDeps`.
  - `.claude/skills/_shared/scripts/mockup-dependencies.ts`: `readMockupDependencies`, `mockupDependencyFiles`, `navigationReference`.
  - `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` & `restyle-round.ts`: `writeRoundArtifact`, `classifyRoundFiles`.
  - `.claude/skills/dev-lens-connector/scripts/restyle-prepare.ts` & `restyle-publish-state.ts`: CLI mains.
  - `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (Steps 1–6), `SKILL.md` (`inputs.variants`), `data/lens-connector-handoff.schema.json`.
  - `integrations/lens/commands/upload.ts`: `prepareUpload`, `executePreparedUpload`.

## 5. Fog
- Whether Korvat's page-mockup HTML files in `design/page-mockups/korvat-pdp-plp/` embed `<script id="font-delivery">` in `<head>` or rely on a folder-level `_font-delivery.json` (client `.spec` is off-limits per 4a; handling both embedded `<script id="font-delivery">`, subfolder `_font-delivery.json`, and root `_font-delivery.json` in `check-font-delivery.ts` removes the dependency on that unseen state).
