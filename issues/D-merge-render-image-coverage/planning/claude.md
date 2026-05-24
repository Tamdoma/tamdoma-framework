# Position

The seed report correctly diagnoses a real framework gap: `verify/render-coverage` is the advertised post-page-assembly verifier across every website-producing blueprint, and its purpose statement frames it as "verifies phase outputs against upstream artifacts after transformations" (`.claude/docs/reference-index.md`). Its live implementation, however, is narrowly scoped to "grep sampled HTML for expected content strings from the specification" (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`). The gap between the doc-level framing and the live behavior is exactly where the seed-report failure mode lives: an empty image slot is a fidelity-sensitive rendering defect after a lossy transformation, but the verifier never enumerates `<img>` elements, never parses the rendered HTML's structure, and never cross-references the build-output static-assets surface. The pages render with dark-rectangle fallback shapes, the verifier sees the expected headings and meta tags present in the HTML, and the phase passes with the defect intact.

The fix is structural, not a one-off check inside one consumer skill. The framework already encodes the right home for it: `test-verify` is "for deterministic cross-references, not open-ended review" (`.claude/skills/test-verify/SKILL.md`) and currently ships six sibling coverage subroutines using the same 4-line-stanza shape (`verify/content-extraction-coverage`, `verify/content-writing-coverage`, `verify/component-coverage`, `verify/css-output-coverage`, `verify/remediation-coverage`, `verify/render-coverage`). `phase-lifecycle.md` already endorses the placement: "after rendered page assembly" is listed under "Common placements" (`.claude/docs/phase-lifecycle.md`). Every existing website blueprint already wires a `development-render-verify` phase that runs `verify/render-coverage` (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`). The change set lands as one new sibling subroutine, one new shared library backing it, and four-to-five blueprint manifest edits that add the new subroutine identifier to the existing phase's `subroutines:` array — plus an update to `.claude/workspaces/global/blueprints/_template.md`'s advertised list so future blueprints carry the rule by default.

I recommend a new sibling `verify/image-coverage` subroutine rather than absorbing the new check into `verify/render-coverage`'s body. Three grounds. First, the existing pattern names each cross-reference explicitly — `content-extraction-coverage` is not part of `content-writing-coverage`; `css-output-coverage` is not part of `render-coverage`. Naming the new concern preserves the catalog's predictability for both humans and the dispatch contract. Second, the existing `render-coverage` body is a single grep over sampled HTML; the new check requires HTML parsing, `<img>` enumeration, manifest-source-precedence resolution, and per-`src` build-output lookup. These are different cost shapes; splitting them lets each subroutine remain understandable in isolation. Third, the blueprint manifest already lists subroutines as an array — adding one more identifier per blueprint is one-line-per-blueprint churn, not a structural rewrite. Synthesis can arbitrate this against an absorption argument from the peer; my read is that absorption silently turns a string-grep subroutine into a parse-and-resolve subroutine, which violates the framework's preference for narrow, named cross-references.

The image-bearing-component detection contract is the most interesting design surface. The seed report frames detection in satellite-network terms (the slot manifest from `design-bootstrap-image-slots`). That manifest is real and useful (`.claude/skills/design-bootstrap-image-slots/SKILL.md`) but not present in every blueprint. `dev-build-astro` consumers produce `_component-map.json` with `imageVariant`/`imageVariantOf` fields (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`). Other blueprints may produce thinner metadata. The verifier needs a manifest-precedence rule with a markup-convention fallback, not a single hard-coded source. The precedence I recommend: prefer `06-images/image-manifest.json` slots (most explicit, satellite-network-grade), fall back to `_component-map.json` image-variant entries, fall back to rendered-HTML markup convention (`data-slot="image"` attributes, design-system-published image component class signatures). The markup-convention fallback is what catches the seed-report failure mode in projects whose component map happens not to carry `imageVariant` declarations — the dark-rectangle fallback shape is a rendered component with a known image-bearing class signature; the verifier detects the slot from that signature and finds it empty.

# Recommended Direction

**A. Shared library `image-slot-coverage` housing the deterministic algorithms.**

Path: `.claude/skills/_shared/libraries/image-slot-coverage/`. Contents:

- `INDEX.md` — algorithm flow doc, manifest-source precedence, severity classification, known-external-allowlist contract, binding contract.
- `extract-image-slots.md` — manifest+markup discovery. Manifest sources in precedence order: (1) `06-images/image-manifest.json` slot entries when path is available on the handoff or in a standard location; (2) `_component-map.json` entries carrying `imageVariant`, `imageVariantOf`, or an explicit image-bearing flag; (3) rendered-HTML markup convention (`data-slot="image"`, `data-component=<image-bearing-component-name>` cross-referenced against an allowlist published by the design system). When only the markup convention is available and the design system has published no image-bearing component signature, emit `MANIFEST_FALLBACK_UNAVAILABLE` and PASS with an explicit info note rather than silently passing with zero slots detected.
- `extract-rendered-images.md` — HTML parse, collect `<img>` elements with `src`, `alt`, `data-component` (when present), and wrapping-element ancestry. Normalize the `src` to a resolution key (collapse relative-path forms, strip leading `./`, normalize separators).
- `resolve-src.md` — `src` resolution against the build output (`dist/` default for Astro consumers, blueprint-declared override) with explicit precedence: known-external-allowlist match -> data URI -> absolute path resolving under the build root -> relative path resolving under the page's directory -> unresolved (FAIL).
- `severity-rules.md` — slot classification table:
  - `RESOLVED` — slot has an `<img>` with a `src` that resolves to a file under the build output.
  - `EMPTY` — slot detected by manifest or markup convention but no `<img>` rendered, or `<img>` with empty/whitespace `src`.
  - `BROKEN_SRC` — `<img>` with a non-empty `src` that does not resolve and is not on the known-external allowlist.
  - `KNOWN_EXTERNAL` — `<img>` `src` matches the blueprint-declared known-external allowlist (CDN host, third-party logo URL, etc.) or is a data URI.
  - FAIL on any `EMPTY` or `BROKEN_SRC`. PASS only when every detected slot is `RESOLVED` or `KNOWN_EXTERNAL`.
- `fixtures/` — eight canonical cases:
  - `all-resolved-pass/` — every slot resolves.
  - `missing-slot-fail/` — manifest declares a slot, rendered page has no `<img>` or has `<img src="">`; FAIL with page route + component + slot citation.
  - `broken-src-fail/` — `<img src="/images/hero.jpg">` with no `dist/images/hero.jpg`; FAIL with the broken `src`.
  - `known-external-honored/` — `<img src="https://cdn.example.com/logo.png">` and the handoff includes `cdn.example.com` on the allowlist; PASS with `KNOWN_EXTERNAL` classification.
  - `partial-manifest-fallback/` — no `image-manifest.json`, `_component-map.json` lacks `imageVariant` fields, the markup convention (`data-slot="image"`) detects the slot and finds it empty; FAIL.
  - `multi-page-aggregation/` — three pages, two pass and one fails; FAIL aggregated with per-page citations.
  - `data-uri-allowed/` — `<img src="data:image/png;base64,...">`; PASS.
  - `manifest-fallback-unavailable-info/` — no manifest sources and no design-system-published markup signatures; PASS with `MANIFEST_FALLBACK_UNAVAILABLE` info note.
- `scripts/verify-fixtures.ts` — fixture verification driver under Bun.

Wire `package.json`: add `test:image-slot-coverage` and chain into `framework:verify`.

**B. `test-verify` subroutine wrapping the algorithm.**

Path: `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape (`Read` / `Cross-reference` / `PASS threshold` / `FAIL threshold`), modeled on `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` and `.claude/skills/test-verify/subroutines/verify/render-coverage.md`.

Reads:

- `phase_handoff_path` (resolves build-output directory and page route inventory).
- `previous_phase_handoff_path` when needed to recover upstream `_component-map.json` and `media-manifest.json` paths.
- Optional handoff input `known_external_allowlist` (array of host strings); absent means strict build-output-only resolution.

Cross-reference:

1. Run the project build command declared by the phase contract (or read the dist directly when a sibling `phases/build-verify` left a fresh `dist_path` on the handoff, matching the existing pattern in `verify/css-output-coverage`).
2. Resolve manifest sources in precedence order via the shared library.
3. Enumerate every rendered HTML page in the build output (full enumeration, not sampling — the seed-report failure is page-distributed and sampling lets it recur).
4. For each page: collect `<img>` elements, cross-reference each detected image-bearing slot against the rendered `<img>` set, classify per `severity-rules.md`, accumulate citations.

PASS threshold: every detected image-bearing slot across every rendered page is `RESOLVED` or `KNOWN_EXTERNAL`.

FAIL threshold: any slot classified `EMPTY` or `BROKEN_SRC`. Citation shape per finding: `FAIL: <classification>: <page_route>: <component_identifier>: <slot_identifier>: <broken_or_empty_src>: <remediation_hint>`.

Update `.claude/skills/test-verify/SKILL.md`:

- Add the new row to `## Subroutines` (id `verify/image-coverage`, purpose "Verify that every image-bearing component slot resolves to a real image asset in the build output, and that every rendered `<img src>` resolves to a real file (or is known-external).", use-when "after rendered page assembly when image-bearing components are part of the design system", multi-fit yes, key inputs `phase_handoff_path`, key outputs `verdict + per-page citations`).
- Update `description` field to advertise image-coverage in the enumeration of cross-references.

**C. Blueprint wiring.**

Add `verify/image-coverage` to the `development-render-verify` (or equivalent post-page-assembly verifier) phase's `subroutines:` array in every existing website-producing blueprint:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

For `.claude/workspaces/seo/blueprints/satellite-network.md`: that blueprint runs the per-site `test-audit-pbn-network` audit chain, which already includes an image-slots-and-EXIF check at the per-site quality gate (`.claude/docs/reference-index.md` row for `test-audit-pbn-network` and `.claude/skills/test-audit-pbn-network/SKILL.md`). My recommendation is to leave satellite-network alone for this issue: the existing per-site audit gate already covers the seed-report failure mode for that blueprint, and adding the new sibling on top duplicates coverage. Synthesis arbitrates if the peer argues that consistency across blueprints outweighs the duplicate-check cost.

Update `.claude/workspaces/global/blueprints/_template.md`'s advertised subroutine list under the rendered-page-assembly placement so future blueprints carry the rule by default.

**D. Documentation alignment.**

`.claude/docs/phase-lifecycle.md` — the "after rendered page assembly" placement bullet stays as-is in shape; the subroutine list expands to mention image-coverage explicitly so future blueprint authors know which subroutines belong at that placement.

`.claude/docs/reference-index.md` — three rows updated. Add the new shared library under `## Shared`. Update the `test-verify` row purpose to mention image-slot coverage. Update the `dev-build-astro` and `design-bootstrap-image-slots` related-docs columns to cross-reference the new shared library (the verifier consumes their outputs).

**E. Severity, override, and known-external contract.**

- Severity is BLOCKER. The verifier emits FAIL; the orchestrator's checkpoint discipline handles operator override at the checkpoint approval block. The override is logged in the checkpoint approval surface, not silent. No skill-level downgrade flag.
- Known-external allowlist is one optional handoff field (`known_external_allowlist: string[]`). Hosts on the allowlist produce `KNOWN_EXTERNAL` classification. Data URIs are implicitly resolved (no allowlist entry required).
- Remediation hints in each FAIL citation name the upstream surface to inspect: composition map (when the slot is wired but the data file lacks the image field), content data file (when the data field is null), media manifest (when the asset is named in the manifest but missing from the build output), image manifest (for satellite-network's `06-images/image-manifest.json` slots), or component-prop (when the component's image prop is structurally not wired in the assembled page file).

# Risks

**R1. False positives on intentionally non-image components that happen to carry a `data-slot="image"` ancestry.** A non-image component nested inside an image-bearing wrapper could be misclassified as a slot when the manifest is absent and the markup convention is the only source. Mitigation: the markup-convention fallback is narrow — it matches `data-slot="image"` only on the rendered element itself, not on ancestors; and the design-system-published component class signature list is opt-in per blueprint. Residual risk: low.

**R2. False negatives when a component renders an image through a non-`<img>` element.** CSS `background-image` styles, `<svg>` `<image>` elements, `<picture>`/`<source>` shadowing, lazy-loaded `<img data-src>` patterns. Mitigation: scope the v1 verifier to literal `<img src>` elements (the seed report's failure mode) and document the exclusions in `extract-rendered-images.md`. Add fixture coverage for `<picture>` and lazy-loaded `<img>` in a follow-up DRY pass once the v1 rule ships and the consumer-project failure stops recurring.

**R3. Manifest precedence ambiguity in mixed projects.** A satellite-network site with `06-images/image-manifest.json` plus a custom `_component-map.json` could have slots declared in both sources with conflicting names. Mitigation: precedence is strict (`06-images/image-manifest.json` wins when present). Document the rule in `INDEX.md`. Residual risk: low because manifest co-presence is rare across the existing blueprint set.

**R4. Build-output path divergence across blueprints.** Astro defaults to `dist/`; future blueprints could use `build/`, `out/`, or a workspace-relative path. Mitigation: the verifier reads the build-output root from `phase_handoff.outputs.dist_path` (the same field that `verify/css-output-coverage` already consumes per `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`); blueprints already plumb it. Residual risk: low.

**R5. Known-external allowlist drift.** A consumer project's allowlist could grow to cover broken external URLs by accident, suppressing real defects. Mitigation: the allowlist is on the handoff (per-run), not the SKILL.md (framework-level). check-issue is the natural review surface. Residual risk: dependent on operator discipline; out of scope to harden further in this issue.

**R6. Blueprint churn surface.** Every existing website-producing blueprint needs the new subroutine identifier added. The count is small (four blueprints plus the template) but the change-set discipline matters: missing one blueprint silently regresses for that consumer flow. Mitigation: `tamdoma-implement-issue` mandates grep-based completeness; `tamdoma-merge-issue` audits reference-index alignment pre-merge. Residual risk: low under the existing workflow.

**R7. Full-enumeration cost.** Parsing every rendered HTML page (rather than sampling one per template type) increases verifier runtime. For a typical website blueprint output (10-30 pages), HTML parsing in TypeScript via lightweight DOM-text extraction is sub-second. The cost is dominated by build-time, not verify-time. Mitigation: profile during implementation; if regression is real, accept sampling for HTML-parse-only and full enumeration for `<img>` extraction (the cheap half). Residual risk: low.

**R8. Reference-index discipline.** Three rows touch in this change (new shared library, `test-verify` purpose, `dev-build-astro` + `design-bootstrap-image-slots` related docs). Mitigation: implement-issue mandates the same-pass update; merge-issue audits. Residual risk: low.

# Simpler Alternative

**Single-line edit to `verify/render-coverage.md` adding "no `<img src>` resolves to a missing file" check.**

Edit `.claude/skills/test-verify/subroutines/verify/render-coverage.md` to add a second Cross-reference bullet: "For every `<img src="...">` in the sampled rendered HTML, verify the `src` resolves to a real file in the build output." Update PASS/FAIL threshold accordingly.

Skip the new shared library. Skip the sibling subroutine. Skip the blueprint manifest edits. Skip the documentation alignment churn.

**Why I would not choose this.** Three weaknesses. First, sampling lets the seed-report failure recur: if the broken slot manifests on `services/[...slug].astro` and the sampled page is `index.astro`, the check still passes. Second, the empty-slot half of the rule (component declares an image prop but no `<img>` rendered) is not catchable from `<img>` enumeration alone — the verifier needs the manifest-or-markup source to know a slot was expected. Third, mutating the existing `render-coverage` body from "grep for strings" to "parse + resolve + cross-reference" silently changes that subroutine's cost shape and contract, which violates the framework's preference for narrow, named cross-references. The simpler alternative looks cheap because it is cheap; it is also the same shape of mistake the seed report is reporting — a check that looks present but is silently bypassable.

**Where the simpler alternative is the right call.** If planning synthesis decides v1 must ship with absolute-minimum framework churn (e.g., because the orchestrator's manifest-precedence logic is judged too rich for a first pass), then the simpler alternative can land as a stopgap while a follow-up DRY pass extracts the shared library and lifts the rule into a sibling subroutine. The two are sequencing options, not replacements.

# Checklist

### A. Shared library

- [ ] Create `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` documenting algorithm flow, manifest-source precedence, severity classification, known-external-allowlist contract.
- [ ] Author `extract-image-slots.md` — manifest+markup discovery in precedence order with the `MANIFEST_FALLBACK_UNAVAILABLE` info-pass rule.
- [ ] Author `extract-rendered-images.md` — `<img>` enumeration with `src`/`alt`/`data-component` capture and `src` normalization.
- [ ] Author `resolve-src.md` — resolution against build output with explicit precedence (allowlist, data URI, absolute, relative, unresolved).
- [ ] Author `severity-rules.md` — `RESOLVED` / `EMPTY` / `BROKEN_SRC` / `KNOWN_EXTERNAL` classification table.
- [ ] Build `fixtures/all-resolved-pass/`.
- [ ] Build `fixtures/missing-slot-fail/`.
- [ ] Build `fixtures/broken-src-fail/`.
- [ ] Build `fixtures/known-external-honored/`.
- [ ] Build `fixtures/partial-manifest-fallback/`.
- [ ] Build `fixtures/multi-page-aggregation/`.
- [ ] Build `fixtures/data-uri-allowed/`.
- [ ] Build `fixtures/manifest-fallback-unavailable-info/`.
- [ ] Author `scripts/verify-fixtures.ts` running under Bun.
- [ ] Add `test:image-slot-coverage` to `package.json`; chain into `framework:verify`.

### B. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the 4-line-stanza shape.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new row.
- [ ] Update the SKILL.md `description` field to advertise image-coverage.

### C. Blueprint wiring

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md` — add `verify/image-coverage` to `development-render-verify` subroutines.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md` — same edit.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — same edit.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — same edit on the `development-render-verify` phase.
- [ ] `.claude/workspaces/global/blueprints/_template.md` — add `verify/image-coverage` to the advertised subroutine list under the rendered-page-assembly placement.
- [ ] Verify `.claude/workspaces/seo/blueprints/satellite-network.md` is correctly excluded (existing `test-audit-pbn-network` covers the same surface for that blueprint). Document the exclusion rationale in `extract-image-slots.md` or `INDEX.md`.

### D. Documentation alignment

- [ ] Update `.claude/docs/phase-lifecycle.md` to mention image-coverage under the "after rendered page assembly" placement.
- [ ] Update `.claude/docs/reference-index.md`:
  - Add the new shared library row under `## Shared`.
  - Update the `test-verify` row purpose to mention image-slot coverage.
  - Update the `dev-build-astro` related-docs column to cross-reference the new shared library.
  - Update the `design-bootstrap-image-slots` related-docs column to cross-reference the new shared library.

### E. Regression and verification

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Manual smoke: run a known-pass and a known-fail fixture through the new verifier end-to-end; confirm log shape conformance.
- [ ] Manual smoke: re-run an existing `development-render-verify` fixture (where present) to confirm no regression on `verify/render-coverage`.
- [ ] Manual smoke: reproduce the seed-report scenario (image-bearing component invoked without a wired `image` prop) and confirm the verifier catches it with page + component + slot citations.

## Rebuttal Addendum

Read Codex's independent position in `codex.md` (the `# Position` through `# Checklist` body, not any rebuttal). The verdict: substantial convergence on the structural shape — new sibling `verify/image-coverage` under `test-verify`, shared library backing, full-page enumeration, BLOCKER severity, four-blueprint + global-template wiring, satellite-network left to its existing `test-audit-pbn-network` lane. Where Codex pushes back, three of the four pushbacks are correct against the live framework and my independent position needs revising; one is closer than I first wrote but the merged answer is a refinement, not Codex's wholesale version. Plus one item Codex flagged that my position missed entirely.

### Agreements I will not relitigate

- Sibling subroutine, not absorption into `verify/render-coverage`. Both positions converge; synthesis just records the merge.
- Full HTML enumeration, not sampling. Same.
- BLOCKER severity, operator override at the checkpoint, no skill-level downgrade flag. Same.
- Shared library under `.claude/skills/_shared/libraries/image-slot-coverage/` with a Bun fixture-runner script (script-backed, modeled on `dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` and `_shared/libraries/mockup-paragraph-coverage/`), wired into `framework:verify`. Same.
- Wire into `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, and `global/blueprints/_template.md`. Same.
- Documentation alignment in the same implementation pass — `.claude/docs/phase-lifecycle.md` plus three rows in `.claude/docs/reference-index.md`. Same.

### Concession 1: My `_component-map.json` field names were wrong

My independent position named the image-bearing-component signal as `imageVariant` / `imageVariantOf` and treated `_component-map.json` as the primary `dev-build-astro` source. Codex's framing is correct against the live contract. Reading `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` Step 2 verbatim: the live phase reads `requiresImage` and `imageTreatment` from the resolved component metadata and HALTs `IMAGE_PROP_COMPONENT_NOT_FOUND` on lookup miss. The canonical field is `requiresImage`, declared on the component-library contract at `.claude/skills/design-create-components/kit/contracts.md` and consumed by `image-prop-wiring`. My `imageVariant` framing came from the wrong mental model and would have shipped a verifier that read non-existent fields.

Sharpened recommendation: the slot-discovery precedence anchors on `requiresImage`, not `imageVariant`. The shared library's `extract-image-slots.md` reads component metadata via `_component-map.json` and treats any component with `requiresImage: true` (resolved against the section entry's `component` reference) as image-bearing. Composition-preserved `images[]` is the same signal viewed from the data side. This is the same set the build-time `image-prop-wiring` phase already inventories — the verifier's job is to confirm the rendered HTML honored the wiring, not to independently re-derive the inventory.

### Concession 2: `.render-coverage-report.json` is the live upstream contract

My position missed this artifact entirely. Codex called it out. `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` Step 6 already appends to `.render-coverage-report.json` under `renderCoverage.imagePropWiring` with `perPage`, `totalRequiredSlots`, `filledRequiredSlots`, `missingSourceCount`, `missingAssetCount`, `unsafePathCount`, `unverifiableTsCount`. That is the post-wiring authoritative inventory of what was supposed to be there — page-keyed and counted. The verifier should consume this artifact as the primary slot-discovery source, not re-derive the inventory from `_component-map.json`. My precedence chain ("`06-images/image-manifest.json` -> `_component-map.json` image-variant entries -> markup convention") needs to be rewritten with `.render-coverage-report.json` at the top.

Sharpened precedence (merged):

1. `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` — the live post-wiring inventory written by `image-prop-wiring`. Page-keyed, slot-counted, authoritative for any blueprint that ran `image-prop-wiring`.
2. `_component-map.json` `requiresImage: true` entries cross-referenced against the assembled page composition — usable when `.render-coverage-report.json` is absent or stale (older artifacts, non-`dev-build-astro` blueprints).
3. Satellite-network `06-images/image-manifest.json` (`image-manifest-v1`) when the handoff names that path — already covered by `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`, so the verifier reads this source only as a confirmation lane for non-satellite blueprints that adopt the image-manifest pattern, not as a primary satellite path.
4. Rendered-HTML explicit slot markers (`data-slot="image"` on the rendered element) — strictly fallback. See Concession 4 for the narrowed scope.

### Concession 3: Data URIs need explicit allowlist, not implicit pass

My position said "data URIs are implicitly resolved (no allowlist entry required)." Codex pushed back citing the live build-time contract. They are right. `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` HALT table includes `IMAGE_PROP_UNSAFE_PATH` covering "traversal, protocol-relative, data, JavaScript, or external URL syntax." The build-time contract treats `data:` paths as unsafe in image inputs. Silently passing `<img src="data:...">` in post-render verification would reopen a path the build-time contract explicitly closes, creating exactly the kind of doc/code tension the seed report is complaining about (build-time gate one way, verifier the other way, defect ships through the gap).

Sharpened rule: data URIs do not get implicit-pass treatment. They require either (a) an explicit handoff-level allowlist entry (a `known_external_allowlist` extension that names data-URI as an allowed source), or (b) treatment as `BROKEN_SRC` FAIL like any other non-resolving src. Drop the `fixtures/data-uri-allowed/` fixture as I originally specified it; replace it with `fixtures/data-uri-blocked-fail/` (data URI without allowlist entry -> FAIL) and `fixtures/data-uri-allowed-via-handoff/` (data URI with explicit allowlist entry -> PASS with `KNOWN_EXTERNAL` classification). This keeps the verifier consistent with the build-time contract.

### Concession 4: Narrow the markup-convention fallback to explicit slot markers only

My position listed three fallback signals — `data-slot="image"`, `data-component=<image-bearing>`, and "design-system-published component class signatures". Codex argues broad class-signature discovery is too fuzzy for a BLOCKER verifier unless those signatures are declared in a concrete artifact. They are right on the fuzziness ground but the merged answer is not "drop the fallback entirely" — it is "narrow the fallback to explicit slot markers and require declarative evidence for anything broader".

Sharpened rule: the markup-convention fallback covers exactly one source — `data-slot="image"` attribute on a rendered element. The `data-component=<image-bearing>` and "class signature" paths are dropped in v1. If a blueprint wants design-system class signatures recognized as image-bearing, that is a v2 follow-up gated by a declarative artifact (e.g., a `design-system.image-slot-signatures.json` file the design system publishes), not a v1 inference. This matches Codex's "limit markup fallback to explicit rendered image-slot markers; do not rely on broad visual class-name inference for BLOCKER findings."

Drop the `fixtures/manifest-fallback-unavailable-info/` fixture from my original list — with the narrower fallback, the "no signatures published anywhere" case collapses to "no slots detected" and PASS without info ceremony. Keep `fixtures/partial-manifest-fallback/` but rewrite it: no `.render-coverage-report.json`, no `requiresImage` in `_component-map.json`, the rendered HTML carries `data-slot="image"` on an element with no `<img>` child or empty `src` -> FAIL.

### Partial pushback: known-external allowlist scope

Codex's framing is "explicit known-external entries for non-build-output image sources" (broad). My framing was "host-based allowlist" (narrower). Codex's framing is actually better — a host-only allowlist would miss legitimate CDN paths with query-string variants, signed-URL prefixes, and asset-hash routing. The merged shape: the allowlist accepts either host entries (`cdn.example.com`) or full-prefix entries (`https://cdn.example.com/v2/`) and matches an `<img src>` if any allowlist entry is a prefix match against the normalized src. Document this in `resolve-src.md` precedence section. This is one extra fixture, not a structural rewrite.

### Soft pushback: satellite-network handling

We agree on the conclusion (leave satellite alone). Codex's framing — "the satellite audit may adopt the new helper later" — is right about the future direction but I want to be explicit about one thing the merged plan should record: the shared library's `INDEX.md` should document the satellite-network exclusion rationale explicitly (existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` reads `06-images/image-manifest.json`, `06-images/pages/**`, and `dist/**` and halts on missing slots — equivalent coverage). This avoids a future check-issue reviewer flagging the satellite blueprint exclusion as missing wiring.

### Net additions to my checklist

- Replace `extract-image-slots.md` source-precedence ordering: `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` is source 1; `_component-map.json` `requiresImage: true` cross-referenced against composition is source 2; satellite `image-manifest-v1` is source 3 (confirmation lane only); rendered-HTML `data-slot="image"` is source 4 (strict fallback). Drop "design-system-published component class signatures" from the fallback entirely.
- Replace `fixtures/data-uri-allowed/` with `fixtures/data-uri-blocked-fail/` and `fixtures/data-uri-allowed-via-handoff/`.
- Drop `fixtures/manifest-fallback-unavailable-info/`. Rewrite `fixtures/partial-manifest-fallback/` against the narrowed fallback.
- Add `fixtures/render-coverage-report-consumed/` — `.render-coverage-report.json` declares 5 required slots filled across 3 pages; rendered HTML honors all 5; PASS. Companion fixture `fixtures/render-coverage-report-divergent/` — report claims slot filled but rendered HTML has empty `<img src>`; FAIL with citation naming the divergence.
- `resolve-src.md` precedence: known-external-allowlist (host or full-prefix match) > absolute path under build root > relative path under build root > unresolved (FAIL). Data URI handling moves into the allowlist arm — not implicitly allowed.
- `INDEX.md`: document satellite-network exclusion rationale citing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`.
- Doc/Code Tensions: add an entry noting that the seed-report failure mode implies `requiresImage` discipline at the component-library contract is incomplete — some image-bearing components in the consumer project apparently shipped without `requiresImage: true`, otherwise `image-prop-wiring` would have HALTed `IMAGE_PROP_SOURCE_MISSING` before rendering. The verifier's `data-slot="image"` markup-fallback catches exactly that gap.

### What stays the same

- Decision 1 (sibling vs absorption): A (sibling), unchanged.
- Decision 3 (strict build-output vs allowlist): B (allowlist), unchanged; allowlist semantics widened per Codex pushback.
- Decision 4 (sampling vs full enumeration): B (full), unchanged.
- Decision 5 (BLOCKER, no skill-level downgrade): unchanged.
- Decision 6 (wire into existing `development-render-verify` vs new phase): A (existing), unchanged.
- Decision 2 (manifest-first vs markup-first vs hybrid): C (hybrid with precedence), unchanged in shape; precedence ordering and fallback scope updated per Concession 2 and Concession 4.
- All A/B/C/D/E checklist categories unchanged in structure.

### One thing Codex did not address that I still want recorded

The seed-report failure mode strongly implies the consumer project shipped image-bearing components without `requiresImage: true` set on their component-library entries (otherwise the build would have HALTed). The post-render verifier closes the consumer-project-discipline gap. But the merged plan should not silently absorb this — synthesis should record in `## Doc/Code Tensions` that the framework's `requiresImage` discipline is operator-dependent at the component-library authoring surface, and that a future improvement is a `design-create-components` validator that flags image-bearing components missing `requiresImage`. That is out of scope for this issue but it is the upstream root cause the post-render verifier is compensating for. Recording the tension here means a future operator reading the merged plan understands why the post-render verifier is necessary even though the build-time contract appears to cover the case.

### Rebuttal Of Rebuttal

Read Codex's owned `## Rebuttal Addendum` in `codex.md` (lines 70-82). Re-grounded against `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` Step 1 verbatim and `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` Step 6 to verify Codex's two cited contracts. Did not read or modify `codex.md`.

The verdict on the four points Codex's rebuttal raises against my independent position: three of them describe convergence that my own first-round rebuttal addendum already wrote down before Codex's rebuttal was read, so there is no remaining gap. The fourth (build-vs-read-fresh-dist) is genuinely new, Codex is right, and my Cross-reference step 1 needs to invert its default. Synthesis can collapse the disagreement count to one absorbed concession plus a small set of items Codex's rebuttal silently passed by that should still be carried forward.

**Convergence point 1 — manifest precedence.** Codex's rebuttal argues my plan put `06-images/image-manifest.json` first whenever available, and that for non-satellite blueprints the live upstream contract is `phases/image-prop-wiring` plus `.render-coverage-report.json`. Concession 2 in my first-round rebuttal addendum already rewrote my precedence chain with `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` at the top, `_component-map.json` `requiresImage: true` cross-referenced against composition as source 2, satellite `image-manifest-v1` as source 3 (confirmation lane only when the handoff names the satellite path), and rendered-HTML `data-slot="image"` as source 4. That is the same precedence Codex is arguing for, expressed in the same vocabulary. Synthesis records convergence; no further movement.

**Convergence point 2 — markup fallback narrowing.** Codex's rebuttal argues my "design-system-published image component class signatures" fallback is too fuzzy for a BLOCKER verifier. Concession 4 in my first-round rebuttal addendum dropped class-signature inference entirely from v1 and narrowed the markup fallback to exactly one source: `data-slot="image"` on the rendered element. That is the same narrowing Codex is arguing for. Synthesis records convergence; no further movement.

**Convergence point 3 — data URIs.** Codex's rebuttal argues my implicit-pass framing for data URIs would reopen a path the build-time `IMAGE_PROP_UNSAFE_PATH` rule explicitly closes. Concession 3 in my first-round rebuttal addendum already replaced the `fixtures/data-uri-allowed/` fixture with `fixtures/data-uri-blocked-fail/` (data URI without allowlist entry -> FAIL) and `fixtures/data-uri-allowed-via-handoff/` (data URI with explicit allowlist entry -> PASS as `KNOWN_EXTERNAL`). That is the same strict default Codex is arguing for. Synthesis records convergence; no further movement.

**Concession 5 (new): invert build-vs-read-fresh-dist default.** Codex's rebuttal flags that my Cross-reference step 1 reads "Run the project build command... or read the dist directly when a sibling left a fresh `dist_path`." Verifying against `verify/css-output-coverage.md` Step 1 verbatim: `Resolve dist_path. When phase_handoff_path carries a fresh dist_path from a sibling phases/build-verify run, read it directly. Otherwise run the project build command declared by the phase contract.` The framework convention is "prefer fresh `dist_path`; build only when the handoff lacks one." My framing inverts the default. Codex is right.

Sharpened rule: Cross-reference step 1 of `verify/image-coverage` reads `Resolve dist_path. When phase_handoff_path carries a fresh dist_path from a sibling phases/build-verify run (or the equivalent build-producing phase declared by the blueprint), read it directly. Otherwise run the project build command declared by the phase contract. If neither path is available, FAIL with IMAGE_COVERAGE_NO_DIST citing the missing handoff field rather than silently running an undeclared build.` This aligns the new sibling with the existing five-sibling pattern.

This concession also sharpens the verifier's contract beyond just step-ordering: the verifier is a *pure consumer* of upstream build state, not a *producer* of build state. That framing matters because it eliminates a class of silent duplication — if `phases/build-verify` already produced a fresh `dist_path` and `verify/image-coverage` then re-builds, the second build can mask divergence between the artifact `verify/render-coverage` checked and the artifact `verify/image-coverage` checks. Reading the same `dist_path` both subroutines saw is the deterministic discipline. Add a new checklist item under A. Shared library: `Document the pure-consumer contract in INDEX.md — the verifier never initiates a build; it reads the handoff-declared dist_path or FAILs IMAGE_COVERAGE_NO_DIST.`

**Items Codex's rebuttal did not address — synthesis should still carry these from my first-round rebuttal addendum.** Three things I added in round one that Codex's rebuttal does not touch on, and that should not silently fall out of the merged plan:

- *Known-external allowlist widened to host-or-full-prefix matching* (Partial pushback section in round one). Codex's original position framed the allowlist as "explicit known-external entries for non-build-output image sources" (broad). My widening lets the allowlist accept either host entries (`cdn.example.com`) or full-prefix entries (`https://cdn.example.com/v2/`) with prefix matching against the normalized `src`. Codex's rebuttal does not push back on this, so I read silent acceptance — synthesis should carry the widening.
- *Two new fixtures: `fixtures/render-coverage-report-consumed/` and `fixtures/render-coverage-report-divergent/`* (Net additions section in round one). These fixtures prove the verifier consumes `.render-coverage-report.json` as the primary source and FAILs when the rendered HTML diverges from the report. Codex's rebuttal does not address these but they are the direct fixture consequence of accepting `.render-coverage-report.json` as source 1 — synthesis carries them.
- *`## Doc/Code Tensions` entry about `requiresImage` discipline being operator-dependent at the component-library authoring surface* (One thing Codex did not address section in round one, retained here). Codex's rebuttal did not engage this either. The post-render verifier's `data-slot="image"` markup fallback is exactly the catch-net for image-bearing components that shipped without `requiresImage: true` set, because `image-prop-wiring` would have HALTed `IMAGE_PROP_SOURCE_MISSING` otherwise. Synthesis should record this in `## Doc/Code Tensions` so a future reader understands why the post-render verifier exists despite the build-time contract appearing to cover the case.

**Remaining net-new checklist additions from this round.**

- Cross-reference step 1 in `verify/image-coverage`: read `dist_path` from the handoff first; build only as fallback; FAIL `IMAGE_COVERAGE_NO_DIST` when neither is available.
- A new item under A. Shared library `INDEX.md`: document the pure-consumer contract (verifier never initiates a build).
- A new `severity-rules.md` row: `IMAGE_COVERAGE_NO_DIST` — handoff did not name a fresh `dist_path` and the phase contract did not declare a build command — FAIL with citation naming the missing handoff field.

**What stays the same.** All structural decisions (sibling subroutine, full enumeration, BLOCKER severity, four-blueprint + global-template wiring, satellite-network excluded with rationale documented, `.render-coverage-report.json` as primary source, narrowed markup fallback, strict data-URI handling) are unchanged. The rebuttal-of-rebuttal only sharpens the dist-resolution step and records three carry-forward items that synthesis should not lose to silence.

**Net: one absorbed concession, three carry-forward items, no remaining unresolved forks against the merged shape.** Synthesis can proceed once the operator decides whether Codex needs a symmetric rebuttal-of-rebuttal pass or whether the planning brief is sharp enough to write the final synthesized `plan.md`.

## Addendum Log

- 2026-05-20: Initial independent planning position drafted from `planning/plan.md` only. Grounded in `.claude/docs/reference-index.md`, `.claude/docs/phase-lifecycle.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/test-verify/SKILL.md` and the five sibling `subroutines/verify/*.md` files, `.claude/skills/dev-build-astro/SKILL.md` plus `subroutines/phases/page-assembly.md` and `subroutines/phases/media-asset-integration.md`, `.claude/skills/design-bootstrap-image-slots/SKILL.md`, and the four website-producing blueprint manifests under `.claude/workspaces/website/blueprints/`, `.claude/workspaces/landing-pages/blueprints/`, and `.claude/workspaces/seo/blueprints/`, plus `.claude/workspaces/global/blueprints/_template.md`. Did not read `codex.md`.
- 2026-05-24: Wrote owned `## Rebuttal Addendum` against Codex's independent planning position in `codex.md`. Read `codex.md` body (`# Position` through `# Checklist`) only — did not read any Codex rebuttal. Re-grounded against `.claude/docs/reference-index.md` rows for `dev-build-astro/kit/contracts.md`, `dev-build-astro/subroutines/phases/image-prop-wiring.md`, and `design-create-components/kit/contracts.md`, plus the live `image-prop-wiring.md` Steps 2 / 4 / 6 and HALT-codes table. Conceded `requiresImage` field naming, `.render-coverage-report.json` as primary upstream source, data-URI handling (explicit allowlist not implicit pass), and narrowed markup-convention fallback to `data-slot="image"` only. Refined known-external-allowlist scope (host or full-prefix match). Recorded one `## Doc/Code Tensions` candidate around component-library `requiresImage` discipline being operator-dependent. Did not modify `plan.md`; recorded structural decisions for synthesis to absorb.
- 2026-05-24: Wrote `### Rebuttal Of Rebuttal` extending the owned `## Rebuttal Addendum`. Operator explicitly invoked the deeper-debate path. Read Codex's owned `## Rebuttal Addendum` in `codex.md` (lines 70-82). Re-grounded against `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` Step 1 verbatim and `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` Step 6 verbatim to verify Codex's two cited contracts. Recorded convergence on three of Codex's four points (manifest precedence, markup fallback narrowing, data-URI strictness — all already conceded in the first-round rebuttal). Absorbed one new concession: invert the build-vs-read-fresh-dist default to match the existing `verify/css-output-coverage` pattern (prefer fresh `dist_path` on handoff; build only as fallback; FAIL `IMAGE_COVERAGE_NO_DIST` when neither path is available). Sharpened the verifier's contract as a pure consumer of upstream build state, not a producer. Flagged three items Codex's rebuttal did not address that synthesis should still carry from the first-round rebuttal: host-or-full-prefix allowlist matching, the two new `.render-coverage-report.json` fixtures, and the `requiresImage` operator-discipline `## Doc/Code Tensions` entry. Did not modify `plan.md`; did not read or modify `codex.md`.
