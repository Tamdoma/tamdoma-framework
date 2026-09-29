# Brief U2: verify cross-site chrome pass + tests + fixture fix

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-peer-dedupe-u2

## 1. Goal

Wire peer-dedupe detection into the content-verify gate (plan D3, D4) with gate-level tests (plan A2, A5, A7). Prerequisite: U1's `scripts/dedupe-chrome.ts` landed (import it; do not reimplement).

## 2. Numbered acceptance criteria

- C1: `verify-network.ts` runs a cross-site chrome pass after the existing per-site `checkChrome` calls: affected sites plus read-only ledger peers contribute strings, only affected sites receive `chrome_copy_repeat` items routed to kind `chrome` via `ITEM_KIND`. Verified by new gate cases.
- C2: The chrome repair brief for a site with repeat items carries `colliding_fields: string[]` (that site's colliding field paths) and `peer_strings: {site_id: string, field: string, value: string}[]` (raw peer values). Verified by reading the written brief JSON in the test.
- C3: Four affected sites with byte-identical 4+ word `not_found.body` (and otherwise distinct chrome) yield repeat findings naming only `not_found.body` on each site; after the test rewrites only those named fields with distinct strings, the real `checkChromeRepeat` over the four sites passes and every other field is byte-identical to before. Verified by the new 4-site case.
- C4: Sites sharing only short labels (identical `Menu` menu_label, identical 1-3 word nav labels) yield zero `chrome_copy_repeat` items. Verified by a new case.
- C5: The full existing `verify-network.test.ts` file stays green after the minimal fixture update in step 4. Verified by running the whole file.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`checkChrome`, `chromeBucket`, `ITEM_KIND`, `repairBrief` chrome branch, `repeatFindings`/`peerRepeatSource` for the peer-contribute-never-receive pattern, main loop over affected sites)
- `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` (U1's landed `findChromeCollisions`; import, do not copy)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (`writeChrome`, `writeWeaveManifest`, `runVerify`, chrome gate cases near line 1608)
- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` (`checkChromeRepeat(payloadPaths, payloads)` used only by the test for the final assertion; payload paths are `<siteRoot>/08-audit/per-site-comparison-payload.json`)
- This skill folder's `ponytail.md` (at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md)

Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files (all under `.claude/skills/write-satellite-content/`):

- `scripts/verify-network.ts`: add `chrome_copy_repeat: 'chrome'` to `ITEM_KIND`; add a cross-site pass function that parses each affected site's `chrome.json` (skip sites whose file is missing or unparseable — the per-site finding already covers them) plus each ledger-non-affected peer's `chrome.json` (skip silently when missing/unreadable, mirroring `peerRepeatSource`), calls `findChromeCollisions`, and pushes `{code: 'chrome_copy_repeat', detail: '<site> <field> repeats <peerSite> <peerField>: <JSON value>'}` items into that site's `chromeBucket`; extend the chrome branch of `repairBrief` with `colliding_fields` and `peer_strings` derived from the bucket items (parse back the site/field/value from the detail strings, or thread a map — pick the smaller diff that keeps details greppable); call the pass in `main` after the affected-site loop, before brief writing, so repeat items land in the same site/chrome buckets and briefs.
- `test/verify-network.test.ts`: change the `writeChrome` helper's default `return_link` from `Back to the start` (4 words, identical on every site, now correctly flagged) to a per-site distinct string (e.g. `` `Back to the start ${siteId}` `` — keep it simple, keep other defaults); add the C3 4-site case (run verify, assert findings name only `not_found.body` per site, assert brief `colliding_fields`/`peer_strings`, rewrite only those fields with distinct 4+ word strings, run real `checkChromeRepeat` over `<site>/08-audit/per-site-comparison-payload.json` paths with minimal `Payload` objects, assert no throw, assert untouched fields byte-identical); add the C4 short-label case.

Needed interfaces:

- `findChromeCollisions(sites: {siteId: string, chrome: ChromeJson}[]): {siteId, field, value, peerSiteId, peerField}[]` from `../scripts/dedupe-chrome` (U1; read its landed signature first, use as-is)
- `checkChromeRepeat(payloadPaths: string[], payloads: Payload[])` from `../../../test-audit-satellite-network/scripts/chrome-repeat` (test only)
- Existing `parseChromeJson`, `ChromeCopyHalt`, `sectionRoots` already imported by verify-network

Chunks that must land first: U1 (`scripts/dedupe-chrome.ts`). Paths this unit owns: `scripts/verify-network.ts`, `test/verify-network.test.ts`. Consumed output: U1's export signature. Shared resource: none (U3 touches only docs).

## 5. Do-not, reasons and exceptions

- Do not edit `dedupe-chrome.ts`, `chrome-repeat.ts`, or any doc file; U1 and U3 own those. Reason: wave independence. Exception: none, return a mismatch with evidence instead.
- Do not loosen detection to keep old fixtures green (no threshold change, no carve-outs). Reason: the gate must match the #14 rule; fixtures adapt to the gate. Exception: none.
- Do not widen the `writeChrome` helper change beyond varying the colliding default(s); if more defaults collide, vary them the same minimal way and report it. Reason: minimal diff. Exception: none.
- Do not invent a new repair kind or lane; `chrome_copy_repeat` routes to the existing `chrome` kind and `repair-chrome` subroutine. Reason: fewest moving parts. Exception: none.
- Restated: stay in the two owned files because waves are independent; never loosen detection because fixtures follow the gate; keep helper edits minimal because diff size matters; reuse the chrome kind because the lane already exists; any conflict is a mismatch return, changeable only by a revised brief from B.

## 6. Ordered steps

1. Read the five read-first paths, noting U1's landed `findChromeCollisions` signature (no criterion; grounding).
2. Add the C3 and C4 cases to `test/verify-network.test.ts` first and run the file to show the new cases red (gate has no cross-site pass yet). (C3, C4)
3. Implement the `verify-network.ts` changes: `ITEM_KIND` entry, cross-site pass, brief fields, main-loop call. (C1, C2)
4. Update the `writeChrome` helper default(s) minimally so pre-existing cases pass under the new gate; re-run the full file to green. (C5)
5. Complete the C3 rewrite-and-recheck tail (simulated worker rewrite, real `checkChromeRepeat`, byte-identical assertion) and re-run to green. (C3)
6. Run section 7 commands.

Advisory size: 2 files, under 10 turns; the test file is large, so read only the helper block and chrome gate cases plus lazily what failures name.

## 7. Commands

Run from the worktree root after `bun install`:

- Changed-test command: `AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

B runs the full suite separately; do not substitute or expand these.

## 8. Done-when, evidence and report

Done when C1-C5 hold with the full targeted file green and the section 7 commands pasted. Report the commit ID, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
