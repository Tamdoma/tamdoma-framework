# Design: short-label-variety

## Binding decisions, verbatim

Source: `issues/chart/satellite-content-output/forks/reader-output.md`, section Taken and its Corrections 1 and 2 (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. Each later correction binds over the earlier lines it names; where lines conflict, the later correction wins. Q1, Q2 and Q4 belong to sibling leaves of issue satellite-content-output and are excluded; Q3 has no leaf.

From Taken (A's pick under autopilot, 2026-10-29, `1a 2a 3a 4a 5a 6a`):

- Q5 = 5a: label fields (`nav_labels:*`, `menu_label`, `not_found.return_link`) are refused as cross-site repeats at any word count; prose fields keep the 4-word floor; one field-aware predicate inside `chrome-repeat.ts` serves both `dedupe-chrome.ts` (verify) and the audit, deleting `isRepeatable`; the instruction line states it. Package-authored footer text stays with the design step and rendered review. Reason: the operator named labels; one rule, two callers. Rejected: 5b all strings and rendered footers (chance collisions, design repair route); cap; judgment only. Standing dissent: B (rendered package footers).
- Q6 = 6a: one issue, five leaves, no blocked-by. Reason: independent outcomes; shared files are not dependencies. Standing dissent: C (C-R9, three leaves by shared file).

From Correction 1, after the final-shape check (A, autopilot, 2026-10-29):

- Q5: both 4-word filters (`dedupe-chrome.ts` `isRepeatable` and `chrome-repeat.ts` `isRepeatable`/`MIN_REPEAT_WORDS`) become one field-aware predicate exported from `chrome-repeat.ts`; `dedupe-chrome.ts` loses its copy (C-F6). `checkChromeRepeat` keeps skipping package sites; verify-network is the enforcing leg for package sites and the audit guarantee covers pooled sites only (B-F3, C-F6).
- Q6: one issue, four leaves (#477, #487, #474, #475), no blocked-by; #478 needs none.

From Correction 2, after the leaf review (A, autopilot, 2026-10-29):

- Q5 field set (replaces the `menu_label` part of 5a): label fields are `nav_labels:*` and `not_found.return_link`; `menu_label` stays under the 4-word floor. Reason: the fixture network's recorded chrome (model output, `per-site-content-weave` recorded) has `menu_label` "Menu" on all four sites and is the only label collision there; refusing it needs a re-recorded chrome write, a paid model run that waits on an operator grant and would park all four leaves; hand-editing the recording is refused (B-F3). Menu-label variety is recorded under Off route for the operator. Pick against the #475 expected behavior for the menu label only.
- Q5 group size (C-L5): at N sites each label field meaning needs N distinct destination-true labels; the leaf proves the deterministic refusal at 10 sites (all distinct passes, one repeat refuses); whether a writer finds 10 honest labels per meaning stays unproven and is paid in repair rounds.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: a policy change with one rule shared by writer and checkers. Criterion 1 shows the base emitting nothing first. The check depends on group size: at N sites each label field meaning needs N distinct destination-true labels; criterion 4 tests the deterministic refusal at 10 sites (the largest reported network), all distinct passing and one repeat refusing; whether a writer finds 10 honest labels per meaning is model-judged supply that stays unproven and is paid in chrome repair rounds. Proof is the leaf's own cases in existing suites: `write-satellite-content/test/dedupe-chrome.test.ts` and `verify-network.test.ts` (two expectations pin the old exemption and flip, with the reason recorded), `test-audit-satellite-network/test/chrome-repeat.test.ts` and its fixture runner, run by `bun run test:satellite-content` and `bun run test:audit-satellite-network`; criterion 6 is a command the destination's `checks` already run, over the fixture's recorded chrome unchanged (it satisfies the new rule: its nav labels and return links already differ, and `menu_label` keeps the floor); criterion 7 reads the instruction file and the field classes from the predicate's own source, never a hand-copied list. No live or model run; no fixture recording is edited; no new machinery.

## Leaf architecture

Owned surfaces: `test-audit-satellite-network/scripts/chrome-repeat.ts` (field-aware predicate replacing `isRepeatable`/`MIN_REPEAT_WORDS`, exported); `write-satellite-content/scripts/dedupe-chrome.ts` (imports it, own `isRepeatable` deleted); `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` Label rules; tests named above.

Field classes come from the field names `_shared/libraries/chrome-copy.ts` `chromeStrings` emits: label fields are `nav_labels:<route>` and `not_found.return_link`; every other field, `menu_label` included, is a prose field.

Changed preconditions and their consumers: `compareChromeStrings` now matches short label strings. Consumers: `verify-network.ts` `chromeRepeatFindings` (via `findChromeCollisions`) routing to the existing chrome repair unit (`repair-chrome.md`, whose constraints already allow 1 to 3 words), and the audit `checkChromeRepeat`. Existing networks with shared short labels get `chrome_copy_repeat` at their next content verify and repair through the existing chrome unit; no migration.

Open for the plan: the instruction's sentence that the `chrome-copy-complete` gate emits `chrome_copy_repeat` (B found `check-chrome-set.ts` parses per-site shape only); the plan states which gate emits it today and the Label rules say only what is true, without adding a prep-time cross-site pass.

Exclusions: `menu_label` variety (chart Off route); package-authored footer text and rendered package output (design step, rendered review); fixture recordings unchanged; no repeat cap; no label catalog; no prep-time cross-site pass; the 22-character and destination-meaning rules unchanged.
