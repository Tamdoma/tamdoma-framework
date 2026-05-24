# Planning Plan: Render Image Coverage

## User Intent Snapshot

**Requested change:** Extend the post-page-assembly verifier surface in `test-verify` so that empty image slots and unresolved `<img src="...">` references in the rendered HTML are detected as BLOCKER findings — across every website-producing blueprint, not just one consumer flow.

**Outcome sought:** When the orchestrator finishes `development-render-verify` (or any equivalent post-assembly verification phase the blueprint wires), the verifier FAILs whenever (a) a rendered HTML element corresponding to an image-bearing component slot resolves to no `<img src="...">` (or an empty/placeholder `src`), or (b) an `<img src="...">` in the rendered HTML points at a file path that does not exist in the build output's static-assets surface (and is not marked as known-external). Visual emptiness in slots reserved by the design system for photographic content stops being shippable without an explicit operator override.

**Why this matters now:** A consumer-project run reported by the seed (`issues/P-draft-render-image-coverage.md`, imported into this issue) produced pages where every page rendered with at least three empty image slots. The components fell through to their dark-rectangle fallback shape, producing visually broken pages that read as "designed" because the fallback was styled. The `development-render-verify` phase passed because `verify/render-coverage` audits structural strings (route coverage, headings, JSON-LD, alt text, meta tags) but not image-slot resolution. Browser visual review was the only path that surfaced the defect. The framework's stated contract — "verify/render-coverage will catch rendering regressions before they reach the operator review checkpoint" — does not hold for the image-slot class of defect, and adding the rule once at the framework level prevents the same regression across every consumer project.

**Constraints and exclusions:**
- Build-time data wiring is owned by `I-ready-image-prop-wiring` through the `phases/image-prop-wiring` contract. This issue owns only the post-render `<img>` and empty-slot verifier half.
- No image optimization checks (dimensions, format, file size) — downstream concern.
- No visual regression testing — the check is "does the slot resolve to a real, existing image asset?", not "is the image the right image?".
- No new top-level skill scaffold. The verifier home is `test-verify`, following the existing five-sibling coverage-subroutine pattern.
- No coupling to satellite-network-only artifacts. The seed report names `design-bootstrap-image-slots` (a `seo/satellite-network/` skill) because it produced the original bug, but the verifier must work for any blueprint that produces rendered HTML — `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, and any future website-shaped blueprint.
- No hard dependency on a single canonical "image-bearing component manifest" path. The verifier must work from whatever metadata each blueprint already produces (e.g., `_component-map.json` for `dev-build-astro`-built blueprints, `image-manifest.json` for satellite-network) and degrade gracefully when richer manifests are absent.
- Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Decision trigger:** Synthesized `plan.md` is approved and ready for implementation when both consultants converge on (or the synthesis arbitrates) the verifier home (extend `verify/render-coverage` vs add a new sibling `verify/image-coverage`), the image-bearing-component detection contract (manifest sources, fallback to component-attribute discovery, severity rule for partial manifests), the unresolved-`<img>` rule (build-output-only vs allow declared known-external list), the failure-shape contract (per-page, per-component citations), and the cross-blueprint wiring approach (add to every existing `development-render-verify` phase's `subroutines:` array, plus the `global/_template.md` advertised list).

## Scope

1. New shared library at `.claude/skills/_shared/libraries/image-slot-coverage/` housing the deterministic algorithms for: (a) discovering image-bearing component slots from whatever manifest the blueprint produced, (b) extracting `<img>` elements from rendered HTML, (c) resolving each `src` against the build-output static-assets directory, and (d) classifying each slot as `RESOLVED | EMPTY | BROKEN_SRC | KNOWN_EXTERNAL`. Fixture-tested.
2. A new `test-verify` subroutine at `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape, advertised by `test-verify/SKILL.md`'s `## Subroutines` catalog.
3. `.claude/skills/test-verify/subroutines/verify/render-coverage.md` updated to either (a) stay unchanged with the new sibling running alongside it, or (b) absorb the new check directly — the synthesis decides Decision 1.
4. Cross-blueprint wiring: every existing blueprint phase that lists `subroutines: [verify/render-coverage]` adds `verify/image-coverage` to the same `subroutines:` array (or, if Decision 1 selects absorption, no manifest edit is required and the rule ships through the updated `render-coverage` body). The `.claude/workspaces/global/blueprints/_template.md` template's advertised subroutine list is updated in lockstep.
5. Image-bearing-component metadata contract: define how the verifier discovers which components are image-bearing. Default source is the produced `_component-map.json` (uses `imageVariant`/`imageVariantOf` fields from `dev-build-astro/subroutines/phases/media-asset-integration.md`); satellite-network blueprints additionally consult `06-images/image-manifest.json` from `design-bootstrap-image-slots`; partial-manifest blueprints fall back to component-attribute discovery (e.g., HTML elements with `data-slot="image"` or component-class signatures that the design system documents as image-bearing).
6. Severity contract: BLOCKER for any unresolved image-bearing slot or any broken `<img src>` resolving to a missing file in the build output. Configurable downgrade only via an explicit operator-recorded checkpoint override (no skill-level config flag).
7. Failure-shape contract: PASS or FAIL with citations naming page route, component identifier (when discoverable), slot identifier (when manifest provides one), the broken `src` (when relevant), and a remediation hint pointing at the upstream wiring surface (composition map, content data file, media manifest, image manifest).
8. `.claude/docs/phase-lifecycle.md` "Common placements" already lists "after rendered page assembly" — the image-coverage subroutine ships under the same placement and the doc gains a line confirming image-slot coverage is part of the standard post-assembly verification surface.
9. `.claude/docs/reference-index.md` updated for the new shared library row, the updated `test-verify` row purpose, and any related-docs additions on `dev-build-astro/subroutines/phases/media-asset-integration.md` and `design-bootstrap-image-slots/SKILL.md`.

## Non-Goals

- Replacing the existing `verify/render-coverage` subroutine outright. Its existing duties (route coverage, expected content strings, JSON-LD shape, alt text presence) remain intact regardless of which option Decision 1 selects.
- Image optimization, format normalization, dimension or aspect-ratio assertions, perceptual-similarity or LLM-judgment-based "is the image the right image?" checks.
- Hook-layer image-write enforcement.
- Changes to `design-bootstrap-image-slots` itself. Its produced `image-manifest.json` is consumed as one optional input source by the verifier; the skill's own validation contract is unchanged.
- Changes to `dev-build-astro/subroutines/phases/media-asset-integration.md` provisioning behavior. The verifier reads its produced `media-manifest.json` and `public/images/` content but does not change how it builds them.

## Deliverables

1. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` — algorithm doc, manifest-source precedence, slot-discovery algorithm, `<img>` extraction algorithm, `src` resolution algorithm, severity-classification rules, known-external-allowlist contract.
2. `.claude/skills/_shared/libraries/image-slot-coverage/extract-image-slots.md` — manifest-driven slot discovery (per source: `_component-map.json` image-variant entries, `06-images/image-manifest.json` slots, fallback `data-slot="image"` markup convention).
3. `.claude/skills/_shared/libraries/image-slot-coverage/extract-rendered-images.md` — HTML→`<img>`-element list with normalized `src`, `alt`, and surrounding-component identification (using `data-component` attributes where present).
4. `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — `src` resolution algorithm against build output (`dist/` for Astro builds, blueprint-declared otherwise) and known-external-allowlist precedence.
5. `.claude/skills/_shared/libraries/image-slot-coverage/fixtures/` — fixture corpus covering: all-slots-resolved-PASS, missing-image-slot-FAIL, broken-src-FAIL, known-external-honored, partial-manifest-fallback, component-attribute-fallback, multi-page-aggregation.
6. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` — fixture verification driver under Bun, wired into a framework `package.json` script.
7. `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — new subroutine in the 4-line-stanza shape, reading `phase_handoff_path` and `previous_phase_handoff_path`.
8. `.claude/skills/test-verify/SKILL.md` — `## Subroutines` catalog gains the new row; `description` field updated to advertise image-slot coverage.
9. `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — either (a) unchanged with a one-line "see also" cross-link, or (b) absorbs the new check directly — decided in synthesis.
10. Blueprint manifest edits across `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, and `.claude/workspaces/seo/blueprints/satellite-network.md` (and any other website-producing blueprint discovered during implementation grep), plus `.claude/workspaces/global/blueprints/_template.md` advertised subroutine list.
11. `.claude/docs/phase-lifecycle.md` — confirm "after rendered page assembly" placement covers image coverage; add a one-line bullet under that placement listing the new subroutine if Decision 1 ships a separate sibling.
12. `.claude/docs/reference-index.md` — new shared library row added under `## Shared`; `test-verify` row purpose updated; Related Docs columns updated on `dev-build-astro` (specifically the `media-asset-integration` route) and `design-bootstrap-image-slots` where the verifier consumes their outputs.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-render-image-coverage.md`.
- `.claude/skills/test-verify/SKILL.md` (existing five-sibling coverage-subroutine pattern, dispatch contract, return shape).
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (existing 4-line-stanza pattern and PASS/FAIL threshold for sampled page strings).
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` (pattern for "each referenced X resolves to a real file" coverage rule).
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` (pattern for source-to-output coverage cross-reference).
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` (pattern for shared-library-backed deterministic coverage cross-reference).
- `.claude/skills/dev-build-astro/SKILL.md` plus `subroutines/phases/page-assembly.md` and `subroutines/phases/media-asset-integration.md` (image-variant component metadata, `_component-map.json` shape, `media-manifest.json` contract, `public/images/` provisioning).
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` (satellite-network image manifest contract and slot-folder convention).
- `.claude/workspaces/website/blueprints/local-business-website.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/website/blueprints/national-brand-website.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/global/blueprints/_template.md` (canonical test-verify subroutine advertisement list).
- `.claude/docs/phase-lifecycle.md` (post-assembly verifier placement doctrine).
- `.claude/docs/framework-overview.md` (workspace/blueprint/phase/skill/subroutine model).
- `.claude/docs/reference-index.md` (the lookup map for all touched files).
- `.claude/workflow/skill-shape-contract.md` (mode-independent dispatch, omitted-target local planning, subroutine catalog contract).

## Findings

1. **The framework already encodes the right home for this fix.** `test-verify` ships five sibling coverage-subroutine files sharing one 4-line-stanza shape; the new check fits there without skill scaffold cost. `phase-lifecycle.md` already lists "after rendered page assembly" as a common placement, and every website-producing blueprint already wires a `development-render-verify` phase running `verify/render-coverage`. The fix slots into that phase's `subroutines:` array.
2. **Every website blueprint already wires the placement.** Greps confirm `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page` all have a `development-render-verify` phase listing `verify/render-coverage`. The satellite-network blueprint runs its own audit chain (`test-audit-pbn-network`) that already does image-slot checks for that workspace. The change set therefore lands as one new subroutine plus four-to-five `subroutines:` array additions, not a structural rewrite.
3. **The existing `verify/render-coverage` is deliberately narrow.** It samples one page per template type and greps the sampled HTML for expected content strings from the specification. It does not parse HTML, does not enumerate `<img>` elements, and does not cross-reference build-output assets. Adding image-slot coverage to its body would change its shape from "grep for strings" to "parse + enumerate + cross-reference", which is a different category of check.
4. **The image-bearing-component manifest is not uniform across blueprints.** `dev-build-astro` produces `_component-map.json` with `imageVariant`/`imageVariantOf` fields and `media-asset-integration` produces `media-manifest.json` (per `subroutines/phases/media-asset-integration.md`). `design-bootstrap-image-slots` (satellite-network only) produces `06-images/image-manifest.json` with explicit per-slot entries. Other blueprints may add their own image surfaces in the future. The verifier needs a manifest-precedence rule, not a single hard-coded path.
5. **A markup-convention fallback exists and is robust.** The verifier can detect image-bearing slots by scanning rendered HTML for elements carrying `data-slot="image"`, a stable `<img>`-wrapping component class, or known image-component-class signatures published by the design system, even when no manifest is present. The seed report's "dark-rectangle fallback shape" is the rendered footprint of an unwired image-bearing component; a markup-side convention plus an empty/placeholder-`src` rule catches this case without manifest dependency.
6. **The `<img>` resolution check is straightforward.** For each `<img src="...">` in the rendered HTML, resolve relative paths against the build output root (`dist/` for Astro) and absolute paths against the static-assets surface (`dist/images/`, `public/images/` after build, etc.). Allow a blueprint-declared known-external allowlist for CDN-hosted or third-party-hosted images. Anything else that does not resolve is a BLOCKER finding.
7. **Severity must be BLOCKER, not WARNING.** The seed report's evidence shows the failure mode is "pages look designed but every page has empty image slots". Surfacing this as a warning means it ships. The verifier's PASS/FAIL contract already encodes binary severity; the new subroutine FAILs on any unresolved image-bearing slot or any broken `<img src>` in any sampled page.
8. **Sampling vs full enumeration is a fork.** The existing `verify/render-coverage` samples one page per template type. For image coverage, sampling lets the seed-report failure recur: if the broken slot only manifests on `services/[...slug].astro` and the sampled page happens to be `index.astro`, sampling passes. Full enumeration is cheap (HTML parsing is fast, build output is local) and correctly catches the seed case. Recommendation lands on full enumeration in synthesis.
9. **`dev-build-astro/subroutines/phases/media-asset-integration.md` already enforces a partial version of this rule at build time** (`HALT: PROVISIONING_FAILED - resolve-assets did not copy files` when `media_path` was set but `public/images/` is empty). That is not equivalent to the proposed verifier check: it gates the asset directory's existence, not whether each rendered `<img>` actually points at a file. The proposed verifier closes the per-page, per-component gap.
10. **Doc/code tensions exist (see `## Doc/Code Tensions`).** The seed's framing of `verify/render-coverage` as covering "rendering defects" overstates what the live subroutine actually does (string grep, not visual or asset coverage). The proposed change resolves the doc/code tension by making image-asset coverage an advertised, sibling-subroutine concern rather than implicit-in-`render-coverage` overload.

## Decision Framing

**Decision 1: Verifier home — extend `verify/render-coverage` vs add sibling `verify/image-coverage`.**

- Option A — Add a new sibling subroutine `test-verify/subroutines/verify/image-coverage.md`. Keep `verify/render-coverage` unchanged. Blueprints list both subroutines in `development-render-verify`.
- Option B — Absorb the new check into `verify/render-coverage` directly. No new sibling.
- Recommendation: A. The existing five-sibling pattern names each cross-reference explicitly (`content-extraction-coverage`, `content-writing-coverage`, `component-coverage`, `css-output-coverage`, `render-coverage`, `remediation-coverage`); adding a sixth sibling preserves the naming pattern, keeps each subroutine narrow, and matches `phase-lifecycle.md`'s "list the subroutines explicitly in the blueprint phase" doctrine. Synthesis arbitrates if the peer disagrees on grounds of consumer overhead (extra line in five blueprints).

**Decision 2: Image-bearing-component detection — manifest-first vs markup-first vs hybrid.**

- Option A — Manifest-first. Require an image-bearing-component manifest source (`_component-map.json` for `dev-build-astro` blueprints, `06-images/image-manifest.json` for satellite-network). HALT with `MISSING_IMAGE_MANIFEST` when none is present.
- Option B — Markup-first. Detect image-bearing slots by scanning rendered HTML for stable markup conventions (`data-slot="image"`, design-system-published component class signatures). No manifest dependency.
- Option C — Hybrid with precedence. Prefer manifest sources when present; fall back to markup convention when no manifest is found; emit a `MANIFEST_FALLBACK` warning when fallback runs, but do not FAIL on absence.
- Recommendation: C. Robust across every existing blueprint (manifest-rich satellite-network, manifest-medium `dev-build-astro` consumers, manifest-thin future blueprints) without bolting a hard new manifest requirement onto every blueprint. The fallback path is what catches the seed-report failure mode in projects whose component map happens not to declare `imageVariant` fields.

**Decision 3: Unresolved-`<img>` rule — strict build-output vs known-external allowlist.**

- Option A — Strict build-output only. Every `<img src>` must resolve to a real file under the build output. Any other `src` (absolute URL, protocol-relative URL, data URI) FAILs.
- Option B — Allow a blueprint-declared known-external allowlist. CDN-hosted images, third-party logo URLs, embed-style images allowed when listed. Data URIs allowed unconditionally.
- Recommendation: B. Local-business and national-brand sites legitimately use external partner-logo URLs; satellite-network sites use only build-output assets and would declare an empty allowlist. The allowlist surface is one new optional handoff field, not a per-blueprint flag.

**Decision 4: Sampling vs full enumeration.**

- Option A — Sample one page per template type (consistent with existing `verify/render-coverage`).
- Option B — Enumerate every rendered page.
- Recommendation: B. The seed-report failure is page-distributed; sampling lets it recur. HTML parsing + asset resolution is cheap; the cost is negligible compared to the existing build-and-sample pass. Synthesis arbitrates if the peer argues for sampling on consistency grounds with the sibling subroutine.

**Decision 5: Severity strictness — BLOCKER vs configurable downgrade.**

- The seed explicitly requires BLOCKER. The verifier emits FAIL with citations. The orchestrator's existing checkpoint discipline handles operator override at the checkpoint approval block (logged, not silent).
- Recommendation: BLOCKER, no skill-level downgrade flag. Operator override happens at the checkpoint gate, not inside the verifier.

**Decision 6: Cross-blueprint wiring shape.**

- Option A — Add `verify/image-coverage` to every existing `development-render-verify` phase's `subroutines:` array.
- Option B — Define a new phase (`development-image-verify`) and insert it after `development-render-verify`.
- Recommendation: A. Same placement, same handoff, same verifier-skill scope; no reason to fan out phases. Synthesis arbitrates if the peer argues for phase separation on parallelizability grounds (B does enable `parallelizable: true` independence with the existing render-verify phase).

## Detailed Checklist

### A. Shared library

- [ ] Create `.claude/skills/_shared/libraries/image-slot-coverage/` directory.
- [ ] Author `INDEX.md` documenting algorithm flow, manifest-source precedence (`06-images/image-manifest.json` -> `_component-map.json` image-variant entries -> markup-convention fallback), severity classification, known-external-allowlist contract, exit semantics.
- [ ] Author `extract-image-slots.md` — manifest+markup discovery algorithm with per-source rules:
  - Source 1: `06-images/image-manifest.json` slots (when present).
  - Source 2: `_component-map.json` entries carrying `imageVariant` / `imageVariantOf` / explicit image-bearing flags.
  - Source 3: Rendered-HTML markup convention (`data-slot="image"`, `data-component=<image-bearing>` cross-referenced against an allowlist or design-system-declared image component class signatures).
  - Halt: when source 3 is the only available source AND the design system has not declared any image-bearing component class, emit `MANIFEST_FALLBACK_UNAVAILABLE` and PASS with an explicit info note rather than silent zero-detection.
- [ ] Author `extract-rendered-images.md` — HTML parse, collect `<img>` elements with `src`, `alt`, `data-component` (when present), wrapping-element ancestry; flatten relative/absolute path forms to a normalized resolution key.
- [ ] Author `resolve-src.md` — resolution against the build output (`dist/` default, blueprint-declared override) with explicit precedence: known-external-allowlist > data URI > absolute path under build root > relative path under build root > unresolved (FAIL).
- [ ] Author `severity-rules.md` — slot classification table: `RESOLVED` (slot has an `<img>` with a resolving `src`), `EMPTY` (slot has no `<img>` or `<img>` with empty/whitespace `src`), `BROKEN_SRC` (`<img>` with non-empty `src` that does not resolve and is not known-external), `KNOWN_EXTERNAL` (matches allowlist). FAIL on `EMPTY` or `BROKEN_SRC`. PASS on `RESOLVED` or `KNOWN_EXTERNAL`.
- [ ] Build `fixtures/all-resolved-pass/` — every image-bearing slot resolves to an existing file; verifier returns PASS.
- [ ] Build `fixtures/missing-slot-fail/` — slot declared in manifest, no `<img>` rendered (or `<img src="">`); verifier returns FAIL with the page route + component + slot identifier.
- [ ] Build `fixtures/broken-src-fail/` — `<img src="/images/missing.jpg">` with no such file in the build output; verifier returns FAIL with the page route + broken `src`.
- [ ] Build `fixtures/known-external-honored/` — `<img src="https://cdn.example.com/logo.png">` and the handoff includes a known-external entry for `cdn.example.com`; verifier returns PASS with the slot classified `KNOWN_EXTERNAL`.
- [ ] Build `fixtures/partial-manifest-fallback/` — no `06-images/image-manifest.json`, `_component-map.json` lacks `imageVariant` fields; the markup convention (`data-slot="image"`) detects the slot and finds it empty; verifier returns FAIL.
- [ ] Build `fixtures/multi-page-aggregation/` — three pages, two pass and one fails; verifier returns FAIL aggregated with citations.
- [ ] Build `fixtures/data-uri-allowed/` — `<img src="data:image/png;base64,...">`; verifier returns PASS (data URI is implicitly resolved).
- [ ] Author `scripts/verify-fixtures.ts` driving the fixture corpus under Bun.
- [ ] Wire `package.json` scripts: add `test:image-slot-coverage` and chain into `framework:verify`.

### B. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape.
- [ ] Reads `phase_handoff_path` (resolves to build output directory + page route inventory). Optionally consumes `previous_phase_handoff_path` for the upstream `_component-map.json` and `media-manifest.json` paths. Accepts optional `known_external_allowlist` field on the handoff input.
- [ ] Cross-reference algorithm: invoke the shared library's manifest-and-markup discovery, enumerate every rendered HTML page, collect `<img>` elements, classify every detected slot, aggregate per-page citations.
- [ ] Return PASS only if every detected image-bearing slot is `RESOLVED` or `KNOWN_EXTERNAL`. Return FAIL with citations naming page route, component identifier (when discoverable), slot identifier, the broken or empty `src`, and a remediation hint identifying the upstream surface (composition map, content data file, media manifest, image manifest).
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new row (id `verify/image-coverage`, purpose, use-when, multi-fit, key inputs, key outputs).
- [ ] Update the SKILL.md `description` field to advertise image-coverage in the enumeration of advertised cross-references.
- [ ] If Decision 1 selects Option B (absorb into `verify/render-coverage`), instead update `verify/render-coverage.md` with the new check appended and skip the new sibling file. The implementation plan resolves this once synthesis lands.

### C. Blueprint wiring

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md` — add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md` — same edit.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — same edit.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — same edit on the `development-render-verify` phase.
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` — confirm whether `test-audit-pbn-network` already covers this (it does, per the reference index entry); if so, document the satellite-network exclusion in the verifier's INDEX so the wiring decision is explicit. Synthesis arbitrates whether satellite-network also opts into the new sibling for consistency or remains audit-only.
- [ ] `.claude/workspaces/global/blueprints/_template.md` — add `verify/image-coverage` to the advertised subroutine list under the rendered-page-assembly placement.

### D. Documentation alignment

- [ ] Update `.claude/docs/phase-lifecycle.md`: the "after rendered page assembly" placement bullet stays as-is; confirm in prose that image-slot coverage is part of the standard post-assembly verification surface; add the new subroutine identifier to any inline lists.
- [ ] Update `.claude/docs/reference-index.md`:
  - Add the new shared library under `## Shared`.
  - Update the `test-verify` row purpose to include image-slot coverage.
  - Update the `dev-build-astro` and `design-bootstrap-image-slots` related-docs columns to cross-reference the new shared library (the verifier consumes their outputs).

### E. Regression and verification

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Manual verification: run a known-pass and known-fail fixture through the new verifier end-to-end; inspect the log shape conformance.
- [ ] Manual verification: run an `advertising-landing-page` or `local-business-website` fixture (where present) and confirm no regression on the existing `verify/render-coverage` pass path.
- [ ] Manual verification: simulate the seed-report failure mode (component declares an image slot but its `image` prop is null in the data file); confirm the verifier catches it with a citation naming the page, component, and slot.

## Acceptance Criteria

1. **Markup- and manifest-agnostic verifier exists.** Stable path under `_shared/libraries/image-slot-coverage/` plus a `test-verify/verify/image-coverage` subroutine (or, if Decision 1 chose absorption, an extended `verify/render-coverage`). Fixture tests cover all-resolved-pass, missing-slot-fail, broken-src-fail, known-external-honored, partial-manifest-fallback, multi-page-aggregation, data-uri-allowed.
2. **Empty image slot detection.** A consumer project where any image-bearing component is invoked without a wired `image` prop produces a verifier FAIL naming the page route, the component identifier, and the slot identifier.
3. **Broken `<img src>` detection.** A consumer project where any rendered `<img src="...">` points at a file that does not exist in the build output (and is not on the known-external allowlist) produces a verifier FAIL with the broken `src` cited.
4. **Severity is BLOCKER.** No skill-level downgrade flag. Operator override happens at the checkpoint approval block; the override is logged, not silent.
5. **Cross-blueprint reach.** Every website-producing blueprint that previously ran `verify/render-coverage` also runs the new image-coverage check after page assembly (either as a sibling subroutine or as the extended body of `render-coverage`, per Decision 1).
6. **Manifest-precedence honored.** The verifier prefers `06-images/image-manifest.json` when present, falls back to `_component-map.json` image-variant entries, and falls back to markup convention as a final source — all three paths covered by fixtures.
7. **Known-external allowlist honored.** Blueprint-declared allowlist entries produce `KNOWN_EXTERNAL` classification; entries not on the allowlist produce `BROKEN_SRC` FAIL when not resolved in the build output.
8. **Remediation hints emitted.** Each FAIL citation names the page route, component identifier (when discoverable), slot identifier (when manifest provides one), the broken or empty `src`, and the upstream wiring surface to inspect.
9. **Reference index reflects reality.** `.claude/docs/reference-index.md` lists the new shared library, the updated `test-verify` purpose, and the updated `dev-build-astro` / `design-bootstrap-image-slots` related-docs columns.
10. **Framework verification green.** `bun run framework:verify` passes after the change.

## Done Means

- All deliverables (1 through 12 under `## Deliverables`) committed.
- All acceptance criteria (1 through 10) confirmed by check-issue.
- The plan continues to treat `phases/image-prop-wiring` from `I-ready-image-prop-wiring` as the build-time producer and verifies only the post-render `<img>` consumption surface.
- `bun run framework:verify` green.
- Reference index pre-merge audit confirms no doc drift.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/skills/test-audit-pbn-network/SKILL.md` (cross-reference for the existing satellite-network image-slot audit lane)

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator.md`

### Principles

- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `package.json` — fixture verification script wiring.
- `.claude/workspaces/global/blueprints/_template.md` — advertised subroutine list.
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`

## Doc/Code Tensions

- The seed report frames `verify/render-coverage` as covering "rendering defects" generally. Live: the subroutine's PASS/FAIL contract is narrowly scoped to "expected content strings present in sampled HTML". It does not parse HTML, does not enumerate `<img>` elements, and does not cross-reference the build-output static-assets surface. The doc-level overload (treating it as the catch-all for any post-render fidelity gap) creates the seed-report's category of silent failure.
- `dev-build-astro/subroutines/phases/media-asset-integration.md` declares a `HALT: PROVISIONING_FAILED` rule when `media_path` is set but `public/images/` is empty. That guard fires at the build phase, not at the verifier phase, and only catches the directory-empty case — it does not catch the per-`<img>` resolution gap. The framework doc surface implies media provisioning is the asset-correctness boundary; live, the per-component-slot correctness gap is unguarded.
- `design-bootstrap-image-slots/SKILL.md` produces an `image-manifest.json` with per-slot entries and a helper-prompt-driven operator workflow for filling those slots with raster assets. The skill's own validation contract verifies manifest+helper-prompt parity but does not verify that the eventually-rendered HTML actually consumes the manifest. The doc-implied chain (manifest -> helper prompt -> rendered slot) has no verifier closure step for non-satellite-network blueprints.
- `phase-lifecycle.md` lists "after rendered page assembly" as a common placement and `verify/render-coverage` as the existing tenant. The doc does not explicitly state that image-slot resolution is part of the placement's responsibility; the omission is the procedural surface that lets every existing blueprint pass its `development-render-verify` phase while shipping empty image slots.

## Addendum Log

- 2026-05-20: Imported from `issues/P-draft-render-image-coverage.md` (seed report). Source artifact deleted after import per workflow convention. Scope generalized from the seed's local-business-website framing to all website-producing blueprints (local-business-website, national-brand-website, ecommerce-website, advertising-landing-page, and satellite-network).
- 2026-05-22: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
