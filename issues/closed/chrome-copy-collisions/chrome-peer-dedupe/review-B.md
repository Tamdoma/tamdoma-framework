# Review B: chrome-peer-dedupe (initial)

- Base: `b88dbad71ecea9f5b21dfd529c323e55f705cb30`
- Reviewed head: `c9cd273ecee2e8857beb39152293964012b06312` (worktree clean)
- Scope: 6 files, all under `.claude/skills/write-satellite-content/`; `chrome-repeat.ts` and renderer untouched per design exclusions. No `AREA.md` in diff, nothing to path-list.

## Verification evidence (rerun by B)

- `bun test ./.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` → 5 pass / 0 fail
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → 38 pass / 0 fail, 351 expects
- Report's remaining evidence (chrome-repeat 5/5, chrome-copy 13/13, selftest 1906/1906, hooks:verify exit 0) accepted as recorded; no reason to doubt, and B's reruns match.
- Probe (throwaway script, since removed): site-1 with `menu_label` and `footer_line` both equal to `Shared tagline for all`, site-2 with that `menu_label`, yields rows `[site-1,menu_label]`, `[site-2,menu_label]` only — site-1's colliding `footer_line` is missing. See F1.
- Tests use the real comparison, real verify subprocess, and real `checkChromeRepeat`; no mocks of the unit under test. No wording assertions beyond literal codes and field paths.
- Doc pages for the changed behavior (`chrome-copy-instruction.md`, `repair-chrome.md`) were updated in the diff; `prep.md`, parent `SKILL.md` rows, and `kit/quickref.md` (no chrome mentions) make no contradicting claims. `skill-dependencies.yaml` tracks no edge for this skill; `contracts:verify` green.

## Findings

### F1 (Fix): enumeration drops the peer field after each hit, under-reporting same-value fields

`scripts/dedupe-chrome.ts` splices the matched entry from both `left` and `right` after each hit. Plan D1 and the U1 brief specify dropping the matched left field only. When two fields on one site share a normalized 4+ word value that a peer also carries, only the first field is reported; the second keeps colliding after the repair round, so the lane needs an extra verify-to-repair cycle instead of ending clean.

Cites brief done-criterion 2 (the repair end-state must reach zero `chrome-repeat.ts` hits with only colliding fields changing — incomplete enumeration breaks the one-round end-state) and plan D1's specified algorithm. Reproduced with the probe above.

Repair: delete the `right.splice(...)` line so every left field is tested against all peer fields, and add one unit case with two same-value fields on one site asserting both rows. Existing `toHaveLength(4)` / `toEqual` cases are unaffected (each left field matches at most one peer string there).

## Verdict

`fix` — one concrete defect (F1), one-line fix plus one unit case. Everything else meets the plan: imported comparison with no local reimplementation, 4-word filter, verify-to-repair wiring with read-only peers, brief fields, instruction rule, deterministic tests, and a complete report.
