# Plan: stale-and-math-facts

Debate off (`debate: "no"`); synthesis from brief, design and live surfaces only.

## Decisions

- D1: Row S1 covers every occurrence of the fact "`rel=next`/`rel=prev` is a Google pagination signal" inside the leaf's owned files: `ecommerce-seo-validation.md` lines 190 (method table row), 196 (`grep -E 'rel="(next|prev|canonical)"'` check), 199 (flag text "(next/prev, canonical, or noindex)") and `ecommerce-website.md` lines 691, 1033. One fix commit removes the signal; the sibling doc's surviving methods (view-all canonical, infinite scroll / JS load-more) are the replacements, e.g. "Category page pagination strategy (view-all canonical or load-more)". Exact wording is the implementer's under the minimal-diff rule.
- D2: Look-alikes change nothing: `ecommerce-website.md` lines 939, 996, 1544 (generic pagination handling, no signal claim) and `test-audit-satellite-network`…/`test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:114` (describes Screaming Frog `pagination_all` export columns; the crawler reads the attributes, Google does not).
- D3: Row W1: recompute every Ratio/Status cell in `wcag-contrast.md` with `contrastRatio` from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (alpha=1 sRGB inputs), rounded to the table's existing precision (1 decimal; `21:1` stays integer). Change only cells whose value or pass mark differs. Computed corrections:

  | Row | Claimed | Computed | New marks |
  |-----|---------|----------|-----------|
  | Gray 900 / white | 18.1 | 17.9 | same |
  | Gray 800 / white | 14.7 | 15.1 | same |
  | Gray 600 / white | 7.5 | 7.8 | same |
  | Gray 500 / white | 4.6 | 4.7 | same |
  | Gray 400 / white | 2.7 | 2.5 | same |
  | Blue 600 / white | 4.5 | 5.2 | same |
  | Blue 500 / white | 3.1 | 3.7 | same |
  | Green 600 / white | 4.5 | 3.3 | Body ✅ AA→❌ Fail; Large ✅ AAA→✅ AA |
  | Red 600 / white | 4.5 | 4.8 | same |
  | Gray 50 / black | 19.9 | 20.1 | same |
  | Gray 100 / black | 18.1 | 19.3 | same |
  | Gray 200 / black | 14.2 | 16.7 | same |
  | Gray 300 / black | 11.0 | 14.2 | same |
  | Gray 400 / black | 7.8 | 8.3 | same |
  | Gray 500 / black | 4.6 | 4.4 | same |
  | Gray 600 / black | 2.8 | 2.7 | same |
  | White / Zinc 900 | 18.4 | 17.7 | same |
  | Zinc 500 / Zinc 900 | 4.1 | 3.7 | same (still ⚠️ Large only) |
  | White / Zinc 950 | 20.4 | 19.9 | same |
  | Zinc 400 / Zinc 950 | 7.6 | 7.8 | same |

  Unchanged cells: Black/White 21, Gray 700 10.4, White/Black 21, Zinc 400/Zinc 900 6.9. One fix commit.
- D4: Evidence gates. S1 lands only after a second subagent re-reads the Google Search Central pagination page, records its updated date (expected 2025-12-10; flag mismatch) and confirms a verbatim quote that Google does not use `rel=next`/`rel=prev`. No quote, no S1 fix; the gap goes in the report. W1's evidence is the computation: formula source `contrast-core.ts` lines ~186-198 (`linearChannel`, `relativeLuminance` Rec.709 coefficients, `(L1+0.05)/(L2+0.05)`) plus the hex pair inputs, all recorded in the report.
- D5: Prose-only fixes, no new or changed tests (design: no vanity tests). `bun run test:token-contrast` reads `tokens.yaml` and `contrast-core.ts`, not `wcag-contrast.md`; it is run because the design names it, not because it pins the table.
- D6: The worktree has no `node_modules` (lesson 2026-10-05-leaf-worktree-needs-bun-install). Run `bun install` before the base-commit proof commands.
- D7: First step is the leaf-scope scan (design: the scan runs as this leaf's first step): a non-fixer agent re-checks the three owned files for additional contradiction/stale/wrong rows. Scope is already cataloged to S1/W1; anything new found goes in the report, not into this leaf's commits.

## Read-first paths

- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md` (lines 183-199)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (lines 685-695, 1028-1038; look-alikes 939, 996, 1544)
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` (whole file, 136 lines)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (lines 186-198: `linearChannel`, `relativeLuminance`, `contrastRatio`)
- `package.json` line 41 (`test:token-contrast` definition)
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md`
- `docs/reference-index.md` (area map only; nothing pagination/contrast specific)

## Needed interfaces

- `contrastRatio(left: Rgba, right: Rgba): number` and `relativeLuminance` exported from `contrast-core.ts`; `Rgba = { red, green, blue, alpha }` in 0-255 sRGB.
- Second-agent source read: Google Search Central pagination documentation page, verbatim quote + page updated date.
- Repo checks: `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, `bun run test:token-contrast`.

## Checklist

Wave 1 (evidence and base; no owned source files):

- U1: `bun install`; run base proof commands (`hooks:parity`, `contracts:verify`, `hooks:selftest`, `test:token-contrast`) and record results; run the leaf-scope scan of the three files; spawn the second subagent to re-read the Google pagination page and return the verbatim quote and page date. Owns: report draft only. Nothing must land before this unit finishes.

Wave 2 (independent, disjoint paths; commits serialized by git anyway):

- U2 (row S1, gated on U1's confirmed quote): edit `ecommerce-seo-validation.md` (190, 196, 199) and `ecommerce-website.md` (691, 1033); one fix commit with every occurrence; report records old/new text verbatim, the quote, page date and every affected reader (skill subroutine, blueprint).
- U3 (row W1): edit `wcag-contrast.md` per D3; one fix commit; report records formula source, inputs (each hex pair) and computed outputs.

Wave 3 (verify): run head proof commands; confirm no check regressed vs base.

## Done-criteria → proof

| Criterion | Proof command / artifact | Failure caught | Size | Rerun trigger |
|-----------|--------------------------|----------------|------|----------------|
| 1. rel=next/prev no longer a Google signal + quote in report | `grep -nE 'rel="?(next\|prev)"?\|next/prev\|rel=next\|rel=prev' .claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md .claude/workspaces/website/blueprints/ecommerce-website.md` → empty; report contains verbatim quote + page date | Residual signal presentation; unconfirmed source | seconds | any edit to those files |
| 2. Every ratio/pass mark matches contrast-core.ts | Re-run the `bun -e` table recompute (recorded in report with inputs); diff against table cells; `bun run test:token-contrast` | Stale or hand-edited values | seconds | edits to `wcag-contrast.md` or `contrast-core.ts` |
| Base-vs-head no regression | `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` at base and head | A fix commit breaking repo checks | minutes | any file change |

Not slow-run; no restart boundaries needed.

## Doc impact

- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md` — edited (S1).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — edited (S1).
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` — edited (W1).
- `.claude/hooks/tests/context-loading-coverage.md` — inventory reference to `wcag-contrast.md`, unaffected.
- No `description:` values touched (byte-stable). No other agent or human doc affected.

## Risks

- R1: The Google page is unreachable or lacks a confirming quote → S1 row stays unfixed, recorded as a gap; W1 proceeds independently.
- R2: Base checks may already fail → record base results; this leaf must not worsen them, fixes are out of scope.
- R3: Parallel commits on a shared worktree → commits serialized; each row's diff reviewed before commit.
