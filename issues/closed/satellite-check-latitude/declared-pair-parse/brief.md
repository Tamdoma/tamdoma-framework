# Brief: declared-pair-parse

## What

The satellite audit's token parse stops halting when a declared surface x text-role colour pair is below 4.5:1. It still rejects malformed tokens. Contrast is then judged only where it is real: on the rendered page.

Today `parseScheme` in `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` calls `validateSchemeContrast`, which throws for every surface x role pair under 4.5, used or not. `readContrastTokenModel` in `audit-core.ts` turns that throw into a `CONTRAST_BACKGROUND_UNRESOLVED` halt before any page is measured. After this leaf, that throw keeps only its opaque-surface check.

## Why

Model-written palettes (`design-satellite-homepage`) are probabilistic. A pair no page renders cannot hurt a visitor, yet it stops a paid build. The operator's rule (#389): "only fail when something real breaks". The leaf `homepage-chain-recording` already removes the audit's declared pair table (C2) and margin (C1) on its branch; this parse check is a fourth copy of the same rule that its branch keeps.

## Done-criteria

1. The audit's token parse (the `readContrastTokenModel` path) accepts a token file whose declared surface x role pair is below 4.5:1 in either scheme, and returns that pair's colours to rendered measurement unchanged.
2. It still halts, with today's codes, on a translucent surface, a missing or unknown role reference and an unparsable colour.
3. Rendered text measuring below 4.5:1 (3:1 for large text) still halts `CONTRAST_BELOW_AA` naming the element.
