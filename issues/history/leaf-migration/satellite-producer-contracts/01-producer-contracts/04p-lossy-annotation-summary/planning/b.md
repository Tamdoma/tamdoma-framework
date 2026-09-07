# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned; material fuzz: none.

### C1 — Expose assets as a required collection

Recommendation: Add `LensAnnotationAssetReference` with `url: string` and add required `assets: LensAnnotationAssetReference[]` to `LensAnnotation`, using an empty array when no assets exist.

Evidence: `integrations/lens/shared.ts:LensAnnotation`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:normalized replacement-image contract`.

Smallest safe change: Project only the documented hosted URL into the typed collection. Keep all producer metadata in `target`.

Verify: Assert parsed asset-bearing and asset-free annotations contain respectively populated and empty `assets` arrays.

### C2 — Normalize documented target shapes without moving source data

Recommendation: Derive `assets` from `target.replacement_image` and `target.replacement_images`, supporting the singular object and plural array without adding an unverified response field or removing either key from `target`.

Evidence: `integrations/lens/shared.ts:parseAnnotationTarget`; `integrations/lens/shared.ts:parseLensAnnotation`; `integrations/lens/commands/resolve.ts:readAnnotationsSnapshot`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:replacement-image normalization and fingerprint inputs`.

Smallest safe change: Parse `target_json` once, extract URL references from the two documented keys into one array, and return the unchanged target beside that projection. Do not deduplicate or infer assets from other keys.

Verify: Cover singular, plural, and absent replacement-image shapes, then confirm the original target payload remains equal before and after projection.

### C3 — Add a conditional Markdown asset block

Recommendation: In `buildLensMarkdown`, place a conditional `- Attached assets: <count>` block with one nested URL per asset immediately after `- Target:` and before `- Target payload:`.

Evidence: `integrations/lens/shared.ts:buildLensMarkdown`; `integrations/tests/lens.test.ts:artifact Markdown assertions`.

Smallest safe change: Render the block only when `assets.length > 0`; leave existing `- Target:` output and the complete target payload unchanged.

Verify: Assert the asset-bearing annotation shows the correct count and URLs, while the asset-free annotation retains its existing target summary and has no attached-assets block.

### C4 — Prove the behavior through the integration suite

Recommendation: Extend `integrations/tests/lens.test.ts` with deterministic producer-shaped payloads that exercise parsing, pulled JSON, and Markdown for asset-bearing and asset-free annotations.

Evidence: `integrations/tests/lens.test.ts:lens pull tests`; `integrations/tests/lens.test.ts:replacementImageAnnotations`; `package.json:scripts.test:integrations`; `package.json:scripts.test:lens-connector`.

Smallest safe change: Reuse the existing mocked Lens pull and artifact fixtures, adding the documented singular/plural target shapes and assertions for the typed projection and conditional Markdown indicator.

Verify: Run `bun run test:integrations`.

### C5 — Keep the pipeline and closure contract unchanged

Recommendation: Limit implementation edits to `integrations/lens/shared.ts` and `integrations/tests/lens.test.ts`; do not modify pull, resolve, authentication, upload, API, raw target, or consumer-repository behavior.

Evidence: `integrations/lens/commands/pull.ts:pull`; `integrations/lens/commands/resolve.ts:readAnnotationsSnapshot`; `.claude/docs/architecture.md:integrations`; `.claude/docs/framework-overview.md:integrations`; `.claude/docs/llm-context.md:integrations`.

Smallest safe change: Reuse the existing `parseLensAnnotation` mapping and `writeLensArtifacts` flow. Keep closure fingerprint inputs limited to `comment`, `targetType`, and `target`.

Verify: Inspect the scoped diff and run `bun run test:integrations`, including existing closure and pull assertions.

# Recommended Direction

Add an always-present typed `assets` array projected from the two documented target shapes, preserve `target`, and render a conditional count-plus-URL block in Markdown. Prove the complete pull path with `bun run test:integrations`.

# Simpler Alternative

A Markdown-only count or optional singular `asset` field is a smaller edit, but reject it. It fails the typed-field acceptance criterion and cannot represent `replacement_images` without another shape change.

# Checklist

- [ ] Ground first: read `.claude/docs/architecture.md`, `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, the replacement-image consumer contract, `integrations/lens/shared.ts`, `integrations/lens/commands/pull.ts`, `integrations/lens/commands/resolve.ts`, `integrations/tests/lens.test.ts`, and the relevant `package.json` scripts.
- [ ] Add the typed, always-present asset-reference collection to `integrations/lens/shared.ts`. Basis: C1.
- [ ] Normalize singular, plural, and absent target shapes while preserving the original target. Basis: C2.
- [ ] Add the conditional count-and-reference block without changing asset-free target summaries. Basis: C3.
- [ ] Extend deterministic pull and artifact coverage for asset-bearing and asset-free annotations. Basis: C4.
- [ ] Confirm `pull.ts`, `resolve.ts`, authentication, upload, API, and consumer repositories remain untouched. Basis: C5.
- [ ] Run `bun run test:integrations`. Basis: C4, C5.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | What typed parsed shape represents attached assets | Required `assets: LensAnnotationAssetReference[]`, empty when absent | One stable collection represents zero, one, or many assets | If decided as an optional singular field, plural replacement images cannot be represented without lossy branching | C1, C2 |
| F2 | Where asset data is sourced and retained | Project documented singular and plural replacement-image keys from `target`, while preserving `target` unchanged | Live response typing exposes only `target_json`, and closure fingerprints already depend on the target | If decided as a new top-level response field, valid target-contained assets remain hidden because no producer evidence supports that field | C2, C5 |
| F3 | Where the Markdown indicator belongs | Conditional count and URL block after `- Target:` and before `- Target payload:` | Assets become visible without changing the established target summary | If decided by rewriting `- Target:`, existing asset-free summary assertions regress | C3 |
| F4 | Which test command proves the change | `bun run test:integrations` with mocked pull payloads containing assets and no assets | That suite executes the changed integration parser and artifact writer | If decided as only `bun run test:lens-connector`, the changed module can remain unexecuted while verification passes | C4, C5 |

## Outside Frame

- OF1: No authoritative Lens API schema was found for replacement-image metadata beyond the documented target keys and hosted URLs. Broader attachment keys or metadata typing require producer evidence.
- OF2: Neither `docs/operations.md` nor `.claude/docs/operations.md` exists. Live integration code therefore controls behavior where repository documentation is silent.
- OF3: Deterministic fixtures can prove connector handling of concrete asset-bearing and asset-free payloads, but cannot claim validation against a live Lens deployment without credentials and controlled remote annotations.

## Rebuttal Addendum

### Rebuttal Round 1

- **`a-F1` — Concession (`B-C2`, `B-C5`):** Define `assets` strictly as a projection from parsed `target`; preserve `target` unchanged. `integrations/lens/shared.ts:parseLensAnnotation` is the projection boundary, while `integrations/lens/commands/resolve.ts:resolve` and `whole-skill-mockup-refine.md:Fingerprint recipe (pinned)` require the original target for fingerprints. Verification must assert the snapshot’s target payload remains identical.

- **`a-F2` — Retained disagreement with amendment (`B-C1`, `B-C2`, `B-C3`, `B-C4`):** Keep required `assets: LensAnnotationAssetReference[]`, but initially derive it only from observed `target.replacement_image`; do not parse `target.replacement_images` without a producer fixture. `integrations/tests/lens.test.ts:replacementImageAnnotations` proves the singular shape, while `whole-skill-mockup-refine.md:Step 2` establishes that consumers recognize an enumerable replacement-image domain. Tests must prove one asset plus its Markdown count/URL block, zero assets with no block, and unchanged target JSON via `bun test ./integrations/tests/`.

## Addendum Log

- Initial slot B position authored from docs-first grounding and live integration behavior.
- 2026-08-24: slot B rebuttal conceded projection from `target`, retained the required collection shape, and narrowed initial parsing to the observed singular replacement-image payload.
