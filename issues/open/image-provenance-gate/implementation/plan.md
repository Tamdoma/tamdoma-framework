# Implementation Brief - Image Provenance Gate

Status: execution-ready. This execution brief is written from the approved planning decision plus both implementation consultant positions and rebuttal addendums. The operator has approved implementation execution.

## Inherited Intent Snapshot

**Requested change**
Teach the rendered image verification gate provenance: a production build that wires `placeholder.svg`, another known stand-in, or a local slot image that cannot trace to the approved design must fail instead of passing because the file merely exists.

**Execution outcome sought**
Extend `image-slot-coverage` with two machine-readable failing classifications, `STAND_IN_SRC` and `UNAPPROVED_SRC`, plus typed handoff inputs, fixtures, and docs so render verification can distinguish "present image" from "approved image."

**Why this implementation matters now**
A real production build shipped placeholder images and passed the current image-slot coverage verifier green. A later manual fill used stale exported images and also passed because the verifier checks existence and safety, not design provenance.

**Constraints and exclusions**
Keep the change to verification provenance and approved-design selection binding. Do not change image optimization, formats, dimensions, consumer-app assets, or the satellite-network image audit lane. Preserve the existing narrow meaning of "canonical data source"; this issue adds approved-design asset provenance without redefining navigation/data-source vocabulary.

**Complexity posture**
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**
Approved. Implementation is next after the issue advances to `I-ready`.

## Implementation Scope

In scope:

- `image-slot-coverage` runtime types, classifier, source resolver, handoff reader, report emitter, fixture harness, and fixtures.
- `image-slot-coverage` docs: `INDEX.md`, `resolve-src.md`, and `severity-rules.md`.
- `test-verify` image coverage contract docs, including the subroutine and top-level skill text when needed.
- `dev-build-astro` `media-asset-integration` Step 6 text for early WARN only.
- `handoff-schema.md`, page-assembly wording, and website/landing-page blueprint phase-contract rows needed to name `fidelity_sources` as the authority source for approved image provenance.
- One additive approved-design asset provenance vocabulary note in the most relevant existing doc surface chosen during implementation.

Out of scope:

- No `<picture>`, `<source>`, CSS `background-image`, `<svg><image>`, EXIF, perceptual, dimension, format, or optimization checks.
- No consumer-app remediation or asset repointing.
- No scratch-surface policing for `.exports/` or `.temp/`.
- No silent-zero-slots repair.
- No satellite-network audit changes.

## Deliverables

- Centralized fail-classification helper covering existing and new FAIL states.
- `STAND_IN_SRC` hard FAIL for present local stand-in sources, broad across expected slots, rendered markup fallback, and unmatched rendered images.
- `UNAPPROVED_SRC` hard FAIL for present local slot-bearing images that miss the approved-source set when authority is present.
- Typed optional `approved_image_sources` and `local_provenance_exceptions` handoff inputs parsed in `readCoverageContext`.
- Explicit `approved_authority: "present" | "absent"` in normal and no-dist image coverage reports.
- Fixture harness support for provenance inputs, authority assertions, and classification-count assertions.
- Fixtures proving placeholder fail, token stand-in fail, legitimate pass, markup-fallback placeholder fail, approved-source pass, wrong-but-present local fail, provenance-exception pass, authority-absent sentinel-only behavior, and fingerprinted/built-output normalization behavior.
- Updated verifier, test-verify, handoff, blueprint, and Step 6 docs.

## Inputs Reviewed

- `issues/open/image-provenance-gate/planning/plan.md`
- `issues/open/image-provenance-gate/implementation/codex.md`
- `issues/open/image-provenance-gate/implementation/claude.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`
- `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- Website and landing-page blueprint image coverage rows located through targeted search.
- `package.json` verification scripts.

## Judge Synthesis

Both implementation consultants agree on the main execution spine:

- The authoritative enforcement home is `image-slot-coverage`, not `media-asset-integration` Step 6.
- The fail predicate must be centralized before new classifications are added.
- Tier 1 belongs at source-resolution time because `resolveSrc` is the shared chokepoint for expected slots, markup fallback slots, and unmatched rendered images.
- Tier 2 needs a typed approved-source input on `CoverageContext`, derived from canonical `fidelity_sources`, not a new `client_selected` field and not filesystem rediscovery.
- `known_external_allowlist` must not be reused for local provenance exceptions.
- Authority absence must be visible in the report.

The remaining implementation forks resolve as follows.

### Fork 1: How broad should Tier 2 be?

Claude argued Tier 2 must not run on every `RESOLVED` local image because `classifyRenderedImage` also resolves unmatched decorative images. Codex accepted that false-positive risk, then refined the scope to all slot-bearing surfaces rather than expected slots only.

Decision: Tier 2 runs only on slot-bearing classifications: upstream expected slots in `classifyExpectedSlot` and rendered `data-slot="image"` fallback slots in `classifyMarkupSlot`. Tier 2 does not run on `classifyRenderedImage` unmatched raw images. This keeps approved-design trace attached to design-owned image slots while preserving the existing existence/safety check for every rendered `<img>`.

### Fork 2: When does the local provenance exception input arrive?

Claude wanted the exception input pulled forward so token sentinels such as `generic` do not create an unescapable false failure. Codex wanted Tier 1 to remain input-light.

Decision: split Tier 1 sequencing. `placeholder.svg` is the zero-input Tier 1 spine and must fail first. Before enabling `placeholder`/`stock`/`generic` token sentinels, add `local_provenance_exceptions` as a typed input. If the token matcher cannot be made precise with boundary anchoring plus exceptions, keep Tier 1 at `placeholder.svg` only and record token sentinels as not safely enabled. Do not allow an unescapable hard FAIL for legitimate token-named local assets.

### Fork 3: Where should the central fail set live?

Codex placed the central primitive in `classifier.ts`; Claude preferred exporting it from `types.ts` beside `SlotClassification`.

Decision: define `FAIL_CLASSIFICATIONS` and `isFailClassification` beside `SlotClassification` in `types.ts`, then consume the helper in `classifier.ts` for both the `findings` filter and the citation prefix. The classification vocabulary and the failure predicate stay in one typed module, while classifier behavior remains DRY.

### Fork 4: What does "normalized approved-source membership" mean?

Both consultants flagged normalization. Claude added the crucial point that a shared path normalizer does not by itself solve Astro fingerprinting if one side is source-form HTML and the other is built-output HTML.

Decision: Tier 2 cannot be accepted until the approved-source input and rendered source comparison use the same declared comparison form. Prefer a handoff input that is already normalized to rendered or built-output source form. If implementation instead compares source-form mockup HTML to built output, it must define and test the fingerprint handling explicitly. Add a fingerprinted/built-output fixture before `UNAPPROVED_SRC` can count as live.

## Decision

Rewrite the verifier in three ordered layers:

1. **Failure plumbing layer.** Centralize FAIL classification semantics with no behavior change, then extend the typed classification vocabulary.
2. **Tier 1 stand-in layer.** Add broad `STAND_IN_SRC` detection in `resolveSrc` after local file existence and before `RESOLVED`. `placeholder.svg` ships as the zero-input spine. Boundary-anchored `placeholder`/`stock`/`generic` token matching ships only after local exceptions exist.
3. **Tier 2 approved-source layer.** Add `UNAPPROVED_SRC` as a slot-bearing overlay in `classifyExpectedSlot` and `classifyMarkupSlot`, gated by present approved authority, local source resolution, normalized membership, and local provenance exceptions.

No operator fork remains. The issue is approved to advance from `I-synth` to `I-ready`.

## Ordered Execution Structure

### Workstream 0 - No-behavior-change failure plumbing

- [x] In `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`, add:
  - [x] `export const FAIL_CLASSIFICATIONS = [...] as const`
  - [x] `export function isFailClassification(classification: SlotClassification): boolean`
  - [x] Initial fail values: `EMPTY` and `BROKEN_SRC`.
- [x] In `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`, replace both hardcoded checks:
  - [x] `classifications.filter(...)` currently checking `EMPTY || BROKEN_SRC`.
  - [x] `finding()` citation prefix currently checking `EMPTY || BROKEN_SRC`.
- [ ] Verify this refactor alone is behavior-preserving:
  - [ ] `bun run validators:verify-image-slot-coverage-fixtures`
  - [ ] Inspect fixture output for unchanged classification counts and verdicts.

### Workstream 1 - Tier 1 `STAND_IN_SRC`

- [x] In `types.ts`, extend `SlotClassification` with `STAND_IN_SRC`.
- [x] Add `STAND_IN_SRC` to `FAIL_CLASSIFICATIONS`.
- [x] In `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`, expose or add narrow local-source helpers:
  - [x] Query/hash stripping equivalent to current `stripQueryAndHash`.
  - [x] Local path resolution under `dist_path` using the existing traversal containment semantics.
  - [x] A normalized representation that sentinel matching, approved-source matching, and exception matching can share.
- [x] Add `isStandInSrc(...)` as a small pure predicate:
  - [x] `placeholder.svg` basename always matches.
  - [x] `placeholder`, `stock`, and `generic` match only as boundary-anchored filename or path-segment tokens.
  - [x] Raw substring matches are not allowed.
- [x] Insert the sentinel branch in the final local block of `resolveSrc`:
  - [x] Unsafe/external/missing behavior stays unchanged.
  - [x] Existing file plus sentinel returns `STAND_IN_SRC`.
  - [x] Existing file plus non-sentinel still returns `RESOLVED`.
- [x] Add a remediation hint specific to stand-ins: remove the stand-in and wire the approved asset.
- [x] Add local exception input before enabling token sentinels:
  - [x] In `types.ts`, define a typed local provenance exception entry/list shape.
  - [x] In `handoff.ts`, parse `inputs.local_provenance_exceptions` with a dedicated parser modeled on `allowlistField`.
  - [x] Add the parsed list to `CoverageContext`.
  - [x] Do not reuse `known_external_allowlist`.
  - [x] Apply exceptions to token sentinel matching. `placeholder.svg` remains a hard stand-in unless implementation evidence proves an exception is necessary and safe.
- [ ] If token sentinels cannot be made precise with boundary anchoring plus exceptions, leave only `placeholder.svg` enabled and record token sentinels as deferred.
- [x] Update docs for Tier 1:
  - [x] `INDEX.md`
  - [x] `resolve-src.md`
  - [x] `severity-rules.md`
  - [x] `test-verify/subroutines/verify/image-coverage.md`
  - [x] `media-asset-integration.md` Step 6, WARN-only wording for manifest-owned paths.
- [x] Add Tier 1 fixtures:
  - [x] `placeholder-stand-in-fail`
  - [x] `markup-fallback-placeholder-fail`
  - [x] `stock-token-fail`
  - [x] `legitimate-token-asset-pass` or equivalent exception-backed token case
  - [x] `legitimate-asset-pass`

### Workstream 2 - Tier 2 approved-source trace

- [x] In `types.ts`, extend `SlotClassification` with `UNAPPROVED_SRC`.
- [x] Add `UNAPPROVED_SRC` to `FAIL_CLASSIFICATIONS`.
- [x] In `types.ts`, add:
  - [x] `approved_image_sources` on `CoverageContext`.
  - [x] `approved_authority: "present" | "absent"` on `ImageCoverageReport`.
  - [x] Any small typed entry/list shape needed for approved image sources.
- [x] In `handoff.ts`, add `inputs.approved_image_sources` parsing:
  - [x] Optional input defaults to an empty list.
  - [x] Non-array or malformed entries raise `ImageCoverageError("INVALID_HANDOFF", ...)`.
  - [x] The error names the offending input field.
  - [x] `CoverageContext` receives the typed list.
- [x] In `report-emitter.ts`, emit `approved_authority` in both:
  - [x] `buildReport`
  - [x] `buildNoDistReport`
- [x] Implement one shared comparison path:
  - [x] Rendered slot source, approved image sources, and local exceptions use the same normalized representation.
  - [x] The plan must state whether approved inputs are built-output-normalized at the handoff boundary or normalized inside the verifier.
  - [x] Astro fingerprint behavior must be explicit and tested before Tier 2 is considered done.
- [x] In `classifier.ts`, add the Tier 2 overlay only on slot-bearing paths:
  - [x] `classifyExpectedSlot`: after `resolveSrc` returns `RESOLVED`, when approved authority is present and the normalized local source is neither approved nor locally excepted, return or rewrite the finding as `UNAPPROVED_SRC`.
  - [x] `classifyMarkupSlot`: apply the same overlay for rendered `data-slot="image"` fallback slots.
  - [x] `classifyRenderedImage`: do not apply approved-source tracing to unmatched raw images; keep existence/safety and Tier 1 stand-in behavior only.
- [x] Ensure absent authority cannot fire `UNAPPROVED_SRC`:
  - [x] `approved_authority: "absent"` is emitted.
  - [x] Tier 2 degrades to Tier 1 plus existing existence/safety behavior.
- [x] Add Tier 2 fixtures:
  - [x] `approved-source-trace-pass`
  - [x] `wrong-but-present-local-fail`
  - [x] `markup-fallback-unapproved-fail`
  - [x] `provenance-exception-pass`
  - [x] `authority-absent-degrades-to-sentinel`
  - [x] `fingerprinted-asset-trace-pass` or an equivalent built-output-normalization fixture.
- [x] Extend `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts`:
  - [x] Add fixture spec fields for `approved_image_sources` and `local_provenance_exceptions`.
  - [x] Write those fields into the generated test-verify handoff.
  - [x] Extend expected assertions for `approved_authority`.
  - [x] Keep existing fixture behavior unchanged when new fields are absent.

### Workstream 3 - Handoff and workflow contract docs

- [x] Update `.claude/workflow/orchestrator/handoff-schema.md` to state that canonical page-assembly `fidelity_sources` are the authority from which approved image sources are derived for render image provenance.
- [x] Update `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` only where needed to preserve the current authority convention and name the provenance handoff output/input clearly.
- [x] Update `.claude/skills/test-verify/subroutines/verify/image-coverage.md` so the advertised contract says image coverage verifies:
  - [x] Slot presence.
  - [x] Source resolution.
  - [x] Stand-in provenance.
  - [x] Approved-source provenance when authority is present.
- [x] Update `.claude/skills/test-verify/SKILL.md` if its top-level text still describes image coverage as resolution-only.
- [x] Update website and landing-page blueprint image coverage rows:
  - [x] `.claude/workspaces/website/blueprints/local-business-website.md`
  - [x] `.claude/workspaces/website/blueprints/national-brand-website.md`
  - [x] `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - [x] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- [x] Keep the satellite-network blueprint untouched.

### Workstream 4 - Additive vocabulary

- [x] Add one concise approved-design asset provenance concept in the most relevant existing documentation surface.
- [x] Do not redefine or broaden `.claude/docs/canonical-data-sources.md`.
- [x] Use the new term consistently in updated verifier and test-verify docs.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-04
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review found no blocking findings. The implementation satisfies the approved plan and remains ready for operator merge approval.

#### Fix Checklist
- [x] Contract compliance reviewed against implementation scope, deliverables, regression checklist, changed implementation surfaces, and changed docs.
- [x] Tier 1 stand-in detection verified across expected slots, markup fallback, and unmatched rendered images.
- [x] Tier 2 approved-source tracing verified as slot-bearing only, with authority-absent and unmatched-raw-image cases covered.
- [x] Verification rerun by Codex review:
  - [x] `bun run validators:verify-image-slot-coverage-fixtures`
  - [x] `bun run hooks:typecheck`
  - [x] `bun run hooks:verify`
- [x] No required fixes identified.

## Regression Checklist

- [x] Existing fixture cases still pass unchanged:
  - [x] `RESOLVED`
  - [x] `KNOWN_EXTERNAL`
  - [x] `EMPTY`
  - [x] `BROKEN_SRC`
  - [x] `IMAGE_COVERAGE_NO_DIST`
- [x] New fail classifications appear in both `findings` and `citations`.
- [x] A `STAND_IN_SRC` citation starts with `FAIL: STAND_IN_SRC`.
- [x] A `UNAPPROVED_SRC` citation starts with `FAIL: UNAPPROVED_SRC`.
- [x] Top-level report `verdict` is `FAIL` whenever either new failing classification appears.
- [x] `approved_authority` appears in normal and no-dist reports.
- [x] `UNAPPROVED_SRC` cannot fire when authority is absent.
- [x] `UNAPPROVED_SRC` does not run against unmatched raw rendered images.
- [x] Rendered `data-slot="image"` fallback slots receive Tier 2 provenance checks when authority is present.
- [x] Token sentinel matching does not trip raw substrings such as `restocking-hero.jpg`.
- [x] Local provenance exceptions do not affect external allowlist semantics.
- [x] `known_external_allowlist` still produces `KNOWN_EXTERNAL` only for its existing external-source purpose.
- [x] Step 6 remains WARN-only for provenance tokens and does not become the authoritative gate.
- [x] Satellite-network audit lane remains untouched.

## Verification Steps

- [x] `bun run validators:verify-image-slot-coverage-fixtures`
- [x] `bun run hooks:typecheck`
- [x] `bun run hooks:verify`
- [x] `git --no-pager diff -- issues/open/image-provenance-gate .claude/skills/_shared/libraries/image-slot-coverage .claude/skills/test-verify .claude/skills/dev-build-astro .claude/workflow/orchestrator/handoff-schema.md .claude/workspaces/website/blueprints .claude/workspaces/landing-pages/blueprints`

## Rollout Notes

- Tier 1 should be independently verifiable before Tier 2 changes are enabled.
- Tier 2 should remain dormant and visibly authority-absent until approved sources are present.
- Implemented comparison form: rendered local sources, `approved_image_sources`, and `local_provenance_exceptions` normalize inside the verifier to built-output-relative source strings after query/hash stripping.
- If fingerprinted/built-output comparison cannot be made correct in this issue without broader pipeline changes, stop before enabling `UNAPPROVED_SRC` and record the blocker in this plan instead of shipping a half-grounded hard FAIL.
- No migration is required for existing consumers because new provenance inputs are optional and authority absence degrades to sentinel-only behavior.

## Done Means

The rendered image-slot coverage gate no longer equates "file exists" with "image is approved." Placeholders and enabled stand-in tokens fail as `STAND_IN_SRC`; slot-bearing local images that miss the approved set fail as `UNAPPROVED_SRC` when authority is present; authority absence is explicit; legitimate assets, external allowlists, markup fallback, existing resolution behavior, and satellite-network auditing do not regress.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` - verifier contract, algorithm, classification table, source precedence, markup fallback, V1 limits.
- `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md` - current PASS/FAIL classification table and citation format.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts` - current `SlotClassification`, `CoverageContext`, and report shapes.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts` - current expected-slot, markup-slot, unmatched-image, findings, and citation paths.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts` - source resolution order, allowlist semantics, local path resolution, query/hash stripping.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` - test-verify handoff parsing, optional input pattern, `allowlistField`, context construction.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts` - binary verdict from citation count and report emission shape.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` - literal image and markup fallback extraction.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` - fixture harness inputs and classification-count assertions.
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md` - render verification contract and PASS/FAIL threshold.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - canonical `fidelity_sources` authority at page assembly.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` - Step 6 existence check and early WARN placement.

### Documentation

- `.claude/docs/reference-index.md` - targeted lookup map for verifier, dev-build, test-verify, workflow, package, and lifecycle surfaces.
- `.claude/docs/llm-context.md` - issue lifecycle and framework vocabulary entry point.
- `.claude/docs/framework-overview.md` - verification promise and framework vocabulary entry point.

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` - `fidelity_sources` authority convention and page-assembly structured entries.

### Principles

- None consulted during this implementation synthesis pass.

### Root Artifacts

- `issues/config.yaml` - grounding configuration.
- `issues/.scripts/lifecycle.ts` - lifecycle state parser and transition contract.
- `package.json` - verification script names.

## Doc/Code Tensions

- **Verifier name and workflow placement imply correctness, but live code checks existence.** `image-slot-coverage` currently resolves local files and passes `RESOLVED` when the file exists under built output. It does not know whether the image is an approved design asset.
- **New fail states require two classifier edit points today.** `classifier.ts` currently filters findings and chooses citation severity with separate hardcoded `EMPTY || BROKEN_SRC` checks. This plan resolves the tension by centralizing the fail predicate before adding `STAND_IN_SRC` and `UNAPPROVED_SRC`.
- **Approved-source authority exists in workflow docs but not in verifier context.** `fidelity_sources` can carry canonical HTML authority through page assembly, but `TestVerifyInputs` and `CoverageContext` do not carry approved image sources today. This plan adds a typed final-hop verifier input.
- **`known_external_allowlist` is not a local provenance exception.** The current allowlist matcher is external-source oriented. This plan reuses the parser pattern but adds a separately named local exception input.
- **Rendered-image enumeration is broader than approved-design ownership.** The verifier intentionally resolves unmatched rendered images for existence/safety. This plan keeps that breadth for Tier 1 and source safety, but restricts Tier 2 to slot-bearing paths.
- **Normalized source-set membership is underspecified for built output.** A shared path normalizer handles query/hash, slash, and relative path differences, but Astro fingerprinting can still split source-form and built-output forms. This plan requires an explicit comparison form plus a fingerprinted/built-output fixture before Tier 2 is accepted.

## Addendum Log

- Forward scaffold created during seed import. Rewritten during implementation synthesis after both implementation consultant files contained substantive independent positions and rebuttal addendums.
- Implementation synthesis resolved the remaining forks: Tier 1 in `resolveSrc`; Tier 2 on slot-bearing paths only (`classifyExpectedSlot` plus `classifyMarkupSlot`), not unmatched raw rendered images; central fail predicate in `types.ts`; local provenance exceptions before token sentinels; explicit built-output/fingerprinting proof before `UNAPPROVED_SRC` goes live. No operator decision fork remained before execution approval.
- Operator approved the synthesized implementation plan for execution. Issue advanced to `I-ready`.
- 2026-06-04 - Codex / GPT-5 Codex mandatory implementation QA reviewed the changed implementation and documentation surfaces, including the added unmatched-rendered-image and no-dist-authority-present fixtures. No blocking findings were identified; live verification passed for fixture validation, hook typecheck, and hook verification.
- 2026-06-04 - Codex / GPT-5 Codex independent check-issue review found no blocking findings. The issue remains `C-ready` and merge-ready pending explicit operator approval.
