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

Pending. Will be written after Codex's independent planning position lands in `codex.md`. Per workflow rules, this rebuttal must respond to Codex's independent position only; it must not read or answer any subsequent rebuttal Codex writes against this position.

## Addendum Log

- 2026-05-20: Initial independent planning position drafted from `planning/plan.md` only. Grounded in `.claude/docs/reference-index.md`, `.claude/docs/phase-lifecycle.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/test-verify/SKILL.md` and the five sibling `subroutines/verify/*.md` files, `.claude/skills/dev-build-astro/SKILL.md` plus `subroutines/phases/page-assembly.md` and `subroutines/phases/media-asset-integration.md`, `.claude/skills/design-bootstrap-image-slots/SKILL.md`, and the four website-producing blueprint manifests under `.claude/workspaces/website/blueprints/`, `.claude/workspaces/landing-pages/blueprints/`, and `.claude/workspaces/seo/blueprints/`, plus `.claude/workspaces/global/blueprints/_template.md`. Did not read `codex.md`.
