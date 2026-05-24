# Implementation Plan: Render Image Coverage

## Inherited Intent Snapshot

**Requested change:** Build and wire a sibling `verify/image-coverage` subroutine under `test-verify`, backed by a shared deterministic library at `.claude/skills/_shared/libraries/image-slot-coverage/`, so the post-page-assembly verifier FAILs whenever a rendered HTML page has an empty image-bearing component slot or an `<img src>` that does not resolve to a real file in the build output (and is not on a typed known-external allowlist).

**Execution outcome sought:** After this implementation lands, every website-producing non-satellite blueprint's `development-render-verify` phase runs both `verify/render-coverage` (existing) and the new `verify/image-coverage` (sibling) in order. The new subroutine consumes `.render-coverage-report.json` as the primary slot-inventory source, falls back through three additional sources (per Planning Decision 2), enumerates every rendered HTML page (no sampling), resolves each `<img src>` against the build output, classifies per the four-state table, and emits per-page citations on FAIL. BLOCKER severity, operator override only at the checkpoint approval block, no skill-level downgrade flag. `framework:verify` chains the new fixture runner.

**Why this implementation matters now:** A consumer-project run shipped pages with every page rendering at least three empty image slots that fell through to dark-rectangle fallback. The framework's advertised `development-render-verify` phase passed because `verify/render-coverage` audits structural strings, not image-slot resolution. Closing the gap once at the framework level prevents the same regression across every consumer project.

**Constraints and exclusions:**
- No image optimization, dimension, format, or perceptual-similarity checks.
- No new top-level skill scaffold; the verifier lives as a `test-verify` sibling subroutine.
- No coupling to satellite-network-only artifacts; satellite-network is explicitly excluded from new wiring (existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` covers the surface).
- No mutation of `dev-build-astro/subroutines/phases/media-asset-integration.md` provisioning behavior or `design-bootstrap-image-slots/SKILL.md` validation contract; the verifier consumes their outputs without changing how they are produced.
- No changes to `verify/render-coverage.md`; the new sibling runs alongside it.
- v1 markup fallback is narrowed to `data-slot="image"` on the rendered element only. `<picture>`/`<source>`, CSS `background-image`, `<svg><image>`, and broader design-system class-signature inference are explicitly deferred.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Reuse `node-html-parser` (already a `package.json` dependency), the `extract-meta-slice.js` route-derivation convention, the `mockup-paragraph-coverage` library layout precedent, the `verify/css-output-coverage` `dist_path` resolution pattern, the `verify-image-prop-wiring-fixtures.js` `runTwice` idempotency precedent, and the existing `validators:*` `package.json` namespace for shared-library fixture runners.

**Execution trigger:** Fires once the operator approves this synthesized implementation brief and the issue root advances from `I-synth` to `I-ready`.

## Implementation Scope

1. **Shared library** at `.claude/skills/_shared/libraries/image-slot-coverage/` housing the deterministic algorithms (slot discovery, rendered-image extraction, src resolution, severity classification, report emission) as TypeScript modules under `scripts/lib/`, with a runtime entrypoint at `scripts/run-coverage.ts`, a fixture driver at `scripts/verify-fixtures.ts`, a fixture corpus under `kit/fixtures/`, and grep-discoverable algorithm-spec doc files alongside `INDEX.md`.
2. **`test-verify` subroutine** at `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape, dispatched by `test-verify` and advertised in its `## Subroutines` catalog and frontmatter `description`.
3. **Blueprint wiring** across the four non-satellite website-producing blueprints plus the global template: paired edits per blueprint — one `subroutines:` array addition under `development-render-verify`, one new `## Phase Contracts ### Blocking` row enforcing the new BLOCKER subroutine, and one `Upkeep owner` annotation extension where the blueprint carries that annotation.
4. **`package.json` wiring**: one new `validators:verify-image-slot-coverage-fixtures` script line and one chain entry inserted into `framework:verify` immediately after `validators:verify-mockup-coverage-fixtures`.
5. **Documentation alignment**: one new row plus four touched rows in `.claude/docs/reference-index.md`, and one bullet addition in `.claude/docs/phase-lifecycle.md` under the "after rendered page assembly" placement.

## Non-Goals

- Replacing `verify/render-coverage`. The new sibling runs alongside it.
- Image optimization, format normalization, dimension or aspect-ratio assertions, perceptual-similarity or LLM-judgment-based "is the image the right image?" checks.
- Hook-layer image-write enforcement.
- Changes to `design-bootstrap-image-slots`, `dev-build-astro/subroutines/phases/image-prop-wiring.md`, or `dev-build-astro/subroutines/phases/media-asset-integration.md` producer behavior.
- Broader design-system component class-signature discovery as a BLOCKER input. Deferred to a future iteration gated by a concrete declarative artifact.
- Wiring `verify/image-coverage` into `.claude/workspaces/seo/blueprints/satellite-network.md`. Existing `test-audit-pbn-network` lane covers that surface.
- A `design-create-components` validator that flags image-bearing components shipping without `requiresImage: true`. Recorded as an upstream root-cause possibility under `## Doc/Code Tensions`; out of scope for this issue.
- A `dist_path` schema mutation on the page-render handoff. The verifier reads what is there and falls back to running the phase-contract-declared build command; if the handoff carries no `dist_path` field today, the build-fallback path is sufficient for v1.

## Deliverables

1. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` — algorithm flow, source-evidence precedence, severity classification, typed known-external-allowlist contract, satellite-network exclusion rationale, pure-consumer-with-build-fallback contract, runtime entrypoint contract, HTML-parser choice (`node-html-parser`), known v1 limitations.
2. `.claude/skills/_shared/libraries/image-slot-coverage/extract-image-slots.md` — slot discovery in four-source precedence order.
3. `.claude/skills/_shared/libraries/image-slot-coverage/extract-rendered-images.md` — HTML→`<img>` enumeration with `data-slot="image"` capture.
4. `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — `src` resolution precedence including strict `data:` / `javascript:` / protocol-relative reject.
5. `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md` — `RESOLVED` / `EMPTY` / `BROKEN_SRC` / `KNOWN_EXTERNAL` classification table plus `IMAGE_COVERAGE_NO_DIST` FAIL code.
6. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts` — runtime entry consumed by the subroutine.
7. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` — fixture driver consumed by the package.json script.
8. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts` — strict typed unions (`CoverageStatus`, `SlotClassification`, `KnownExternalAllowlistEntry`, `Citation`, `CoverageReport`, halt/error codes).
9. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — single boundary parse of the verifier handoff and producer handoffs.
10. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/html-files.ts` — full `.html` enumeration plus route derivation honoring the `.claude/skills/test-verify/scripts/extract-meta-slice.js` convention.
11. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` — `node-html-parser`-based `<img>` and `data-slot="image"` extraction.
12. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/slot-discovery.ts` — four-source precedence chain.
13. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts` — allowlist plus path-resolution lanes plus unsafe-form reject.
14. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts` — severity classification.
15. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts` — citation formatting plus log/report writes.
16. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/coverage-core.ts` — orchestrator exported as `runCoverage(handoffPath): CoverageReport`, consumed by both `run-coverage.ts` and `verify-fixtures.ts`.
17. `.claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures/` — 15-fixture corpus enumerated under `## Detailed Checklist § C`.
18. `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — new sibling subroutine in 4-line-stanza shape.
19. `.claude/skills/test-verify/SKILL.md` — `## Subroutines` row added; `description` field updated.
20. Four blueprint edits: `.claude/workspaces/website/blueprints/local-business-website.md`, `.../national-brand-website.md`, `.../ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — each gains one `subroutines:` array addition and one paired `## Phase Contracts ### Blocking` row.
21. Global template edit: `.claude/workspaces/global/blueprints/_template.md` — advertised subroutine list under the rendered-page-assembly placement gains `verify/image-coverage`; if the template carries a contracts pattern, mirror it.
22. `package.json` — one new `validators:verify-image-slot-coverage-fixtures` script entry and one chain insertion into `framework:verify` immediately after `validators:verify-mockup-coverage-fixtures`.
23. `.claude/docs/reference-index.md` — one new row under `## Shared`; four touched rows (`test-verify`, `dev-build-astro/subroutines/phases/image-prop-wiring.md`, `dev-build-astro/subroutines/phases/media-asset-integration.md`, `design-bootstrap-image-slots/SKILL.md`).
24. `.claude/docs/phase-lifecycle.md` — one new bullet under the "after rendered page assembly" placement naming `verify/image-coverage` alongside `verify/render-coverage`.

## Risks

**R1. `dist_path` handoff plumbing.** The Cross-reference Step 1 prefers a fresh `dist_path` declared on the handoff by a sibling build-producing phase; falls back to running the phase-contract-declared build command. If the live `development-page-assembly -> development-render-verify` handoff schema does not carry `dist_path` today, the build-fallback path always fires — functionally fine for v1, but `INDEX.md` must record the observed shape so doc and code agree. Mitigation: Phase-1 grep against `.claude/hooks/schemas/handoffs/` for the page-render handoff schema confirms what the handoff carries; document the observed shape in `INDEX.md`.

**R2. Blueprint contract-row ID prefixes.** Live grep against the four blueprints confirms: `PCC-LBW-911`, `PCC-NBW-033`, `PCC-ECOM-033`, `PCC-LAND-027` are the next-free IDs. The `contracts:verify` script catches any collision; do a final grep before writing each row in case a parallel branch lands first.

**R3. Idempotency on re-run.** The fixture corpus must produce byte-identical JSON coverage reports across runs. Adopt the `runTwice: true` precedent from `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` line 128 on at least the `all-resolved-pass/` and `render-coverage-report-consumed/` fixtures.

**R4. `node-html-parser` edge cases.** Self-closing `<img/>`, `<img>` inside `<noscript>` blocks. Fixture coverage forces both shapes through the extractor; treat `<noscript>` `<img>` as a real `<img>` (it renders under no-JS).

**R5. Full-enumeration runtime cost.** 15 fixtures × 1-3 pages each remains sub-second under `node-html-parser`. Keep fixtures minimal (one page each except `multi-page-aggregation/`).

**R6. Reference-index drift across the five row edits.** Five row edits is grep-driven churn. Do reference-index edits after all files exist (per the ordered execution sequence); run `bun run skills:scan --json` before submitting for check-issue.

**R7. Markup-fallback silent-PASS surface.** v1 `data-slot="image"` markup fallback fires only when upstream evidence is fully absent. If consumer-project component templates do not emit `data-slot="image"` AND `_component-map.json` lacks `requiresImage: true` markers, the verifier finds zero slots and PASSes silently. This is the correct v1 behavior (nothing declared = nothing to verify) but it leaves a real coverage gap. Documented under `## Doc/Code Tensions` with named upstream remediation surface (`design-create-components` `requiresImage` discipline).

**R8. Concurrent rebuild risk.** If `verify/css-output-coverage` triggers a build and `verify/image-coverage` runs next, both subroutines may rebuild. Both subroutines follow "prefer fresh `dist_path`" but only if the handoff carries one. `INDEX.md` documents the pure-consumer contract; orchestrator-side coordination deferred to a follow-up if observed in practice.

**R9. Plan-shape risk (resolved).** The placeholder `implementation/plan.md` is replaced by this synthesized brief in the same pass that the issue root advances to `I-synth`. Implementation skill executes against the synthesized brief, not the placeholder.

## Ordered Execution Structure

The order below protects `framework:verify` from going red mid-execution. Each step is reversible without un-doing the prior step. The synthesis adopts Claude's eight-phase execution sequence merged with Codex's "promote the implementation plan before execution" framing.

### Phase 0 — Synthesis sign-off (this brief)

- [x] Operator approves this synthesized `implementation/plan.md`.
- [x] Issue root advances from `I-synth-render-image-coverage` to `I-ready-render-image-coverage` in both the main checkout and the active worktree.

### Phase 1 — Shared library scaffold and algorithm specs (no executable code yet)

- [x] Create directory `.claude/skills/_shared/libraries/image-slot-coverage/`.
- [x] Grep `.claude/hooks/schemas/handoffs/` for the page-render handoff schema; record observed `dist_path` field presence/absence for `INDEX.md` accuracy.
- [x] Author `INDEX.md` documenting:
  - Algorithm flow (slot discovery → page enumeration → `<img>` extraction → src resolution → classification → report emission).
  - Source-evidence precedence in four steps (Source 1: `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` as freshness/summary witness paired with canonical post-wiring `images[]` data files for per-slot identity; Source 2: `_component-map.json` `requiresImage: true` cross-referenced against composition; Source 3: satellite `06-images/image-manifest.json` when handoff names `image_slots_path`; Source 4: rendered-HTML `data-slot="image"`).
  - Severity classification table.
  - Typed known-external-allowlist contract: `{type: "host" | "prefix", value: string}` entries with `host` matching parsed URL host and `prefix` matching when normalized `src` begins with value.
  - Satellite-network exclusion rationale citing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`.
  - Pure-consumer-with-build-fallback contract: the verifier reads `dist_path` from the handoff first, runs the phase-contract-declared build command only when the handoff lacks one, and FAILs `IMAGE_COVERAGE_NO_DIST` only when both paths are unavailable.
  - Runtime entrypoint contract: `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <verifier-handoff-path>`; exit codes 0 PASS / 1 FAIL.
  - HTML-parser choice: `node-html-parser` (already a `package.json` dependency).
  - Known v1 limitations: literal `<img src>` only; no `<picture>`/`<source>`/CSS background/`<svg><image>`; class-signature inference deferred.
  - Markup-fallback silent-PASS limitation and upstream remediation surface (`design-create-components` `requiresImage` discipline).
  - Observed `dist_path` handoff field shape (from the Phase 1 grep above).
- [x] Author `extract-image-slots.md` per the four-source precedence chain.
- [x] Author `extract-rendered-images.md` documenting `node-html-parser` usage, `<img>` enumeration, `src`/`alt`/`data-component`/`data-slot` capture, `<noscript>` handling, self-closing handling, src normalization.
- [x] Author `resolve-src.md` documenting allowlist precedence (host-match → prefix-match → absolute under build root → relative under page directory → unresolved FAIL); strict reject for `data:`, `javascript:`, protocol-relative, and traversal forms unless the allowlist explicitly entries them.
- [x] Author `severity-rules.md` with the four-classification table plus `IMAGE_COVERAGE_NO_DIST` FAIL row.

### Phase 2 — Library implementation under `scripts/lib/` (no fixtures yet)

- [x] Create `scripts/lib/types.ts` exporting:
  - `CoverageStatus = 'PASS' | 'FAIL'`
  - `SlotClassification = 'RESOLVED' | 'EMPTY' | 'BROKEN_SRC' | 'KNOWN_EXTERNAL'`
  - `KnownExternalAllowlistEntry = { type: 'host' | 'prefix'; value: string }`
  - `ImageCoverageFinding` (page route, component or section id, slot id, observed src, classification, remediation hint)
  - `ImageCoverageReport` (verdict, per-page citations, source-precedence trail used per slot)
  - `ImageCoverageHalt` (one declared FAIL code: `IMAGE_COVERAGE_NO_DIST`)
- [x] Create `scripts/lib/handoff.ts` parsing the verifier handoff once at the boundary: reads `inputs.phase_handoff_path`, `inputs.previous_phase_handoff_path`, optional `inputs.known_external_allowlist`, `outputs.log_path`. Schema-validated; trust the parsed types inside the boundary.
- [x] Create `scripts/lib/html-files.ts` enumerating every `.html` file under the resolved `dist_path` and deriving the stable route per file using the `extract-meta-slice.js` route convention (import the convention or wrap the existing helper; do not re-invent route derivation).
- [x] Create `scripts/lib/rendered-images.ts` using `node-html-parser` to enumerate `<img>` elements per page with `src`/`alt`/`data-component`/`data-slot` capture.
- [x] Create `scripts/lib/slot-discovery.ts` honoring the four-source precedence chain. Each slot carries the source-precedence step that yielded it for citation traceability.
- [x] Create `scripts/lib/src-resolution.ts` per `resolve-src.md`; local directory targets now require a real file and classify as `BROKEN_SRC`.
- [x] Create `scripts/lib/classifier.ts` per `severity-rules.md`.
- [x] Create `scripts/lib/report-emitter.ts` formatting citations as `FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>` and writing the JSON report to `outputs.log_path`. All file IO is deterministic and sorted for stable fixture output.
- [x] Create `scripts/lib/coverage-core.ts` exporting `runCoverage(handoffPath: string): ImageCoverageReport` orchestrating handoff parse → `dist_path` resolution → slot discovery → page enumeration → `<img>` extraction → src resolution → classification → report emission.

### Phase 3 — Runtime entry and fixture corpus

- [x] Create `scripts/run-coverage.ts` as the runtime entry consumed by the subroutine: reads `--handoff <path>`, invokes `coverage-core.runCoverage()`, writes the JSON report to the handoff's `outputs.log_path`, exits 0 on PASS, 1 on FAIL (`IMAGE_COVERAGE_NO_DIST` is a FAIL exit code per Decision 7 of the planning brief — not a HALT).
- [x] Build the 15-fixture corpus under `kit/fixtures/<name>/` per `## Detailed Checklist § C` below. Each fixture directory contains `fixture.json` (project tree) and `expected.json` (verdict + classifications + citation shape).
- [x] Create `scripts/verify-fixtures.ts` materializing each fixture under `os.tmpdir()`, invoking `coverage-core.runCoverage()` directly (not via subprocess), comparing actual vs expected, exiting non-zero on any mismatch. Honors `runTwice: true` per fixture for idempotency assertions.
- [x] Run `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` directly (not yet chained); confirm all 15 fixtures pass and idempotency holds where declared.

### Phase 4 — `package.json` wiring

- [x] Add `validators:verify-image-slot-coverage-fixtures` script line immediately under the existing `validators:verify-mockup-coverage-fixtures` line (currently `package.json` line 31).
- [x] Chain the new script into `framework:verify` immediately after `validators:verify-mockup-coverage-fixtures` (currently line 33).
- [x] Run `bun run framework:verify` end-to-end; confirm green.

### Phase 5 — `test-verify` subroutine and SKILL.md update

- [x] Author `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the existing 4-line-stanza shape (`Read` / `Cross-reference` / `PASS threshold` / `FAIL threshold`), modeled on `verify/css-output-coverage.md` for the `dist_path` Step 1 wording and `verify/render-coverage.md` for per-page citation shape. Reads name `phase_handoff_path`, `previous_phase_handoff_path`, the built output directory, optional `known_external_allowlist`. Cross-reference Step 1 follows the `verify/css-output-coverage` Step 1 pattern verbatim (prefer fresh `dist_path` on handoff; otherwise run phase-contract-declared build command; FAIL `IMAGE_COVERAGE_NO_DIST` only when neither path is available). Step 2 invokes `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <handoff-path>`. Step 3 reads the JSON report from `outputs.log_path`.
- [x] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` table with one new row (`verify/image-coverage` / purpose / use-when / multi-fit / key inputs / key outputs).
- [x] Update the `description` frontmatter field to advertise image-slot resolution coverage in the enumeration of cross-references.
- [x] Run `bun run skills:scan --json`; confirm shape conformance.
- [x] Run `bun run hooks:typecheck`; confirm TS compiles cleanly.

### Phase 6 — Blueprint wiring (paired edits per blueprint)

Per planning Decision 6 plus the Phase Contracts paired-edit rule both consultants converged on. Each blueprint takes two edits: subroutine array addition, plus a paired `## Phase Contracts ### Blocking` row, plus an `Upkeep owner` annotation extension where applicable.

- [x] `.claude/workspaces/website/blueprints/local-business-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array (around line 139, after `verify/render-coverage`, `verify/meta-content-coverage`, `verify/nav-render-coverage`).
  - Add a Phase Contracts blocking row `PCC-LBW-911` mirroring `PCC-LBW-904`, pointing at the new subroutine.
  - Extend the `Upkeep owner` annotation (around line 1132) to include the new contract row.
- [x] `.claude/workspaces/website/blueprints/national-brand-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` `subroutines:` array.
  - Add a Phase Contracts blocking row `PCC-NBW-033` (next free ID per live grep).
  - Extend Upkeep owner annotation as applicable.
- [x] `.claude/workspaces/website/blueprints/ecommerce-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` `subroutines:` array.
  - Add a Phase Contracts blocking row `PCC-ECOM-033` (next free ID per live grep).
  - Extend Upkeep owner annotation as applicable.
- [x] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`:
  - Add `verify/image-coverage` to the `development-render-verify` (or equivalent post-assembly verifier) `subroutines:` array.
  - Add a Phase Contracts blocking row `PCC-LAND-027` (next free ID per live grep).
  - Extend Upkeep owner annotation as applicable.
- [x] `.claude/workspaces/global/blueprints/_template.md`:
  - Add `verify/image-coverage` to the advertised subroutine list under the rendered-page-assembly placement.
  - If the template carries a Phase Contracts row template, mirror it.
- [x] `.claude/workspaces/seo/blueprints/satellite-network.md`:
  - Confirm no edit (existing `test-audit-pbn-network` lane covers the surface). Exclusion rationale lives in the shared library's `INDEX.md`.
- [x] Final grep before each contract-row write to catch any collision introduced by a parallel branch.
- [x] Run `bun run contracts:verify`; confirm registry integrity.

### Phase 7 — Documentation alignment

- [x] `.claude/docs/reference-index.md`:
  - Add new row under `## Shared` for `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` with `Related Docs` cross-referencing the four algorithm-spec doc files and the `test-verify/subroutines/verify/image-coverage.md` consumer.
  - Update the `test-verify` row purpose column to include `image-slot resolution coverage`.
  - Update the `dev-build-astro/subroutines/phases/image-prop-wiring.md` row's Related Docs column to add `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`.
  - Update the `dev-build-astro/subroutines/phases/media-asset-integration.md` row's Related Docs column likewise.
  - Update the `design-bootstrap-image-slots/SKILL.md` row's Related Docs column likewise.
- [x] `.claude/docs/phase-lifecycle.md`:
  - Under the "after rendered page assembly" placement, add one bullet naming `verify/image-coverage` alongside `verify/render-coverage`.

### Phase 8 — Final verification

- [x] `bun run skills:scan --json` passes.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run contracts:verify` passes.
- [x] `bun run validators:verify-image-slot-coverage-fixtures` passes standalone.
- [x] `bun run framework:verify` passes end-to-end.
- [x] Manual smoke (out-of-corpus): run a known-pass and known-fail fixture-shaped scenario through the subroutine directly with a real handoff JSON; confirm log shape conformance and exit-code correctness.
- [x] Manual smoke (regression): confirm `verify/render-coverage` still passes on any existing fixture (no regression on the existing sibling). QA note: no existing render-coverage fixture runner was found; `verify/render-coverage.md` has no content diff and `framework:verify` passes.
- [x] Manual smoke (seed reproduction): simulate the seed-report failure mode (component declares image slot but `image` prop is null in the data file, OR component lacks `requiresImage: true` and the rendered HTML shows `data-slot="image"` on a dark-rectangle fallback) and confirm the verifier catches it via Source 2 or Source 4 with a citation naming page + component + slot.
- [x] Update `## Inputs Reviewed` and `## Addendum Log` in this brief with the actual files touched and any deviations from the planned scope.
- [x] Run `tamdoma-check-issue` (the standard implement-issue QA reviewer-agent pass).

## Review Addendum

- Last review date: 2026-05-24
- Checked by agent: Claude
- Checker LLM: Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-render-image-coverage
- Summary: Independent re-check of Codex's final clean pass. Inline malformed-URL repro at `src-resolution.ts:58` returns `{classification: "BROKEN_SRC"}` instead of throwing; `malformed-http-src-fail` fixture asserts the planned `FAIL: BROKEN_SRC: /: comp-logo-image: logo: http://` citation; all 15 fixtures PASS; `skills:scan` reports zero findings; `hooks:typecheck` compiles; `contracts:verify` ends `contracts: ok` with only pre-existing backlink-portfolio warnings; `framework:verify` completes end-to-end through the satellite-network-blueprint walk; satellite-network blueprint and `verify/render-coverage.md` carry no diff. No findings. Merge-ready.

### Fix Checklist

- [x] No remaining contract findings after independent `tamdoma-check-issue` re-check.
  - [x] Direct malformed HTTP(S) repro returns `BROKEN_SRC` instead of throwing.
  - [x] `bun run validators:verify-image-slot-coverage-fixtures` passes all 15 fixtures.
  - [x] `bun run skills:scan --json` reports zero shape findings, regressions, or orphans.
  - [x] `bun run hooks:typecheck` passes cleanly.
  - [x] `bun run contracts:verify` ends `contracts: ok` (only pre-existing backlink-portfolio warnings).
  - [x] `bun run framework:verify` exits 0 through the satellite-network-blueprint walk.

## Regression Checklist

- [x] `bun run skills:scan --json` passes.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run contracts:verify` passes.
- [x] `bun run validators:verify-image-slot-coverage-fixtures` passes.
- [x] `bun run framework:verify` passes end-to-end.
- [x] Existing `development-render-verify` fixtures (where present in each blueprint) regress-pass on `verify/render-coverage`. QA note: no existing render-coverage fixture runner was found; `verify/render-coverage.md` has no content diff and `framework:verify` passes.
- [x] New `image-slot-coverage` fixture corpus pass-passes and fail-fails per `expected.json` per fixture; `runTwice: true` fixtures emit byte-identical JSON across runs.
- [ ] Reference-index pre-merge audit (run by `tamdoma-merge-issue`) confirms no drift across the five touched rows.

## Detailed Checklist

### A. Shared library scaffold (Phase 1)

- [x] Create `.claude/skills/_shared/libraries/image-slot-coverage/` directory.
- [x] Phase-1 grep: `.claude/hooks/schemas/handoffs/` for the page-render handoff schema; record observed `dist_path` field presence/absence.
- [x] `INDEX.md` per Phase 1 detail above.
- [x] `extract-image-slots.md`, `extract-rendered-images.md`, `resolve-src.md`, `severity-rules.md`.

### B. Library implementation (Phase 2)

- [x] `scripts/lib/types.ts`, `handoff.ts`, `html-files.ts`, `rendered-images.ts`, `slot-discovery.ts`, `src-resolution.ts`, `classifier.ts`, `report-emitter.ts`, `coverage-core.ts`.

### C. Fixture corpus (Phase 3)

Each fixture directory contains `fixture.json` (project tree input: data files, `_component-map.json`, `.render-coverage-report.json`, rendered HTML pages, optional satellite manifest, optional allowlist on the synthetic handoff) and `expected.json` (verdict, per-page classifications, citation shape, optional `runTwice: true`, optional `fail_code: "IMAGE_COVERAGE_NO_DIST"`).

- [x] `kit/fixtures/all-resolved-pass/` — every image-bearing slot resolves; PASS. `runTwice: true`.
- [x] `kit/fixtures/missing-required-slot-fail/` — required slot in post-wiring data, no `<img>` rendered (or empty `src`); FAIL with page + component + slot citation.
- [x] `kit/fixtures/broken-src-fail/` — `<img src="/images/missing.jpg">` with no such file under `dist/`; FAIL.
- [x] `kit/fixtures/known-external-host-honored/` — `<img src="https://cdn.example.com/logo.png">` and handoff includes `{type: "host", value: "cdn.example.com"}`; PASS with `KNOWN_EXTERNAL`.
- [x] `kit/fixtures/known-external-prefix-honored/` — `<img src="https://cdn.example.com/v2/asset-hash.png">` and handoff includes `{type: "prefix", value: "https://cdn.example.com/v2/"}`; PASS.
- [x] `kit/fixtures/unlisted-external-fail/` — `<img src="https://other.example.com/img.png">` and allowlist does not match; FAIL with `BROKEN_SRC`.
- [x] `kit/fixtures/data-uri-blocked-fail/` — `<img src="data:image/png;base64,...">`, allowlist lacks data entry; FAIL.
- [x] `kit/fixtures/data-uri-allowed-via-handoff/` — same `<img>` with `{type: "prefix", value: "data:image/"}` on the allowlist; PASS with `KNOWN_EXTERNAL`.
- [x] `kit/fixtures/partial-evidence-markup-fallback/` — no `.render-coverage-report.json`, no post-wiring `images[]`, `_component-map.json` lacks `requiresImage`; rendered HTML carries `data-slot="image"` on an element with no `<img>` child or empty `src`; FAIL.
- [x] `kit/fixtures/multi-page-aggregation/` — three pages, two pass and one fails; FAIL aggregated with per-page citations.
- [x] `kit/fixtures/render-coverage-report-consumed/` — `.render-coverage-report.json` summarizes 5 required slots filled across 3 pages; post-wiring data files carry matching `images[]`; rendered HTML honors all 5; PASS. `runTwice: true`.
- [x] `kit/fixtures/render-coverage-report-divergent/` — `.render-coverage-report.json` summary says all slots filled but rendered HTML has empty `<img src>` on one page; FAIL with citation naming the divergence.
- [x] `kit/fixtures/previous-handoff-evidence-consumed/` — previous producer handoff evidence feeds required-slot discovery when the current handoff supplies only `dist_path`; FAILs missing rendered image coverage.
- [x] `kit/fixtures/malformed-http-src-fail/` — malformed HTTP(S) `src` with a host allowlist entry does not throw; FAILs with a `BROKEN_SRC` citation.
- [x] `kit/fixtures/no-dist-fail/` — handoff has no `dist_path`, phase contract declares no build command; FAIL `IMAGE_COVERAGE_NO_DIST` citing the missing handoff field.

### D. Runtime + fixture-driver entrypoints (Phase 3)

- [x] `scripts/run-coverage.ts` (runtime entry).
- [x] `scripts/verify-fixtures.ts` (fixture driver consuming `coverage-core` directly).

### E. package.json (Phase 4)

- [x] `validators:verify-image-slot-coverage-fixtures` script.
- [x] Chain insertion into `framework:verify` immediately after `validators:verify-mockup-coverage-fixtures`.

### F. test-verify subroutine (Phase 5)

- [x] `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.
- [x] `.claude/skills/test-verify/SKILL.md` `## Subroutines` row + `description` field.

### G. Blueprint wiring (Phase 6)

- [x] `local-business-website.md` subroutine array + `PCC-LBW-911` contract row + upkeep-owner extension.
- [x] `national-brand-website.md` subroutine array + `PCC-NBW-033` contract row + upkeep-owner extension.
- [x] `ecommerce-website.md` subroutine array + `PCC-ECOM-033` contract row + upkeep-owner extension.
- [x] `advertising-landing-page.md` subroutine array + `PCC-LAND-027` contract row + upkeep-owner extension.
- [x] `global/blueprints/_template.md` advertised subroutine list (+ contracts pattern if present).
- [x] `satellite-network.md` confirmed no-edit; exclusion rationale lives in `INDEX.md`.

### H. Documentation alignment (Phase 7)

- [x] `.claude/docs/reference-index.md` — new `## Shared` row + four touched rows.
- [x] `.claude/docs/phase-lifecycle.md` — one bullet under "after rendered page assembly".

### I. Final verification (Phase 8)

- [x] `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify`, `bun run validators:verify-image-slot-coverage-fixtures`, `bun run framework:verify` all pass.
- [x] Three manual smoke checks (out-of-corpus, render-coverage regression, seed reproduction). Out-of-corpus and seed reproduction were verified; render-coverage regression was checked by confirming no existing render-coverage fixture runner is present, `verify/render-coverage.md` has no content diff, and `framework:verify` passes.
- [x] `tamdoma-check-issue` reviewer-agent pass.

## Rollout Notes

The new subroutine is additive: it slots into the existing `development-render-verify` phase alongside `verify/render-coverage`, without altering phase order, handoff schemas, or existing subroutine behavior. No data migration. No breaking changes to producer skills. Operator-visible change at the checkpoint: a new BLOCKER citation surface when image-bearing slots resolve `EMPTY` or `BROKEN_SRC` — the override path is the existing checkpoint approval block, not a skill-level downgrade flag.

If the four-source slot-discovery chain finds zero slots on a consumer project (no `.render-coverage-report.json`, no `requiresImage: true` markers in `_component-map.json`, no satellite manifest, no `data-slot="image"` markup), the verifier PASSes with zero detections — the correct v1 behavior. The `## Doc/Code Tensions` entry below documents this as a known limitation with a named upstream remediation surface.

## Done Means

- All 24 deliverables under `## Deliverables` committed.
- All 11 acceptance criteria from the synthesized `planning/plan.md` (`## Acceptance Criteria` 1-11) confirmed by check-issue.
- `bun run framework:verify` green.
- Reference-index pre-merge audit (run by `tamdoma-merge-issue`) confirms no drift across the five touched rows.
- `verify/render-coverage` continues to pass on existing fixtures (no regression).
- Seed-report failure mode is reproducible-and-caught: a fixture matching the seed's shape (component declares image slot, `image` prop null in data file or component lacks `requiresImage: true` and rendered HTML shows `data-slot="image"` on a dark-rectangle fallback) FAILs with a citation naming page + component + slot.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` (route-derivation convention this implementation honors)
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` (the `runTwice: true` idempotency precedent this implementation adopts)
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/skills/test-audit-pbn-network/SKILL.md`
- `.claude/skills/test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` plus `scripts/run-coverage.ts`, `scripts/verify-fixtures.ts`, `scripts/lib/`, `kit/fixtures/` (the directory-layout precedent this implementation mirrors)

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

- `package.json` — fixture-runner script and `framework:verify` chain entry.
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md` (excluded from new wiring; recorded for exclusion-rationale traceability)
- `.claude/hooks/schemas/handoffs/` (Phase-1 grep target to confirm `dist_path` field shape on the page-render handoff schema)

## Doc/Code Tensions

- **`.render-coverage-report.json` shape ambiguity.** The artifact is described inconsistently across surfaces. `phases/image-prop-wiring.md` Step 6 writes it as a counts summary (`perPage`, `totalRequiredSlots`, `filledRequiredSlots`, error counts) — a freshness and summary witness, not a per-slot identity table. The implementation treats the artifact as the witness it actually is, paired with the canonical post-wiring `images[]` data files for per-slot identity. Extending the report shape to include per-slot detail is out of scope for this issue but would simplify Source 1.
- **`media-asset-integration.md` partial guard.** That phase declares `HALT: PROVISIONING_FAILED` when `media_path` was set but `public/images/` is empty. The guard fires at build time and only catches the directory-empty case. The framework doc surface implies media provisioning is the asset-correctness boundary; live, the per-component-slot correctness gap is unguarded. The new sibling verifier closes that per-component gap at the post-render phase.
- **`design-bootstrap-image-slots` open chain for non-satellite blueprints.** The skill produces `image-manifest.json` with per-slot entries plus a helper-prompt-driven operator workflow. The skill's own validation contract verifies manifest+helper-prompt parity but does not verify that the eventually-rendered HTML actually consumes the manifest. The doc-implied chain (manifest → helper prompt → rendered slot) had no verifier closure step for non-satellite-network blueprints; the new sibling closes that gap for non-satellite blueprints. The existing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md` continues to close it for satellite-network.
- **`phase-lifecycle.md` placement under-specification.** The doc lists "after rendered page assembly" as a common placement and `verify/render-coverage` as the existing tenant, but does not explicitly state that image-slot resolution is part of the placement's responsibility. The omission is the procedural surface that lets every existing blueprint pass its `development-render-verify` phase while shipping empty image slots. Phase 7 of this implementation closes the doc-level omission.
- **`requiresImage` operator-dependent at the component-library authoring surface.** `requiresImage` is declared on component-library entries via `.claude/skills/design-create-components/kit/contracts.md` and consumed by `phases/image-prop-wiring` Step 2; absent `requiresImage` is treated as false, so a visually image-bearing component can evade the build-time `IMAGE_PROP_SOURCE_MISSING` HALT unless another explicit marker catches it. The seed-report failure mode is consistent with this exact shape. The post-render `data-slot="image"` markup fallback closes the gap from the verifier side without expanding this issue into a `design-create-components` validator. A future improvement — a `design-create-components` validator flagging image-bearing components missing `requiresImage` — is recorded for traceability but is out of scope for this issue.
- **Markup-fallback silent-PASS surface.** The v1 `data-slot="image"` markup fallback fires only when upstream evidence is fully absent. If a consumer project's component templates do not emit `data-slot="image"` AND `_component-map.json` lacks `requiresImage: true`, the verifier finds zero slots and PASSes silently. This is the correct v1 behavior (nothing declared = nothing to verify) but it leaves a real coverage gap. The named upstream remediation surface is the `requiresImage` discipline tension above. `INDEX.md` documents this explicitly so a future operator reading the brief understands the limitation.
- **`dist_path` handoff field presence.** The Cross-reference Step 1 prefers a fresh `dist_path` declared on the handoff by a sibling build-producing phase. Phase-1 inspection found that `.claude/hooks/schemas/handoffs/` is not present in the live checkout and the centralized live handoff schema surfaces under `.claude/hooks/` and `.claude/workflow/orchestrator/` do not declare a framework-owned `dist_path` field. `INDEX.md` records this observed shape and the verifier's pure-consumer/build-fallback behavior.

## Inputs Reviewed

- Active issue plan: `issues/I-ready-render-image-coverage/implementation/plan.md`.
- Framework docs: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`, `.claude/docs/naming-convention.md`, `.claude/docs/llm-context.md`, `.claude/docs/phase-lifecycle.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_principles/principles-test.md`.
- Added library surfaces: `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`, the four algorithm docs, `scripts/run-coverage.ts`, `scripts/verify-fixtures.ts`, `scripts/lib/*.ts`, and all 15 fixture directories.
- Test-verify and routing surfaces: `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/image-coverage.md`, `package.json`, the four non-satellite website-producing blueprints, `.claude/workspaces/global/blueprints/_template.md`, `.claude/docs/reference-index.md`, and `.claude/docs/phase-lifecycle.md`.
- Exclusion and regression checks: `git --no-pager diff -- .claude/workspaces/seo/blueprints/satellite-network.md .claude/skills/test-verify/subroutines/verify/render-coverage.md .claude/hooks/tests/context-loading-coverage.md` produced no content diff; current worktree still shows `.claude/hooks/tests/context-loading-coverage.md` modified with no content diff.
- QA commands run in this pass: `bun run validators:verify-image-slot-coverage-fixtures`, `bun run contracts:verify`, `rg -n "<noscript|<img\\s*/>|<img[^>]+/>" .claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures`, `rg -n "statSync\\(|isFile\\(|existsSync\\(resolvedPath\\)" .claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts .claude/skills/_shared/libraries/image-slot-coverage/scripts/lib`, and `bun -e "import { resolveSrc } from './.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts'; console.log(JSON.stringify(resolveSrc('/skills', '.claude/index.html', '.claude', [])));"`.
- QA follow-up commands run after fixes: `bun run validators:verify-image-slot-coverage-fixtures`, targeted `bunx tsc --noEmit` over the image-slot runtime and fixture entrypoints, `bun run framework:verify`, `rg --files .claude/skills/test-verify | rg "fixture|render-coverage"`, and `git --no-pager diff -- .claude/skills/test-verify/subroutines/verify/render-coverage.md .claude/workspaces/seo/blueprints/satellite-network.md`.
- Implementer evidence reviewed: fixture validator pass, standalone validator pass, `skills:scan --json` pass, `hooks:typecheck` pass, `contracts:verify` pass with existing backlink-portfolio warnings, `framework:verify` pass, manual pass/fail smoke exit-code evidence, seed-shaped failure citation evidence, and targeted TypeScript entrypoint check.

## Addendum Log

- 2026-05-24: Implementation synthesis pass. Read `implementation/plan.md` (placeholder), `implementation/claude.md` (independent position + rebuttal addendum), `implementation/codex.md` (independent position + rebuttal addendum), and sibling `planning/plan.md` as inherited decision context. Both consultants converged on every structural decision: sibling `verify/image-coverage`, shared library at `_shared/libraries/image-slot-coverage/`, TypeScript implementation under `scripts/lib/`, `node-html-parser`, full HTML enumeration, BLOCKER severity, four non-satellite blueprint + global template wiring, satellite-network excluded, framework-verify chaining. Convergence in Codex's own rebuttal absorbed Claude's three implementation gaps (runtime entrypoint `run-coverage.ts`, library layout `kit/fixtures/` + `scripts/lib/` decomposition, paired Phase Contracts rows alongside `subroutines:` edits), Claude's `validators:verify-image-slot-coverage-fixtures` package.json naming over the planning brief's `test:image-slot-coverage` placeholder, the `extract-meta-slice.js` route-derivation convention, the `javascript:` URL strict-reject, the eight-module `scripts/lib/` split including `handoff.ts` / `html-files.ts` / `report-emitter.ts` as separate modules, the `runTwice: true` idempotency precedent, and the host-or-full-prefix allowlist matching. Codex's rebuttal corrected Claude's guessed contract-row ID prefixes (`PCC-EW`, `PCC-ALP`) to the live values; live-grep confirmed next-free IDs `PCC-LBW-911`, `PCC-NBW-033`, `PCC-ECOM-033`, `PCC-LAND-027`. One real fork remained: HALT vs FAIL for `IMAGE_COVERAGE_NO_DIST`. Resolved to FAIL (Codex), matching planning Decision 7 verbatim. Documentation forks (algorithm-spec doc file count) resolved to four spec docs alongside `INDEX.md` per the planning brief Deliverables 2-5. `## Phase Contracts` paired-edit requirement, `runTwice` idempotency, `requiresImage` upstream tension, and markup-fallback silent-PASS limitation all promoted into this synthesized brief. Issue root advances `I-draft-render-image-coverage` → `I-synth-render-image-coverage` in both the main checkout and the active worktree pending operator approval. Once approved, root advances to `I-ready-render-image-coverage` and `implement-issue` runs against this brief.
- Placeholder file created at issue creation time. Replaced by the synthesized implementation brief above.
- 2026-05-24: QA reviewer pass by Codex using the GPT-5 Codex session. Reviewed the implementation plan, framework grounding docs, image-slot shared library, new test-verify subroutine, package wiring, blueprint contract rows, docs alignment, fixture corpus, and supplied verification evidence. Reran `bun run validators:verify-image-slot-coverage-fixtures` and `bun run contracts:verify`; both passed, with only the existing backlink-portfolio contract warnings on the latter. Recorded three required follow-ups in `## Review Addendum`: require local image `src` resolution to target files rather than directories, add self-closing and `noscript` parser edge fixtures, and reconcile `scripts/verify-fixtures.ts` temp materialization with the planned `os.tmpdir()` contract. Checklists were updated to leave unverified or nonconforming items unchecked. No issue-root rename was performed per operator instruction for this QA pass.
- 2026-05-24: QA follow-up repair pass. Updated `src-resolution.ts` to require resolved local `src` targets to be files, expanded `broken-src-fail` with a `/images` directory target that expects `BROKEN_SRC`, expanded `all-resolved-pass` with self-closing `<img/>` and `<noscript><img ...></noscript>` coverage, and moved `verify-fixtures.ts` materialization to `os.tmpdir()`. Reran `bun run validators:verify-image-slot-coverage-fixtures`, targeted TypeScript checking for the image-slot runtime and fixture entrypoints, and `bun run framework:verify`; all passed. The full framework run still emits only the existing backlink-portfolio contract warnings before `contracts: ok`. Review Addendum fix checklist is complete.
- 2026-05-24: Independent contract review pass by Claude on Codex's implementation. Inspected the shared library (INDEX.md, four algorithm-spec docs, nine `scripts/lib/*.ts` modules, `run-coverage.ts`, `verify-fixtures.ts`), 13-fixture corpus (all PASS, `runTwice: true` honored on `all-resolved-pass/` and `render-coverage-report-consumed/`), test-verify subroutine markdown plus SKILL.md `## Subroutines` and `description` updates, four blueprint paired edits (`PCC-LBW-911`, `PCC-NBW-033`, `PCC-ECOM-033`, `PCC-LAND-027` contract rows + `subroutines:` array entries), global template additions, `package.json` `validators:verify-image-slot-coverage-fixtures` script + `framework:verify` chain insertion, `.claude/docs/reference-index.md` new `## Shared` row + four touched rows, and `.claude/docs/phase-lifecycle.md` placement bullet. Confirmed satellite-network blueprint and `verify/render-coverage.md` were not touched (per plan). Ran `bun run validators:verify-image-slot-coverage-fixtures` (all 13 fixtures PASS), `bun run contracts:verify` (`contracts: ok`, only pre-existing backlink-portfolio warnings unrelated to this branch), `bun run skills:scan` (`compliant=59 failures=0 shape_findings=0 regressions=0 orphans=0`), `bun run hooks:typecheck` (clean), and `bun run framework:verify` (full chain green, ending on satellite-network-blueprint PASS). One low-severity documentation polish finding identified: the new `.claude/docs/phase-lifecycle.md` bullet on line 32 superseded but did not replace the naked predecessor on line 31, creating duplicate-looking placement entries. Recorded the finding under `## Review Addendum` `### Fix Checklist`. Issue root advances `C-ready -> C-fix` in both the main checkout and the active worktree.
- 2026-05-24: Contract review pass by Codex using the GPT-5 Codex session. Read the Tamdoma grounding docs, implementation plan, planning plan, changed library code, subroutine markdown, blueprint wiring, package wiring, reference-index rows, and phase-lifecycle doc. Reran `bun run validators:verify-image-slot-coverage-fixtures` (all 13 current fixtures PASS), then reproduced a blocking missing fixture shape: when `phase_handoff_path` supplies only `dist_path` and `previous_phase_handoff_path` supplies `_component-map.json` plus `src/data` with `requiresImage: true`, `runCoverage` returns `PASS` with `slots: [0]` instead of an `EMPTY` failure. Refreshed `## Review Addendum` with the required upstream-handoff fix and retained the prior phase-lifecycle duplicate-bullet finding. Issue state remains `C-fix-render-image-coverage`.
- 2026-05-24: QA repair review by Codex using the GPT-5 Codex session. Inspected the repair-scope handoff reader, fixture materialization, previous-handoff fixture, expected report assertions, and phase-lifecycle edit; reran the image-slot fixture validator, targeted TypeScript check, and full `framework:verify`. The previous-handoff fixture now fails the required empty slot through upstream evidence, the lifecycle placement duplicate is removed, and only the pre-existing backlink-portfolio contract warnings remain before `contracts: ok`.
- 2026-05-24: Implementation finalization by Codex. Review Addendum checklist is complete after the repair pass and QA review, so the issue root advances `C-fix-render-image-coverage` -> `C-ready-render-image-coverage` in both the active worktree and the main checkout for a fresh `tamdoma-check-issue` pass.
- 2026-05-24: Focused final-ordering QA by Codex using the GPT-5 Codex session. Reviewed the final `handoff.ts` precedence cleanup: current `projectPath` component-map fallback now stays ahead of previous-handoff candidates, and the resolved current-project `.render-coverage-report.json` stays ahead of `previousProducerHandoff.inputs.render_coverage_report_path`; no repair-scope findings. Validator and targeted TypeScript reruns were already green after this delta.
- 2026-05-24: Contract review pass by Codex using the GPT-5 Codex session. Verified the issue root was synchronized as `C-ready-render-image-coverage`, read the Tamdoma grounding docs and active implementation plan, inspected the image-slot coverage library, docs, package wiring, and blueprint wiring, and reproduced one remaining failing edge with `bun -e "import { resolveSrc } from './.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts'; console.log(JSON.stringify(resolveSrc('http://', '.claude/index.html', '.claude', [{ type: 'host', value: 'cdn.example.com' }])));"`. The call throws `ERR_INVALID_URL` at `new URL(src)` inside host allowlist matching instead of producing the planned `BROKEN_SRC` citation. Issue root advances `C-ready-render-image-coverage` -> `C-fix-render-image-coverage` in both the active worktree and main checkout.
- 2026-05-24: Independent re-check pass by Claude (Opus 4.7 1M-context). Reproduced the malformed-URL edge case via `bun -e "...resolveSrc('http://', '.claude/index.html', '.claude', [{ type: 'host', value: 'cdn.example.com' }])..."` wrapped in try/catch: observed `TypeError: "http://" cannot be parsed as a URL.` thrown from `new URL(src)` inside `matchesAllowlist` at `src-resolution.ts:58`. The throw escapes `resolveSrc`, then `coverage-core.runCoverage`, leaving the verifier crash-failing instead of emitting a `FAIL: BROKEN_SRC: ...` citation. Smallest safe fix: gate `new URL(src)` with a parse-safe check (try/catch returning `false`, or `URL.canParse(src)` then `new URL(src)`) so the unparseable HTTP(S) src falls through to the subsequent `/^https?:\/\//i.test(trimmed)` branch and is classified as `BROKEN_SRC`. Pair with a `kit/fixtures/malformed-http-src-fail/` (or extend `unlisted-external-fail/`) that asserts `FAIL` with a `BROKEN_SRC` citation for the malformed-HTTP-with-host-allowlist case. Concur with Codex's finding; no additional findings surfaced this pass. Issue state remains `C-fix-render-image-coverage`.
- 2026-05-24: Focused malformed-HTTP repair QA by Codex using the GPT-5 Codex session. Reviewed `src-resolution.ts`, the new `malformed-http-src-fail` fixture, and the expected report. Direct repro now returns `{"classification":"BROKEN_SRC","remediation_hint":"Add a typed known-external allowlist entry or provision the image locally."}` instead of throwing. Reran `bun run validators:verify-image-slot-coverage-fixtures` and confirmed `malformed-http-src-fail`, `known-external-host-honored`, `known-external-prefix-honored`, and `unlisted-external-fail` all pass. Reran `bun run framework:verify`; it exits 0 with the existing backlink-portfolio contract warnings followed by `contracts: ok`. No repair-scope findings remain.
- 2026-05-24: Implementation finalization by Codex. The focused malformed-HTTP repair checklist is complete after the QA reviewer pass, so the issue root advances `C-fix-render-image-coverage` -> `C-ready-render-image-coverage` in both the active worktree and the main checkout for a fresh `tamdoma-check-issue` pass.
- 2026-05-24: Final contract review by Codex using the GPT-5 Codex session. Checked the active plan, Tamdoma framework anchors, image-slot coverage library, malformed HTTP(S) fixture, package wiring, blueprint wiring, reference-index row coverage, and satellite-network/render-coverage exclusions. Direct repro returns `BROKEN_SRC`; `bun run validators:verify-image-slot-coverage-fixtures`, targeted TypeScript checking for the image-slot runtime and fixture entrypoints, and `bun run framework:verify` all pass. No remaining findings; issue advances `C-ready-render-image-coverage` -> `D-merge-render-image-coverage`.
- 2026-05-24: Independent re-check pass by Claude (Opus 4.7 1M-context). Inline malformed-URL repro at `src-resolution.ts:58` (the `URL.canParse(src)` gate in `matchesAllowlist`) confirmed to return `{classification: "BROKEN_SRC", remediation_hint: "Add a typed known-external allowlist entry or provision the image locally."}` instead of throwing; `kit/fixtures/malformed-http-src-fail/expected.json` asserts the planned `FAIL: BROKEN_SRC: /: comp-logo-image: logo: http://` citation. All 15 fixtures PASS via `bun run validators:verify-image-slot-coverage-fixtures`. `bun run skills:scan --json` reports `shape_findings=[]`, `regressions=[]`, `tracker_orphans=[]`, `scanner_errors=[]`. `bun run hooks:typecheck` compiles cleanly. `bun run contracts:verify` ends `contracts: ok` with only the unrelated pre-existing backlink-portfolio `outputs_written` warnings. `bun run framework:verify` completes end-to-end through the satellite-network-blueprint walk (PASS handoff-phase-lock, eighteen-phase-walk, idempotency, force-reset-envelope, canonical-hash-semantics, etc.). Spot-checked: `verify/image-coverage.md` subroutine in 4-line-stanza shape; `test-verify/SKILL.md` `description` (line 6) and `## Subroutines` row (line 99) carry the new entry; `package.json` line 32 declares `validators:verify-image-slot-coverage-fixtures` and line 34 chains it into `framework:verify`; `local-business-website.md` line 140 carries `verify/image-coverage` in the `subroutines:` array and line 1126 carries the `PCC-LBW-911` Phase Contracts blocking row; `PCC-NBW-033`, `PCC-ECOM-033`, `PCC-LAND-027` present in the other three blueprints; `.claude/docs/reference-index.md` carries the `_shared/libraries/image-slot-coverage/INDEX.md` row plus the four touched rows (test-verify, image-prop-wiring, media-asset-integration, design-bootstrap-image-slots, plus the new image-coverage subroutine row); `.claude/docs/phase-lifecycle.md` line 31 carries the image-coverage placement bullet; `git --no-pager diff -- .claude/workspaces/seo/blueprints/satellite-network.md .claude/skills/test-verify/subroutines/verify/render-coverage.md` is empty (no diff). `context-loading-coverage.md` diff is line-ending noise only (LF→CRLF warning, no content diff). No additional findings. Concur with Codex's final pass; issue remains `D-merge-render-image-coverage` in both checkouts (state advance was already applied before this turn).
