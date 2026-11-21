# Rebuttal D: browser-gate-cost

Slot D, 2026-11-20. Disagreements only. Main read at 3695f13851, Buffalo read only. Tier `inspected` means read today.

## M1

- X1. A's reason for one leaf has no evidence. "D4 without D1 to D3 turns main's own suites red" needs a suite that runs the gate on a page with a web font. Only `test/hero-first-paint/run.js` runs `verify-first-paint.js`, and no file under `test/hero-first-paint` or `test/mpa-navigation` has `@font-face`, `woff` or `fontsource` (grep, inspected). With no font, the hold never fires and `document.fonts.ready` resolves at once, so D4 alone stays green.
- X2. I change my pick to one leaf, for a different reason. D1 has no proof on main except the font-shift gate case, and that case needs both the new kit file (`run.js:45` copies `pattern-motion-observer.js` from the kit) and D4. So D1 to D3 are not checkable without D4. My two-leaf split fails "independently checkable".

## M2

- X3. I keep (c). Option (b) keys the hint on a motion-armed hiding element, which is a guess at the cause. It prints "re-copy" on a site whose copy already equals the kit, for example when a late layout shift pulls an armed item into view. (c) compares bytes, so the line is true every time it prints. (b) also edits the `FIRST_PAINT_HIDDEN` detail, which #793 says stays unchanged.

## M3

- X4. Order is consumed output, not file overlap. INTAKE.md line 161 (#776 seed, practitioner): "The gate read after `load`, and with 4 route/viewport pairs in parallel" the font swap lost the race. Main runs pairs serially today. Consequence if #757 lands first: main gains the 4-pair load that produced the flake, with no D4 to remove it. With X2 the edge is #757 blocked-by the single #776 leaf.

## M4

- X5. The cost line is wrong for both options, including mine. A's count is right (Buffalo `website/.page-map.json`: 21 sources, 10 multi-route, 134 routes, inspected). So option (b) samples 11 pages on Buffalo, not "about eight", and option (a) samples 21. The gate stops at the first page that fails, but a passing page may take up to three runs. At about 10 s per run, (b) can reach 343 s and (a) 655 s against `timeout_ms` 300000. Consequence: a passing site on a busy host is killed and records FAIL, which is the #757 failure again, now in lighthouse.
  - What removes it, for either option: `verify-lighthouse-floor.js` calls `verdicts.save()` after each passed page, the same one-line move as first-paint, so a killed run resumes on the rest.
- X6. I keep (b). The seed asks for one route per template family. (a) adds Buffalo's 11 single-route pages and about doubles cold lighthouse time (about 218 s against 114 s), and that cost returns on every shared-asset change. (b) never samples less than today's five.

## M5

- X7. Mistake 1 (stale review bound to the same `capture_id`) is real, and I can add why it is reachable. Buffalo has exactly one review file, `.spec/workspaces/website/logs/testing/test-verify/site-review/site-review.json`, and one `capture-manifest.json` under `.spec` (inspected). So the log dir is per skill, not per round, and an old review stays beside the capture dir across rounds. `captureId` in `captureFinishedSite` hashes `buildId` plus each capture's file name and two hashes, nothing else.
  - Smallest fix, missing from the merge: `capture_id` also hashes each route's verdict key. The key already covers the checklist, design inputs, checker code and settings. Cost: one accessor on the helper.
- X8. Mistake 3 (`priorPass` reads beside the latest capture dir, so a new log dir loses the earlier review) is missing evidence. It needs a log dir that changes per round. X7's evidence shows a fixed one. If no flow changes the dir, this is not a mistake against the lock. If one does, the effect is lost reuse only, never a wrong pass, because `priorPass` returns null without a review file.
- X9. Mistakes 1 and 3 cannot both happen on one flow. Mistake 1 needs the same dir across rounds. Mistake 3 needs a new one. The merge lists both as live.

## M6

- X10. Status line is ahead of the files. `page-unit-from-page-map` and `upstream-findings-to-operator` both still sit under `issues/open/repair-loop-closure/` (inspected). Keep both as blocked-by until the folders move.
- X11. Missing point for both designs: the carried round only has something to carry when both rounds run on the same fixture site with the same capture dir and store. Round two must be round one's site with the two failing routes fixed in their HTML only. A change to any shared dist file makes every route `reused: false` and the carry branch is never observed.

## M7

- X12. I move to A's view on owners. One owner per seed lets #757, #759 and #776 close on their own delivery. The paid re-record gets its own owner, so #793's deterministic leaves do not wait on grant N1. My "#793 whole in one owner" still holds inside that.

## Open questions

- X13. One answered. The log dir for site review is fixed per skill on Buffalo (X7), which settles which of mistakes 1 and 3 applies there.
