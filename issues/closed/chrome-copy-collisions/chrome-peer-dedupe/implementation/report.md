# Implementation report: chrome-peer-dedupe (slot B)

## Outcome

Implemented plan A1-A8 in two worker waves plus B staleness fixes. All criteria verified.

- Base: `b88dbad71ecea9f5b21dfd529c323e55f705cb30`
- Committed head: `c9cd273ec` (branch `chrome-peer-dedupe`, worktree clean)

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` (new, U1 `4b22fb5d2`): pure `findChromeCollisions` detection through the imported `compareChromeStrings`, with the 4-word predicate on `normalizeChromeString` output. Covers C1, C3.
- `.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` (new, U1): 5 unit cases (cross-field match, multi-hit enumeration, 1/3-word exempt boundary, no self-match). Covers C1, C3.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (U2 `bec21f8b7` + B comment fix): `chrome_copy_repeat: 'chrome'` in `ITEM_KIND`, cross-site `chromeRepeatFindings` pass over affected sites plus read-only ledger peers, chrome repair brief gains `colliding_fields`/`peer_strings`. Covers C2.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (U2): `writeChrome` default `return_link` made per-site distinct (`Back to the start <siteId>`); new 4-site identical-body case with simulated worker rewrite and real `checkChromeRepeat` tail; new short-label case. Covers C2, C3.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` (U3 `823e28b54` + B clause): peer-uniqueness rule bullet for 4+ word strings; enforcement sentence now also names `chrome_copy_repeat`. Covers C4.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` (U3 + B intro fix): repeat-item resolution (rewrite only `colliding_fields`, byte-identical rest, normalize-distinct from `peer_strings`); intro now names both item codes. Covers C2.

B direct edits (comment + doc staleness, 6 lines): gate comment names both codes; repair-chrome intro no longer claims `chrome_copy_invalid` only; instruction enforcement sentence names the repeat code.

## Commands run with pasted results

Worker changed tests (each wave, `AKROGON_BASE=b88dbad71...`): `hooks:parity` 17 pass / 0 fail, `contracts:verify` ends `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).

B final verification, lane at `c9cd273ec`:

- `bun test ./.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` → 5 pass / 0 fail
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → 38 pass / 0 fail, 351 expect calls (C3 case red before the gate change, green after — worker evidence)
- `bun test ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts` → 5 pass / 0 fail
- `bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts` → 13 pass / 0 fail
- `grep -n "compareChromeStrings\|normalizeChromeString" .../scripts/dedupe-chrome.ts` → import lines plus call sites only, no local definitions (C1)
- `grep -n "4 or more words" .../chrome-copy-instruction.md` → rule bullet (C4)
- `AKROGON_BASE=... sh -c ': ... && bun run hooks:parity && bun run contracts:verify'` → 17 pass / 0 fail, `contracts: ok`
- `bun run hooks:selftest` → 1906 pass / 0 fail across 123 files
- `bun run hooks:verify` → exit 0, mojibake PASS, image-prop-wiring PASS (C5)

Not run: `chrome-copy-e2e.test.ts` (~10 min). Its fixtures build every chrome string from a per-site sentinel (`chromeFor` in `chrome-copy-e2e-run.ts`), so no 4+ word cross-site repeat exists for the new gate to flag; its `neg.peer_repeat` case calls the audit comparison directly, not verify. Judged no-impact by construction.

## Known limitations and unverified criteria

- Open limitation (from plan): prep workers write `chrome.json` in parallel without seeing peers, so the rule is advisory at write time and enforced post-hoc through verify-to-repair — one repair round per collision instead of a build/review cycle.
- Repair briefs always carry `colliding_fields`/`peer_strings` (empty when only `chrome_copy_invalid` items exist); simplest threading, no conditional shape.
- Peer-contributes-never-receives is covered indirectly (C3 all-affected + C4), with no dedicated peer-exemption case — same shape as the sentence-repeat peer coverage.
- Unverified criteria: none. C1-C5 each have the evidence above.

## Repair r1 (check.fix)

- Before: `c9cd273ec` (reviewed by A and B). After: `36e53a6f3` (worker `e1f02715e` cherry-picked, worktree removed).
- Fixes review-B F1 and review-A N1: deleted the `right.splice` line in `dedupe-chrome.ts` so every left field is tested against all peer fields; added the same-value-fields unit case (demonstrated red pre-fix with the `footer_line` row missing, green post-fix). Fixes review-A N2: items sentence now says findings name site and field, with `chrome_copy_invalid` additionally naming the route.
- Reran after repair: dedupe 6/6, verify-network 38/38, parity 17/17, contracts ok, `hooks:verify` exit 0.
