# Seeded Framework Issue

## User Intent Snapshot

During a `local-business-website` blueprint execution, the `seo-planning` phase (Phase 2c) produced a correct meta-mapping deliverable specifying "Good Gene Medical" as the brand name in all 53 title tags and descriptions. The `write-content` phase (Phase 3) produced page copy deliverables also using "Good Gene Medical." After the `dev-build-astro` development phases completed, 48 of 53 JSON data files contained "Good Gene" (without "Medical") in their `meta.title` and `meta.description` fields. The mismatch was not caught before deployment.

## Observed Symptom

The `dev-build-astro` content-extraction phase (scope: `data-extraction`) produced JSON data files under `src/data/` with `meta.title` and `meta.description` values that did not match the meta-mapping deliverable. The brand name was systematically shortened from "Good Gene Medical" to "Good Gene" across 48 files. Two journey-step titles were also replaced with non-SEO-optimized alternatives ("The Intake Process" instead of "Baseline Health Blueprint").

The mismatch persisted through page assembly, render verification, SEO validation, deployment, and into production.

## Expected Behavior

JSON data files produced during content extraction should carry `meta.title` and `meta.description` values that match the meta-mapping deliverable. The meta-mapping is the SEO-authoritative source for these fields, produced by `test-audit-technical-seo` (scope: planning) specifically to be consumed downstream.

The `development-render-verify` phase (with `verify/meta-content-coverage`) should have caught any remaining mismatches as `META_PLAN_MISMATCH` failures before progression to `seo-validation`.

## Violated Framework Intent

The blueprint's handoff chain explicitly passes the meta-mapping through to development:

- Phase 4e → Phase 5a/5b handoff includes "SEO meta mapping from Phase 2c"
- The blueprint's handoff notes state: "Meta mapping carries through — Generated in Phase 2c, implemented in Phase 5, verified in Phase 5d"
- Phase 5c page assembly lists "Title tags and meta descriptions from meta-mapping.md" as a developer implementation item

The framework intends the meta-mapping to be the authoritative source for page-level meta tags throughout the development phases. The content-extraction subroutine does not honor this intent.

## Why This Is Framework-Owned

The `dev-build-astro` content-extraction subroutine (`subroutines/phases/content-extraction.md`) declares these optional inputs:

```
mockup_path, writer_content_path, composition_maps_path,
media_manifest_path, media_manifest_mode, media_path, team_data_path
```

There is no `meta_mapping_path` input. The subroutine's process steps (Steps 1 through 6) extract `meta.title` and `meta.description` from the writer's content deliverables or the mockup, but never cross-reference the meta-mapping deliverable. The meta-mapping is passed through the handoff chain but has no consumer during extraction.

This is a framework contract gap, not a consumer-project mistake:

1. The blueprint declares the meta-mapping as a development input (handoff Phase 4e → 5a)
2. The content-extraction subroutine does not declare or consume it
3. The only downstream enforcement is `verify/meta-content-coverage` in the render-verify phase, which operates on built HTML output and can be operationally bypassed

The consumer could not have prevented this without manually cross-referencing the deliverable and editing all 48 data files — which is exactly the framework's job.

## Broken Systemic Contract

The `dev-build-astro` content-extraction phase writes `meta.title` and `meta.description` to JSON data files without consuming the meta-mapping deliverable that the blueprint handoff chain provides. The meta-mapping exists to be the SEO-authoritative source for these two fields, but the extraction subroutine has no input slot, discovery path, or process step for it.

Defense in depth relies entirely on a single downstream gate (`verify/meta-content-coverage` at `development-render-verify`). When that gate does not fire — due to session interruption, manual phase advancement, or operational bypass — mismatched meta tags propagate to production unchecked.

## Scope Of The Framework Problem

**Directly affected:**
- `dev-build-astro` content-extraction subroutine: missing `meta_mapping_path` input and meta-mapping consumption step
- Any blueprint that uses the `seo-planning` → `content-extraction` → `render-verify` chain (currently: `local-business-website`, likely also `national-brand-website` and `ecommerce-website`)

**Not affected:**
- The `verify/meta-content-coverage` subroutine itself is correctly implemented — it discovers the meta-mapping, parses the Quick Reference Table, and asserts exact-string correspondence (assertions 9 and 10). The contract is sound; the issue is that it is the *only* enforcement point.
- The `test-audit-technical-seo` skill (scope: planning) correctly produces the meta-mapping deliverable.
- The `write-content` skill correctly produces page copy with the right brand name.

## Recommended Direction

Add `meta_mapping_path` as an optional input to the content-extraction subroutine. When present, use it as the authoritative source for `meta.title` and `meta.description` during JSON data file generation. This moves enforcement from a post-build render-verify gate to the data-production step, eliminating the class of mismatch before page assembly begins.

Specifically:

1. Add `meta_mapping_path` (type: path, optional) to the content-extraction subroutine's input declaration.
2. Add a pre-pass step (after Step 2.5 navigation extraction, before page-parallel extraction) that parses the meta-mapping Quick Reference Table into a route-keyed lookup of `{title, description}`.
3. During per-page extraction (Step 2), when a meta-mapping entry exists for the page's route, use the meta-mapping's title and description verbatim for `meta.title` and `meta.description` in the emitted JSON. When no entry exists, fall back to writer content (current behavior).
4. Emit `WARN: META_PLAN_OVERRIDE:<route>` when the writer's title or description differs from the meta-mapping entry, so the operator sees the override was applied.

This preserves the downstream `verify/meta-content-coverage` gate as a second layer (catch regressions introduced during page assembly or manual edits) rather than the sole enforcement point.

## Acceptance Criteria

- [ ] `content-extraction.md` declares `meta_mapping_path` as an optional input
- [ ] When `meta_mapping_path` is present and readable, the subroutine parses the Quick Reference Table using the same normalization as `verify/meta-content-coverage`
- [ ] Extracted JSON data files carry `meta.title` and `meta.description` values from the meta-mapping when a route match exists
- [ ] Writer-derived values are used as fallback when no meta-mapping entry exists or `meta_mapping_path` is absent
- [ ] `WARN: META_PLAN_OVERRIDE` is emitted for each overridden title or description
- [ ] Downstream `verify/meta-content-coverage` continues to work as a second enforcement layer
- [ ] No change to the meta-mapping format or the render-verify subroutine

## Constraints And Exclusions

- This issue does not address the consumer-side operational bypass that allowed the mismatch to reach production. Blueprint-execution discipline is the operator's responsibility.
- This issue does not modify `verify/meta-content-coverage` — it remains the post-build verification gate.
- This issue does not change how `test-audit-technical-seo` (scope: planning) produces the meta-mapping.
- This issue does not address body copy brand-name consistency (only `meta.title` and `meta.description`).
- This issue does not add a new verification gate — it moves enforcement earlier in the pipeline.

## Sanitized Evidence Summary

During a `local-business-website` blueprint run, the `seo-planning` phase produced a meta-mapping deliverable with 53 entries specifying SEO-optimized title tags and descriptions. The `dev-build-astro` content-extraction phase subsequently produced JSON data files for all 53 pages, but 48 of them carried a shortened brand name in `meta.title` and `meta.description`. The meta-mapping deliverable was passed through the handoff chain but the content-extraction subroutine has no input slot or process step to consume it. The downstream `development-render-verify` phase, which contains the `verify/meta-content-coverage` subroutine capable of catching `META_PLAN_MISMATCH` failures, did not prevent the mismatched data from reaching production.

## Framework Context Anchors

### Skills
- `.claude/skills/dev-build-astro/` — build skill owning content-extraction
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — subroutine missing meta-mapping input
- `.claude/skills/test-audit-technical-seo/` — skill producing the meta-mapping deliverable
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — downstream verification subroutine (correctly implemented)

### Documentation
- `.claude/docs/framework-overview.md` — three-zone model and execution hierarchy
- `.claude/docs/validation.md` — layered validation system and explicit verification phases
- `.claude/docs/phase-lifecycle.md` — verification phase placement after fidelity-sensitive outputs
- `.claude/docs/reference-index.md` — skill and doc lookup surface

### Workflow
- `.claude/workspaces/website/blueprints/local-business-website.md` — blueprint wiring `seo-planning` → `content-extraction` → `render-verify` chain

### Principles
- (none directly consulted)

### Root Artifacts
- (none directly consulted)

## Doc/Code Tensions

1. **Blueprint handoff declares meta-mapping as development input; extraction subroutine does not consume it.** The blueprint's Phase 4e → Phase 5a handoff explicitly lists "SEO meta mapping from Phase 2c" as an input, and the handoff notes (line 1307) state "Meta mapping carries through — Generated in Phase 2c, implemented in Phase 5, verified in Phase 5d." However, the content-extraction subroutine's input declaration has no `meta_mapping_path` field and its six-step process does not reference the meta-mapping. The blueprint promises consumption that the subroutine does not deliver.

2. **Page assembly documentation vs. extraction responsibility.** The blueprint states (Phase 5c): "Developer implements: Title tags and meta descriptions from meta-mapping.md." This implies page-assembly is responsible for meta tag implementation. But the JSON data files produced by content-extraction already contain `meta.title` and `meta.description` values, and page-assembly reads those values from the data files (via `data.meta.title` props on `BaseLayout`). The data files are the persistent source of truth — if they're wrong at extraction time, page assembly inherits the error. The blueprint's "developer implements" language obscures that the extraction phase is where the values are actually committed.
