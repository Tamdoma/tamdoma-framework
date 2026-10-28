# Sub-brief 2 — package-layout-repair W1-U2: reviewer and verify docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/package-layout-repair-u2` (detached at the leaf HEAD; `bun install --frozen-lockfile --backend=copyfile` if you run tests).

## 1. Goal

Update three markdown docs to the locked ownership rule and the new gate behavior. Plan decisions **D6** (rubric rule) and **D7** (verify doc lines). Doc-only unit — no code, no tests.

## 2. Numbered acceptance criteria

1. `rendered-satellite-review.md` Step 2 states: a P1 failure files `kind: 'design'` when the finding's evidence names the package file or selector (template, `chrome.html`, `site.css`) that causes it; wrong words stay `page_content` or `chrome`; a bad photo entry stays `photo`; a defect owned by anything else (renderer menu script, measurement) or with no identified owner stays `page_content`, the operator stop. The `heading` design field is gone; a design finding is `url_path` + `failure`.
2. Step 3's findings-map `design` row reads `url_path`, `failure` (failure names the package file or selector plus page kind, state, and capture evidence). The narrow "rendered heading prints a template part name" wording is replaced by the ownership rule, not kept beside it.
3. `rendered-review-verify.md` step 2 says the rerun accepts `pass` or `skipped` (a below-`network_comparison_min_sites` comparison has nothing pairwise to judge) and halts otherwise; step 5 + merge item 4 say the design-request merge runs at any site count while `variety-findings.json` is consumed only at two or more sites; gate-hold `spec_path` names `08-review/variety-findings.json` for pair-driven rows and `<site>/08-review/site-review.json` for finding-driven rows; the `Halts` list drops `INSUFFICIENT_SITES` (the rerun accepts it).
4. `test-audit-satellite-network/SKILL.md` line ~54 names design findings beside named/blocked pairs as reasons the envelope is non-empty.
5. Every literal token the committed rubric test checks appears in `rendered-satellite-review.md`: `package file or selector`, `site.css`, `chrome.html`, `no identified owner`, `page_content`, `photo`, `chrome`, and one line containing `` `design` `` , `` `url_path` `` and `` `failure` ``.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — owned; Step 2 heading-leak bullet (~line 66), Step 3 findings-map table (~line 88).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — owned; steps 2 and 5, `## Network variety` items 4-5, `## Halts` list.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — owned; ~line 54 route-table row.
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — the committed test `the rubric states the design ownership rule and design finding fields` (token list); read, never edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (exclusive to this unit):

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`
- `.claude/skills/test-audit-satellite-network/SKILL.md`

Keep the doc's voice and table layout; minimum-diff prose edits, no reformatting.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` or `.test.ts` file — reason: doc-only unit; exception: none.
- Do not keep the old "heading prints a template-part name" wording as a second rule — reason: the criterion needs ONE ownership rule stated; the template-name leak is an instance of the design rule, not a separate one; exception: none.
- Do not rename the request `source` or reorder halts in the doc — reason: both are locked unchanged; exception: none.
- Do not describe p2_coverage or variety file reads as running at one site — reason: only the merge and its writes run at any count; exception: none.

## 6. Ordered steps

1. Read `ponytail.md`, both rubric sections, the verify doc's named steps/items, and the committed token test.
2. Rewrite the Step 2 bullet and the Step 3 `design` row in `rendered-satellite-review.md` (acceptance 1-2, 5).
3. Edit `rendered-review-verify.md` steps 2, 5, merge item 4, gate-hold `spec_path` literals, and the halts list (acceptance 3).
4. Edit `SKILL.md` ~line 54 (acceptance 4).
5. Run the section-7 command; the rubric-token test must go green. Other tests in that file (mergeVarietyFindings null cases) stay red until a later unit — that is expected, not a mismatch.
6. Commit only the three doc files.

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts --test-name-pattern rubric
```

Run it via `akrogon run-check --name brief2-docs -- <cmd>` from the worktree and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: the three docs carry the new rule and lines, the rubric-token test passes, and one commit holds only the three files. Report the commit ID and paste the check citation line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
