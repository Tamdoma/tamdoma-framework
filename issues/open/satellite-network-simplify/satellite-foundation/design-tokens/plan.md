# Plan: design-tokens (synthesis, debate off)

Direct synthesis from brief.md + design.md (state.yaml `debate: "no"`; no positions/rebuttals exist).
Base `409eb02` already contains the fixture-network runner, persona generator, and recorded fixtures below.

## Conflict note for review (design wins, flagged)

Brief criteria 1+6 jointly require: the script writes `tokens.yaml` only (no `chosen-ds.json`),
the fixture step's recorded outputs are deleted, and later consumers pass. But
`audit-core.ts` `requiredInputPaths` halts `MISSING_INPUTS` when `chosen-ds.json` is absent
(:580, :307-308), and the design excludes any `audit-core.ts` change.

Resolution: D6 deletes that one line. Rationale: criteria 1+6+7 are jointly unsatisfiable
otherwise; the exclusion's intent is preserved (no pair-table logic enters the audit;
satellite-build still owns the parser choice and the `checkSatellitePairs` call);
`designSystemSlug` already falls back to `ds-${siteId}` when the file is missing; no audit
fixture asserts `chosen-ds.json` presence (the `MISSING_INPUTS` fixture omits the image
manifest). The fallback keeps `design_system_uniqueness` green (slugs stay unique per site).

## Decisions

- D1: One named margin constant `SATELLITE_CONTRAST_MARGIN = 0.5` (ratio points) in
  `contrast-core.ts`. Every pair in `SATELLITE_COLOUR_PAIRS` must reach `min + 0.5` in every
  emitted scheme. Solver adjusts lightness until satisfied; contrast math is always
  satisfiable since the solver controls both sides.
- D2: `checkSatellitePairs(value: YamlValue): PairFinding[]` enforces `min + margin`,
  returns one finding per failing pair and scheme (`{scheme, pair, ratio, required}`),
  names the pair via `use`+`state`+`foreground`/`background`. Strict parse in the existing
  `asMap`/`assertExactKeys` style; errors on missing keys (e.g. missing `border.default`).
  Additive only: `parseContrastTokens`, `validateSchemeContrast`, `isLargeText` untouched
  (large-text fix stays excluded to satellite-build).
- D3: Pure `generateSatelliteTokens(persona: Persona): string` in
  `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts`.
  Deterministic seeded PRNG from `persona_id`; fixed key order, `sortKeys` YAML dump, no
  timestamps anywhere so the same persona gives byte-identical output. Emits the
  `pattern-tokens-template.yaml` shape: full primitive brand/neutral/semantic scales,
  semantic light/dark schemes with `surface`/`text`/`border`/`brand`
  (`accent`, `accentHover`, `onAccent`) + `surface_foreground`, empty typography shape, no
  `photo_treatment` block, `meta` carrying `name` (deterministic from persona, unique per
  site), `project` (persona `business_name`), `version: SATELLITE_TOKEN_GENERATOR_VERSION`,
  `theme_mode`. Opaque surfaces. No focus colour key; focus ring is `brand.accent`.
- D4: Same file is the CLI via `import.meta.main`: takes a network root, writes every
  site's `05-design-system/tokens.yaml`, calls `checkSatellitePairs` on the model before
  each write (refuses to write on findings), then stamps each file by spawning
  `verify-token-contrast.ts --stamp` (verifier file untouched, criterion 5).
  `verify-token-contrast.ts` digest covers only `theme_mode` + colors, so `meta.version`
  is stamp-safe.
- D5: Fixture swap per the D17 rule: `per-site-design-system` becomes `kind: script`,
  `run: real`; its executor calls the D4 CLI against the run root; delete all 8 recorded
  files (`sites/site-N/05-design-system/{tokens.yaml,chosen-ds.json}`); add
  `05-design-system/tokens.yaml` to `D13_SITE_PATHS` so the determinism compare covers the
  now-real output; update the step table in the fixture README.
- D6: Delete the `chosen-ds.json` line from `requiredInputPaths` in `audit-core.ts`
  (see conflict note). No other audit change.
- D7: `theme_mode` derives from a persona hash (hash thirds, exact recipe by
  implementation), never from temperament/archetype alone: the four fixture personas span
  warm/neutral/sharp yet all four sites must emit `light`, because recorded dist has no
  `prefers-color-scheme: dark` block (`assertSchemeEmission`) and recorded contrast
  evidence carries `scheme: light` only (`assertContrastSample`). Sweep seeds must still
  cover dark and both.
- D8: All contrast math reuses `contrastRatio` from `contrast-core.ts`; no second
  luminance implementation. Generator imports it the same way `verify-token-contrast.ts`
  does.
- D9: One self-test entry point: `generate-satellite-tokens.ts --self-test` (precedent:
  `verify-token-contrast.ts --self-test`), wired as `test:satellite-tokens` in
  `package.json` and appended to the `framework:verify:core` chain next to
  `test:token-contrast`. It covers: repeatability (same persona twice byte-identical),
  version present in meta, `--stamp` then `--verify` green, `parseContrastTokens` and
  `loadSatelliteTokens` accept output, the five criterion-4 negatives, and the
  1000-seed sweep (every archetype x temperament, all three theme modes, yellow/cyan
  hues) reporting the smallest margin found.
- D10: `meta.name` uniqueness per site is required (distinct personas give distinct
  palettes); the fixture run plus sweep verify it. No agent in the token step; no
  `semantic-carrier-contract.ts` change; no `satellite-tokens.schema.json` change
  (generated output already satisfies it: `meta.name`, brand `500`s, `light.surface.base`).

## Read-first paths

- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (execDesignSystem, D13, writeToolEvidence)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`Persona`, deterministic seeds)
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` (token consumer)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (:571 required inputs, :907 scheme emission)

## Needed interfaces (all new, additive)

```ts
// generate-satellite-tokens.ts
export const SATELLITE_TOKEN_GENERATOR_VERSION: string;
export function generateSatelliteTokens(persona: Persona): string;
// contrast-core.ts (design §Token API verbatim)
export type ColourState = 'rest' | 'hover' | 'focus';
export type ColourToken = ...;
export interface ColourPair { state: ColourState; use: string; foreground: ColourToken; background: ColourToken; min: 3 | 4.5 }
export const SATELLITE_COLOUR_PAIRS: readonly ColourPair[];
export const SATELLITE_CONTRAST_MARGIN: number; // 0.5
export interface PairFinding { scheme: Scheme; pair: ColourPair; ratio: number; required: number }
export function checkSatellitePairs(value: YamlValue): PairFinding[];
```

`YamlValue` is currently private in `contrast-core.ts`; export it (additive, no behavior change).

## Acceptance criteria (brief, condensed)

C1 byte-identical repeatability; version in meta; `tokens.yaml` only; passes
`--stamp`/`--verify`, `parseContrastTokens`, `loadSatelliteTokens`.
C2 every `SATELLITE_COLOUR_PAIRS` pair meets `min + margin` in every emitted scheme
(surfaces opaque). C3 1000-seed sweep green, smallest margin reported, covers
archetypes x temperaments x modes x yellow/cyan. C4 `checkSatellitePairs` one finding
per failing pair+scheme, called pre-write; five named negatives. C5 `parseContrastTokens`
and brand-tokens path unchanged; `test:token-contrast` fixtures pass unedited.
C6 fixture tokens step real, recorded outputs deleted, downstream consumers pass unchanged.
C7 `test:satellite-fixture-network`, `hooks:typecheck`, `framework:verify` green.

## Ordered file/criterion checklist

1. `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`: add D1/D2
   exports + export `YamlValue`; touch nothing else. (C2, C4, C5)
2. `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` (new):
   D3 library + D4 CLI + D9 `--self-test` (repeatability, loaders, negatives, sweep).
   (C1, C2, C3, C4)
3. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: D5 step swap
   + `D13_SITE_PATHS` entry. (C6)
4. Delete `test/fixture-network/sites/site-{1,2,3,4}/05-design-system/{tokens.yaml,chosen-ds.json}`. (C6)
5. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: D6 one-line deletion. (C6, C7)
6. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`: step-table
   row `per-site-design-system` model/recorded to script/real. (C6)
7. `package.json`: `test:satellite-tokens` script + `framework:verify:core` chain entry. (C7)

Docs: line 6 is the only agent/human doc change; SKILL.md, subroutine, and schema docs
are unaffected (legacy model route stays; no skill-shape change).

## Verification (concrete)

- `bun <gen> --self-test` green (repeatability, 5 negatives incl. 2.9 accent vs card,
  4.4 onAccent vs accent, 4.4 accentHover vs elevated as link-hover, 4.4 onAccent vs
  accentHover, missing border; sweep >=1000 seeds with smallest-margin report).
- `bun run test:token-contrast` green unedited.
- `bun run test:satellite-fixture-network` green: report shows `per-site-design-system`
  script/real, determinism mismatches empty, all four sites `theme_mode: light`.
- `bun run hooks:typecheck` and `bun run framework:verify` green.

## Open limitation

Token-level contrast only. Rendered proof (static colour test over emitted CSS, audit
parser choice, hover/focus capture beyond page x scheme) belongs to satellite-build;
rendered checks stay on final bytes.

## Credentials and dependencies

- Credentials: none. The design names no variable; standing design confirms no auth/secret.
- Dependencies: none requiring ordering. `fixture-network` (blocked-by) is satisfied in
  base `409eb02`; implementation reads its live runner directly.
