# Implementation report: stale-and-math-facts

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76` (== committed HEAD before this leaf)
Initial implementation head: `b705f53c9` (two fix commits on branch `stale-and-math-facts`)
Repaired head: `b6739e0a25cecd1e6b2e29ec6aac63b0637a6d26`

## Changed files and reasons

| Commit | Files | Row | Change |
|--------|-------|-----|--------|
| `889a7c33e` | `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md` | S1 | Deleted the `rel=next/prev` method row, narrowed the check grep to `rel="canonical"`, removed `next/prev` from the flag text; blueprint lines 691 and 1033 now say `view-all canonical` instead of `rel=next/prev`. 4 insertions, 5 deletions. |
| `b705f53c9` | `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` | W1 | Corrected 20 stale Ratio cells to computed values; pass marks changed on Green 600 (#16a34a on white: Body `❌ Fail`, Large `✅ AA`) and Gray 500 (#737373 on black: Body `❌ Fail`, Large `✅ AA`), the only two threshold crossings. 20 insertions, 20 deletions. |

Look-alikes left byte-identical per plan D2: `ecommerce-website.md` lines 939, 996, 1544; `spider-findings-ingest.md:114` (Screaming Frog export columns, not a Google signal).

## S1 evidence (done-criterion 1)

Second agent re-read the dated primary source.

- URL: `https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading`
- Page date verbatim: `Last updated 2025-12-10 UTC.` (matches the brief's expected date)
- Verbatim quote: "In the past, Google used `<link rel="next" href="...">` and `<link rel="prev" href="...">` to identify next page and previous page relationships. Google no longer uses these tags, although these links may still be used by other search engines."
- Second URL checked (`consolidate-duplicate-urls`, updated 2026-07-10) contains no `rel=next/prev` statement; the quote above is the confirming one.
- Agent transcript: `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-stale-and-math-facts--/2026-10-05T16-52-22-319Z_01a10cfb-0eaf-737e-90e6-4522af4224d8.jsonl`

## W1 evidence (done-criterion 2)

Formula source: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` lines 186-198 — `linearChannel` (sRGB to linear, `((v/255 + 0.055)/1.055)^2.4`), `relativeLuminance` (`0.2126 R + 0.7152 G + 0.0722 B`), `contrastRatio` (`(lighter + 0.05)/(darker + 0.05)`). Inputs: each listed hex pair, `alpha: 1`, channels 0-255.

Computed outputs (all 24 rows; cells marked * changed, marks in parentheses changed only on threshold crossing):

| Pair | Old | Computed | Pair | Old | Computed |
|------|-----|----------|------|-----|----------|
| #000000/#FFFFFF | 21 | 21.00 | #fafafa/#000000 | 19.9 | 20.1* |
| #171717/#FFFFFF | 18.1 | 17.9* | #f5f5f5/#000000 | 18.1 | 19.3* |
| #262626/#FFFFFF | 14.7 | 15.1* | #e5e5e5/#000000 | 14.2 | 16.7* |
| #404040/#FFFFFF | 10.4 | 10.4 | #d4d4d4/#000000 | 11.0 | 14.2* |
| #525252/#FFFFFF | 7.5 | 7.8* | #a3a3a3/#000000 | 7.8 | 8.3* |
| #737373/#FFFFFF | 4.6 | 4.7* | #737373/#000000 | 4.6 | 4.4* (AA→Fail) |
| #a3a3a3/#FFFFFF | 2.7 | 2.5* | #525252/#000000 | 2.8 | 2.7* |
| #2563eb/#FFFFFF | 4.5 | 5.2* | #FFFFFF/#18181b | 18.4 | 17.7* |
| #3b82f6/#FFFFFF | 3.1 | 3.7* | #a1a1aa/#18181b | 6.9 | 6.9 |
| #16a34a/#FFFFFF | 4.5 | 3.3* (AA→Fail) | #71717a/#18181b | 4.1 | 3.7* |
| #dc2626/#FFFFFF | 4.5 | 4.8* | #FFFFFF/#09090b | 20.4 | 19.9* |
| #FFFFFF/#000000 | 21 | 21.00 | #a1a1aa/#09090b | 7.6 | 7.8* |

W1 named one row (Green 600); the other differing cells were corrected per done-criterion 2's "every ratio and pass mark… only rows that differ change". Gray 500/black crossed the 4.5 body-text line the same way Green 600 did, flagged by the worker mid-implementation, corrected in the same W1 commit (row record: old `4.6:1 ✅ AA ✅ AAA`, new `4.4:1 ❌ Fail ✅ AA`).

## Commands run and results

Base (`e612d10ee`, after `bun install`, 599 packages):

- `bun run hooks:parity` → 17 pass / 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated files)
- `bun run test:token-contrast` → 1 pass / 0 fail
- `bun run hooks:selftest` → 2196 pass / 0 fail (146 files, 118.08s)

Head (`b705f53c9`):

- `grep -nE 'rel="?(next|prev)"?|next/prev|rel=next|rel=prev' ecommerce-seo-validation.md ecommerce-website.md` → no output, exit 1 (criterion 1 proven)
- Table recompute (script above) → `all ratio cells match computed values` (criterion 2 proven)
- `bun run hooks:parity` → 17 pass / 0 fail
- `bun run contracts:verify` → `contracts: ok` (same pre-existing warnings)
- `bun run test:token-contrast` → 1 pass / 0 fail
- `bun run hooks:selftest` → 2196 pass / 0 fail (117.22s)

Wall times of the minutes-sized command: `hooks:selftest` 118.08s at base, 117.22s at head.

Workers: `stale-and-math-facts-u1` → commit `7216be71` cherry-picked as `889a7c33e`; `stale-and-math-facts-u2` → commit `7f4ee7f7` cherry-picked as `b705f53c9` (amended to fold in the Gray 500 mark fix). Both worker worktrees removed.

Scan result (plan D7, leaf-scope re-check): the three owned files contain no contradiction/stale/wrong rows beyond S1 and W1. `spider-findings-ingest.md:114` was re-examined and confirmed a look-alike (crawler export description).

## Review repair evidence — 2026-10-05

Review B F1 repaired by `7dd46e5a8`: Gray 400/white (#a3a3a3/#FFFFFF), ratio 2.5225067929953044, and Gray 600/black (#525252/#000000), ratio 2.687524230882976, both change Large Text `⚠️ UI only` to `❌ Fail`. Neither meets the 3:1 UI or large-text minimum. Zinc 400/Zinc 900 (#a1a1aa/#18181b), ratio 6.912758604004126, changes Status `✅ AAA` to `✅ AA`, because ordinary text requires 7:1 for AAA. No numerical ratios changed.

Review A F1 repaired by `b6739e0a2`: Body text note `Prefer dark shades (600-900)` and Large headings note `Can use medium shades (500-600)` both become `Verify the selected shade against its background`. Light-mode instruction `Use **-600** or darker shade` becomes `Verify the selected shade against its background for the text's required contrast ratio`. A shade number alone does not prove contrast: the same contrast-core.ts computation gives Green 600 (#16a34a) on white 3.2957336053312796, below body AA 4.5:1, and Yellow 600 (#ca8a04) on white 2.9376972985882066, below large-text AA 3:1. This removes the incorrect heuristic without replacing it with another palette assumption. Dark-mode wording and neutral recommendations stay unchanged.

Affected reader for both repairs: design-create-design-system's declared full, targeted/apply-change and tokens/color-system contexts load this library. No tests, fixtures or parsers changed. Before/after prose is recorded in review-B.md; no vanity tests were added.

Repair proof: the review-B.md inline command parses all 24 live table rows, recomputes ratios through the existing contrastRatio/parseColor exports, and compares each ratio and body/large/dark status against the unrounded thresholds. Output: `24/24 ratios and all body/large/dark status cells match computed thresholds`, exit 0. Criterion-1 search remains empty, exit 1. Required check results are recorded in review-B.md's check.repair entry.

## Known limitations / unverified criteria

- None. Both done-criteria proven; all named checks pass at head with no regression vs base.
- K11 note: nothing unused-looking was removed, so nothing to record for K11.
- Lessons: none found worth recording; the 2026-10-05 `node_modules` lesson was applied (installed before checks), not made obsolete.
