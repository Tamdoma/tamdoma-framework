# Review A: design-tokens

Base: `409eb0264bed608b81e73869399b78ee3724aa9e` (AKROGON_BASE)
Reviewed head: `23b3740c66bd2b984ad97a23906efbec333f61fc`
Debate off (`debate: "no"`): no positions/rebuttals exist, as expected.

## Criteria verified

- C1 (repeatability / tokens.yaml only / stamp+verify / loaders): self-test PASS
  (`repeatable: byte-identical`, `stamp then verify round-trip`, `parseContrastTokens`,
  `loadSatelliteTokens`). Fixture run-1 emits only `tokens.yaml` under
  `site-*/05-design-system/`; all four carry `contrast_verified: sha256:` stamps and
  `theme_mode: light` with distinct `meta.name`. Runner determinism `files_compared=338
  mismatches=[]` including the new `D13_SITE_PATHS` entry.
- C2 (pair table, min + margin, every scheme): `SATELLITE_COLOUR_PAIRS` = 32 rows
  (3 surfaces × 5 text roles + 4 surface-expandable brand/border rows + button +
  button-hover). Each required pair in brief criterion 2 is present: text roles via
  `surface_foreground` resolution, accent/accentHover/border vs each surface at 3,
  onAccent vs accent/accentHover at 4.5, focus-ring = brand.accent at 3.
  `SATELLITE_CONTRAST_MARGIN = 0.5` enforced via `required = min + margin`.
  Non-opaque background is a finding (`background.alpha !== 1`).
- C3 (sweep): 1200 seeds, 36/36 archetype×temperament combos, modes
  both/dark/light, hue-yellow=65 hue-cyan=90, smallest margin 0.680 ≥ 0.5.
- C4 (findings, pre-write, negatives): `checkSatellitePairs` returns one finding per
  failing pair+scheme; CLI calls `assertSatellitePairs` before `writeFileSync`.
  All five named negatives PASS, including missing `border.default` (throws naming the
  path, per plan's strict-parse rule).
- C5 (unchanged paths): `contrast-core.ts` diff is purely additive plus one `export`
  keyword on `YamlValue`; `parseContrastTokens`/`validateSchemeContrast` untouched.
  `test:token-contrast` PASS unedited.
- C6 (real step): `per-site-design-system` now `script`/`real`; the CLI writes all
  sites in one call and `execDesignSystem` still validates each site's tokens.yaml
  against `satellite-tokens.schema.json`. All 8 recorded files deleted. Audit suite
  `test:audit-satellite-network` PASS end-to-end with `chosen-ds.json` absent
  (`designSystemSlug` falls back to `ds-<siteId>`; uniqueness check green).
- C7: `test:satellite-fixture-network` PASS (incl. CONTRACT/BOUNDARY/NEGATIVE suites);
  `hooks:typecheck` clean; `hooks:parity` 17/17; `hooks:selftest` 1779/1779;
  `contracts:verify` ok. `framework:verify` fails at `lint` — verified below.

## Checks rerun

- `bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → ok
- `bun run test:satellite-tokens` → 23 PASS, sweep line as reported
- `bun run test:satellite-fixture-network` → exit 0, mismatches=[]
- `bun run test:token-contrast` → PASS unedited
- `bun run test:audit-satellite-network` → all PASS
- `bun run hooks:typecheck` → clean
- `bun run hooks:selftest` → 1779 pass
- `biome lint` → 8 errors, all in files untouched by this diff
  (`hooks/index.ts`, `posttool-taskstop-skill.ts`, `hooks/tests/*.test.ts`,
  `content-weaver-contract.ts`); changed files emit zero errors (warnings/infos only).
  Confirms the report's pre-existing-red-baseline claim.
- AREA.md files in diff: none.

## Docs

README.md step table now reads `per-site-design-system | script | real` and the
producer paragraph includes design tokens — accurate. runbook.md and
phase-input-map.json describe tokens production without `chosen-ds.json` claims;
no doc states otherwise. `docs/reference-index.md` has no satellite/token rows.
No stale documented behavior found.

## Findings

- N1 (nit): `PairFinding` carries no reason field, so a translucent-background finding
  prints like a low-ratio one. Interface is fixed by the design verbatim block; noted
  in the report's known limitations.
- N2 (nit): `verify:core`'s `lint` step is red on the pre-existing baseline (8 errors
  in files this diff does not touch). C7's `framework:verify` stays red until that
  baseline is fixed elsewhere; this leaf cannot clear it and adds no new diagnostics.

No Fix findings: no wrong behavior, broken contract, or maintainability defect found.

## Verdict

nits — merge-requesting.

## Merge pass (slot A)

- Rebase target `origin/main` = `409eb0264` (base); rebase no-op, head unchanged `23b3740c6`.
- Post-rebase checks (AKROGON_BASE=409eb0264...): `hooks:parity` 17/17 pass; `contracts:verify` ok; `hooks:selftest` 1779 pass, 0 fail.
- Push: `git push origin HEAD:main` fast-forward `409eb0264..23b3740c6`.
- `akrogon phase design-tokens merged --slot A` -> `moved merged` (issue not complete; no broadcast).
