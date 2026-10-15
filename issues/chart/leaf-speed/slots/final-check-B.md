No disagreement with recording `1a | 2a | 3a` as shown.

- F1. Imported and replayed the current `selectScripts`, using current `package.json` and `test-changed-ownership.json` at checkout `92b9f3131`. Cohort: all 143 distinct leaves logged merged from 2026-10-01 through 2026-10-12 18:48Z. **125/143 (87.4%) select all 138 leaf scripts.** Seventeen select a subset and one selects none.
- F2. Confidence: 26 ranges use matching successful solo merge-attempt `built_on` and `tested_top`, with **23/26 selecting all**. The remaining 117 bases are LOW CONFIDENCE, inferred from the nearest earlier logged merged head on first-parent ancestry. They yield 102 full selections and may include intervening main changes. `analytics-route-alias` shares its predecessor's merged head and has empty logged diffs, so its reconstructed range is empty. The overall percentage is an estimate, not an exact historical execution rate.
- F3. For each range, replayed the net changed paths from `git diff --name-only --no-renames base head`. Trigger paths are those remaining after the selector's own exclusions that match no owned folder. Every full selection has at least one such trigger.

Top trigger groups below count distinct leaves, with the leading individual path's count in parentheses. Groups overlap. Paths are relative to the folder shown. Counts inherit F2's uncertainty.

| Code | Folder | Leaves | Leading trigger path |
|---|---|---:|---|
| T1 | `.claude/hooks/` | 66 | `checksums.json` (30) |
| T2 | `.claude/workflow/` | 63 | `scripts/contracts-verify.ts` (13) |
| T3 | `.claude/skills/_shared/` | 53 | `scripts/batch-lane.ts` (10) |
| T4 | Repository root | 51 | `package.json` (48) |
| T5 | `.claude/workspaces/` | 31 | `website/blueprints/local-business-website.md`, `landing-pages/blueprints/advertising-landing-page.md` (19 each) |
| T6 | `.claude/docs/` | 23 | `validation.md` (11) |
| T7 | `.claude/skills/write-content/` | 17 | `subroutines/prep/extract-unit-specs.md` (11) |

Sources: `issues/log.jsonl`, `issues/merge-attempts.jsonl`, Git history, and `.claude/workflow/scripts/run-test-changed.ts`. This replays today's selector against historical diffs. It does not measure how much runtime the proposed skip and ownership entries would save.
