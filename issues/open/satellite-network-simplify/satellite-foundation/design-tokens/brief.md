# Brief: design-tokens

## What
A versioned script writes each site's `05-design-system/tokens.yaml` from its frozen persona, in the shape of `pattern-tokens-template.yaml`. By construction, with margin, it solves every colour pair in one pair table, in every emitted scheme.

(F) The pair table is the single list of colour pairs a satellite page may show. It holds the text pairs, the Q9 non-text pairs and (F) the Q34 hover and focus pairs. The renderer may emit a colour rule only for a pair in this table (satellite-build).

(F) This leaf is the token script and the pair table only. The fixture network runs the script real in place of the recorded tokens.

## Why
- **Tokens:** today the per-site design-system phase is a model session for work a script does by construction.
- **Non-text contrast:** nothing checks it. The template carries `brand.accent`, `brand.accentHover`, `brand.onAccent` and `border.default` (pattern-tokens-template.yaml:151-157, 176-182), and no pair covers them.
- (F) **State colours:** link hover and button hover use `brand.accentHover`, and nothing proves those as text pairs. The template has no focus colour (`accessibility.focus` holds only ring width and offset, :197-199), so the focus ring colour must be named once.

## Done-criteria
1. The same persona gives byte-identical `tokens.yaml`, and the generator version is recorded in the token file's meta. The output is `tokens.yaml` only, with no `chosen-ds.json`. It passes `verify-token-contrast.ts --stamp` followed by `--verify`, `parseContrastTokens`, and `loadSatelliteTokens` (the image bootstrap's loader, called by verify-satellite-tokens.mjs).
2. `SATELLITE_COLOUR_PAIRS` (design.md) lists these pairs, and every one meets its minimum plus one named margin constant in every emitted scheme:
   - each surface against each text role, through `surface_foreground`: 4.5:1
   - `brand.accent` against each surface: 3:1
   - `brand.onAccent` against `brand.accent`: 4.5:1
   - `brand.accentHover` against each surface: 3:1
   - `border.default` against each surface: 3:1
   - (F) hover: link text `brand.accentHover` against each surface: 4.5:1
   - (F) hover: `brand.onAccent` against `brand.accentHover`: 4.5:1
   - (F) focus: the focus ring `brand.accent` against each surface: 3:1

   Surfaces are opaque.
3. A sweep of at least 1000 seeds passes criterion 2 and reports the smallest margin found. The sweep covers every archetype and temperament, `theme_mode` light, dark and both, and hues near yellow and cyan.
4. `checkSatellitePairs` (design.md) returns one finding per failing pair and scheme, and the token script calls it before writing. Negative tests:
   - accent at 2.9:1 against `card` fails and names the pair
   - `onAccent` at 4.4:1 against `accent` fails
   - (F) `accentHover` at 4.4:1 against `elevated` fails as link hover text
   - (F) `onAccent` at 4.4:1 against `accentHover` fails
   - a missing `border.default` fails
5. `parseContrastTokens` and the brand-tokens path stay unchanged, and the existing `test:token-contrast` fixtures pass unedited.
6. In the fixture network the tokens step runs real, and its recorded outputs are deleted. Image bootstrap and every later consumer pass unchanged.
7. `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
None.
