# Brief 4 — U4: doc surfaces for criterion 8

## 1. Goal

Update the doc surfaces the leaf's criterion 8 names, per plan decision D8 (scripts removed by #623; menu behavior and its CSS rule are renderer-owned). Worktree: `/home/ivan/.akrogon/worktrees/framework/scriptless-menu-u4`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-render-satellite/SKILL.md` no longer says the current renderer emits a menu or nav script — the frontmatter description and the `{{{nav_links}}}` paragraph lose the menu-script sentence and the "script keeping groups exclusive" claim. Replace with what is true now: groups stay one-open natively through a shared `name`, and the menu/groups carry no script.
2. `.claude/skills/dev-render-satellite/kit/quickref.md` Chrome bullet loses the "Escape/focus-leave handler" claim; state native toggle + the reserved group `name` instead.
3. `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` Constraints gains one sentence beside the existing renderer-owned hooks lines (lines ~88-89): an open menu or group panel's covering styles (position, inset, background) sit on the panel list (`> ul`), not on `details[open]` or a sibling backdrop; the phone menu stays open until its toggle is used, and a group stays open until its toggle is used or another group in the same nav opens; the menu behavior and its CSS rule are renderer-owned.
4. The rendered-review rubric (`rendered-satellite-review.md`) is NOT edited — leaf review LR-1: its script line stays true for built sites at 1.12.0-1.17.2.
5. Verification: `grep -rn "menu script\|nav script\|Escape\|focus-leave\|focus leave" .claude/skills/dev-render-satellite/SKILL.md .claude/skills/dev-render-satellite/kit/quickref.md` returns nothing claiming the renderer emits a script or closes on Escape/focus-leave. (Mentions of what was removed in a past-tense changelog context are acceptable only if the file already carries changelog sections — default to removing the claim outright.)

## 3. Read-first list

- `.claude/skills/dev-render-satellite/SKILL.md` — frontmatter description, `{{{nav_links}}}` paragraph, checklist.
- `.claude/skills/dev-render-satellite/kit/quickref.md` — Chrome bullet.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — Constraints section, renderer-owned hooks lines ~88-89.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (do not touch others): the three files above only.

Preceding chunks: none needed (wave 2 runs beside U3).

## 5. Do-not, reasons and exceptions

- Do not edit any other file — rubric, tests, emitters, rules text all belong elsewhere or are locked.
- Do not editorialize or add history — docs state current behavior, not the change story.
- Do not document Escape or outside-click close anywhere — those behaviors are gone by decision; describing them as current would be false.
- A conflicting requirement → mismatch; exception: a revised brief from me.

Reasons restated: criterion 8 names exact surfaces; the rubric is pinned by `rubric_blob` and stays true anyway.

## 6. Ordered steps

1. Read the three files; find each claim the criterion names.
2. Edit SKILL.md (description + nav_links paragraph), quickref.md (Chrome bullet), site-design.md (one added sentence).
3. Run the grep verification in criterion 5.
4. Commit the three files in one commit.

Advisory size: 3 files, ~10 turns.

## 7. Commands

```
grep -rn "menu script\|nav script\|Escape\|focus-leave\|focus leave" .claude/skills/dev-render-satellite/SKILL.md .claude/skills/dev-render-satellite/kit/quickref.md
```

No test runs — docs only.

## 8. Done-when, evidence and report

One commit on the detached HEAD, conventional message. Command output through `akrogon run-check --name <label> -- <cmd>` where kept (the grep is small enough to paste directly).

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
