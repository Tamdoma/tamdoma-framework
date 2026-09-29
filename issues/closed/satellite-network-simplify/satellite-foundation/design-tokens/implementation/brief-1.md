# Brief 1: pair table + check in contrast-core.ts

## 1. Goal

Implement plan D1/D2: the `SATELLITE_COLOUR_PAIRS` pair table, margin constant, and
`checkSatellitePairs` in `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`.
Additive only; existing behavior unchanged.

## 2. Numbered acceptance criteria

1. `SATELLITE_COLOUR_PAIRS` has 32 rows: 15 text + 10 rest non-text + 4 hover + 3 focus,
   exactly the rows in section 4.
2. `checkSatellitePairs` returns `[]` for a tokens value whose every pair meets
   `min + SATELLITE_CONTRAST_MARGIN` in every required scheme.
3. `checkSatellitePairs` returns one `PairFinding` per failing pair and scheme, each
   naming scheme, pair (`use`/`state`/tokens), measured ratio, required ratio.
4. Structural defects (missing `border.default`, bad `theme_mode`, wrong keys,
   unparseable color) throw with a message naming the field.
5. `parseContrastTokens`, `validateSchemeContrast`, `isLargeText`, and every other
   existing export behave exactly as before (no edits to existing function bodies).
6. `bun run test:token-contrast` still passes unmodified.

## 3. Read-first list

- Worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-tokens`,
  file `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (full read;
  copy the `asMap`/`assertExactKeys`/`schemeValue` strict-parse pattern and the
  composite-then-`contrastRatio` measurement pattern from `validateSchemeContrast`).
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`
  (token shape: `surface_foreground`, `brand.accent/accentHover/onAccent`, `border.default`).
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap.

## 4. Change list and needed interfaces

One file: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`.
Append new code; export the existing private `YamlValue` type (additive). You may also
export the private `themeMode` helper if needed; no other existing line changes.

```ts
export const SATELLITE_CONTRAST_MARGIN: number; // 0.5
export type ColourState = 'rest' | 'hover' | 'focus';
export type ColourToken = `surface.${SurfaceRole}` | `text.${'primary'|'secondary'|'muted'|'inverse'}`
  | 'border.default' | `brand.${'accent'|'accentHover'|'onAccent'}`;
export interface ColourPair { state: ColourState; use: string; foreground: ColourToken; background: ColourToken; min: 3 | 4.5 }
export const SATELLITE_COLOUR_PAIRS: readonly ColourPair[];
export interface PairFinding { scheme: Scheme; pair: ColourPair; ratio: number; required: number }
export function checkSatellitePairs(value: YamlValue): PairFinding[];
```

Table rows (`S` = each of base, card, elevated; `required` = `min + SATELLITE_CONTRAST_MARGIN`):
- rest text (15): per S, (use body, fg text.primary, 4.5), (heading, text.primary, 4.5),
  (muted, text.muted, 4.5), (link, brand.accent, 4.5), (inverse, text.inverse, 4.5).
- rest non-text: per S (accent-indicator, brand.accent, 3); (button, brand.onAccent on
  brand.accent, 4.5) single row; per S (button-fill, brand.accentHover, 3); per S
  (divider, border.default, 3).
- hover: per S (link, brand.accentHover, 4.5); (button, brand.onAccent on
  brand.accentHover, 4.5) single row.
- focus: per S (focus-ring, brand.accent, 3).

Check semantics: required schemes from `meta.theme_mode` (both -> light+dark). Resolve
text-role rows (`use` in body/heading/muted/link/inverse) through the file's
`surface_foreground[S][use]` map for the pair's background surface (same reduce pattern
as `schemeValue`); resolve all other rows as direct token paths. Assert exact keys for
`surface`, `surface_foreground`, and per-surface roles. Composite foreground over
background, then `contrastRatio`; background alpha !== 1 is a finding. Ratio below
`required` is a finding. Never silently skip a row.

## 5. Do-not, reasons and exceptions

- Do not edit any existing function body: criterion C5 requires `parseContrastTokens`
  and the text-check behavior unchanged; additive exports only. Exception: none.
- Do not touch `isLargeText` (:217-218 threshold fix belongs to satellite-build).
  Exception: none.
- Do not add a second luminance/contrast implementation: reuse `contrastRatio`/
  `parseColor`/`compositeColor`. Exception: none.
- Do not invent extra pairs or change row thresholds: satellite-build imports this
  table verbatim. Exception: a revised brief from B.
- On any conflict between this brief and the landed code, return a mismatch with
  evidence instead of changing scope or an interface; the exception is a revised brief
  from B authorizing that change.
- Restated: no existing-body edits (C5), no threshold fix (satellite-build owns it), no
  new contrast math (single implementation), no table drift (downstream import); mismatch
  over improvisation unless B revises the brief.

## 6. Ordered steps

1. Read contrast-core.ts fully; note private helpers to reuse (file, C5).
2. Append D1/D2 code per section 4 (file, C1-C4).
3. Red/green with a temporary probe script (deleted afterwards): assert 32 rows;
   assert a crafted good value returns `[]`; assert a value with accent 2.9 vs card
   returns a finding naming the pair; assert missing `border.default` throws (C1-C4).
4. Run `bun run test:token-contrast` (C6) and the section 7 command.
5. Delete the probe script.

Advisory size: 1 file, under 6 turns; work clearly beyond it returns a mismatch, not
a hard cutoff.

## 7. Commands

From the worktree root only:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Plus the unit checks named in step 3-4 (`bun run test:token-contrast`, temporary probe).
Do not run the full suite; B runs it after the last worker.

## 8. Done-when, evidence and report

Done when C1-C6 hold with pasted probe output (before delete) and command results.
The durable check for this unit lands in brief 2's `--self-test`; say so explicitly.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
