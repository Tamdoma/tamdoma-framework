# Position

Codex recommends a narrowly scoped implementation: change only the Lens Markdown target formatter and the existing credential-free Lens pull test. The live pull path already maps `/v1` snake_case annotation payloads through `parseLensAnnotation`, preserves the parsed `target` object in the JSON snapshot, and calls `formatTargetSummary` only while rendering Markdown, so the defect surface is the Markdown summary branch rather than API parsing, artifact schema, command registration, or docs (`integrations/lens/commands/pull.ts`, `integrations/lens/shared.ts`).

The implementation brief is still mostly scaffold text, but the synthesized planning brief is precise enough to drive execution: one `css_selector` branch after the existing `selector` branch, exact target-line test assertions for supported shapes, JSON preservation for the live-shape fixture, no README change, and `bun test integrations/tests/lens.test.ts` as the required gate (`issues/open/lens-target-summary/planning/plan.md`, `integrations/tests/lens.test.ts`, `package.json`).

# Recommended Direction

Add exactly one branch in `formatTargetSummary` after the existing `targetType === 'element'` / `target.selector` branch: when `targetType === 'element'` and `target.css_selector` is a non-empty string after trimming, return the trimmed bare selector value. This preserves legacy priority when both `selector` and `css_selector` are present, keeps page and text behavior unchanged, and keeps `kind` opaque target payload data instead of making it a behavior discriminator (`integrations/lens/shared.ts`, `integrations/lens/README.md`).

Extend the current mocked `pull` test instead of exporting or unit-testing `formatTargetSummary` directly. The test already exercises the same runtime path that production uses: mocked API response -> `parseLensAnnotation` -> `writeLensArtifacts` -> JSON and Markdown artifacts. Add live and fallback fixtures there, then assert exact `- Target:` lines with `markdown.toContain(...)` for `quote`, `selector`, `css_selector`, page, and deliberate unknown fallback (`integrations/tests/lens.test.ts`, `integrations/lens/commands/pull.ts`, `integrations/lens/shared.ts`).

For JSON preservation, assert the live `css_selector` fixture's parsed `target` object survives unchanged in `annotations.latest.json`. That catches accidental normalization of the target object while still allowing Markdown to render a human-readable summary (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`).

Do not touch `integrations/lens/README.md`, integration config, command exports, or registry wiring. The integration contract makes `commands` a module-shape and registry contract; this issue does not change that shape, so `integrations:verify` should remain conditional only if implementation unexpectedly touches config, exports, or command registration (`integrations/docs/integration-contract.md`, `package.json`).

# Risks

- A poorly chosen unknown-shape fixture can accidentally hit the existing type-independent `target.text` branch. The fixture must exclude `quote`, `selector`, `css_selector`, and `text` so the fallback assertion proves the intended behavior (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`).
- A branch placed before `selector` would change legacy payload priority when both fields are present. The new branch must sit after the existing `selector` branch (`integrations/lens/shared.ts`).
- Broadening the fix into parser changes or docs changes would expand the blast radius without addressing the root defect. The live `target_json` parsing and `page` handling are already present, and README's human-readable artifact claim is restored by fixing the formatter (`integrations/lens/shared.ts`, `integrations/lens/README.md`).
- The implementation plan should be synthesized before execution because it still carries scaffold wording such as "To be synthesized from planning once approved." That is a planning artifact hygiene issue, not a reason to broaden the code change (`issues/open/lens-target-summary/implementation/plan.md`, `issues/open/lens-target-summary/planning/plan.md`).

# Simpler Alternative

The smallest possible patch would add only the `css_selector` formatter branch and one assertion for the new live shape. I do not recommend stopping there because the planning decision identified weak existing coverage: the current test asserts `Whole page` but not exact target lines for the existing `quote` and `selector` shapes. The safer minimal patch is still small: one formatter branch plus exact pull-path assertions for every supported summary branch (`issues/open/lens-target-summary/planning/plan.md`, `integrations/tests/lens.test.ts`).

# Checklist

- [ ] Formatter edit in `integrations/lens/shared.ts`
  - [ ] Add the `css_selector` branch immediately after the existing `selector` branch.
  - [ ] Return the trimmed bare selector value.
  - [ ] Leave `quote`, `selector`, `page`, type-independent `text`, and fallback behavior unchanged.
  - [ ] Do not branch on `target.kind`.
  - [ ] Do not export `formatTargetSummary`.
- [ ] Pull-path tests in `integrations/tests/lens.test.ts`
  - [ ] Keep the existing mocked pull test as the execution surface.
  - [ ] Assert `- Target: First note` for the existing text/quote fixture.
  - [ ] Assert `- Target: #hero` for the existing element/selector fixture.
  - [ ] Add a live element fixture with `css_selector` and an unasserted observed `kind` field.
  - [ ] Assert the live fixture renders `- Target: <bare css selector>`.
  - [ ] Keep the page target assertion as an exact `- Target: Whole page` line.
  - [ ] Add an unknown element fixture that excludes `quote`, `selector`, `css_selector`, and `text`.
  - [ ] Assert the unknown fixture renders `- Target: No target summary available`.
  - [ ] Assert the live fixture target is preserved unchanged in `annotations.latest.json`.
- [ ] Verification
  - [ ] Run `bun test integrations/tests/lens.test.ts`.
  - [ ] Run `bun run integrations:verify` only if config, exports, registry wiring, or declared commands change.
- [ ] Preservation constraints
  - [ ] No Lens API changes.
  - [ ] No JSON artifact schema migration.
  - [ ] No pull pagination, credential, filter, or route changes.
  - [ ] No README edit.

## Rebuttal Addendum

Claude's implementation position is consistent with the synthesized planning decision and usefully tightens the mechanics. I accept the recommendation to extend the existing mocked pull test rather than add a second pull test: the current test already exercises the production path from mocked `/v1` annotation response through `parseLensAnnotation`, `writeLensArtifacts`, and the Markdown artifact, so appending `ann_4` and `ann_5` keeps the regression surface realistic without duplicating the fetch harness (`integrations/tests/lens.test.ts`, `integrations/lens/shared.ts`).

I also accept Claude's append-order detail. Appending the live `css_selector` fixture and the unknown fallback fixture preserves the existing JSON assertions for `snapshot.annotations[0]` and `snapshot.annotations[2]`, while requiring only the expected `result.count` update from 3 to 5 and one strict JSON preservation assertion for the new live fixture (`integrations/tests/lens.test.ts`, `integrations/lens/shared.ts`).

The one refinement I would carry into synthesis is about the "exact `- Target:` line" assertions. Claude correctly flags that substring checks can be misleading when selectors share prefixes; the implementation should either use a live selector that does not extend `#hero`, as Claude recommends, or assert target lines against `markdown.split('\n')` so each expected target line is matched as a complete rendered line. I prefer doing both because it stays simple and makes the test's intent unmistakable without exporting `formatTargetSummary` (`integrations/tests/lens.test.ts`).

No material disagreement remains. The execution brief should adopt Claude's concrete fixture placement, keep the formatter change exactly as both positions describe, keep `kind` unasserted and unread, keep README/config/export surfaces closed, run `bun test integrations/tests/lens.test.ts` as the required gate, and leave `bun run integrations:verify` conditional on unexpected config/export/registration changes (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`, `integrations/docs/integration-contract.md`, `package.json`).

## Addendum Log

- 2026-07-02: Codex independent implementation position written against the synthesized planning decision and live Lens integration surfaces.
- 2026-07-02: Codex implementation rebuttal addendum written after reviewing Claude's independent implementation position.
