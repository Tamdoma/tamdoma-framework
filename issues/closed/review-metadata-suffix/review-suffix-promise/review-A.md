# Review A: review-suffix-promise

Base: `a0348c225e` (AKROGON_BASE after implement refresh). Reviewed head: `72be8129c`.
Diff: 2 files, +39/-1 — `.claude/skills/write-review-copy/subroutines/lanes/website.md`
(one line) and `.claude/hooks/tests/review-copy-edit.test.ts` (new `website
metadata suffix` describe, 38 lines). `check-review-edit.ts` carries no diff, as
the design requires.

## Evidence

- `akrogon verify` green on `72be8129c` (implement pass, after rebase).
- Post-rebase proofs in `implementation/report.md` and kept logs
  `implementation/check-impl-*`: criterion-3 tests 2 pass/0 fail; lane text in
  context byte-equals the source file; promise phrase absent from website and
  default contexts; default context byte-equals website; base↔head website diff
  is exactly the removed line; landing/pitch/satellite contexts byte-identical
  to base captures.
- Live check: `grep "everything the brief places after it" .claude/` — no
  remaining occurrence outside issues.
- Commit `8ddc3623` carries the required `Test-Change:` trailer naming the added
  cases and that no existing expectation changed.

## Against plan, brief and design

- D1: the lane edit is the exact line the design's `## Taken` Q1/1a names —
  item 3 keeps "the single `<!-- METADATA -->` delimiter", drops "and everything
  the brief places after it". Other items untouched.
- Design exclusions hold: quickref "proves it" line unchanged (D1 dissent
  carried to framework-check-review), sibling lanes untouched, writer files
  untouched, fixtures read-only, no recording edited, no model session, no paid
  call, no `.env` touched.
- Criterion 1: verified via real `inject-context.ts` runs, not a pinned
  sentence — matches the plan's D4/D5.
- Criterion 2: byte-identical outputs confirmed on the rebased head.
- Criterion 3: both named scenarios have tests at the check's CLI on the real
  `hollow-brook` fixture; the notes edit needle sits after the delimiter and
  outside every approved span (fixture scan: no below-delimiter spans).
- The writer-content parser contract (`write-content/SKILL.md` "Everything
  after `<!-- METADATA -->` is writer-internal metadata") remains true — a
  reader-side statement, not a review freeze. No documented behavior claim is
  stale. No AREA.md in the diff; no doc page names the removed phrase.
- Grant count: no covered operation ran this leaf; nothing to audit.

## Findings

None.

- Nits: none recorded. The one conceivable addition (a test for an approved
  span below the delimiter) has no realistic source in any fixture page and is
  outside the two results criterion 3 names; noted in plan.md, no case added.

## Verdict

`ready`
