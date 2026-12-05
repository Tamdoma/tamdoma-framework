# Rebuttal: cover-rule (slot C)

Rebuttal against `slots/cover-rule-merged.md`. Disagreements only; anything not listed below is accepted.

## Q1
- **No disagreement** on 1a, deleting `coverWindow`/`fixedCovers`/`coverTarget`, client-absent fallback, tail-rank cost, and header-comment rewrites.
- **Disagree with A keeping the old non-planned selection chain (D1):**
  - *Evidence:* `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows` (`:94-97`). Keeping the old `.find(!usedOpenings && !windowContains) ?? .find(!windowContains) ?? candidates[0]` chain retains a second selection rule alongside `pickLeastUsed`.
  - *Consequence if it stands:* Two selection mechanisms live inside one 40-line function, and non-planned repeat overflow stacks on a single window while planned overflow balances.
- **Disagree with B claiming pass order does not matter because the pools are disjoint (D2):**
  - *Evidence:* `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows` (`:61-70`) and `windowContains` (`:33-34`). On short orders where every candidate covers the client (e.g., `n = 5, clientRank = 3`: candidates `{1,5}`, `{2,4}`, `{3,3}` all cover rank 3; or `n = 4, clientRank = 4`), the non-covering pool is empty and a non-planned page falls back to `candidates` — the exact same pool as planned pages.
  - *Consequence if it stands:* A non-planned page listed earlier in `group` claims the highest-priority covering candidate ahead of a later planned page. Planned-first eliminates that order dependence in two lines.
- **Disagree with B's optional fix to count `openingKey` by `start` (D4):**
  - *Evidence:* `.claude/skills/_shared/libraries/ranked-window.ts` `openingKey` (`:36-39`) and `.claude/skills/_shared/libraries/ranked-window.test.ts` `opening` (`:34-38`). Both explicitly define distinctness on the first four printed providers (`Math.min(4, printedLength)`), not `start`; `candidates` only ever emits one window per `start`, so the length difference only occurs against a fixed legacy `<4`-item window.
  - *Consequence if it stands:* Silently redefines the library's distinctness contract out of sync with `ranked-window.test.ts`'s `opening()` helper — scope creep outside #1008.

## Q2
- **No disagreement.**

## Q3
- **Disagree with A,B omitting a mid-rank `prepare-briefs` test and `link-rank-windows.json` assertion (D3):**
  - *Evidence:* `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `describe('ranked window assignment')` (`:2682-2944`, `ORDER` at `:2683` always puts `'Client Co'` at rank 1); `.claude/skills/_shared/libraries/ranked-window.ts` `assignRankedWindows` (`:73`, `?? order[0]` fallback); `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `planRun`/`main` (`:849, 865-875, 987-992`).
  - *Consequence if it stands:* Every `prepare-briefs.test.ts` case has `clientRank = 1`, so `ranked-window.ts:73`'s `?? order[0]` fallback masks any bug in `prepare-briefs.ts:849` passing `clientName` for a mid-rank client; and `link-rank-windows.json` (the exact file cited in #1008's reproduction) remains unasserted anywhere in the suite. Adding one #1008-shape case (n=11, rank 4, 3 planned sites) to `prepare-briefs.test.ts`'s existing `runPrep` suite checks both in ~20 lines.
- **Disagree with A's three-file `bun test` command over `bun run test:satellite-content`:**
  - *Evidence:* `package.json` (`:145`) defines `test:satellite-content` covering `write-satellite-content/test/` plus `ranked-window.test.ts`.
  - *Consequence if it stands:* A narrow three-file run skips `assemble-page.test.ts` and `cross-site-copy-rule.test.ts` in the same suite.

## Open questions
1. **Non-planned least-used pick:** Yes — use one `pickLeastUsed(pool)` helper for both planned and non-planned pages.
2. **`link-rank-windows.json` assertion vs rewritten `prepare-briefs.test.ts` cases:** Add the one #1008 mid-rank case inside `prepare-briefs.test.ts` asserting both written briefs and `link-rank-windows.json` (rewriting the existing rank-1 cases alone leaves mid-rank `clientName` wiring and `link-rank-windows.json` untested).

## Positions on D1–D4
- **D1:** Unified least-used pick (B,C).
- **D2:** Planned-first pass order (A,C).
- **D3:** 3b — library cases + rewritten downstream tests + one #1008 mid-rank case in `prepare-briefs.test.ts` asserting briefs and `link-rank-windows.json`, verified via `bun run test:satellite-content` (C).
- **D4:** Leave `openingKey` unchanged (C).
