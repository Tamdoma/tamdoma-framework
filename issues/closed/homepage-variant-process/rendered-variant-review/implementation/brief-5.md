# Brief 5: blueprints + assembler trim

## 1. Goal

Point the three website blueprints at the new route and trim taste-grep rows from `variant-assembler.md` per plan D14, D15. Trivial edits; no new tests.

## 2. Numbered acceptance criteria

1. `local-business-website.md` (~71-73), `national-brand-website.md` (~70-72), `ecommerce-website.md` (~70-72) `mockups-impeccable-audit` phases each gain `route: rendered-variants` and `repairs_with: design-variant-batch`, matching the existing `route:`/`repairs_with:` style of sibling phases.
2. `variant-assembler.md` Step 3 (88-96) no longer reads the Google Fonts URL or CDN tier; Step 6 (126-156) loses the Bold aesthetic, Animations, Google Fonts, and CDN resilience rows; the Validation CDN line (213) is removed.
3. Content, placeholder, `data-section`, asset and photo rows, the file count, and the motion coverage CLI stay.

## 3. Read-first list

- The three blueprint `mockups-impeccable-audit` entries + one sibling phase using `route:`/`repairs_with:` (style to copy)
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` Steps 3 and 6
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`: two lines each under `mockups-impeccable-audit`.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: Step 3 bullet deletions, Step 6 table-row deletions, line-213 deletion. No other text changes.

## 5. Do-not, reasons and exceptions

- Do not touch blueprint tables, prose, or other phases (criterion 1 names one phase each). Exception: none.
- Do not touch assembler Steps 1, 2, 4, 5, 7 or 6.6 (other leaves own them). Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: named phases and Steps 3/6 only, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Edit the three blueprint phase entries (criterion 1).
2. Edit `variant-assembler.md` Step 3, Step 6, line 213 (criteria 2-3). Verify with `git diff` that only the named lines changed.
3. Run section 7 commands.

Advisory size: 4 files, under 6 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify` (this is the changed-tests command; there is no `test_changed` script)

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted `git diff --stat`, a grep showing the new route lines, and `test_changed` output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
