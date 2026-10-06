# Fixes: design-create-design-system true-row commits

Worker: U4 (apply). Worktree `design-system-contradictions-u4`, base `e612d10ee`. All rows accepted on verified evidence with the judge's pick; none were count-rule ties, so every commit uses `k4-policy`. No existing test or fixture was touched. Row 5 changed byte-stable client text in its fenced CSS example; the required K4 proof is now recorded in report.md under check.repair.

## Committed rows

### Row 1 — Info semantic color family — winning side A (blue family)

- Commit: `4caff5f97` — `k4-policy(design-system-row-1): Info is blue family, not cyan`
- Changes:
  - `libraries/tailwind-colors.md` Blue header (was :49): "Blue (Default Primary)" -> "Blue (Default Primary, Info)"
  - `libraries/tailwind-colors.md` removed the "### Cyan/Sky (Info)" palette block (was :89-97); cyan shades were the losing side's content
  - `libraries/tailwind-colors.md` semantic table row (was :136): `| Info | cyan-600 | cyan-400 |` -> `| Info | blue-600 | blue-400 |`
- Left per row scope: `cyan-500` in the Data Visualization categorical list (unrelated to Info).

### Row 2 — Google Font mandate in brief template — winning side B (any source valid)

- Commit: `2776c3675` — `k4-policy(design-system-row-2): drop Google Font mandate, any source valid`
- Changes:
  - `kit/pattern-brief-template.yaml:56` comment: "MUST be Google Font" -> "any source is valid"
  - `kit/pattern-brief-template.yaml:59` comment: same replacement
- Note: the `unless ... typography_class` exception clause survived this commit; row 6's commit then qualified it.

### Row 5 — Teal brand.accent contrast comment — winning side B (comment wrong by math)

- Commit: `8d583e699` — `k4-policy(design-system-row-5): teal-600 fails AA, accent example deepened to brand-700`
- Changes:
  - `libraries/tailwind-colors.md:178` (was): `var(--color-brand-600)` with comment "4.5:1 on white" -> `var(--color-brand-700)` with comment "5.47:1 on white"
- Option taken: deepen the shade. teal-700 #0f766e vs #ffffff = 5.4733 via `contrastRatio`/`parseColor` imported from `test-audit-satellite-network/scripts/contrast-core.ts`; keeps the example compliant with the file's own both-ways >=4.5 contract.

### Row 6 — Brief template conditions on an absent field — winning side A (qualify with discovery_answers.)

- Commit: `451efd142` — `k4-policy(design-system-row-6): qualify exception field as discovery_answers.typography_class`
- Changes:
  - `kit/pattern-brief-template.yaml:56` comment: "unless typography_class is" -> "unless discovery_answers.typography_class is"
  - `kit/pattern-brief-template.yaml:59` comment: same replacement

### Row 8 — "-600 or darker guarantees AA" claim — winning side B (wrong by math)

- Commit: `64a2e8daa` — `k4-policy(design-system-row-8): -600 fails AA for green/amber/cyan/teal/emerald, restrict claim`
- Changes:
  - `libraries/tailwind-colors.md:157` (was): "- Use `-600` or darker shade (e.g., `blue-600`, `emerald-600`)" -> names which -600 shades pass (blue-600 5.1686, red-600 4.8294) and that green/amber/cyan/teal/emerald need -700 or darker (all -700 verified 5.01-5.48 via imported `contrastRatio`)
  - `libraries/wcag-contrast.md:107` prose: "Use **-600** or darker shade" -> same corrected claim. Prose-only edit; no contrast-table row touched (verified zero table lines in the row-8 wcag diff).
- Left per row scope: `wcag-contrast.md:101` neutral-600 claim (computes true), the dark-mode -400 bullet (verified true: sampled -400 shades 6.40-10.61 on zinc-900).

## Skipped / blocked rows

All non-true rows changed no file, per rows.md final classes:

- look-alike: 7, 13, 16
- unsure: 14, 15
- cross-boundary seed: 3, 4, 9, 10, 11, 12 (recorded for K11 in rows.md)

Blocked: none.

## Checks after last commit (AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76)

- `bun run hooks:parity`: 17 pass, 0 fail
- `bun run contracts:verify`: contracts: ok (warnings only, all in unrelated test-audit-backlink-portfolio files)
- `bun run test:token-contrast`: self-test PASS, 1 pass 0 fail
- `git status`: clean at `64a2e8daa899b8294ddd42f1bf49b8094c6685f0`

## Residuals worth noting

- F2 repair `524420f60` qualifies the quickref occurrence as `discovery_answers.typography_class`.
- F1 repair `f8c3d5db2` restores cyan palette data without its former Info label.
- F3 evidence commit `e8b0a8b8d` records the fenced CSS proof in report.md.
