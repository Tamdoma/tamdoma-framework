# Review B: design-tokens (check.review)

Base: `409eb0264`. Reviewed head: `23b3740c6` (14 files, +768/-153). No debate artifacts
(`debate: no`, expected). No `## Implementation notes` in plan.md. Blind review; peer
review not read.

## Verdict: nits (1 nit, no fixes)

## Criteria check

- C1: generator is pure with `sortKeys` dump and no timestamps; self-test asserts
  byte-identical output, `meta.version`, loader acceptance, and `--stamp`/`--verify`
  round-trip; D13 cross-run determinism (`mismatches=[]`) proves it end to end. CLI
  writes `tokens.yaml` only. Pass.
- C2: 32-row table matches the brief pair for pair (15 text via `surface_foreground`
  resolution on rest rows, accent/onAccent/accentHover/border non-text, hover link +
  hover button, focus ring); enforcement is `min + 0.5`; surfaces opaque by construction
  and asserted by the check. Pass.
- C3: sweep 1200 seeds, 36/36 combos, 3 modes, yellow=65/cyan=90, smallest margin 0.680
  reported. Pass.
- C4: one finding per pair x scheme by construction; pre-write `assertSatellitePairs`
  gates the CLI; all five negatives asserted (accent-2.9 names use/state/tokens;
  missing `border.default` throws naming the field). Pass.
- C5: existing `contrast-core.ts` bodies untouched (diff: only append + `YamlValue`
  export); `isLargeText` untouched; no brand-tokens file touched; `test:token-contrast`
  green unmodified. Pass.
- C6: step is script/real via CLI spawn with schema validation kept; 8 recorded files
  deleted; no phase references `05-design-system`; only remaining `chosen-ds.json`
  script reference is the tolerated-fallback read; fixture run green with all suites
  passing. Pass.
- C7: `test:satellite-fixture-network` and `hooks:typecheck` green. `framework:verify`
  fails at `lint`, reproduced identically on clean base (first-hand stash check during
  implement) with zero diagnostics on changed files (re-verified this pass: 0 hits).
  Pre-existing red baseline, out of scope. Pass modulo baseline.

## Design exclusions

No carrier-contract, skill-shape, schema, or legacy-route change; no static colour test,
audit parser choice, or `isLargeText` change; the single `audit-core.ts` deletion is the
plan-authorized conflict-note line. Pass.

## Docs

- No `AREA.md` in the diff.
- Changed behavior vs doc pages: fixture README (changed) matches `buildSteps` and D13;
  `pattern-tokens-template.yaml` (unchanged) still describes the emitted shape field for
  field; design-create-design-system SKILL.md (unchanged) claims only the legacy model
  route, which stays per design. One line: no documented behavior changed.

## Tests vs criteria

Real math throughout (`contrastRatio` only; HSL conversion is not luminance); no mocks
of the unit under test; negatives mutate one good output each; sweep asserts counts,
modes, hues, and margin numerically. No prose/wording assertions. Pass.

## Nits

- N1: `text.*` and `text.inverse` are placed at fractions of the text-hue boundary
  without the hex-rounding guard loop `solvedHex` applies elsewhere (`muted` sits at
  97% of the edge; `inverse` reuses another hue's boundary). Evidence shows headroom
  (0.680 vs 0.500 over 1200 seeds) and the pre-write assert fails loudly, so this is
  not a defect; routing these placements through the same guard would make the margin
  structural instead of empirical.

## Evidence rerun this pass

- `bun run lint | grep changed-files` -> 0 hits.
- `bun generate-satellite-tokens.ts --self-test` -> exit 0, all PASS incl. sweep line.
- A base-lint recheck was attempted via stash on the clean tree, which wrongly popped a
  foreign `autostash`; the tree was restored with `git reset --hard HEAD` (verified
  clean at `23b3740c6`) and the foreign stash left untouched at `stash@{0}`. The valid
  base-red evidence remains the first-hand dirty-tree stash check from implement.
