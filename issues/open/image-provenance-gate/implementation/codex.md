# Position

Codex recommends treating the current `implementation/plan.md` as a scaffold, not yet as the execution contract. The synthesized planning brief is specific enough to write an implementation position, but the implementation synthesis still needs to rewrite `implementation/plan.md` from that decision before the issue can become `I-ready`.

The implementation should land both tiers in this issue, in this order:

1. Build the fail-classification foundation first.
2. Add Tier 1 `STAND_IN_SRC` as the first behavior change.
3. Add Tier 2 `UNAPPROVED_SRC` only after the approved-authority input and normalization path exist.
4. Update docs, fixture harness expectations, and blueprint/test-verify contract text last.

The live verifier is classification-driven: `SlotClassification` is the structured report vocabulary, `classifyCoverage` filters only `EMPTY` and `BROKEN_SRC` into findings today, and `finding()` separately decides whether citations say `FAIL` or `PASS` from the same hardcoded pair. A new failing state must therefore be wired through a centralized fail-classification set, not repeated as another pair of ad hoc checks. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`.

Tier 1 belongs close to source resolution because it is path-based: once a local `src` resolves under `dist_path`, the resolver can classify a known stand-in path as `STAND_IN_SRC` instead of `RESOLVED`. The current resolver already owns "unsafe, missing, external, or present local file" classification, so adding "present but known stand-in" there keeps the first tier in the existing resolution lane rather than inventing a parallel verifier. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md`.

Tier 2 should not be jammed entirely into `resolveSrc`. Approved-source tracing depends on `CoverageContext` and on an approved set derived from `fidelity_sources`; that is broader than local file existence. The safer shape is to let source resolution prove the rendered `src` is local and present, then have the classifier apply the optional approved-source check only to `RESOLVED` local images, producing `UNAPPROVED_SRC` when the normalized rendered source is absent from the approved set and absent from the local provenance exception list. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`; `.claude/workflow/orchestrator/handoff-schema.md`.

The main implementation hazard is normalization. A raw string comparison between rendered HTML and canonical mockup HTML would be too brittle because the current resolver strips query/hash, accepts absolute site paths, resolves relative paths against an HTML file, and rejects traversal outside `dist_path`. The implementation should expose or share one narrow normalization helper from the existing source-resolution module so rendered sources, approved sources, and local-provenance exceptions use the same path semantics. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`.

The local exception input should reuse the allowlist parser pattern but not the `known_external_allowlist` field or semantics. The existing allowlist is an external-source escape hatch: `host` only applies to HTTP(S), and `prefix` is a raw source prefix. Local off-design exceptions need a separately named field so `KNOWN_EXTERNAL` remains "approved external source" and the new exception remains "local asset intentionally outside the canonical mockup image set." `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`.

# Recommended Direction

First, create a small central fail-classification primitive in `classifier.ts`, such as a typed readonly set plus a helper used by both the findings filter and citation prefix. This should be done before adding the new enum values so the patch does not duplicate failure logic. The report verdict can stay unchanged because it already derives `FAIL` from non-empty citations. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts`.

Second, add `STAND_IN_SRC` to `SlotClassification` and teach source resolution to return it after the local file exists. The sentinel predicate should operate on normalized local image paths, not arbitrary text. `placeholder.svg` should always fail, and `placeholder`, `stock`, and `generic` should be filename-token matches scoped to local rendered image sources. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`.

Third, thread Tier 2 through the existing handoff boundary. Add typed inputs to `TestVerifyInputs` and `CoverageContext` for approved image source authority and local provenance exceptions, following the same boundary-parser style as `allowlistField`. The approved-source input should be optional; when absent, the report must say authority is absent and `UNAPPROVED_SRC` must not fire. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`.

Fourth, derive the approved set from canonical `fidelity_sources` HTML, not from a new `client_selected` field or the media manifest. The handoff schema already defines `fidelity_sources` as authoritative HTML artifact paths, and page assembly treats a canonical entry as render-time authority. The implementation should add the final verification hop by naming the approved image source input in the test-verify/image-coverage contract and by documenting that callers derive it from canonical `fidelity_sources`. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.

Fifth, add `UNAPPROVED_SRC` as a live behavior only with the Tier 2 input. A rendered local source that resolves and then misses the approved set should fail as `UNAPPROVED_SRC`; a source explicitly listed in the local provenance exception input should continue as a pass with a clear remediation-free classification/citation posture. The implementation plan should decide whether exceptions preserve `RESOLVED` or get their own pass classification, but Codex prefers preserving `RESOLVED` unless synthesis wants an additional machine-readable pass state. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`.

Sixth, update the fixture harness before relying on manual examples. The existing fixture runner already materializes projects, writes producer and test-verify handoffs, and asserts classification counts. Extend that fixture spec with approved-source and exception fields, then add fixtures for `placeholder-stand-in-fail`, token stand-in failure, legitimate local pass, approved-source pass, wrong-but-present local fail, local exception pass, and authority-absent sentinel-only behavior. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts`.

Seventh, update the documentation surfaces in the same patch so the runtime contract and docs do not split. `INDEX.md`, `resolve-src.md`, `severity-rules.md`, and `test-verify/subroutines/verify/image-coverage.md` should all name the new classifications, the authority-absent behavior, and the fact that image coverage now verifies provenance when the approved source input is present. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`; `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md`; `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md`; `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.

Finally, keep `media-asset-integration` to the early-warning role approved in planning. Step 6 can document or add a cheap filename-token WARN for manifest-owned paths, but it should not become the authoritative gate because it cannot see final rendered HTML or out-of-pipeline fills. `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`; `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`.

# Risks

**High - Tier 2 can produce brittle false failures if normalization is split.** The approved HTML source extractor, rendered-source classifier, and local exception matcher must share the same normalization semantics. A raw string set will break on leading slash, relative path, query, and hash differences. The smallest safe fix is one exported normalization helper around the existing `stripQueryAndHash` and local path resolution rules. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`.

**High - Adding enum values without centralizing failure logic will create green reports with failing classifications.** Today `findings` and citation severity are separate hardcoded checks. If `STAND_IN_SRC` or `UNAPPROVED_SRC` is added to one path but not the other, the JSON can contain the right classification while the top-level verdict still passes. Centralize the fail set first and test it with fixture classification counts plus verdict assertions. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts`.

**Medium - Authority absence could become another silent pass.** Optional Tier 2 input is correct, but absence must be visible in the emitted report. Otherwise the framework repeats the original defect: the operator sees green without knowing the "correct image" check never ran. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`.

**Medium - The implementation plan is stale scaffold text.** The next synthesis pass must rewrite `implementation/plan.md` from the planning decision before execution. If it remains scaffolded, `implement-issue` will not have an execution-grade checklist despite the planning phase being resolved. `issues/open/image-provenance-gate/implementation/plan.md`; `issues/open/image-provenance-gate/planning/plan.md`.

**Medium - Documentation drift is likely because this touches both framework vocabulary and runtime behavior.** The contract lives in the verifier library, the test-verify subroutine, the handoff-schema explanation, and blueprint contract rows. The implementation should avoid spreading semantic wording beyond the named surfaces, but every named contract surface should be updated in the same pass. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`; `.claude/skills/test-verify/subroutines/verify/image-coverage.md`; `.claude/workflow/orchestrator/handoff-schema.md`.

**Low - Step 6 WARN can be mistaken for enforcement.** The early WARN is useful only as a manifest-time hint. Keep the decisive fail behavior in render verification, where the final HTML is visible. `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`.

# Simpler Alternative

The smallest useful alternative is to implement Tier 1 only: add `STAND_IN_SRC`, centralize fail classifications, add sentinel fixtures, and update docs to say approved-source tracing is still absent. That would close the exact `placeholder.svg` production failure with low blast radius.

Codex does not recommend stopping there for this issue because the synthesized planning decision explicitly requires Tier 2 and because the live code has a reasonable extension point: `readCoverageContext` already parses optional test-verify inputs, and the handoff schema already carries canonical `fidelity_sources` authority far enough to name the last verification hop. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`; `.claude/workflow/orchestrator/handoff-schema.md`.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it is an execution contract, not the seed scaffold.
- [ ] In `types.ts`, extend `SlotClassification` with `STAND_IN_SRC` and `UNAPPROVED_SRC`.
- [ ] In `classifier.ts`, centralize failing classifications and use that helper for both `findings` and citation severity.
- [ ] In `src-resolution.ts`, add normalized local-source handling and Tier 1 stand-in classification after the file-exists check.
- [ ] Keep `resolveSrc` responsible for resolution and sentinel detection; keep approved-source comparison in classifier/context code.
- [ ] In `handoff.ts`, add typed optional inputs for approved source authority and local provenance exceptions using the `allowlistField` parser style.
- [ ] Add an authority-present/absent report field to `CoverageContext` or report emission without changing the existing binary verdict model.
- [ ] Parse approved source entries from canonical `fidelity_sources` HTML or from a test-verify input derived from that HTML; document the derivation path clearly.
- [ ] Ensure absent Tier 2 authority produces sentinel-only behavior plus visible authority absence, not `UNAPPROVED_SRC`.
- [ ] Add local provenance exception semantics without overloading `known_external_allowlist`.
- [ ] Extend `verify-fixtures.ts` fixture input and expected-output shapes for approved-source and exception cases.
- [ ] Add fixtures for placeholder fail, token stand-in fail, legitimate local pass, approved-source pass, wrong-present-local fail, local exception pass, and authority-absent sentinel-only behavior.
- [ ] Update `INDEX.md`, `resolve-src.md`, `severity-rules.md`, and `test-verify/subroutines/verify/image-coverage.md`.
- [ ] Update `test-verify/SKILL.md` only if its top-level advertised contract names image coverage in a way that would otherwise remain existence-only.
- [ ] Update `handoff-schema.md` or the directly relevant blueprint contract rows so `fidelity_sources` is named as the authority source for render image provenance.
- [ ] Keep satellite-network image auditing untouched.
- [ ] Verify with `bun run validators:verify-image-slot-coverage-fixtures`.
- [ ] Verify with `bun run hooks:typecheck`.
- [ ] Verify with `bun run hooks:verify`.
- [ ] Run `git --no-pager diff -- issues/open/image-provenance-gate .claude/skills/_shared/libraries/image-slot-coverage .claude/skills/test-verify .claude/skills/dev-build-astro .claude/workflow/orchestrator/handoff-schema.md` before implementation sign-off.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in two material ways, and Codex should adopt both in synthesis.

First, Claude is right that Tier 1 belongs inside `resolveSrc`. My independent position already put `STAND_IN_SRC` close to source resolution, but Claude states the code-shape reason more precisely: `classifyExpectedSlot`, `classifyMarkupSlot`, and `classifyRenderedImage` all call `resolveSrc`, then pass the returned classification into `finding()`. Since a production placeholder is illegitimate whether it appears in an expected slot, markup fallback, or unmatched rendered image, the broad chokepoint is the correct home for Tier 1. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`.

Second, Claude is right to resist a naive Tier 2 check over every rendered local `<img>`. The current verifier intentionally enumerates unmatched rendered images so existence/safety failures cannot hide, but approved-design provenance is a stronger claim than existence. Applying `UNAPPROVED_SRC` to every unmatched decorative icon, logo, or framework-generated image would create false failures for images that are valid deliverable assets but not design-owned image slots. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`; `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.

Codex's refinement: Tier 2 should be **slot-bearing scoped**, not literally `classifyExpectedSlot` only. The live classifier has two slot-bearing paths: upstream expected slots (`classifyExpectedSlot`) and rendered `data-slot="image"` fallback slots (`classifyMarkupSlot`) used when no upstream slots exist. Tier 2 should run on those slot-bearing surfaces and should not run on `classifyRenderedImage` unmatched raw images. That preserves Claude's false-positive fix while keeping the verifier's documented markup fallback in the provenance contract. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`.

Claude's Astro-fingerprinting risk is also legitimate and should be promoted into the implementation synthesis checklist. The plan should not allow raw string membership between chosen-variant HTML and built HTML unless both sides have first been normalized into the same comparable form. Codex still prefers a shared helper derived from existing `src-resolution.ts` semantics, but Claude's point tightens the acceptance bar: Tier 2 needs a fixture for a source-form asset that renders under a built-output form, or the implementation must explicitly document that the approved-source input is already supplied in built-output-normalized terms. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts`.

The main place Codex would not follow Claude verbatim is pulling the local-provenance exception input into Tier 1 as a required part of the first workstream. The planning decision intentionally made Tier 1 input-free so `placeholder.svg` and boundary-anchored stand-in tokens can fail without handoff plumbing. The safer synthesis is: keep Tier 1 independently shippable with conservative boundary-anchored sentinel matching; introduce the local exception parser before `UNAPPROVED_SRC` goes live; and if implementation evidence shows the token set cannot be made acceptably precise without exceptions, narrow Tier 1 to `placeholder.svg` first rather than making the Tier 1 acceptance path depend on a Tier 2-adjacent input. `issues/open/image-provenance-gate/planning/plan.md`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`.

Codex also accepts Claude's trust-boundary framing for the approved source set. The verifier should consume a typed approved-source input through `readCoverageContext`; it should not rediscover authority by wandering through `.exports/`, `.temp/`, or arbitrary design folders. The producer or test-verify handoff path should derive the set from canonical `fidelity_sources`, and fixtures can feed that derived input directly. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`.

For synthesis, the merged implementation plan should therefore update Codex's original direction in three ways:

1. Put Tier 1 sentinel detection in `resolveSrc`, after local file existence and before `RESOLVED`.
2. Put Tier 2 approved-source overlay on slot-bearing classifications (`classifyExpectedSlot` and markup fallback), excluding unmatched raw rendered images.
3. Add explicit normalization/fingerprinting fixture coverage before accepting `UNAPPROVED_SRC` as live.

The parts of Codex's independent position that still stand are the fail-classification centralization, the separate local exception vocabulary, the explicit authority-present/absent report field, and the requirement that `implementation/plan.md` be rewritten from the planning decision before execution. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts`.

## Addendum Log

- Placeholder scaffold replaced with Codex's independent implementation position after the issue advanced to `I-draft`. Position is grounded in the synthesized planning decision, the current implementation scaffold, and live verifier/handoff surfaces, without reading `implementation/claude.md`.
- Rebuttal addendum written against Claude's independent implementation position. Codex accepts the `resolveSrc` home for Tier 1, accepts slot-scoping Tier 2 away from unmatched decorative images, refines Tier 2 to cover both expected slots and rendered markup fallback slots, and promotes Astro/built-output normalization fixture coverage as a synthesis requirement.
