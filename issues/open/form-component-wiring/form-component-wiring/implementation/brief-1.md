# Sub-brief 1: component-build.md rule 8 + checklist line

## 1. Goal

Plan decisions D1/D2: give `component-build.md` Step 4 the provider-wiring rule so a built lead-form component takes the `formspark` prop and sections forward it.

## 2. Acceptance criteria

1. `component-build.md` Step 4 ends with a numbered rule 8 stating: a component rendering a lead `<form>` takes one optional typed `formspark` prop `{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}`; when set, the component renders `method="post"`, the action, `data-botpoison-public-key`, `data-source-fields`, the `_redirect`/`_error`/`_append` and `page_url` hidden inputs and the empty source-field inputs per `forms/formspark` Step 3; when `fileUploadField` is set the component renders the named upload carrier per the library `upload-field` rule; every section embedding the form forwards the prop unchanged; page assembly only passes the object and cannot add markup inside a built component.
2. The file's Validation Checklist gains one line: every component rendering a lead `<form>` exposes the optional `formspark` prop, and every section embedding the form forwards it unchanged.
3. No other content of the file changes.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — target file; rule 8 is appended to the Step 4 numbered list (currently ends at rule 7 before `### Step 5: Handle Image Variants`).
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 is the cited markup spec.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — rule IDs cited only (`upload-field`).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` only.
- Suggested rule 8 text (adapt Buffalo's wording, keep the repo's bold-term style):

```md
8. **Form components carry the provider wiring.** A component that renders a lead `<form>` takes one optional typed `formspark` prop (`{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}`). When it is set, the component itself renders `method="post"`, the action, `data-botpoison-public-key`, `data-source-fields`, the `_redirect`/`_error`/`_append` and `page_url` hidden inputs and the empty source-field inputs, per `_shared/subroutines/forms/formspark.md` Step 3. When `fileUploadField` is set, the component renders the named upload carrier per `_shared/libraries/formspark/INDEX.md` rule `upload-field`. Every section that embeds the form forwards the prop unchanged. Page assembly only passes the object. It cannot add markup inside a built component, and the form provider is known only after component build.
```

- Suggested checklist line (append at end of the Validation Checklist list):

```md
- [ ] Every component rendering a lead `<form>` exposes the optional `formspark` prop and every section embedding the form forwards it unchanged
```

- Worktree creation commit: `8ae3a83f03` (fill-in at launch); worktree path is supplied in the dispatch line.

## 5. Do-not, reasons and exceptions

- Edit nothing outside `component-build.md`: siblings own `formspark.md`, `page-assembly.md`, `forms-provision.md`; test files are already committed by A.
- Do not edit or add tests: the criterion test exists already; a wrong or red planned test is a mismatch returned to A.
- Never run `git stash`: worktrees of this repo share one stash. To set work aside commit a WIP, then `git reset --soft <creation commit>` and make the single returned commit.
- A conflicting requirement returns as a mismatch with evidence, not a scope change; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the target file, find Step 4's numbered list end (rule 7) and append rule 8.
2. Append the checklist line.
3. `git diff` the file; commit on the detached HEAD with a message like `feat(form-component-wiring): component-build rule 8 formspark prop contract`. Return the commit ID.

About 1 file, under 8 turns.

## 7. Commands

No test commands — prose-only change. Self-check: `git --no-pager diff HEAD` shows only the two additions, and `grep -n 'formspark' .claude/skills/dev-build-astro/subroutines/phases/component-build.md` finds the rule. Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both additions present, nothing else changed, one commit containing them.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
