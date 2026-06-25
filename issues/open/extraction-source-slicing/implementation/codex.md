# Position

Implement the approved planning decision as a small, explicit contract change across the four surfaces named in `planning/plan.md`: Mode A extraction prose, CUSTOM page assembly prose, the composition data contract, and the executable verifier. The implementation plan should not treat the current `implementation/plan.md` scaffold as execution-ready; it should first be rewritten into an ordered execution brief that carries the finalized Option B model into concrete edits.

The root implementation risk is sequencing. The current docs still say CUSTOM entries are stored at `data.sections[sectionId]`, where the section key is the literal `content_source` value, and page assembly spreads `data.sections.hero`-style entries directly into composition components (`.claude/skills/dev-build-astro/kit/contracts.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`). Option B deliberately creates an N:1 exception to that simple rule, so implementation must introduce one shared derived-key helper contract before changing any consumer prose or verifier expectations.

The lowest-complexity shape is: define the derived key once as `source--<normalized-h3-heading-slug>`, use that same derived key in the extraction spec, in page assembly lookup, and in the verifier's expected-key derivation, then update `composition-data-v1` to say that `entry.sectionId === key` remains true for the derived key. That preserves the existing invariant instead of adding a parallel `sourceRawKey` or nullable identity field, and it matches the verifier's current structured-entry check that rejects `entry.sectionId !== key` (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

# Recommended Direction

1. Rewrite `implementation/plan.md` before execution.
   - Carry forward the planning decision as an execution contract, not as another debate.
   - Order the work so shared vocabulary comes first: derived-key algorithm, N:1 group detection, slice matching, then verifier/page-assembly updates.
   - Keep the plan explicit that this issue edits framework skill docs and verifier fixtures only, not consumer app data.

2. Start with `dev-build-astro/kit/contracts.md`.
   - Update the `composition-data-v1` schema text so the default key remains the metadata section identifier for 1:1 CUSTOM and TEMPLATE extraction, but N:1 CUSTOM writer-content consumers use the deterministic derived key.
   - State that the derived key is the stored data key and `sectionId` value.
   - State that the source `content_source` remains the grouping input, not the final data key, only for the N:1 CUSTOM path.
   - Keep the duplicate-key HALT language, but extend collision coverage to derived-key collisions from heading slugification.

3. Update `content-extraction.md` Step 3 / Step 3b as the primary behavior change.
   - Add a CUSTOM-only grouping pass over composition sections by `content_source`.
   - For N=1, keep the existing resolution and Step 3b override path unchanged.
   - For N>1, match `props.eyebrow` first and `props.heading` second against H3 content-unit headings using lowercase, trim, and whitespace-collapse normalization only.
   - For N>1, build one entry per consumer under the derived key and do not apply a second generic Step 3b heading/eyebrow overwrite after slicing.
   - HALT atomically for unmatched consumers, duplicate heading matches, or derived-key collisions with `N1_SOURCE_UNRESOLVED`; emit `N1_SOURCE_SLICED` only after the full group succeeds.
   - Keep surplus-unit WARN and deficit HALT separate enough that a missing unit count does not masquerade as a string-match failure.

4. Update CUSTOM page assembly to resolve the same per-consumer key.
   - Page assembly currently treats `data.sections[key]` as a metadata-section lookup and renders sections in composition order (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).
   - The N:1 path needs a documented lookup step: if a CUSTOM composition section belongs to an N>1 `content_source` group, page assembly computes the derived key from the same source and matched H3 heading and spreads `data.sections[derivedKey]`.
   - The 1:1 path must still consume `data.sections[source]`.

5. Update `verify-composition-coverage.js` as the executable floor.
   - Add helper functions for the exact normalization and derived-key algorithm so expected-key derivation is not split across ad hoc string operations.
   - Replace the CUSTOM loop's single `expectedKey = resolveCanonicalKey(source)` assumption for N:1 groups with per-consumer expected keys.
   - Update `customSectionExpectsStructuredEntry`, exact key presence checks, component/required-field validation, and `referencedKeys` so derived sibling keys are expected, not reported as orphans.
   - Add live-composition N:1 grouping and manifest cardinality cross-checks without making the manifest the proof source.
   - Add duplicate normalized `body` / `blocks[]` detection across N:1 sibling entries through `recordMessage`, preserving strict/non-strict behavior (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

6. Update `composition-validator.md` Gate 7 last among the contract surfaces.
   - Add per-page consumer cardinality metadata to the vocabulary manifest emission, preserving Gate 7 as the single emitter (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`).
   - Document it as visibility plus verifier cross-check, not as the verifier's sole source of truth, because manifest failures are WARN.

7. Add verifier fixtures through the existing dev-build fixture pattern.
   - Prefer a new focused runner near `verify-section-required-fields-fixtures.js` or `verify-image-prop-wiring-fixtures.js` over expanding unrelated fixtures.
   - Wire a package script alongside `test:section-required-fields`, `test:image-prop-wiring`, and `test:canonical-data-sources` so the fixture becomes part of `framework:verify` when the implementation is complete (`package.json`).

# Risks

- **Contract drift risk:** If extraction writes derived keys but page assembly or the verifier still expect literal source keys, the change self-HALTs as missing keys or orphan `sections.*` entries. This is the main reason the derived-key helper contract should be established before behavior prose changes.
- **N=1 regression risk:** The current 1:1 path is broad and old. The implementation must keep it unchanged and prove that with at least one byte-for-byte or structurally equivalent fixture.
- **Hidden render duplication risk:** A verifier-only duplicate-body check cannot prove the LLM extraction prose will always slice correctly unless the expected-key model also forces N sibling entries. That is why Option B must be implemented all the way through page assembly and orphan-key logic.
- **Slug collision risk:** Two distinct H3 headings can normalize or slugify to the same derived key. Treat this as the same ambiguity family as duplicate heading matches; do not silently append counters or use composition order.
- **Manifest overreach risk:** Cardinality metadata is useful, but Gate 7 manifest emission is non-blocking on failure. The verifier must derive N:1 from live composition sections and only use manifest cardinality as a cross-check.
- **Spec-only behavior risk:** `content-extraction.md` and `page-assembly.md` are agent-followed prose. The durable guard must be in `verify-composition-coverage.js` fixtures, or this issue will depend on prose compliance alone.

# Simpler Alternative

The simpler alternative is to update only `content-extraction.md` so the agent slices N:1 groups during extraction while keeping one `data.sections[source]` entry and having page assembly select sub-slices later. I do not recommend it. It keeps the diff smaller, but it removes the executable verifier floor: the current verifier would still see one expected key and one stored entry, leaving no sibling entries to compare and no orphan signal to catch render duplication.

The better minimal implementation is still Option B, but with the smallest possible key-contract exception: derived keys only for CUSTOM writer-content sections where the same `content_source` is consumed by more than one render-eligible section; all other CUSTOM and TEMPLATE keys stay literal.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into execution-grade steps before implementation begins.
- [ ] Update `.claude/skills/dev-build-astro/kit/contracts.md` with the N:1 CUSTOM derived-key exception and `entry.sectionId === derivedKey` expectation.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3 and Step 3b for N:1 grouping, exact H3 matching, atomic HALTs, derived-key writes, and unchanged N=1 behavior.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` so CUSTOM N:1 consumers resolve the same derived key before spreading `data.sections[...]`.
- [ ] Update `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` expected-key derivation, presence checks, `customSectionExpectsStructuredEntry`, `referencedKeys`, sibling-entry validation, manifest cardinality cross-check, and duplicate-body detection.
- [ ] Update `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 7 to emit per-page consumer count metadata.
- [ ] Add focused verifier fixtures for pass slicing, unmatched consumer HALT, duplicate heading ambiguity, derived-key collision, surplus WARN, deficit HALT, duplicate-body strict/non-strict behavior, and N=1 unchanged behavior.
- [ ] Wire the fixture runner into `package.json` and include it in the relevant verification command set.
- [ ] Run the new focused fixture script plus existing verifier fixture scripts affected by the shared verifier: `test:section-required-fields`, `test:image-prop-wiring`, and `test:canonical-data-sources`.
- [ ] Run `bun issues/.scripts/lifecycle.ts phase issue extraction-source-slicing` after artifact edits to verify lifecycle state remains `I-draft` until the peer implementation position and rebuttals exist.

## Rebuttal Addendum

Claude's implementation position is directionally right and should be incorporated into the synthesis. I agree with its central correction: Option B is not four loosely ordered edits; the extraction output key, page-assembly lookup, verifier expected-key derivation, and manifest interaction are one contract migration. If any of those surfaces drift, the existing verifier either misses the new sibling keys or orphan-flags them, because `resolveCanonicalKey` currently returns manifest `canonicalDataKey` first, the CUSTOM presence check expects one exact key, `referencedKeys` collapses each source to one key, and `entry.sectionId === key` is enforced on every structured entry (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/kit/contracts.md`).

I also accept Claude's manifest coupling as a necessary addition to my independent position. Gate 7 currently states that the manifest key and `canonicalDataKey` are the section identifier, and the verifier honors `canonicalDataKey` before falling back to the section ID (`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`). Therefore the implementation plan must explicitly say that an N:1 manifest row cannot keep acting as a single overriding key for all consumers. The live composition remains the proof source for N:1 grouping; manifest cardinality is a cross-check and visibility field, not the source of the derived keys.

My one substantive correction to Claude's proposal is the slug rule. "Normalize heading, then replace spaces with hyphens" is not complete enough for a stored `data.sections[...]` key, because headings may contain punctuation while the existing verifier validates metadata-style IDs as kebab-case before key resolution (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/kit/contracts.md`). Planning correctly forbids trailing-punctuation stripping as a *match* rule change, but key slugification still needs a complete, deterministic character policy. Synthesis should require the implementation plan to define slugification fully, including punctuation handling and collision behavior, while keeping the match normalization strict: lowercase, trim, collapse whitespace, no punctuation-insensitive matching.

I would also phrase Claude's "Step 1 alone" carefully. Pinning the contract in `contracts.md` can happen first as a documentation edit, but the behavior migration should still land as one executable change set: extraction writes derived keys, page assembly reads them, verifier expects them, and Gate 7 stops overriding them. The implementation plan should not imply that page assembly or verifier work can be deferred after extraction; the current `data.sections[key]` CUSTOM contract and orphan-key checks make that an intentionally broken intermediate state (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

So my rebuttal position is: adopt Claude's tighter sequencing and manifest warning, keep the exact verifier re-derivation rather than prefix grouping, and strengthen the synthesized implementation plan with a fully specified slug algorithm plus an explicit atomic landing requirement for the four key-contract surfaces. The plan should still reject the looser prefix fallback unless exact re-derivation proves impossible during implementation, because Option B was chosen specifically to make the executable gate exact rather than merely shape-compatible.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, the approved `planning/plan.md`, and live grounding surfaces; peer implementation position was not consulted.
- Codex rebuttal addendum written against Claude's independent implementation position. Accepted the manifest `canonicalDataKey` coupling and atomic key-contract migration, and added one correction: the derived-key slugification rule must be fully specified separately from the strict heading-match normalization.
