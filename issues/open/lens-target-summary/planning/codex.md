# Position

The planning brief is ready for peer review and should stay narrow. The live Lens integration already parses `target_json` at the response boundary, maps `target_type` into the camelCase artifact model, and writes both `annotations.latest.json` and `annotations.latest.md` from the same parsed `LensAnnotation` objects (`integrations/lens/shared.ts`, `integrations/lens/commands/pull.ts`). The remaining defect is specifically in the Markdown summary helper: `formatTargetSummary` handles text `quote`, legacy element `selector`, page targets, and text fallback, but it has no explicit branch for live element targets that carry `css_selector` (`integrations/lens/shared.ts`).

That means the implementation should not touch Lens API routes, auth, pagination, artifact directory routing, or JSON artifact shape. The README's documented v1 contract already says `target_json` arrives as a JSON string, is parsed by the integration, and may produce `element`, `text`, or `page` artifact targets; the issue is that the human-readable Markdown summary has fallen behind one live element-target field name (`integrations/lens/README.md`). The generic integration contract also supports keeping this change inside the Lens command module: command integrations own their handlers and artifacts behind the canonical `bun run integration <slug> <command>` entrypoint (`integrations/docs/integration-contract.md`).

# Recommended Direction

Implement the smallest formatter change:

- In `integrations/lens/shared.ts`, keep the existing `selector` branch as the first element-target branch so legacy element behavior remains dominant when both fields exist.
- Add an element-target `css_selector` branch immediately after `selector`, requiring a string with non-empty trimmed content and returning the bare trimmed selector value.
- Leave the `page` branch, `text` fallback, and deliberate `No target summary available` fallback intact.
- Do not add broad target-object guessing. Unknown external shapes should remain visibly unsupported in Markdown while the full parsed object remains available in JSON.

For tests, expand `integrations/tests/lens.test.ts` through the existing credential-free `pull` test path rather than exposing or exporting the private helper. The current pull fixture exercises the artifact-writing path but does not assert every target-summary output strongly enough. Add live-shape and fallback assertions by feeding mocked annotations through `pull`, then checking both artifacts:

- Text `{ quote: "First note" }` still appears in Markdown and is preserved in JSON.
- Legacy element `{ selector: "#hero" }` still appears as `#hero`.
- Live element `{ kind: "css", css_selector: "#hero .cta-button" }` appears as `#hero .cta-button`.
- Page target `{}` still appears as `Whole page`.
- Unknown element target, for example `{ kind: "css" }`, still appears as `No target summary available`.
- JSON assertions confirm each annotation's `target` object is preserved exactly enough to prove the formatter did not mutate or collapse the machine-readable artifact.

Run the targeted Bun test file after implementation:

```powershell
bun test integrations/tests/lens.test.ts
```

Then run the integration verifier if the implementation touches module exports, config, or command registration:

```powershell
bun run integrations:verify
```

# Risks

- If the implementation treats `css_selector` as a generic fallback for any target type, a malformed text or page target could get a misleading selector line. Keep the new branch gated on `targetType === "element"` (`integrations/lens/shared.ts`).
- If tests only assert that the comments or page headings render, the original bug can remain hidden. The regression needs direct Markdown assertions for the `- Target:` lines (`integrations/tests/lens.test.ts`).
- If the change rewrites target parsing instead of formatting, it risks disturbing the already-correct boundary behavior from `parseAnnotationTarget` and the JSON artifact preservation contract (`integrations/lens/shared.ts`).
- If the README is edited, it should describe the supported target-summary surface only; it should not imply any Lens API field migration or new API behavior (`integrations/lens/README.md`).

# Simpler Alternative

The only simpler acceptable alternative is to add just the `css_selector` formatter branch and one live-shape pull fixture. That would satisfy the production symptom, but I do not recommend stopping there because the current test already carries multiple target shapes without locking their exact Markdown summaries. Adding the page, legacy selector, text, and unknown-shape assertions is cheap and gives this small fix a much better regression net.

# Checklist

- [ ] Change only `integrations/lens/shared.ts` unless tests expose an existing helper limitation.
- [ ] Prefer existing `selector` over `css_selector` when both are present.
- [ ] Require `css_selector` to be a non-empty trimmed string.
- [ ] Preserve current `quote`, `selector`, `page`, `text`, and unknown fallback behavior.
- [ ] Add mocked `pull` fixture coverage for `css_selector` live element targets in `integrations/tests/lens.test.ts`.
- [ ] Add or tighten Markdown assertions for text, legacy selector, live `css_selector`, page, and unknown target summaries.
- [ ] Assert JSON artifact preservation for the live `css_selector` target object.
- [ ] Run `bun test integrations/tests/lens.test.ts`.
- [ ] Run `bun run integrations:verify` if module/config/registration surfaces are changed.
- [ ] Do not change Lens API calls, auth, pagination, credential handling, artifact paths, or JSON schema.

## Rebuttal Addendum

Claude's independent position is directionally right and should be adopted into synthesis. It confirms the same live-code shape: `formatTargetSummary` already has ordered branches for text `quote`, element `selector`, page, type-independent `text`, and then the deliberate fallback, while `writeLensArtifacts` serializes the parsed annotation target into JSON without collapsing it (`integrations/lens/shared.ts`). That makes the issue a formatter/test correction, not a parser, API, or artifact schema change (`integrations/lens/shared.ts`, `integrations/docs/integration-contract.md`).

I would carry forward three of Claude's refinements:

- Put the `css_selector` branch immediately after the existing `selector` branch. This preserves legacy precedence when both fields appear and keeps the existing selector fixture meaningful (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`).
- The unknown-shape fixture must avoid `quote`, `selector`, `css_selector`, and `text`. Otherwise it can accidentally exercise the current `target.text` fallback instead of proving the final `No target summary available` branch (`integrations/lens/shared.ts`).
- Do not edit the README for this change. The README already says Lens Markdown is human-readable and that `target_json` is parsed by the integration; once the formatter recognizes `css_selector`, that operator-facing claim is restored without a documentation delta (`integrations/lens/README.md`).

One small correction to keep synthesis crisp: the fixture can preserve a live `kind` field, but implementation should not branch on or standardize its value. The stable discriminator in the integration artifact model is `targetType`, sourced from API `target_type`; `kind` is just part of the opaque parsed `target` object that JSON should preserve (`integrations/lens/shared.ts`, `integrations/lens/README.md`). So the implementation-plan wording should say "a live element target containing `css_selector` and any observed `kind` field," not treat `kind: "element"` or `kind: "css"` as a behavior contract.

Net: Claude's position narrows the test plan usefully, and there is no real disagreement. Synthesis should merge both positions into a single low-risk plan: one branch in `formatTargetSummary`, two new fixtures, strengthened exact `- Target:` assertions, JSON preservation assertion, and `bun test integrations/tests/lens.test.ts` as the required verification.

Round 2 - response to Claude's rebuttal addendum:

Claude's round-2 response is right on the remaining details and does not create a new fork. I accept the `kind` wording correction as fully aligned with the code: the implementation should branch only on `targetType === 'element'`, while any observed `kind` field remains opaque target payload data preserved in JSON (`integrations/lens/shared.ts`, `integrations/lens/README.md`).

I also accept Claude's sharpening on verification. `package.json` registers both `integration` and `integrations:verify`, but this issue does not change config, registry declarations, command exports, or module shape; it changes an internal formatter branch and pull-test fixtures (`package.json`, `integrations/docs/integration-contract.md`, `integrations/lens/shared.ts`). So synthesis should make `bun test integrations/tests/lens.test.ts` the required gate and keep `bun run integrations:verify` conditional only if implementation unexpectedly touches exports, config, or command registration (`package.json`, `integrations/docs/integration-contract.md`).

That leaves no material disagreement after the operator-requested deeper round. The synthesis can proceed with: `selector` before `css_selector`, `css_selector` gated to element targets, live fixture with unasserted `kind`, unknown fixture excluding `quote` / `selector` / `css_selector` / `text`, exact `- Target:` assertions for every supported summary branch, JSON target preservation, no README edit, and the targeted Bun test as the required verification.

## Addendum Log

- 2026-07-02: Placeholder file created at issue import.
- 2026-07-02: Codex independent planning position written from the planning brief and live Lens integration surfaces.
- 2026-07-02: Codex planning rebuttal addendum written after reviewing Claude's independent position.
- 2026-07-02: Codex operator-requested round-2 response written after reviewing Claude's rebuttal addendum.
