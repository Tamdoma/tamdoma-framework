# Brief R1: complete collision enumeration + repair-doc wording (check.fix)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-peer-dedupe-u4

## 1. Goal

Repair review-B F1 and review-A N1 (same deviation: `findChromeCollisions` drops the peer entry after each hit, missing same-value fields) and review-A N2 (repair-chrome items sentence claims a route that repeat details do not carry). No prerequisite; single worker.

## 2. Numbered acceptance criteria

- C1: `scripts/dedupe-chrome.ts` removes only the matched left entry per iteration (delete the `right.splice(...)` line); every other line of the module unchanged. Verified by diff and the green suites below.
- C2: New unit case in `test/dedupe-chrome.test.ts`: one site with two fields sharing one 4+ word value that a peer also carries asserts rows for both site fields. Verified by the case failing on the pre-fix line (worker demonstrates by stashing the C1 edit once, or by reasoning from the recorded probe) and passing after.
- C3: The pre-existing `toHaveLength(4)` / `toEqual` cases still pass unchanged. Verified by the green suite.
- C4: `subroutines/targeted/repair-chrome.md` items sentence reads that findings name the site and field, with shape (`chrome_copy_invalid`) findings additionally naming the route. One sentence only; verified by grep.
- C5: `bun test` on both touched test files fully green. Verified by pasted output.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` (the `left.splice` / `right.splice` pair at the loop tail)
- `.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` (the `hasRow` helper and `reports every colliding field` case to mirror)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` (the `` `<code>: <detail>` `` sentence)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/chrome-copy-collisions/chrome-peer-dedupe/review-B.md` (F1 probe evidence) and `review-A.md` (N1/N2)
- This skill folder's `ponytail.md` (at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md)

## 4. Change list and needed interfaces

- `scripts/dedupe-chrome.ts`: delete the single `right.splice(right.findIndex(...), 1);` line. No other change.
- `test/dedupe-chrome.test.ts`: add one case mirroring `reports every colliding field on a site` — e.g. site-1 `menu_label` + `footer_line` both `Shared tagline for all`, site-2 `menu_label` the same value — asserting `hasRow` for both site-1 fields (peer field on the second row follows the imported comparison's last-wins map order; assert the row the implementation produces, and keep the assertion to site+field presence, not the peer field, if map order feels incidental — no, keep both: the current suite pins exact rows elsewhere, so pin the actual peer field).
- `subroutines/targeted/repair-chrome.md`: reword the items sentence only.

Needed interfaces: none new. Chunks that must land first: none. Paths owned: the three files above.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-network.ts`, `verify-network.test.ts`, `chrome-repeat.ts`, or any other file. Reason: the defect and its proof live in the three owned files. Exception: none, return a mismatch with evidence instead.
- Do not alter existing test expectations to fit the fix. Reason: C3 requires them unchanged. Exception: none.
- Do not reword surrounding doc sentences. Reason: minimal diff. Exception: none.
- Restated: stay in the three owned files because the defect is contained there; keep old expectations because they pin the contract; leave neighbors alone because diff size matters; any conflict is a mismatch return, changeable only by a revised brief from B.

## 6. Ordered steps

1. Read the read-first paths (no criterion; grounding).
2. Delete the `right.splice` line (C1).
3. Add the unit case (C2); demonstrate it fails with the line restored (stash once, run file, unstash) then passes (C2, C3).
4. Reword the items sentence (C4); grep-verify.
5. Run section 7 commands (C5).

Advisory size: 3 files, under 6 turns.

## 7. Commands

Run from the worktree root after `bun install`:

- Changed-test command: `AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun test ./.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` and `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

B runs the full suite separately; do not substitute or expand these.

## 8. Done-when, evidence and report

Done when C1-C5 hold with both targeted files green and the section 7 commands pasted. Report the commit ID, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
