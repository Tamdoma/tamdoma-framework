# Position

Codex's implementation position is to treat the planning synthesis as the execution contract and turn the currently pending implementation brief into a staged, low-surface patch before any code execution. The implementation phase should not reopen the planning decisions: keep the repair inside `dev-lens-connector`, make the generator's default output polished and deterministic, add one closed optional `gallery_presentation` input, pass `--round` and `--presentation <path>` through publish, and update the existing fixture runner and docs surfaces rather than adding a new review-gallery subsystem.

The live implementation target is small but cross-contract: `generateGalleryHtml` currently accepts only `variantFiles` and `title`, emits a bare `<ul>` gallery, and is imported by the connector fixture runner, so changing the generator signature must be coordinated with verifier updates in the same patch. `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`

The publish subroutine already owns round resolution, gallery generation, upload composition, identity round-trip, and durable round-state writes, so the new round and presentation inputs belong there instead of in a parallel caller or a hand-edit lane. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The handoff schema closes `inputs` with `additionalProperties: false`, which means `gallery_presentation` must be added explicitly as a closed schema property and mirrored by the generator's local typed parser at the CLI boundary. `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`

The skill frontmatter currently exposes `gallery_title` as the only optional publish input and the invariants promise an inert generated gallery, so the implementation must update both the input contract and the inertness wording in the skill body. `.claude/skills/dev-lens-connector/SKILL.md`

The fixture runner is the executable owner of connector gates and already covers gallery determinism, link coverage, identity markers, and the current `/lens|widget/i` inertness proxy; implementation should extend that runner rather than create a second test path. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`

# Recommended Direction

Implement in four ordered slices:

1. Contract slice: add the closed `gallery_presentation` schema and update `SKILL.md` plus `publish.md` prose/dispatch shape before touching the visual template. This makes the intended boundary visible first and prevents a polished generator from drifting away from handoff validation.
2. Generator slice: add typed presentation types, a boundary parser, `deriveVariantDisplay(file, sortIndex, overrides)`, `preview: iframe | static`, exact-filename `display_names` validation, round rendering, and the new review-hub template. Keep `listVariantFiles` sorted behavior and keep output as a pure string transform. `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`
3. Publish slice: serialize presentation JSON outside the publish/upload directory and pass `--round <N>` plus `--presentation <path>` to the generator. Step 3 mirrors the complete serving set and prunes remote-only files, so the serialized presentation input must not land in the upload directory unless it is intentionally part of the served asset set. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
4. Verification slice: update the existing fixture runner for default gallery, presentation gallery, static preview, one-variant layout, rejected unknown presentation field, rejected unknown `display_names` key, structural `data-` hooks, signature-based inertness, no JSON in the upload set, and determinism. The repo script for this runner is `test:lens-connector`. `package.json`

For parser shape, I recommend a local TypeScript boundary parser inside `generate-gallery.ts`, not importing a JSON Schema engine into the generator. The handoff schema remains the external contract; the parser validates only the fields the generator consumes and fails with exit 2 on invalid presentation input. `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`

For markup shape, commit to one structural card contract: each variant card is the real link, `<a href="./<file>" data-variant-card>`, with a preview pane inside it. That preserves the publish identity marker's greppable `href="./<file>"` shape and avoids nested interactive elements. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

# Risks

The main regression risk is breaking the existing identity round-trip while improving the visual design. Publish Step 5 checks served bytes for the gallery title and a variant link marker, so `gallery_title` must remain rendered verbatim and each real anchor must keep the literal `href="./<file>"` marker shape. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The second risk is schema/parser drift. Because the JSON Schema and generator parser will be two local contract surfaces, the implementation should add verifier cases that prove accepted presentation input works and unknown fields fail. `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`

The third risk is false-positive inertness testing. The current fixture blocks visible words with `/lens|widget/i`; replacing it with signature checks for zero `<script>`, zero CSP meta, and no `lens.tamdoma.ai/widget.js` reference matches the live invariant without banning legitimate copy. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`

The fourth risk is accidentally uploading the temporary presentation JSON. Publish Step 3 mirrors the local upload directory and prunes absent remote files, so generated control input must live outside the upload directory and the verifier should assert no `*.json` presentation artifact enters the upload set. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The fifth risk is over-styling the contract. The verifier should assert stable `data-` hooks and behavior, not class names, CSS declarations, or exact tag ordering, so future visual polish can move without rewriting the connector contract. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`

# Simpler Alternative

The only safe simpler alternative is execution ordering, not scope reduction: implement the neutral default gallery and the parser/test shell first, then layer branded `gallery_presentation` fields inside the same patch before synthesis marks the issue ready. Dropping `gallery_presentation`, static preview, or schema parity would contradict the synthesized planning decision rather than simplify implementation.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says `Pending` and instead uses the planning synthesis as the execution contract.
- [ ] Update `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` with a closed optional `gallery_presentation` object under `inputs`.
- [ ] Update `.claude/skills/dev-lens-connector/SKILL.md` publish inputs and gallery invariants.
- [ ] Update `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 2 to serialize presentation JSON outside `<publish_dir>` and invoke `generate-gallery.ts` with `--round` and optional `--presentation`.
- [ ] Refactor `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` around explicit presentation types, pure helpers, deterministic validation, escaped output, one committed card shape, and zero script/CSP output.
- [ ] Preserve `listVariantFiles` sorted filename behavior and exported generator availability for the fixture runner.
- [ ] Add `deriveVariantDisplay(file, sortIndex, overrides)` and cover exact-filename overrides plus fallback humanization.
- [ ] Add `preview: iframe` default and `preview: static` deterministic degraded mode with no runtime detection script.
- [ ] Keep `gallery_title` as the single headline and identity marker; do not add a replacing `headline` presentation field.
- [ ] Update `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` for structural hooks, determinism, real anchors, inertness signatures, one-variant, static preview, accepted presentation, rejected unknown field, rejected unknown display-name key, and no JSON in upload set.
- [ ] Update `.claude/docs/reference-index.md` for the new generator contract after the live behavior changes.
- [ ] Run `bun run test:lens-connector`.
- [ ] Run `bun run hooks:typecheck` if TypeScript signatures, imports, or shared compiler-covered surfaces change.

## Rebuttal Addendum

Claude's implementation position is directionally strong on execution mechanics: keep the parser, presentation types, and `deriveVariantDisplay` in `generate-gallery.ts`; require `--round` at the CLI because publish resolves the round before gallery generation; validate presentation values at the external JSON boundary before emitting them into HTML or CSS contexts; and use fixed emission order for token-derived CSS so JSON key order cannot leak into output bytes. Those refinements fit the planning synthesis and should be carried into the execution brief. `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`

The highest-value addition is Claude's CSS-context warning. My initial position said the local parser should mirror the closed schema and fail on invalid presentation input, but it did not spell out that color and font values are emitted inside `<style>`, where HTML escaping is not enough. The implementation plan should explicitly require boundary validation for CSS-context values, logo paths, and presentation text before the template emits them, with rejected fixture probes for at least one style-breakout-shaped token. `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`

I also agree that `--round` should be required rather than defaulted. The publish subroutine already determines the round in Step 1 and dispatches the generator in Step 2, so a missing `--round` is a caller error, not a state the generator should paper over. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The material disagreement is the proposed durable `round-NNN/gallery-presentation.json` artifact via `writeRoundArtifact`. The planning synthesis only requires the presentation JSON file to live outside `<publish_dir>` so Step 3 does not upload or prune it as served content; it does not require a new durable review-state artifact. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The live helper is also not currently name-agnostic: `writeRoundArtifact` accepts only `publish`, `annotations`, or `resolve` as its artifact name, and `ReviewRoundState` only models those three path fields. Making `gallery-presentation` durable would therefore require changing the review-state type contract and the SKILL.md Review State prose, not simply calling an existing arbitrary-artifact primitive. `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts`

That added review-state surface is not needed to satisfy the issue. The root cause is a generated gallery that is not client-presentable and cannot consume structured presentation facts; the fix should keep the presentation file as generator input outside the upload directory, prove no JSON enters the materialized publish directory, and avoid widening durable round state unless the implementation synthesis deliberately chooses that as scope. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

So my rebuttal recommendation is: adopt Claude's generator-boundary strictness, required `--round`, fixed token order, and materialized-publish-dir no-JSON fixture; reject the durable `gallery-presentation.json` review-state artifact unless synthesis explicitly rewrites the implementation plan to include the necessary `review-state.ts`, SKILL.md Review State, and fixture changes. The smaller path honors the planning decision without adding a fourth review-state artifact contract. `.claude/skills/dev-lens-connector/SKILL.md`

## Addendum Log

- 2026-07-09: Scaffold created during seed import.
- 2026-07-09: Codex independent implementation position written from the pending implementation brief plus synthesized planning decision.
- 2026-07-09: Codex implementation rebuttal written against Claude's independent implementation position.
