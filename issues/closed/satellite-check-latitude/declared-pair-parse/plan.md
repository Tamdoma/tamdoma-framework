# Plan: declared-pair-parse

Debate: off (`debate: no`). Direct synthesis from brief and design.

## Decisions

- D1 (design Q1, verbatim): `validateSchemeContrast` keeps only its opaque-surface check. Delete the inner `textRoles` loop that computes `compositeColor`/`contrastRatio` and throws `contrast < 4.5`. The function keeps its name and signature; the surface opacity throw stays verbatim.
- D2 (test-pinning fork): re-pin `unsampled page role rejects a 1:1 token pair` in `test/run-fixtures.ts` from `CONTRAST_BACKGROUND_UNRESOLVED` to `CONTRAST_BELOW_AA`. The 1:1 muted pair now parses; the still-live pair table (`checkSatellitePairs`, removed by `homepage-chain-recording`) reports it. Exact propagation is the contract, so the expected code moves, the case stays.
- D3: new fixture case `token parse accepts a declared pair below 4.5 and passes its colours through` in `test/run-fixtures.ts`, running light and dark variants: mutate a `site-1`/`site-2` `tokens.yaml` so `elevated.muted` resolves to a <4.5 colour (`#9a9a9a` on `#eeeeee` light, `#7a7a7a` on `#333333` dark), assert `parseContrastTokens` returns the model with the declared colour unchanged, then assert `runPerSite` halts `CONTRAST_BELOW_AA` with the pair-table finding carrying the same computed ratio (proves the colours reached the measurement path unmodified).
- D4: new fixture case `token parse keeps opaque surface, reference and colour throws`: `runPerSite` on a translucent `surface.base` still halts `CONTRAST_BACKGROUND_UNRESOLVED` (the `readContrastTokenModel` wrapper), plus parse-level assertions that a missing role key, an unknown role reference and an unparsable colour still throw their current messages.
- D5: strengthen `CONTRAST_BELOW_AA dark foreground/background desync` to assert the finding names selector `p` with `measuredRatio < 4.5` (criterion 3's "naming the element"). Caught by `Test-Change` trailer; no other expectation in that case changes.
- D6 (design open-for-plan, resolved): `design-create-design-system/scripts/verify-token-contrast.ts` imports only `parseColor`/`YamlValue` from `contrast-core`; its own `verifySchemePairs` checks shape and opacity, never ratios. Other `parseContrastTokens` consumers: `generate-satellite-tokens.ts` calls it only on freshly generated valid output; `test/run-fixtures.ts` imports it unused until this leaf; `dev-render-satellite/renderers/*/render.js` are frozen bundles with their own copies, not imports. No importer relied on the ratio throw.
- D7: no doc changes. `design-satellite-homepage/subroutines/units/site-design.md` states no declared pair ratio; audit `SKILL.md:62` describes rendered-text AA checks, still true.

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (`parseScheme`, `validateSchemeContrast` ~line 201)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`readContrastTokenModel` ~1474, `assertSatellitePairs` ~1483, `checkRenderedContrast` ~1586)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`schemeYaml` ~583, contrast halt cases ~3029-3160)
- `docs/reference-index.md`; `learnings/LESSONS.md` (no applicable contrast lesson)
- Brief/design: `issues/open/satellite-check-latitude/declared-pair-parse/{brief,design}.md`

## Interfaces

Unchanged: `validateSchemeContrast(tokens: SchemeTokens): void`, `parseContrastTokens(value: YamlValue): ContrastTokenModel`. Changed state: `parseContrastTokens` returns a model for palettes it used to reject; callers already handle that type.

## Checklist

One unit, disjoint ownership, no shared test resource → single-unit wave → serial-solo (A implements).

### Wave 1

- U1 — `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`
  - Remove the `for (const textRole of textRoles)` block inside `validateSchemeContrast`; keep the `surface.alpha !== 1` throw.
  - Criterion: 1. Verify: `token-parse-accepts-low-pair` green; `one-to-one-token-pair` green; `token-parse-keeps-throws` green; `desync-names-element` green.
  - Shared test resource: none. Depends on: nothing (tests already committed on this branch).

## Verification

### Criterion 1 — declared <4.5 pair parses and reaches measurement unchanged

- Observation: `run-fixtures.ts --only 'token parse accepts'`; boundary `parseContrastTokens` + `checkRenderedContrast` entry; before: `validateSchemeContrast:211` throws on a declared pair; after: model returned, `runPerSite` reaches `assertSatellitePairs` whose `CONTRAST_BELOW_AA` finding reports the same ratio the test computes (`contrastRatio(fg, bg)` on the declared colours) in both schemes. Catches: a parse that still rejects or silently alters the colours.
- Command: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'token parse accepts'` — red at plan time: `check token-parse-accepts-low-pair: 1` (`implementation/check-token-parse-accepts-low-pair-1792836826060-1769625.log`, `surface_foreground.elevated.muted contrast 2.425 is below 4.5` at `validateSchemeContrast:211`). Size: minutes. Rerun: any edit to `contrast-core.ts` or `audit-core.ts`'s token path.
- Companion (D2 re-pin): `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only '1:1 token pair'` — red at plan time (`check one-to-one-token-pair: 1`, `implementation/check-one-to-one-token-pair-1792836789039-1764232.log`, still `CONTRAST_BACKGROUND_UNRESOLVED`); green after D1.

### Criterion 2 — kept failure halts with today's codes

- Observation: `runPerSite` on a translucent `surface.base` halts `CONTRAST_BACKGROUND_UNRESOLVED`; `parseContrastTokens` on missing role key, unknown reference and unparsable colour throws `keys body,heading,inverse,link,muted`, `non-empty string`, `Unsupported color`. Boundary: same as today; before/after identical by design. Catches: the opaque throw deleted with the loop, or reference/colour parsing loosened.
- Command: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'token parse keeps'` — green at plan time: `check token-parse-keeps-throws: 0` (`implementation/check-token-parse-keeps-throws-1792836785423-1763789.log`); green after. Existing `malformed dark token structure` case also stays green. Size: minutes. Rerun: same trigger.

### Criterion 3 — rendered below-AA text still halts naming the element

- Observation: `runPerSite` with recorded evidence of `p` text at <4.5 halts `CONTRAST_BELOW_AA` with a finding whose `selector` is `p` and `measuredRatio < 4.5`; the evaluator pin keeps 24px text at 2.9 ratio passing under the 3:1 large-text rule.
- Commands: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'desync'` — green at plan time (`check desync-names-element: 0`, `implementation/check-desync-names-element-1792836789420-1764564.log`); plus existing `contrast evaluator boundaries…` and `CONTRAST_BELOW_AA link on dark section` cases (unchanged). Size: minutes. Rerun: same trigger.

## Notes

- Order note: while C2 (`assertSatellitePairs`) lives on this base, a low declared pair still halts `CONTRAST_BELOW_AA` at the pair table; criterion 1 is proven at the parse boundary plus pass-through, exactly as the design directs. `homepage-chain-recording` owns C2's removal.
- Accepted gap, unproven by this leaf: hover/focus declared contrast (design Q3); a whole audited build passing an unused low pair (needs C2 removal).
- Concurrent work: `homepage-chain-recording` edits `audit-core.ts` and `test/run-fixtures.ts` on its branch; rebase conflicts resolve at merge, not by ordering.
- Env: `akrogon status` reports no missing names; nothing credential-bound in this leaf.
