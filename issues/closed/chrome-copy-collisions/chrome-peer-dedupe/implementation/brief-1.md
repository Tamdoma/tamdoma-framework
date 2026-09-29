# Brief U1: dedupe-chrome pure module + unit tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-peer-dedupe-u1

## 1. Goal

Create the peer-dedupe detection module (plan D1, D2) with unit tests (plan A1, A6). This unit owns `scripts/dedupe-chrome.ts` and `test/dedupe-chrome.test.ts` under `.claude/skills/write-satellite-content/`. No prerequisite; U2 consumes its export after this lands.

## 2. Numbered acceptance criteria

- C1: `scripts/dedupe-chrome.ts` exports `findChromeCollisions(sites: {siteId: string, chrome: ChromeJson}[]): {siteId: string, field: string, value: string, peerSiteId: string, peerField: string}[]` listing every affected-site field whose 4+ word string repeats on another site, including cross-field matches (left field may differ from right field). Verified by the new unit tests.
- C2: The module imports the comparison from `../../test-audit-satellite-network/scripts/chrome-repeat` (`compareChromeStrings`) and string helpers from `../../_shared/libraries/chrome-copy` (`chromeStrings`, `normalizeChromeString`, `parseChromeJson` only as needed, `ChromeJson` type). It defines no local normalize or match function. Verified by grep showing those names only in import lines plus call sites, and by the unit tests.
- C3: Enumeration is complete: when one site field collides with a peer and another field also collides, both are reported (iterative first-hit removal through the imported comparison, not a single first hit per pair). Verified by a multi-hit unit case.
- C4: Word rule: a string is repeatable only when `normalizeChromeString(value).split(" ")` has length >= 4. "Menu" and "The page moved." (3 words) never collide; "Back to the start" (4 words) does. Verified by boundary unit cases.
- C5: No self-match: identical strings within a single site's own chrome are not reported. Verified by a unit case.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` (the imported `compareChromeStrings(left, right)` returning first `{leftField, rightField, value}` hit or null)
- `.claude/skills/_shared/libraries/chrome-copy.ts` (`chromeStrings`, `normalizeChromeString`)
- `.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts` (existing pattern to copy for pure-compare tests)
- This skill folder's `ponytail.md` (at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md)

Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files (all under `.claude/skills/write-satellite-content/`):

- `scripts/dedupe-chrome.ts` (new): `findChromeCollisions` plus an unexported-or-exported 4-word predicate. Suggested shape: flatten each site with `chromeStrings`, pre-filter entries to repeatable ones, then for each ordered pair (site, peer) iteratively call `compareChromeStrings(remainingLeft, peerEntries)`, recording `{siteId, field: hit.leftField, value: hit.value, peerSiteId, peerField: hit.rightField}` and dropping the matched left field, until null. Pairs are unordered for detection but every colliding site's own fields must appear in the output (U2 attributes findings per site), so run the scan from each site's side against every other site and dedupe identical `{siteId, field, peerSiteId, peerField}` rows.
- `test/dedupe-chrome.test.ts` (new): cases for C1/C3/C4/C5 using `parseChromeJson` fixtures built inline (copy the VALID_CHROME shape from `_shared/libraries/chrome-copy.test.ts`: `_schema_version 1.0.0`, `site_id`, `nav_labels`, `menu_label`, `not_found{heading,body,return_link}`, `footer_line`).

Needed interfaces (imported, unchanged):

- `compareChromeStrings(left: {field: string, value: string}[], right: {field: string, value: string}[]): {leftField, rightField, value} | null`
- `chromeStrings(c: ChromeJson): {field, value}[]`, `normalizeChromeString(s: string): string`
- `ChromeJson` type from `_shared/libraries/chrome-copy`

Chunks that must land first: none. Paths this unit owns: the two files above. Shared resource: none (new files, no edits to existing files).

## 5. Do-not, reasons and exceptions

- Do not edit `chrome-repeat.ts` or any file outside the two owned paths; the design forbids changing the checker and U2 owns the verify wiring. Reason: scope tripwire. Exception: none, return a mismatch with evidence instead.
- Do not reimplement normalization or matching locally (no `.toLowerCase()` compare loops, no local `normalize*` function). Reason: brief criterion 1 requires the imported comparison. Exception: the 4-word predicate on `normalizeChromeString` output is required new logic, not comparison.
- Do not add package.json wiring or skills:typecheck entries. Reason: precedent is ad-hoc runs for this skill. Exception: none.
- Restated: stay in the two owned files because scope is fixed; import comparison because the brief demands it; skip registration because precedent says ad-hoc; any conflict is a mismatch return, changeable only by a revised brief from B.

## 6. Ordered steps

1. Read the four read-first paths (no criterion; grounding).
2. Write `test/dedupe-chrome.test.ts` first (C1, C3, C4, C5): boundary cases (1-word "Menu", 3-word, 4-word identical pairs), cross-field match (menu_label vs footer_line), multi-hit enumeration (two colliding fields on one site), no self-match. Run it to show red (module missing).
3. Write `scripts/dedupe-chrome.ts` (C1, C2): imports, predicate, iterative enumeration with row dedupe. Run the test file to green.
4. Grep-verify C2: `grep -n "compareChromeStrings\|normalizeChromeString"` on the new script shows import lines plus call sites and no function definitions.
5. Run section 7 commands.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Run from the worktree root after `bun install`:

- Changed-test command: `AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun test ./.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts`

B runs the full suite separately; do not substitute or expand these.

## 8. Done-when, evidence and report

Done when C1-C5 hold with the targeted suite green and the section 7 commands pasted. Report the commit ID, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
