# Review A: short-label-variety

Base: `27bad176d1491eafd8d805a81b4edca25d00dc63` (merge-base with origin/main)
Reviewed head: `7a9383a45fb41640ae45b8a41ab1e251d8d11f96`
Verdict: **fix**

Reviewed the full diff (7 files): product `chrome-repeat.ts`, `dedupe-chrome.ts`, `chrome-copy-instruction.md`; tests `chrome-repeat.test.ts`, `dedupe-chrome.test.ts`, `verify-network.test.ts`, `chrome-copy-instruction.test.ts`. Report at `implementation/report.md`; `akrogon verify` green on head.

## Fix

F1 — `compareChromeStrings` right-map shadowing can miss a repeat the rule must catch.

- Defect: `rightByNormalized` indexes every right entry by normalized value, last write wins. `chromeStrings` emits label fields before prose fields (`nav_labels` first, `menu_label` and `footer_line` later), so an under-floor prose entry overwrites a same-valued repeatable label entry in the map. A left entry matching that value then sees a non-repeatable match and the pair is a miss — while the reverse direction hits.
- Realistic source: an ordinary writer-produced `chrome.json` — e.g. site B labels both its `/about` nav entry and `menu_label` "Menu" while site A also uses "Menu" for `menu_label`. Reusing one short string across a label and a prose field is exactly the conventional-label habit this leaf targets.
- Consequence today: `checkChromeRepeat` compares each unordered pair once, in `payloadPaths` order, so whether the audit halts `CHROME_COPY_REPEAT` depends on which site is listed first — `compareChromeStrings(A,B)` returns null, `compareChromeStrings(B,A)` returns the hit (observed live; see evidence below). In `findChromeCollisions` both directions run, so site B gets its row but site A's `chrome_copy_repeat` item is silently missing — the attribution the brief's colliding_fields/peer_strings repair depends on.
- Criterion hit: criterion 5 (the audit halts for two pooled sites sharing a short label field — the halt must not depend on payload order) and criterion 1's per-site item completeness.
- Evidence: `bun -e` probe on head — `compareChromeStrings([{menu_label:"Menu"}], [{nav_labels:/about:"Menu"},{menu_label:"Menu"}])` → `null`; reversed → `{"leftField":"nav_labels:/about","rightField":"menu_label"}`.
- Repair direction: let repeatable entries win the right map (e.g. index non-repeatable entries first, repeatable entries last), or test the matched pair against all same-valued right entries — not against the single shadowed survivor.

## Nits

N1 — `chrome-copy-instruction.md` prose bullet says "short conventional prose under 4 words is exempt", which reads like an absolute exemption while the OR compare still flags a short prose string that repeats a peer label field. The reader could write a prose string identical to a peer label and be surprised by the repair item. Deferred: the enforcement sentence directly above it names the label-side rule and the behavior is correct; wording that closes the ambiguity (e.g. "exempt unless the string repeats a label field on another site") is a doc refinement, not a defect. Promotion evidence: a writer complaint or an operator-confirmed ambiguity.

## Checks

- `akrogon verify` on head `7a9383a45f`: green (report evidence; receipt in `~/.akrogon/verify-passes/`).
- Planned criterion tests all pass on head; suites `test:satellite-content` (483), `test:audit-satellite-network` (86), `test:satellite-fixture-network` green per `implementation/` logs.
- `Test-Change:` trailers present on the two test commits, consistent with the changed test files.
- AREA.md files: none touched. Docs: only `chrome-copy-instruction.md` changed; statements verified against live code (`check-chrome-set.ts` is per-site only — attribution correct; `menu_label` prose class correct). No other documented behavior changed.
- Lesson lines: none touched.

## Test-Change trailers

- `7c95d8ffee` — verify-network.test.ts (default labels site-distinct, exemption flip, new cases), dedupe-chrome.test.ts (new cases), chrome-copy-instruction.test.ts (new file): consistent with diff.
- `9ae57b88aa` — chrome-repeat.test.ts (flip + new cases): consistent with diff.
