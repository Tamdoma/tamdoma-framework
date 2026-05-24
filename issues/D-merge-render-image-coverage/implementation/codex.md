# Position

Codex recommends implementing the planning synthesis as a sibling `test-verify` subroutine named `verify/image-coverage`, backed by a shared deterministic library at `.claude/skills/_shared/libraries/image-slot-coverage/`. This keeps the fix in the framework's explicit verification phase model: deeper fidelity checks belong in adjacent `test-verify` phases after the risky producer phase, not in ordinary phase metadata or hook-only deliverable verification (`.claude/docs/phase-lifecycle.md`; `.claude/docs/validation.md`).

The current implementation brief is still a placeholder, so synthesis should first rewrite `implementation/plan.md` into an execution-grade contract before implementation begins. The implementation direction is nevertheless clear from the synthesized planning brief and live code: `verify/render-coverage` is a narrow body/meta string-presence check, `verify/css-output-coverage` already models build-output resolution, and existing blueprints already invoke `test-verify` with ordered `subroutines:` arrays in `development-render-verify` phases. Blueprint phase `subroutines:` are hard-pinned ordered targets that the skill must execute exactly, so adding a sibling target to those arrays is the right runtime integration point (`.claude/workflow/skill-shape-contract.md`).

The implementation should treat `phases/image-prop-wiring` as the upstream producer of canonical image data and `verify/image-coverage` as the post-render consumer verifier. The framework vocabulary split matters: the build skill wires section data before page assembly, while the test skill validates rendered output after assembly; merging those concerns would blur phase ownership (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).

# Recommended Direction

Build the new shared library as executable TypeScript, not markdown-only guidance. The planning deliverables name markdown files for algorithm documentation, but the existing shared verifier precedent under `mockup-paragraph-coverage` uses `INDEX.md`, `scripts/run-coverage.ts`, `scripts/verify-fixtures.ts`, and small typed modules under `scripts/lib/`. Follow that pattern for `image-slot-coverage`: keep the algorithm documented in `INDEX.md`, then implement typed modules for slot discovery, rendered-image extraction, source resolution, severity classification, report emission, and fixture verification.

Recommended implementation sequence:

1. Create `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` with the source precedence, known-external allowlist, strict data URI handling, satellite exclusion rationale, and fail-code contract.
2. Add `scripts/run-coverage.ts`, `scripts/verify-fixtures.ts`, and typed `scripts/lib/*.ts` modules. Use the existing `node-html-parser` dependency because `test-verify/scripts/extract-meta-slice.js` and `mockup-paragraph-coverage` already use it for HTML parsing.
3. Model the runner around the test-verify handoff path. It should read `inputs.phase_handoff_path`, `inputs.previous_phase_handoff_path`, optional `inputs.known_external_allowlist`, and the verifier `outputs.log_path`, then emit a JSON or text report plus an exit code shape compatible with the shared-verifier scripts already chained through `package.json`.
4. Implement source discovery in the synthesized precedence order: post-wiring `images[]` plus `.render-coverage-report.json` freshness witness, `_component-map.json` `requiresImage: true`, satellite `image-manifest-v1` only when the handoff names `image_slots_path`, and rendered HTML `data-slot="image"` as the narrow fallback.
5. Enumerate every `.html` file under `dist_path`; do not sample. Convert each file path to a stable route using the existing `extract-meta-slice.js` route convention.
6. Resolve image sources with explicit precedence: typed known-external allowlist, absolute public-root path under the build output, relative path from the page directory, then `BROKEN_SRC`. Do not implicitly pass arbitrary HTTP(S), protocol-relative, `data:`, `javascript:`, or traversal forms.
7. Return `FAIL` for `EMPTY`, `BROKEN_SRC`, and `IMAGE_COVERAGE_NO_DIST`. Include citations with page route, component or section identifier when available, slot identifier when available, source value, and the upstream surface to inspect.
8. Add `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the same concise stanza style as the existing verifier subroutines. `SKILL.md` should add the subroutine row and update the frontmatter description so the advertised capability matches the catalog.
9. Wire `verify/image-coverage` into `development-render-verify` for `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page`, plus the global blueprint template. Leave `satellite-network` unchanged and cite the existing `test-audit-pbn-network` image-slot audit lane in the new library docs.
10. Update Phase Contracts rows for every blueprint whose verification promise changes. The current website blueprints already have render-time `test-verify` contract rows; adding a new BLOCKER verification target without matching contract rows would leave `framework:verify` coverage documentation stale (`.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).
11. Add `test:image-slot-coverage` to `package.json` and chain it into `framework:verify` alongside existing shared-library fixture tests and `test:image-prop-wiring`.
12. Update `.claude/docs/phase-lifecycle.md` and `.claude/docs/reference-index.md` in the same implementation pass, because Tamdoma's reference index is the lookup map for touched framework surfaces and merge-time documentation maintenance (`.claude/docs/reference-index.md`).

# Risks

1. **Plan-shape risk:** `implementation/plan.md` is still a scaffold even though the issue root is already `I-draft`. The implementation synthesis must promote the planning details into a concrete execution checklist before `implement-issue` runs, or the implementer may treat the placeholder plan as permission to improvise.

2. **False PASS risk:** If the library treats any external URL, protocol-relative URL, or data URI as acceptable by default, the seed class of defect can survive with a prettier `src`. The allowlist must be typed and explicit.

3. **False FAIL risk:** The source-precedence chain combines upstream data files, component metadata, optional satellite manifests, and rendered fallback markers. The fixtures must prove each source can pass alone where intended and fail when rendered HTML diverges from upstream evidence.

4. **Blueprint drift risk:** Adding a subroutine to frontmatter only is not enough. The `## Phase Contracts` tables are part of the framework's verification contract; stale rows would make the new verifier less discoverable during future audits (`.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).

5. **Ownership risk:** Do not expand `phases/image-prop-wiring`, `media-asset-integration`, or `design-bootstrap-image-slots` to solve post-render verification. The current issue is a verifier closure step, and build-time producer behavior should stay unchanged.

6. **Implementation complexity risk:** A shared verifier library is justified because fixture-backed logic will be reused by `test-verify`, package scripts, and future audits. A separate top-level skill is not justified; subroutines are the framework's shape for narrower procedures under one skill (`.claude/workflow/skill-shape-contract.md`).

# Simpler Alternative

The smallest acceptable implementation is a markdown-only `verify/image-coverage.md` subroutine that instructs `test-verify` to perform the checks manually. I do not recommend it because this issue exists specifically because a visual defect escaped deterministic verification. The durable fix needs executable fixture coverage and a package script chained into `framework:verify`, matching the framework's deterministic verification posture (`.claude/docs/validation.md`; `.claude/skills/_principles/principles-test.md`).

If scope pressure forces a cut, keep the executable shared library and reduce the first fixture set only to the acceptance-critical cases: all-resolved pass, missing slot fail, broken src fail, unlisted external fail, allowlisted external pass, data URI blocked, data URI allowed, markup fallback fail, multi-page aggregation, and no-dist fail. Do not cut blueprint wiring, BLOCKER severity, or reference-index updates.

# Checklist

## A. Promote the implementation plan before execution

- [ ] Rewrite `implementation/plan.md` from placeholder text into a current execution brief.
- [ ] Carry forward the synthesized planning decisions without reopening resolved forks.
- [ ] Preserve the existing `## Framework Anchors`, `## Doc/Code Tensions`, `## Review Addendum`, and `## Addendum Log` surfaces.
- [ ] Add concrete target files and verification commands.
- [ ] Add Phase Contracts updates to the execution checklist for the four non-satellite website blueprints.

## B. Shared image-slot-coverage library

- [ ] Create `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`.
- [ ] Create `scripts/run-coverage.ts`.
- [ ] Create `scripts/verify-fixtures.ts`.
- [ ] Create `scripts/lib/types.ts` with strict unions for `CoverageStatus`, `SlotClassification`, `KnownExternalAllowlistEntry`, `ImageCoverageFinding`, `ImageCoverageReport`, and halt/error codes.
- [ ] Create `scripts/lib/handoff.ts` to parse the verifier handoff and producer handoffs once at the boundary.
- [ ] Create `scripts/lib/html-files.ts` for full `.html` enumeration and route derivation.
- [ ] Create `scripts/lib/rendered-images.ts` using `node-html-parser`.
- [ ] Create `scripts/lib/slot-discovery.ts` for post-wiring data, component-map, satellite manifest, and `data-slot="image"` fallback sources.
- [ ] Create `scripts/lib/src-resolution.ts` for public-root, page-relative, external, data URI, and unsafe-path classification.
- [ ] Create `scripts/lib/report-emitter.ts` for citation formatting and log/report writes.
- [ ] Ensure all file IO is deterministic and sorted for stable fixture output.

## C. Fixture corpus

- [ ] Add fixtures for all-resolved pass.
- [ ] Add missing-required-slot fail.
- [ ] Add broken-src fail.
- [ ] Add known-external host pass.
- [ ] Add known-external prefix pass.
- [ ] Add unlisted external fail.
- [ ] Add data URI blocked fail.
- [ ] Add data URI allowed pass.
- [ ] Add partial-evidence `data-slot="image"` fallback fail.
- [ ] Add multi-page aggregation fail.
- [ ] Add render-coverage-report consumed pass.
- [ ] Add render-coverage-report divergent fail.
- [ ] Add no-dist fail.

## D. test-verify integration

- [ ] Add `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.
- [ ] Update `.claude/skills/test-verify/SKILL.md` description.
- [ ] Add the `verify/image-coverage` row to the `## Subroutines` table.
- [ ] Keep `verify/render-coverage.md` unchanged.
- [ ] Confirm `handoff.subroutines` exact-order dispatch remains compatible with the added target (`.claude/workflow/skill-shape-contract.md`).

## E. Blueprint and contract wiring

- [ ] Add `verify/image-coverage` to `development-render-verify` in `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Add `verify/image-coverage` to `development-render-verify` in `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Add `verify/image-coverage` to `development-render-verify` in `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Add `verify/image-coverage` to `development-render-verify` in `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] Add `verify/image-coverage` to `.claude/workspaces/global/blueprints/_template.md`.
- [ ] Add or update each affected blueprint's `## Phase Contracts` row for image coverage.
- [ ] Confirm `.claude/workspaces/seo/blueprints/satellite-network.md` remains unchanged.

## F. Documentation and reference index

- [ ] Update `.claude/docs/phase-lifecycle.md` under the rendered page assembly placement.
- [ ] Add a shared-library row for `.claude/skills/_shared/libraries/image-slot-coverage/` in `.claude/docs/reference-index.md`.
- [ ] Update the `.claude/skills/test-verify/` reference-index row.
- [ ] Update related-doc references for `dev-build-astro/subroutines/phases/image-prop-wiring.md`.
- [ ] Update related-doc references for `dev-build-astro/subroutines/phases/media-asset-integration.md`.
- [ ] Update related-doc references for `design-bootstrap-image-slots/SKILL.md`.

## G. Verification

- [ ] `bun run test:image-slot-coverage` passes.
- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Manually inspect one passing fixture log and one failing fixture log for the required citation shape.
- [ ] Confirm `git --no-pager diff` shows no edits outside the implementation contract.

## Rebuttal Addendum

Claude's independent position is directionally right on the live implementation shape: the synthesized planning brief says what the verifier must prove, but the execution plan must absorb the runtime entrypoint, precedent-aligned library layout, package-script wiring, and paired Phase Contracts rows before implementation starts. That is not scope expansion. It is the smallest concrete shape that lets a hard-pinned `test-verify` subroutine run deterministically inside the framework's explicit verification-phase model (`.claude/docs/validation.md`; `.claude/workflow/skill-shape-contract.md`).

I agree with Claude that `scripts/run-coverage.ts` should become an explicit deliverable. The live `mockup-paragraph-coverage` precedent has both `scripts/run-coverage.ts` for runtime execution and `scripts/verify-fixtures.ts` for fixture verification, and the new image-slot library has enough parsing, source-precedence, and asset-resolution logic that a markdown-only subroutine would be too weak for BLOCKER severity. The implementation plan should therefore name a runtime runner, typed `scripts/lib/*.ts` modules, and a fixture runner chained into `framework:verify`, while still keeping the new subroutine as the orchestrator-facing `verify/image-coverage` target (`.claude/docs/validation.md`; `.claude/workflow/skill-shape-contract.md`).

I also agree with the layout correction, with one constraint. Fixtures should live under `kit/fixtures/` and executable code under `scripts/` / `scripts/lib/`, matching the existing shared verifier library precedent. The four planning-named algorithm docs can stay because the planning synthesis explicitly lists them, but they should be short contract surfaces, not duplicated long-form copies of `INDEX.md` or the TypeScript modules. The implementation should keep one source of truth per rule: `INDEX.md` for overview, the four small docs for grep-discoverable step contracts, and TypeScript for executable behavior.

Claude is also right that blueprint wiring needs paired Phase Contracts rows, not only `subroutines:` array edits. The global template says every cross-phase promise must be declared in `## Phase Contracts`, and the live website blueprints already use `test-verify` rows for render-time coverage promises. The execution plan should add one `verify/image-coverage` contract row per affected blueprint and update the upkeep-owner annotation where present (`.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).

Two corrections should be made before synthesis adopts Claude's details wholesale. First, the failure-code prefixes must come from each live blueprint, not from guessed abbreviations. The next rows are `PCC-LBW-911` for local business, `PCC-NBW-033` for national brand, `PCC-ECOM-033` for ecommerce, and `PCC-LAND-027` for advertising landing pages, assuming no intervening edits. The implementation checklist should require a final grep before writing each row to avoid ID collision. Second, Claude's `PCC-ALP` and `PCC-EW` examples do not match the live files; the live prefixes are `PCC-LAND` and `PCC-ECOM`.

One substantive disagreement: I would not convert `IMAGE_COVERAGE_NO_DIST` into a HALT unless the synthesis deliberately changes the planning decision. The planning brief repeatedly defines it as a verifier FAIL, and `test-verify` logs are shaped around PASS or FAIL verdicts for explicit verification phases. Missing a resolvable build output is an infrastructure failure, but for this issue it is still the verifier's blocking result: it should produce a FAIL citation naming the missing `dist_path` / build-command evidence rather than escaping the verification report as a separate HALT path (`.claude/docs/validation.md`).

I would also narrow Claude's package-script naming recommendation slightly. The live package uses the `validators:` namespace for shared-library fixture runners, so `validators:verify-image-slot-coverage-fixtures` is a better fit than `test:image-slot-coverage` for the fixture corpus. But the implementation plan should not remove `test:image-prop-wiring` from `hooks:verify`; that script remains the build-time producer-side guard, while the new validators script covers the post-render verifier side.

Net: synthesis should merge Claude's concrete execution gaps into the implementation plan, correct the blueprint ID prefixes, keep `IMAGE_COVERAGE_NO_DIST` as FAIL unless the operator explicitly reopens that decision, and preserve the planning boundary that this issue verifies rendered image-slot consumption without changing producer behavior.

## Addendum Log

- 2026-05-24: Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live repo surfaces only. Did not read `implementation/claude.md`.
- 2026-05-24: Codex rebuttal addendum written after reading Claude's independent implementation position only. Rebuttal accepts the runtime-entrypoint, layout, package-script, and Phase Contracts corrections, but corrects live blueprint ID prefixes and keeps `IMAGE_COVERAGE_NO_DIST` aligned to the planning brief's FAIL contract.
