# mobile-reads — test census reason

Areas touched: `.claude/hooks`.

The leaf adds one step to the kept stage-3 reads test in `.claude/hooks/tests/ia-spine.test.ts` (`[mobile-c2]`, planner commit be3136b): a page whose script-1 width is missing or over 500 is refused `NOT_MOBILE` with nothing saved (page 1 writes no pending file, page 2 keeps the pending page 1), a mobile page saves with no `w` in the saved read, and page 2 keeps only links not already on page 1, numbered on from page 1 with no gaps. Later change that could pass green: loosening the width refusal in `pageOutcome`/`save-page.ts` or dropping the page-2 filter passes every other stage-3 test, so a desktop page is saved as mobile competitor reads and duplicate page-2 links double-count in the IA bands with titles shifted. Nearest kept tests, the footer test and the checksum test, save no desktop width and no overlapping page 2, so no searched kept test reaches this boundary. Keep reason as recorded in plan.md beside criterion 2.

The implement correction commit 2dbdca2 changes no expectation: `rawPage` now takes `null` for a missing width (an explicit `undefined` hit its 393 default, so the missing-width case was never built) and the saved-host expectation keeps `www.` (hand-built raw lines are stored as today; the page script strips `www.`, `rawPage` does not).
