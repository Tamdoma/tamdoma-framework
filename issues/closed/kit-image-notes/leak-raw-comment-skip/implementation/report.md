# Implementation report: leak-raw-comment-skip

Slot A, phase implement, 2026-11-21. Serial-solo run (plan has one unit, one wave; no workers, no sub-briefs). No grants, no paid or live operations, no env values; zero launches, so no count lines.

## Base and head

- Base (`AKROGON_BASE` / `origin/main`): `0ad50a0d057b61d2c7ca1663b407873dfd9bf058` — unchanged across both refreshes (fetch before first unit and after last commit returned no new main commits).
- Head: `fd32b1571d5e845a710e39bd8b4a4daa790a93f0`.

## Commits on the leaf branch

- `6d573fbe4a` test(markdown-leak-walker): raw comment and excluded-element skip cases — `raw-comments.test.js` (new, planned by plan.md) + `package.json` script and `framework:verify:rest-b` token at the design-locked positions.
- `fd32b1571` fix(markdown-leak-walker): skip raw comments and excluded elements by parse5 tokenization — `index.js` + `markdown-leak-walker.md`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — `stripBlockedBlocks` re-implemented per plan D1–D3: `parse5.parse(html, { sourceCodeLocationInfo: true })`; skipped spans are `#comment` nodes and elements matching `blockPredicate(tagName, node.attrs)` (whole-element span, no descent); spans blanked to spaces except `\n`; `scanTextSegments`/`scanAttributes`/`collectPatternFindings` unchanged, so entities still decode exactly once on original spans (D2). `shouldStripBlock` second argument is now parse5's `attrs` array (D4); the only callers pass the exported default, which ignores it.
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — Contract bullet replaced per plan D5 (criterion 6).
- `.claude/skills/_shared/libraries/markdown-leak-walker/raw-comments.test.js`, `package.json` — test commit above.
- No other doc made stale: both gate scripts unchanged, no SKILL.md touched.

## Proof results (all on head fd32b1571 unless noted)

| Criterion | Command | Result |
|---|---|---|
| 1–4 | `bun run test:markdown-leak-walker` | `check raw-comments-green: 0` — 6/6 pass. Log: `implementation/check-raw-comments-green-1795264296269-4132371.log`. Red on base recorded in plan.md (`raw-comments-red-main2`). |
| 5 | `bun run test:sb-markdown-leak` | `check sb-markdown-leak-after: 0` — pass fixture exit 0, fail fixture exit 1 with 19 findings (baseline matched), empty/missing exit 1. Log: `implementation/check-sb-markdown-leak-after-1795264298360-4140075.log`. |
| 5 | `bun run test:sb-pitch-markdown-leak` | `check sb-pitch-markdown-leak-after: 0` — 11 findings on fail fixture (baseline matched), others as expected. Log: `implementation/check-sb-pitch-markdown-leak-after-1795264298837-4142956.log`. |
| 6 | `grep -F "skipped whole, with boundaries as HTML tokenization sets them" .claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` | 1 match. |
| extra consumer check | `bun run test:mpa-navigation` | `check mpa-navigation-after: 0` — real build gate `markdown-leak=pass`; not in `checks`, run because design names it a consumer. Log: `implementation/check-mpa-navigation-after-1795264337845-15009.log`. |

`akrogon verify` on committed head: `verify leaf fd32b1571d5e845a710e39bd8b4a4daa790a93f0: green` (receipt required by check.review).

## Known limitations / unverified criteria

- None. All six done-criteria proven above. Finding positions after entity-decoded text keep main's existing offset approximation (decoded-text index applied to original source); unchanged by this leaf, as design records for the sibling leaf's scope.
- No implementation-only constraint was missing from plan.md; no `## Implementation notes` appended, no model-choice readings (no model stages), no proof-command corrections, no lesson.

## check.fix round 1, 2026-11-21

- Input: `review-B.md` `Handed to A` — F1 only (criterion-3 `pre` case expectation). B's `check.repair` already fixed review-A Fix 1 (`7cf7de1af9` reproduction test, `e748cea371` product fix, documented in review-B.md); nothing else was handed over. No `Operator actions` open.
- Refresh: `origin/main` still `0ad50a0d05`; no rebase needed. Head before repair `e748cea371`, after `a234837ea`.
- Repair: `a234837ea` — `raw-comments.test.js` `pre` case now asserts exactly one finding, `italic-leak` at column 38 with snippet containing `*real*`, replacing the `uniqueReasons` assertion that passed with `*sample*` also flagged. `Test-Change:` trailer cites brief done-criterion 3. A deliberate product break (removing `pre` from `DEFAULT_STRIP_BLOCK_TAGS`, reverted, never committed) showed the new assertion red: 2 findings vs 1 (`check f1-pre-case-red: 1`, `implementation/check-f1-pre-case-red-*.log`); green after revert on the committed head (`check f1-pre-case-green: 0`, `implementation/check-f1-pre-case-green-1795264797913-361822.log`).
- Proof rerun (implement-end rule): `bun run test:markdown-leak-walker` reran (test file changed) — 7/7 green on `a234837ea`. Wrapper proofs' inputs unchanged since B's repair runs (`repair-b-astro-wrapper`, `repair-b-pitch-wrapper` green on `e748cea371`); criterion-6 grep unchanged. `akrogon verify` on committed head `a234837ea`: green receipt.
- Base `0ad50a0d05`, head `a234837ea`. No unverified criteria, no operator blockers.
