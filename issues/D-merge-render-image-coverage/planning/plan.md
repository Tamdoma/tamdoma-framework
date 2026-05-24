# Planning Plan: Render Image Coverage

## User Intent Snapshot

**Requested change:** Extend the post-page-assembly verifier surface in `test-verify` so that empty image slots and unresolved `<img src="...">` references in the rendered HTML are detected as BLOCKER findings — across every website-producing blueprint, not just one consumer flow.

**Outcome sought:** When the orchestrator finishes `development-render-verify` (or any equivalent post-assembly verification phase the blueprint wires), the verifier FAILs whenever (a) a rendered HTML element corresponding to an image-bearing component slot resolves to no `<img src="...">` (or an empty/placeholder `src`), or (b) an `<img src="...">` in the rendered HTML points at a file path that does not exist in the build output's static-assets surface (and is not marked as known-external). Visual emptiness in slots reserved by the design system for photographic content stops being shippable without an explicit operator override.

**Why this matters now:** A consumer-project run reported by the seed (`issues/P-draft-render-image-coverage.md`, imported into this issue) produced pages where every page rendered with at least three empty image slots. The components fell through to their dark-rectangle fallback shape, producing visually broken pages that read as "designed" because the fallback was styled. The `development-render-verify` phase passed because `verify/render-coverage` audits structural strings (route coverage, headings, JSON-LD, alt text, meta tags) but not image-slot resolution. Browser visual review was the only path that surfaced the defect. The framework's stated contract — "verify/render-coverage will catch rendering regressions before they reach the operator review checkpoint" — does not hold for the image-slot class of defect, and adding the rule once at the framework level prevents the same regression across every consumer project.

**Constraints and exclusions:**
- Build-time data wiring is owned by `phases/image-prop-wiring`. This issue owns only the post-render `<img>` and empty-slot verifier half.
- No image optimization checks (dimensions, format, file size) — downstream concern.
- No visual regression testing — the check is "does the slot resolve to a real, existing image asset?", not "is the image the right image?".
- No new top-level skill scaffold. The verifier home is `test-verify`, following the existing sibling coverage-subroutine pattern.
- No coupling to satellite-network-only artifacts. The verifier must work for any blueprint that produces rendered HTML — `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, and any future website-shaped blueprint. Satellite-network is excluded from new wiring (its existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` lane already covers the surface).
- No hard dependency on a single canonical "image-bearing component manifest" path. The verifier works from upstream evidence — `.render-coverage-report.json` summary witness, canonical post-wiring `images[]` arrays, and `_component-map.json` `requiresImage: true` metadata — and degrades gracefully through a narrow rendered-HTML markup fallback when richer evidence is absent.
- Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Decision trigger:** Synthesis is approved and ready for implementation when the operator confirms the merged direction below — sibling `verify/image-coverage` subroutine plus shared `_shared/libraries/image-slot-coverage/` library, source-precedence chain anchored on `phases/image-prop-wiring` outputs, narrowed v1 markup fallback (`data-slot="image"` only), typed known-external allowlist, strict data URI handling, full HTML enumeration, BLOCKER severity, four-blueprint plus global-template wiring, satellite-network exclusion with documented rationale, and documentation alignment in the same implementation pass.

## Scope

1. New shared library at `.claude/skills/_shared/libraries/image-slot-coverage/` housing the deterministic algorithms for: (a) discovering image-bearing component slots from upstream `phases/image-prop-wiring` evidence and a narrow rendered-HTML fallback, (b) extracting `<img>` elements from rendered HTML, (c) resolving each `src` against the build-output static-assets directory, and (d) classifying each slot as `RESOLVED | EMPTY | BROKEN_SRC | KNOWN_EXTERNAL`. Bun-script-backed fixture corpus.
2. A new `test-verify` subroutine at `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape, advertised by `test-verify/SKILL.md`'s `## Subroutines` catalog.
3. `.claude/skills/test-verify/subroutines/verify/render-coverage.md` left unchanged — the new sibling runs alongside it. No absorption.
4. Cross-blueprint wiring: every existing blueprint phase that lists `subroutines: [verify/render-coverage]` adds `verify/image-coverage` to the same `subroutines:` array. The `.claude/workspaces/global/blueprints/_template.md` template's advertised subroutine list is updated in lockstep. Satellite-network is explicitly excluded; the exclusion rationale lives in the shared library's `INDEX.md`.
5. Image-bearing-component slot-discovery contract: anchored on the live `phases/image-prop-wiring` outputs (canonical `images[]` with `slot`/`src`/`alt`/`source` in the post-wiring data files, plus `_component-map.json` `requiresImage: true` metadata, with `.render-coverage-report.json` `renderCoverage.imagePropWiring` as the freshness and summary witness). Satellite `06-images/image-manifest.json` is consulted only when the handoff names a satellite image-slot path. Rendered-HTML `data-slot="image"` is the v1 markup fallback for partial-evidence cases. Broader design-system class-signature inference is explicitly deferred.
6. Severity contract: BLOCKER for any unresolved image-bearing slot or any broken `<img src>` resolving to a missing file in the build output. Configurable downgrade only via an explicit operator-recorded checkpoint override (no skill-level config flag).
7. Failure-shape contract: PASS or FAIL with citations naming page route, component or section identifier (when discoverable), slot identifier (when discoverable), the broken or empty `src`, and a remediation hint pointing at the upstream wiring surface (composition map, content data file, media manifest, image manifest, or component-prop wiring).
8. Build-artifact resolution contract: `verify/image-coverage` follows the existing `verify/css-output-coverage` pattern — prefer a fresh `dist_path` declared on the handoff by a sibling build-producing phase; otherwise run the project build command declared by the phase contract; FAIL `IMAGE_COVERAGE_NO_DIST` only when neither path is available.
9. Typed known-external allowlist: handoff field `known_external_allowlist` is an array of `{type: "host" | "prefix", value: string}` entries. `host` matches the parsed URL host. `prefix` matches when the normalized `src` begins with the value. No implicit-pass treatment for arbitrary HTTP(S), protocol-relative, or `data:` sources; data URIs require an explicit allowlist entry.
10. `.claude/docs/phase-lifecycle.md` "Common placements" already lists "after rendered page assembly" — the image-coverage subroutine ships under the same placement and the doc gains a line confirming image-slot coverage is part of the standard post-assembly verification surface.
11. `.claude/docs/reference-index.md` updated for the new shared library row, the updated `test-verify` row purpose, and any related-docs additions on `dev-build-astro/subroutines/phases/image-prop-wiring.md`, `dev-build-astro/subroutines/phases/media-asset-integration.md`, and `design-bootstrap-image-slots/SKILL.md`.

## Non-Goals

- Replacing the existing `verify/render-coverage` subroutine outright. Its existing duties (route coverage, expected content strings, JSON-LD shape, alt text presence) remain intact.
- Image optimization, format normalization, dimension or aspect-ratio assertions, perceptual-similarity or LLM-judgment-based "is the image the right image?" checks.
- Hook-layer image-write enforcement.
- Changes to `design-bootstrap-image-slots` itself. Its produced `image-manifest.json` is consumed as one conditional evidence source when the handoff names a satellite slot path; the skill's own validation contract is unchanged.
- Changes to `dev-build-astro/subroutines/phases/image-prop-wiring.md` or `media-asset-integration.md` provisioning behavior. The verifier reads their produced outputs but does not change how they are produced.
- Broader design-system component class-signature discovery as a BLOCKER input. Deferred to a future iteration gated by a concrete declarative artifact.
- Wiring `verify/image-coverage` into `.claude/workspaces/seo/blueprints/satellite-network.md`. Its existing `test-audit-pbn-network` lane already covers the surface for that blueprint.
- A new `design-create-components` validator flagging image-bearing components that ship without `requiresImage: true`. The `## Doc/Code Tensions` section records this as an upstream root-cause possibility that the post-render verifier compensates for; closing it at the authoring surface is out of scope for this issue.

## Deliverables

1. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` — algorithm doc, source-evidence precedence, severity classification, typed known-external-allowlist contract, satellite-network exclusion rationale, pure-consumer-with-build-fallback contract.
2. `.claude/skills/_shared/libraries/image-slot-coverage/extract-image-slots.md` — slot discovery in precedence order. Source 1: canonical post-wiring data files (`images[]` arrays with `slot`/`src`/`alt`/`source`) cross-referenced against `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` as freshness/summary witness. Source 2: `_component-map.json` entries carrying `requiresImage: true` cross-referenced against the assembled page composition. Source 3: satellite `06-images/image-manifest.json` (`image-manifest-v1`) — consumed only when the handoff names the satellite image-slot path. Source 4: rendered-HTML `data-slot="image"` attribute on the element itself (v1 markup fallback).
3. `.claude/skills/_shared/libraries/image-slot-coverage/extract-rendered-images.md` — HTML→`<img>`-element list with normalized `src`, `alt`, surrounding-component identification (using `data-component` attributes where present), and `data-slot="image"` capture for the markup fallback.
4. `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — `src` resolution algorithm against build output (`dist/` for Astro builds, blueprint-declared otherwise) with explicit precedence: typed known-external-allowlist match > absolute path under build root > relative path under page directory > unresolved (FAIL). No implicit allow for data URIs.
5. `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md` — slot classification table plus `IMAGE_COVERAGE_NO_DIST` infrastructure-failure code.
6. `.claude/skills/_shared/libraries/image-slot-coverage/fixtures/` — fixture corpus covering: all-resolved-pass, missing-required-slot-fail, broken-src-fail, known-external-host-honored, known-external-prefix-honored, unlisted-external-fail, data-uri-blocked-fail, data-uri-allowed-via-handoff, partial-evidence-markup-fallback, multi-page-aggregation, render-coverage-report-consumed, render-coverage-report-divergent, no-dist-fail.
7. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` — fixture verification driver under Bun, wired into a framework `package.json` script and chained into `framework:verify`.
8. `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — new subroutine in the 4-line-stanza shape, reading `phase_handoff_path` and `previous_phase_handoff_path`, accepting optional `known_external_allowlist` field.
9. `.claude/skills/test-verify/SKILL.md` — `## Subroutines` catalog gains the new row; `description` field updated to advertise image-slot coverage.
10. Blueprint manifest edits across `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, plus `.claude/workspaces/global/blueprints/_template.md` advertised subroutine list.
11. `.claude/docs/phase-lifecycle.md` — confirm "after rendered page assembly" placement covers image coverage; add a one-line bullet under that placement listing the new subroutine.
12. `.claude/docs/reference-index.md` — new shared library row added under `## Shared`; `test-verify` row purpose updated; Related Docs columns updated on `dev-build-astro/subroutines/phases/image-prop-wiring.md`, `dev-build-astro/subroutines/phases/media-asset-integration.md`, and `design-bootstrap-image-slots/SKILL.md` where the verifier consumes their outputs.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-render-image-coverage.md` (deleted after import).
- `.claude/skills/test-verify/SKILL.md` (existing sibling coverage-subroutine pattern, dispatch contract, return shape).
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (existing 4-line-stanza pattern and PASS/FAIL threshold for sampled page strings).
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` (pattern for "each referenced X resolves to a real file" coverage rule).
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` (pattern for source-to-output coverage cross-reference).
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` (pattern for shared-library-backed deterministic coverage cross-reference and the canonical `dist_path` resolution rule).
- `.claude/skills/dev-build-astro/SKILL.md` plus `subroutines/phases/page-assembly.md`, `subroutines/phases/media-asset-integration.md`, and `subroutines/phases/image-prop-wiring.md` (canonical `SectionImage[]` shape, `requiresImage` field, HALT codes, `.render-coverage-report.json` `renderCoverage.imagePropWiring` shape).
- `.claude/skills/dev-build-astro/kit/contracts.md` (component-library contract surface declaring `requiresImage`).
- `.claude/skills/design-create-components/kit/contracts.md` (authoring-side `requiresImage` declaration).
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` (satellite-network image manifest contract and slot-folder convention).
- `.claude/skills/test-audit-pbn-network/SKILL.md` and `.claude/skills/test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` (existing satellite-network image-slot audit lane).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` and `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` (fixture-runner precedent for the new shared library).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (existing `development-render-verify` phase shape).
- `.claude/workspaces/seo/blueprints/satellite-network.md` (per-site audit chain, satellite-specific path).
- `.claude/workspaces/global/blueprints/_template.md` (canonical test-verify subroutine advertisement list).
- `.claude/docs/phase-lifecycle.md` (post-assembly verifier placement doctrine).
- `.claude/docs/framework-overview.md` (workspace/blueprint/phase/skill/subroutine model).
- `.claude/docs/validation.md` (explicit verification-phase model and FAIL-with-citation contract).
- `.claude/docs/reference-index.md` (the lookup map for all touched files).
- `.claude/workflow/skill-shape-contract.md` (mode-independent dispatch, omitted-target local planning, subroutine catalog contract).

## Findings

1. **The framework already encodes the right home for this fix.** `test-verify` ships a sibling-coverage-subroutine catalog sharing one 4-line-stanza shape; the new check fits there without skill scaffold cost. `phase-lifecycle.md` already lists "after rendered page assembly" as a common placement, and every website-producing blueprint already wires a `development-render-verify` phase running `verify/render-coverage`. The fix slots into that phase's `subroutines:` array.
2. **Every relevant website blueprint already wires the placement.** Greps confirm `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page` all have a `development-render-verify` phase listing `verify/render-coverage`. The satellite-network blueprint runs its own audit chain (`test-audit-pbn-network`) whose `validation/check-image-slots-and-exif` subroutine already reads `06-images/image-manifest.json`, `06-images/pages/**`, and `dist/**` and halts on missing slots. The change set therefore lands as one new subroutine plus four blueprint `subroutines:` array additions, not a structural rewrite.
3. **The existing `verify/render-coverage` is deliberately narrow.** It samples one page per template type and greps the sampled HTML for expected content strings from the specification. It does not parse HTML, does not enumerate `<img>` elements, and does not cross-reference build-output assets. Adding image-slot coverage to its body would change its shape from "grep for strings" to "parse + enumerate + cross-reference", which is a different category of check; a new sibling preserves the catalog's narrow-named-cross-reference pattern.
4. **`phases/image-prop-wiring` is the live upstream slot-identity contract.** The phase reads `requiresImage` from `_component-map.json`, HALTs `IMAGE_PROP_COMPONENT_NOT_FOUND` on lookup miss, HALTs `IMAGE_PROP_SOURCE_MISSING` on missing required-slot sources, and writes canonical `SectionImage[]` arrays (with `slot`, `src`, `alt`, `source`) back into the data files. Step 6 appends counts to `.render-coverage-report.json` under `renderCoverage.imagePropWiring` (`perPage`, `totalRequiredSlots`, `filledRequiredSlots`, `missingSourceCount`, `missingAssetCount`, `unsafePathCount`, `unverifiableTsCount`). The verifier's job is to prove the rendered HTML honored what `image-prop-wiring` produced; the canonical post-wiring data files supply per-slot identity, and `.render-coverage-report.json` supplies freshness plus summary counts.
5. **`.render-coverage-report.json` is a witness, not a per-slot table.** Per `image-prop-wiring.md` Step 6, the artifact carries counts and per-page totals, not a per-slot identity index. Slot identity for citations comes from the canonical `images[]` arrays in the post-wiring data files plus `_component-map.json` `requiresImage` metadata; the report is the freshness check that proves those data files are post-wiring rather than stale.
6. **A narrow markup-convention fallback is robust.** When upstream evidence is partial (older artifacts, blueprints that have not adopted `image-prop-wiring`), the verifier can still detect image-bearing slots by scanning rendered HTML for elements carrying `data-slot="image"` on the element itself. The seed report's "dark-rectangle fallback shape" is the rendered footprint of an unwired image-bearing component; the `data-slot="image"` rule plus an empty/placeholder-`src` rule catches this case. Broader class-signature inference is deferred to a future iteration gated by a concrete declarative artifact — too fuzzy for a BLOCKER verifier in v1.
7. **The `<img>` resolution check is straightforward but data URIs need explicit handling.** For each `<img src="...">` in the rendered HTML, resolve relative paths against the page's directory and absolute paths against the build output root (`dist/` for Astro builds). Allow a typed known-external allowlist (`host` or `prefix` entries) for CDN-hosted images, third-party logo URLs, and signed-URL prefixes. The build-time `IMAGE_PROP_UNSAFE_PATH` rule explicitly treats `data:` paths as unsafe, so the post-render verifier inherits the same strictness: data URIs require an explicit allowlist entry; they do not implicitly pass.
8. **Severity must be BLOCKER, not WARNING.** The seed report's evidence shows the failure mode is "pages look designed but every page has empty image slots". Surfacing this as a warning means it ships. The verifier's PASS/FAIL contract already encodes binary severity; the new subroutine FAILs on any unresolved image-bearing slot or any broken `<img src>` in any rendered page. Operator override happens at the checkpoint approval block; no skill-level downgrade flag.
9. **Full enumeration, not sampling.** The seed-report failure is page-distributed. Sampling lets it recur. HTML parsing plus asset resolution is cheap; the cost is negligible compared to the existing build pass.
10. **The `dist_path` resolution contract is already established.** Per `verify/css-output-coverage.md` Step 1: "Resolve dist_path. When phase_handoff_path carries a fresh dist_path from a sibling phases/build-verify run, read it directly. Otherwise run the project build command declared by the phase contract." The new sibling adopts the same pattern verbatim, plus a new `IMAGE_COVERAGE_NO_DIST` infrastructure-failure code when neither a fresh `dist_path` nor a declared build command is available.
11. **`dev-build-astro/subroutines/phases/media-asset-integration.md` already enforces a partial version of this rule at build time** (HALT `PROVISIONING_FAILED` when `media_path` was set but `public/images/` is empty). That guard fires at the build phase, not at the verifier phase, and only catches the directory-empty case. The proposed verifier closes the per-page, per-component gap.
12. **Doc/code tensions exist (see `## Doc/Code Tensions`).** The seed's framing of `verify/render-coverage` as covering "rendering defects" overstates what the live subroutine actually does (string grep, not visual or asset coverage). The proposed change resolves the doc/code tension by making image-asset coverage an advertised, sibling-subroutine concern rather than implicit-in-`render-coverage` overload.

## Decision Framing

All ten forks below resolved in synthesis; no remaining user-choice gates. The merged answers reflect convergence across both consultants' independent positions, both first-round rebuttals, and both rebuttal-of-rebuttals.

**Decision 1: Verifier home — extend `verify/render-coverage` vs add sibling `verify/image-coverage`.** Resolved: sibling. Both consultants converged. The existing pattern names each cross-reference explicitly; the new check has a different cost shape (parse + resolve, not grep); blueprint manifest edits are one-line-per-blueprint churn.

**Decision 2: Slot discovery — single source vs hybrid precedence.** Resolved: hybrid with precedence anchored on the live `phases/image-prop-wiring` outputs. Source 1: canonical post-wiring `images[]` arrays (per-slot identity) cross-referenced against `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` (freshness + summary witness). Source 2: `_component-map.json` `requiresImage: true` cross-referenced against composition. Source 3: satellite `06-images/image-manifest.json` only when the handoff names the satellite path. Source 4: rendered-HTML `data-slot="image"` attribute (v1 markup fallback). Broader class-signature inference deferred. Both consultants converged across the rebuttal rounds.

**Decision 3: Unresolved-`<img>` rule — strict build-output vs typed known-external allowlist.** Resolved: typed allowlist. The `known_external_allowlist` handoff field is an array of `{type: "host" | "prefix", value: string}` entries. `host` matches the parsed URL host; `prefix` matches when the normalized `src` begins with the value. Data URIs require an explicit allowlist entry (no implicit pass) — this preserves the strictness the build-time `IMAGE_PROP_UNSAFE_PATH` rule establishes.

**Decision 4: Sampling vs full enumeration.** Resolved: full enumeration. Sampling lets the seed-report failure recur. HTML parsing is cheap; the cost is dominated by the build itself.

**Decision 5: Severity strictness.** Resolved: BLOCKER, no skill-level downgrade flag. Operator override happens at the checkpoint approval block; the override is logged, not silent.

**Decision 6: Cross-blueprint wiring shape.** Resolved: add `verify/image-coverage` to every existing `development-render-verify` phase's `subroutines:` array. Same placement, same handoff, same verifier-skill scope; no reason to fan out phases.

**Decision 7: Build-artifact resolution.** Resolved: prefer fresh `dist_path` on the handoff; otherwise run the project build command declared by the phase contract; FAIL `IMAGE_COVERAGE_NO_DIST` only when neither is available. The verifier is a deterministic consumer of one declared build artifact, but it may create that artifact through the phase-declared build command when the handoff has not already named a fresh `dist_path`. This matches the existing `verify/css-output-coverage` Step 1 contract verbatim.

**Decision 8: Data URI handling.** Resolved: strict. Data URIs are not implicitly allowed; they require an explicit allowlist entry. This keeps the verifier consistent with the build-time `IMAGE_PROP_UNSAFE_PATH` contract.

**Decision 9: Markup-convention fallback scope.** Resolved: narrow. v1 covers exactly one source — `data-slot="image"` attribute on the rendered element itself. `data-component=<image-bearing>` cross-reference and design-system class-signature inference are explicitly deferred to a future iteration gated by a concrete declarative artifact.

**Decision 10: Satellite-network handling.** Resolved: excluded from new wiring. `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` already covers the surface for that blueprint. The shared library's `INDEX.md` documents the exclusion rationale.

## Detailed Checklist

### A. Shared library

- [ ] Create `.claude/skills/_shared/libraries/image-slot-coverage/` directory.
- [ ] Author `INDEX.md` documenting algorithm flow, source-evidence precedence (post-wiring `images[]` + `.render-coverage-report.json` witness -> `_component-map.json` `requiresImage` cross-reference -> satellite `image-manifest-v1` when handoff names path -> rendered-HTML `data-slot="image"` markup fallback), severity classification, typed known-external-allowlist contract, satellite-network exclusion rationale citing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`, build-artifact resolution contract (prefer fresh `dist_path`; otherwise run declared build; FAIL `IMAGE_COVERAGE_NO_DIST` when neither is available).
- [ ] Author `extract-image-slots.md` — discovery in precedence order:
  - Source 1: canonical post-wiring `images[]` arrays in data files (`slot`, `src`, `alt`, `source` per the `SectionImage[]` shape) cross-referenced against `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` as freshness/summary witness. When the report is absent or stale relative to the data files, downgrade Source 1 to "data files only, summary witness missing" and proceed.
  - Source 2: `_component-map.json` entries carrying `requiresImage: true` cross-referenced against the assembled page composition — usable when Source 1 is partial.
  - Source 3: satellite `06-images/image-manifest.json` (`image-manifest-v1`) consumed only when the handoff names the satellite image-slot path.
  - Source 4: rendered-HTML `data-slot="image"` attribute on the rendered element itself (v1 markup fallback). No class-signature inference in v1.
- [ ] Author `extract-rendered-images.md` — HTML parse, collect `<img>` elements with `src`, `alt`, `data-component` (when present), wrapping-element ancestry, and `data-slot="image"` captures; normalize relative/absolute path forms to a resolution key.
- [ ] Author `resolve-src.md` — resolution against the build output (`dist/` default, blueprint-declared override) with explicit precedence: typed known-external-allowlist match (`{type: "host", value}` matches parsed URL host; `{type: "prefix", value}` matches when normalized `src` begins with value) > absolute path under build root > relative path under page directory > unresolved (FAIL). No implicit allow for data URIs; data URI requires `{type: "prefix", value: "data:"}` (or a tighter prefix) in the allowlist.
- [ ] Author `severity-rules.md` — slot classification table: `RESOLVED` (slot has an `<img>` with a resolving `src`), `EMPTY` (slot has no `<img>` or `<img>` with empty/whitespace `src`), `BROKEN_SRC` (`<img>` with non-empty `src` that does not resolve and is not allowlisted), `KNOWN_EXTERNAL` (matches allowlist). FAIL on `EMPTY` or `BROKEN_SRC`. PASS on `RESOLVED` or `KNOWN_EXTERNAL`. Plus `IMAGE_COVERAGE_NO_DIST` infrastructure-failure code — handoff did not name a fresh `dist_path` and the phase contract did not declare a build command — FAIL with citation naming the missing handoff field.
- [ ] Build `fixtures/all-resolved-pass/` — every image-bearing slot resolves to an existing file; verifier returns PASS.
- [ ] Build `fixtures/missing-required-slot-fail/` — slot declared as required in post-wiring data, no `<img>` rendered (or `<img src="">`); verifier returns FAIL with page route + section/component identifier + slot identifier.
- [ ] Build `fixtures/broken-src-fail/` — `<img src="/images/missing.jpg">` with no such file in the build output; verifier returns FAIL with the page route + broken `src`.
- [ ] Build `fixtures/known-external-host-honored/` — `<img src="https://cdn.example.com/logo.png">` and the handoff includes `{type: "host", value: "cdn.example.com"}`; verifier returns PASS with `KNOWN_EXTERNAL` classification.
- [ ] Build `fixtures/known-external-prefix-honored/` — `<img src="https://cdn.example.com/v2/asset-hash.png">` and the handoff includes `{type: "prefix", value: "https://cdn.example.com/v2/"}`; verifier returns PASS.
- [ ] Build `fixtures/unlisted-external-fail/` — `<img src="https://other.example.com/img.png">` and the allowlist does not match; verifier returns FAIL with `BROKEN_SRC` classification.
- [ ] Build `fixtures/data-uri-blocked-fail/` — `<img src="data:image/png;base64,...">` and the allowlist does not include a `data:` entry; verifier returns FAIL.
- [ ] Build `fixtures/data-uri-allowed-via-handoff/` — same `<img>` with `{type: "prefix", value: "data:image/"}` on the allowlist; verifier returns PASS with `KNOWN_EXTERNAL` classification.
- [ ] Build `fixtures/partial-evidence-markup-fallback/` — no `.render-coverage-report.json`, no post-wiring `images[]`, `_component-map.json` lacks `requiresImage`, the rendered HTML carries `data-slot="image"` on an element with no `<img>` child or empty `src`; verifier returns FAIL.
- [ ] Build `fixtures/multi-page-aggregation/` — three pages, two pass and one fails; verifier returns FAIL aggregated with per-page citations.
- [ ] Build `fixtures/render-coverage-report-consumed/` — `.render-coverage-report.json` summarizes 5 required slots filled across 3 pages and the post-wiring data files carry matching `images[]`; rendered HTML honors all 5; PASS.
- [ ] Build `fixtures/render-coverage-report-divergent/` — `.render-coverage-report.json` summary says all slots filled but the rendered HTML has an empty `<img src>` on one page; FAIL with citation naming the divergence.
- [ ] Build `fixtures/no-dist-fail/` — handoff has no `dist_path`, phase contract declares no build command; verifier returns FAIL `IMAGE_COVERAGE_NO_DIST`.
- [ ] Author `scripts/verify-fixtures.ts` driving the fixture corpus under Bun.
- [ ] Wire `package.json` scripts: add `test:image-slot-coverage` and chain into `framework:verify` alongside `test:image-prop-wiring`.

### B. test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape (`Read` / `Cross-reference` / `PASS threshold` / `FAIL threshold`), modeled on `verify/css-output-coverage.md` for the `dist_path` resolution shape and `verify/render-coverage.md` for the per-page citation shape.
- [ ] Reads:
  - `phase_handoff_path` (resolves build-output directory and page route inventory).
  - `previous_phase_handoff_path` for upstream `_component-map.json`, the post-wiring data-file paths, `.render-coverage-report.json` path, and (when applicable) the satellite `image_slots_path`.
  - Optional handoff input `known_external_allowlist` (array of `{type: "host" | "prefix", value: string}`); absent means strict build-output-only resolution.
- [ ] Cross-reference algorithm:
  1. Resolve `dist_path`. When `phase_handoff_path` carries a fresh `dist_path` from a sibling build-producing phase, read it directly. Otherwise run the project build command declared by the phase contract. If neither path is available, FAIL `IMAGE_COVERAGE_NO_DIST`.
  2. Resolve slot-discovery sources in precedence order via the shared library.
  3. Enumerate every rendered HTML page in the build output (full enumeration).
  4. For each page: collect `<img>` elements with `src`/`alt`/`data-component`/`data-slot` capture, cross-reference each detected image-bearing slot against the rendered `<img>` set, classify per `severity-rules.md`, accumulate citations.
- [ ] PASS threshold: every detected image-bearing slot across every rendered page is `RESOLVED` or `KNOWN_EXTERNAL`.
- [ ] FAIL threshold: any slot classified `EMPTY` or `BROKEN_SRC`, or the `IMAGE_COVERAGE_NO_DIST` infrastructure case. Citation shape per finding: `FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>` where `remediation_hint` names the upstream surface (composition map, content data file, media manifest, image manifest, component-prop wiring).
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new row (id `verify/image-coverage`, purpose, use-when, multi-fit, key inputs, key outputs).
- [ ] Update the SKILL.md `description` field to advertise image-coverage in the enumeration of advertised cross-references.

### C. Blueprint wiring

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md` — add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md` — same edit.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — same edit.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — same edit on the `development-render-verify` phase.
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` — confirm no edit (existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` already covers the surface). Exclusion rationale lives in the shared library's `INDEX.md`.
- [ ] `.claude/workspaces/global/blueprints/_template.md` — add `verify/image-coverage` to the advertised subroutine list under the rendered-page-assembly placement.

### D. Documentation alignment

- [ ] Update `.claude/docs/phase-lifecycle.md`: under the "after rendered page assembly" placement, add a one-line bullet confirming image-slot coverage is part of the standard post-assembly verification surface and naming `verify/image-coverage`.
- [ ] Update `.claude/docs/reference-index.md`:
  - Add the new shared library row under `## Shared`.
  - Update the `test-verify` row purpose to include image-slot coverage.
  - Update the `dev-build-astro/subroutines/phases/image-prop-wiring.md` related-docs column to cross-reference the new shared library (the verifier consumes its outputs and witness artifact).
  - Update the `dev-build-astro/subroutines/phases/media-asset-integration.md` related-docs column to cross-reference the new shared library.
  - Update the `design-bootstrap-image-slots/SKILL.md` related-docs column to cross-reference the new shared library (the verifier consumes its outputs in the satellite-conditional source).

### E. Regression and verification

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run test:image-slot-coverage` passes (new fixture runner).
- [ ] `bun run framework:verify` passes (with the new test chained in).
- [ ] Manual verification: run a known-pass and known-fail fixture through the new verifier end-to-end; inspect the log shape conformance.
- [ ] Manual verification: run an existing `development-render-verify` fixture (where present) and confirm no regression on the existing `verify/render-coverage` pass path.
- [ ] Manual verification: simulate the seed-report failure mode (component declares an image slot but its `image` prop is null in the data file, or the component lacks `requiresImage: true` so `image-prop-wiring` did not HALT, and the rendered HTML shows the dark-rectangle fallback); confirm the verifier catches it via Source 2 / Source 4 fallback with a citation naming the page, component, and slot.

## Acceptance Criteria

1. **Source-precedence-anchored verifier exists.** Stable path under `_shared/libraries/image-slot-coverage/` plus a `test-verify/verify/image-coverage` subroutine. Fixture tests cover all-resolved-pass, missing-required-slot-fail, broken-src-fail, known-external-host-honored, known-external-prefix-honored, unlisted-external-fail, data-uri-blocked-fail, data-uri-allowed-via-handoff, partial-evidence-markup-fallback, multi-page-aggregation, render-coverage-report-consumed, render-coverage-report-divergent, no-dist-fail.
2. **Empty image slot detection.** A consumer project where any image-bearing component is invoked without a wired `image` prop produces a verifier FAIL naming the page route, the component or section identifier, and the slot identifier.
3. **Broken `<img src>` detection.** A consumer project where any rendered `<img src="...">` points at a file that does not exist in the build output (and is not on the typed known-external allowlist) produces a verifier FAIL with the broken `src` cited.
4. **Severity is BLOCKER.** No skill-level downgrade flag. Operator override happens at the checkpoint approval block; the override is logged, not silent.
5. **Cross-blueprint reach.** Every website-producing non-satellite blueprint that previously ran `verify/render-coverage` also runs the new image-coverage check after page assembly (sibling subroutine). Satellite-network is excluded with documented rationale.
6. **Source-evidence precedence honored.** The verifier prefers post-wiring `images[]` arrays (with `.render-coverage-report.json` as freshness/summary witness) when present, falls back to `_component-map.json` `requiresImage` cross-reference, consumes satellite `image-manifest-v1` only when the handoff names that path, and falls back to rendered-HTML `data-slot="image"` as the v1 markup fallback — all four paths covered by fixtures.
7. **Typed known-external allowlist honored.** Allowlist entries of shape `{type: "host", value: string}` and `{type: "prefix", value: string}` produce `KNOWN_EXTERNAL` classification; entries not on the allowlist produce `BROKEN_SRC` FAIL when not resolved in the build output. Data URIs require an explicit allowlist entry.
8. **Build-artifact resolution honored.** The verifier reads a fresh `dist_path` from the handoff when present; otherwise runs the project build command declared by the phase contract; FAILs `IMAGE_COVERAGE_NO_DIST` only when neither is available.
9. **Remediation hints emitted.** Each FAIL citation names the page route, component or section identifier (when discoverable), slot identifier (when discoverable), the broken or empty `src`, and the upstream wiring surface to inspect.
10. **Reference index reflects reality.** `.claude/docs/reference-index.md` lists the new shared library, the updated `test-verify` purpose, and the updated `dev-build-astro/subroutines/phases/image-prop-wiring.md`, `dev-build-astro/subroutines/phases/media-asset-integration.md`, and `design-bootstrap-image-slots/SKILL.md` related-docs columns.
11. **Framework verification green.** `bun run framework:verify` passes after the change.

## Done Means

- All deliverables (1 through 12 under `## Deliverables`) committed.
- All acceptance criteria (1 through 11) confirmed by check-issue.
- The plan continues to treat `phases/image-prop-wiring` as the build-time producer and verifies only the post-render `<img>` consumption surface.
- `bun run framework:verify` green.
- Reference index pre-merge audit confirms no doc drift.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/skills/test-audit-pbn-network/SKILL.md`
- `.claude/skills/test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` (fixture-runner precedent)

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
- `.claude/workspaces/seo/blueprints/satellite-network.md` (excluded from new wiring; recorded for exclusion-rationale traceability)

## Doc/Code Tensions

- The seed report frames `verify/render-coverage` as covering "rendering defects" generally. Live: the subroutine's PASS/FAIL contract is narrowly scoped to "expected content strings present in sampled HTML". It does not parse HTML, does not enumerate `<img>` elements, and does not cross-reference the build-output static-assets surface. The doc-level overload (treating it as the catch-all for any post-render fidelity gap) creates the seed-report's category of silent failure.
- `.render-coverage-report.json` is described inconsistently across surfaces. `phases/image-prop-wiring.md` Step 6 writes it as a counts summary (`perPage`, `totalRequiredSlots`, `filledRequiredSlots`, error counts) — a freshness and summary witness, not a per-slot identity table. The merged plan treats the artifact as the witness it actually is, paired with the canonical post-wiring `images[]` data files for per-slot identity. Extending the report shape to include per-slot detail is out of scope for this issue but would simplify the verifier's source 1 lookup.
- `dev-build-astro/subroutines/phases/media-asset-integration.md` declares a `HALT: PROVISIONING_FAILED` rule when `media_path` is set but `public/images/` is empty. That guard fires at the build phase, not at the verifier phase, and only catches the directory-empty case — it does not catch the per-`<img>` resolution gap. The framework doc surface implies media provisioning is the asset-correctness boundary; live, the per-component-slot correctness gap is unguarded.
- `design-bootstrap-image-slots/SKILL.md` produces an `image-manifest.json` with per-slot entries and a helper-prompt-driven operator workflow for filling those slots with raster assets. The skill's own validation contract verifies manifest+helper-prompt parity but does not verify that the eventually-rendered HTML actually consumes the manifest. The doc-implied chain (manifest -> helper prompt -> rendered slot) has no verifier closure step for non-satellite-network blueprints — the new sibling closes that gap for non-satellite blueprints; the existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` continues to close it for satellite-network.
- `phase-lifecycle.md` lists "after rendered page assembly" as a common placement and `verify/render-coverage` as the existing tenant. The doc does not explicitly state that image-slot resolution is part of the placement's responsibility; the omission is the procedural surface that lets every existing blueprint pass its `development-render-verify` phase while shipping empty image slots.
- The `requiresImage` discipline is operator-dependent at the component-library authoring surface. `requiresImage` is declared on component-library entries via `.claude/skills/design-create-components/kit/contracts.md` and consumed by `phases/image-prop-wiring` Step 2; absent `requiresImage` is treated as false, so a visually image-bearing component can evade the build-time `IMAGE_PROP_SOURCE_MISSING` HALT unless another explicit marker catches it. The seed-report failure mode is consistent with two grounded possibilities: image-bearing components shipping without `requiresImage: true`, or the consumer run predating / bypassing the current `phases/image-prop-wiring` contract. The post-render `data-slot="image"` markup fallback closes that gap without expanding this issue into a `design-create-components` validator. A future improvement — a `design-create-components` validator that flags image-bearing components missing `requiresImage` — is recorded here for traceability but is out of scope.

## Addendum Log

- 2026-05-20: Imported from `issues/P-draft-render-image-coverage.md` (seed report). Source artifact deleted after import per workflow convention. Scope generalized from the seed's local-business-website framing to all non-satellite website-producing blueprints; satellite-network excluded with existing-audit rationale.
- 2026-05-22: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
- 2026-05-24: Planning synthesis pass. Both consultants converged across two rebuttal rounds. Synthesis adopts sibling `verify/image-coverage` (Decision 1), source-precedence anchored on `phases/image-prop-wiring` outputs with `.render-coverage-report.json` as freshness/summary witness (Decision 2), typed known-external allowlist (Decision 3), full HTML enumeration (Decision 4), BLOCKER severity (Decision 5), wiring into the four non-satellite website blueprints plus the global template (Decision 6), `dist_path` resolution following the `verify/css-output-coverage` pattern with new `IMAGE_COVERAGE_NO_DIST` code (Decision 7), strict data-URI handling (Decision 8), narrowed v1 markup fallback to `data-slot="image"` only (Decision 9), satellite-network exclusion with documented rationale (Decision 10). No unresolved user-choice forks remain. Awaiting operator approval before transitioning to `I-draft`.
