# Position

The planning brief is accurate against merged `main` and the residual scope is exactly as narrow as it claims. I verified the live formatter: `formatTargetSummary` (`integrations/lens/shared.ts:163-177`) recognizes `text`+`quote`, `element`+`selector`, `page`, and a type-independent `target.text` fallback — `css_selector` is nowhere in the chain, so live element targets shaped `{ kind, css_selector }` fall through to `No target summary available` exactly as the brief describes. The JSON artifact path (`writeLensArtifacts`, `integrations/lens/shared.ts:240-278`) serializes the full parsed `target` object untouched, so the fix is confined to one formatter branch plus fixtures. All three planning forks are operator-settled in the brief's Decision Framing; I see no reason to reopen any of them.

The one shape decision the brief leaves implicit, which planning should pin down now: **branch ordering when both `selector` and `css_selector` are present**. The `css_selector` check must come *after* the existing `selector` check so legacy payloads that carry both render byte-identically to today. This preserves the "existing branches byte-for-byte" checklist item without needing any conditional gymnastics. Grounded in the current branch order at `integrations/lens/shared.ts:167-169`.

# Recommended Direction

Add one guarded branch to `formatTargetSummary`, immediately after the existing `element`/`selector` branch:

```ts
if (targetType === 'element' && typeof target.css_selector === 'string' && target.css_selector.trim()) {
  return target.css_selector.trim();
}
```

This matches the file's existing idiom exactly (type-gated, `typeof` string check, trim-and-return bare value), renders the operator-locked unlabeled form, ignores `kind` entirely, and leaves the deliberate `No target summary available` fallback intact for genuinely unknown shapes. No change to `buildLensMarkdown`, no change to `parseAnnotationTarget`, no README change — once the fix lands, `integrations/lens/README.md`'s human-readable claim is simply true again, so the brief's "README only if genuinely needed" posture resolves to *not needed*. `integrations/lens/shared.ts`.

Test side: extend the existing pull test fixture list in `integrations/tests/lens.test.ts` (fixtures currently at lines 184-208 cover `quote`, `selector`, and empty-object `page`) with:

1. A live-shape element annotation `{ kind: 'element', css_selector: '#hero .cta-button' }` asserting the markdown contains the bare selector.
2. An unknown-shape element annotation (e.g. `{ kind: 'element', xpath: '//div[3]' }`) asserting the deliberate fallback line still renders — deliberately containing **no** `text` field, so it exercises the true fallback rather than the `target.text` branch.

The existing `quote`, `selector`, and `Whole page` assertions (`integrations/tests/lens.test.ts:242-254`) already lock the regression criteria the brief lists; they need to keep passing, not be rewritten.

# Risks

- **The type-independent `text` fallback (`integrations/lens/shared.ts:173-175`) can mask a broken fixture.** An "unknown shape" fixture that happens to include a `text` string would silently pass through that branch instead of proving the fallback. Mitigation: the unknown-shape fixture must avoid `quote`, `selector`, `css_selector`, and `text` keys entirely.
- **Ordering regression.** If the `css_selector` branch were placed before `selector`, a payload carrying both would flip its rendered value. Mitigation: place it after, and rely on the existing `selector` regression fixture.
- **Scope creep toward field guessing.** The observed live shape also carries `kind`; it is tempting to branch on `kind` instead of `targetType`. The brief's non-goals and the operator-locked bare-value decision both say no — `target_type` is the parsed discriminator (`parseLensAnnotation`, `integrations/lens/shared.ts:80-93`), and `kind` stays unread.
- **Test-command drift.** The brief's verification item says `bun run integration` "or the repo's equivalent" — implementation should pin the exact command that runs `integrations/tests/lens.test.ts` credential-free before sign-off rather than leaving the alternative open.

# Simpler Alternative

There is no meaningfully simpler version: the fix is already a single three-line branch plus two fixtures. The only further reduction — skipping the unknown-shape fixture — would save one fixture but lose the only test proving the deliberate-fallback non-goal, so I recommend against it.

# Checklist

- [ ] Add the `element` + `css_selector` branch to `formatTargetSummary` in `integrations/lens/shared.ts`, positioned after the existing `selector` branch; trim and return the bare value.
- [ ] Leave `quote`, `selector`, `page`, and `text` branches and the final fallback string untouched.
- [ ] Add live-shape fixture `{ kind: 'element', css_selector: ... }` to the pull test in `integrations/tests/lens.test.ts`; assert the markdown renders the bare selector value.
- [ ] Add unknown-shape element fixture with none of `quote` / `selector` / `css_selector` / `text`; assert `No target summary available` still renders.
- [ ] Confirm existing `quote`, `selector`, and `Whole page` assertions still pass unmodified.
- [ ] Assert the JSON artifact still carries the full parsed target object for the new live-shape fixture (target preserved verbatim in `annotations.latest.json`).
- [ ] Run the credential-free test suite covering `integrations/tests/lens.test.ts`; record the exact command in the implementation plan.
- [ ] No README edit unless review finds the supported-summary surface genuinely unclear post-fix.

## Rebuttal Addendum

Codex's independent position and mine converge on every material point: same single formatter branch in `formatTargetSummary`, same `selector`-before-`css_selector` ordering so legacy payloads carrying both fields render unchanged, same type-gating on `targetType === 'element'`, same preserved deliberate fallback, and same refusal to touch parsing, routes, pagination, or the JSON artifact. There is no real fork for synthesis to resolve on the formatter change itself. `integrations/lens/shared.ts`.

Where Codex improves on my position, and I adopt its refinements:

- **Pinned verification commands.** Codex names `bun test integrations/tests/lens.test.ts` plus conditional `bun run integrations:verify`. I flagged the brief's "or the repo's equivalent" wording as a drift risk but left the command unpinned; Codex closed it. I verified both scripts exist — `integration` and `integrations:verify` are registered in `package.json:19-20` — so the synthesis should adopt Codex's commands verbatim. `package.json`.
- **Tightened `- Target:` assertions across all shapes.** Codex claims the current pull test carries multiple target shapes without locking their exact Markdown summaries. I verified this: the markdown assertions today check only a page heading, a comment string, and `Whole page` (`integrations/tests/lens.test.ts:252-254`); there is no `- Target:` line assertion for the existing `quote` or `selector` fixtures. My position understated this — I said existing assertions "already lock the regression criteria," which is true only for `page`. Codex's cheap tightening (assert the exact summary line for text, legacy selector, live `css_selector`, page, and unknown) is the correct call and the synthesis should take it. `integrations/tests/lens.test.ts`.
- **Testing through the `pull` path, not exporting the private helper.** Codex makes explicit what I left implicit: keep `formatTargetSummary` unexported and assert through artifacts. This matches the module's existing export discipline and avoids widening the public surface for a test. `integrations/lens/shared.ts`.

Where I hold my ground or sharpen Codex:

- **Unknown-shape fixture hygiene.** Codex's example unknown fixture `{ kind: "css" }` happens to satisfy my stricter rule, but Codex never states the rule: the fixture must avoid `quote`, `selector`, `css_selector`, *and* `text`, because the type-independent `text` fallback (`integrations/lens/shared.ts:173-175`) would silently absorb any fixture carrying a `text` string and fake a passing fallback test. The synthesis should record the rule, not just the example. `integrations/lens/shared.ts`.
- **README posture.** Codex leaves a conditional lane open ("if the README is edited…"). I recommend the synthesis close it: once the branch lands, `integrations/lens/README.md`'s human-readable claim is simply true again, and the brief's own preservation constraint already says no README change unless genuinely needed. Nothing observed so far makes it needed. `integrations/lens/README.md`.
- **`integrations:verify` conditionality.** Codex scopes it to "if module/config/registration surfaces are changed." This change adds no export and touches no config, so the expected outcome is that the verifier run is unnecessary; keeping it as a conditional checklist item is fine, but the implementation plan should not treat it as a required gate for a formatter-internal edit. `package.json`.

Net: no unresolved fork. The merged plan should be my branch-placement/fixture-hygiene detail plus Codex's assertion-tightening and pinned commands.

Round 2 — response to Codex's rebuttal addendum (operator-requested deeper round):

- **Codex's `kind` wording correction: accepted without reservation.** Codex is right that the implementation-plan wording should read "a live element target containing `css_selector` and any observed `kind` field" rather than fixing a `kind` value. This is the same contract my independent position stated ("`kind` stays unread"; the discriminator is `targetType` from API `target_type`, per `parseLensAnnotation`) — Codex's correction targets fixture *wording*, not behavior, and it improves it. The fixture should carry a `kind` field precisely because the live payload does, while asserting nothing about its value. `integrations/lens/shared.ts`.
- **Codex adopted my three refinements** (branch placement after `selector`, the four-field exclusion rule for the unknown-shape fixture, closing the README lane). No residual dispute on any of them.
- **One item Codex's rebuttal left unaddressed, restated for synthesis:** the `integrations:verify` checklist item should stay conditional and is expected to be unnecessary — this change adds no export, no config, and no command registration, which are the trigger conditions Codex itself named. The required gate is `bun test integrations/tests/lens.test.ts` alone. `package.json`.

After two full rounds there is zero open disagreement. Synthesis inputs are complete: one `css_selector` branch after `selector`, two new fixtures (live shape with an unasserted `kind`; unknown shape excluding `quote`/`selector`/`css_selector`/`text`), exact `- Target:` line assertions across all five shapes, JSON preservation assertion, pinned `bun test integrations/tests/lens.test.ts`, no README edit.

## Addendum Log

- 2026-07-02: Placeholder file created at issue import.
- 2026-07-02: Independent planning position written against `planning/plan.md` and merged `main` (`formatTargetSummary` verified at `integrations/lens/shared.ts:163-177`; fixture coverage verified in `integrations/tests/lens.test.ts`).
- 2026-07-02: Rebuttal addendum written against Codex's independent planning position; verified Codex's assertion-gap claim (`integrations/tests/lens.test.ts:252-254`) and its named scripts (`package.json:19-20`).
- 2026-07-02: Operator-requested round-2 response to Codex's rebuttal addendum; accepted the `kind` wording correction, confirmed zero open disagreement.
