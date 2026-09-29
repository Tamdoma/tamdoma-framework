# Brief 2: token generator library + CLI + self-test

## 1. Goal

Implement plan D3/D4/D7/D8/D9/D10: new file
`.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` with a
pure deterministic generator, a network-root CLI that writes and stamps per-site
`tokens.yaml`, and a `--self-test` suite covering repeatability, loaders, negatives,
and the 1000-seed sweep.

## 2. Numbered acceptance criteria

1. Same `Persona` input gives byte-identical YAML twice; `meta.version` equals
   `SATELLITE_TOKEN_GENERATOR_VERSION`; no timestamps in output.
2. Output has the `pattern-tokens-template.yaml` shape and passes `parseContrastTokens`,
   `loadSatelliteTokens`, and `verify-token-contrast.ts --stamp` followed by `--verify`.
3. `checkSatellitePairs` returns `[]` on generated output in every emitted scheme;
   the CLI refuses to write when findings exist (via an exported assert used pre-write).
4. `--self-test` covers the five negatives: accent 2.9 vs card names the pair; onAccent
   4.4 vs accent fails; accentHover 4.4 vs elevated fails as link hover text; onAccent
   4.4 vs accentHover fails; missing `border.default` fails.
5. `--self-test` sweep: >=1000 seeds, every archetype x temperament combination, all
   three theme modes, hues spanning yellow (50-70 deg) and cyan (170-200 deg), all green,
   smallest margin reported.
6. The four fixture persona_ids below derive `theme_mode: light` (unit-asserted).
7. No `chosen-ds.json` is written anywhere; no second luminance implementation exists.

## 3. Read-first list

- Brief-1 landed code:
  `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (new exports).
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (output shape).
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`
  (import pattern for contrast-core; `--self-test` structure to copy; stamp semantics).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`Persona` type only).
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` (`loadSatelliteTokens`).
- This skill folder's `ponytail.md`.
- Index only on a gap.

## 4. Change list and needed interfaces

One new file: `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts`.
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-tokens`.

```ts
export const SATELLITE_TOKEN_GENERATOR_VERSION: string; // "1.0.0"
export function generateSatelliteTokens(persona: Persona): string; // pure, YAML
```

Binding facts: deterministic seeded PRNG from `persona_id` (sha256 stream or equivalent);
fixed key order + `sortKeys` YAML dump via installed `js-yaml`; opaque hex colors only.
`meta`: name deterministic from persona and unique per site, project = `business_name`,
version constant, `scale: single`, `theme_mode` from a persona hash (hash thirds; exact
recipe yours, must satisfy criterion 6). Full primitive brand/neutral/semantic scales;
semantic schemes per `theme_mode` with `surface`/`text`/`border`/`brand` +
`surface_foreground` (template's uniform map); empty typography shape; no
`photo_treatment`; accessibility block with stock values (focus ring width/offset, no
focus colour key). Solver: derive hues from hash (must span the wheel incl. yellow/cyan),
adjust HSL lightness measuring only with imported `contrastRatio` until every pair
reaches `min + SATELLITE_CONTRAST_MARGIN`; iteration cap throws loudly, never degrades.
HSL conversion is allowed; any luminance computation outside `contrastRatio` is forbidden.
CLI (`import.meta.main`, precedent: `run-fixture-network.ts`): positional network-root
arg, finds `site-*/01-persona/persona.json` dirs, per site builds model, runs exported
pre-write assert on `checkSatellitePairs`, writes `05-design-system/tokens.yaml`, stamps
via `Bun.spawnSync(['bun', '<verify-token-contrast.ts>', '--stamp', path])` and fails
loudly on nonzero exit. `--self-test` implements criteria 1-6. Fixture persona_ids that
must derive light: `0535abea4864ddfe` (disruptor/warm), `917cad719de79121`
(luxury/neutral), `d43b4de119f1ec7f` (local_expert/sharp), `a14866062ab9a6ff`
(master_practitioner/sharp). Sweep personas are synthetic `Persona`-shaped objects
(real `contrastRatio` math, no mocks).

## 5. Do-not, reasons and exceptions

- Do not write `chosen-ds.json` or any file besides `tokens.yaml`: criterion C1 forbids
  it and the audit fallback covers its absence. Exception: none.
- Do not compute luminance or contrast anywhere except imported `contrastRatio`:
  single-implementation rule (D8). Exception: none (HSL convert is not luminance).
- Do not edit `verify-token-contrast.ts`, `contrast-core.ts`, or the template: this
  unit is one new file. Exception: a revised brief from B.
- Do not weaken a negative or the sweep (fewer seeds, narrower hues, smaller margin):
  criteria are fixed. Exception: a revised brief from B.
- On any conflict between this brief and landed code, return a mismatch with evidence
  instead of changing scope or an interface; the exception is a revised brief from B
  authorizing that change.
- Restated: tokens.yaml only (C1), one contrast implementation (D8), one new file
  (minimal diff), criteria fixed (no weakening); mismatch over improvisation unless B
  revises the brief.

## 6. Ordered steps

1. Read the section-3 files (new file, all criteria).
2. Write library + solver + derivation (new file, C1-C3, C6-C7).
3. Write CLI main + pre-write assert (new file, C3, C7).
4. Write `--self-test`: repeatability/version/loaders/stamp round-trip, five negatives
   (mutate one good output per case), sweep with margin report (new file, C1-C6).
5. Red/green: run `--self-test`, sabotage one solver bound temporarily to see the sweep
   fail, restore, rerun green; paste both results.
6. Run the section 7 command.

Advisory size: 1 file, under 12 turns; work clearly beyond it returns a mismatch, not
a hard cutoff.

## 7. Commands

From the worktree root only:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Plus the unit check: `bun .claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts --self-test`.
Do not run the full suite; B runs it after the last worker.

## 8. Done-when, evidence and report

Done when C1-C7 hold with pasted `--self-test` output (incl. red/green pair and sweep
margin line) and command results. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
