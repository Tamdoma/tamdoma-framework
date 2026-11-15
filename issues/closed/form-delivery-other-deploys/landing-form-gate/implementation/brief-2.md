# Brief 2: deploy skill text — drop the website-workspace scope on the form check (plan D1 doc half)

## 1. Goal

The deploy skill's text stops saying the form-delivery check covers only the website workspace. Each affected sentence keeps its ordering claim and gains the condition that actually applies: non-dry-run static deploys.

## 2. Acceptance criteria

1. `SKILL.md` line ~290 ("A static deploy of a website workspace halts when ...; dry runs and non-website workspaces skip the check.") restates the check's trigger as non-dry-run static deploys, with no workspace scoping.
2. `subroutines/phases/bring-up.md` line ~35: "a non-dry-run bring-up of the website workspace" describes the check running on non-dry-run bring-up generally (its position after the emdash branch return already keeps EmDash out), keeping "before the pinned-Wrangler assertion" and "before any Wrangler or remote call".
3. `subroutines/phases/review-deploy.md` line ~34: "a non-dry-run review deploy of the website workspace on a static runtime" describes a non-dry-run static-runtime review deploy, keeping "Immediately after the project config is read and before remote resolution, the review-on config render and any further writes".
4. `subroutines/phases/go-live.md` line ~44: "A confirmed static-runtime cutover of the website workspace" describes a confirmed static-runtime cutover, keeping "immediately after the unconfirmed/dry-run evidence return and before review-off and DNS mutation".
5. No file gains the string `website workspace` in these sentences; the four files contain no `website workspace` scoped to this check afterward.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` ~285-295.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md` ~35, `review-deploy.md` ~34, `go-live.md` ~44 (each is one sentence inside a larger paragraph; edit only that sentence).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/review-deploy.md`, `subroutines/phases/go-live.md`. Nothing must land first; no tests; concurrent units touch different files.

Minimal prose edits only: replace the workspace qualifier with the non-dry-run static condition the sentence already implies. Example shape (adapt to each sentence's own wording, do not rewrite surrounding text): bring-up "a non-dry-run bring-up" / review-deploy "a non-dry-run review deploy on a static runtime" / go-live "A confirmed static-runtime cutover" / SKILL.md "A static non-dry-run deploy halts ...; dry runs and non-static runtimes skip the check."

## 5. Do-not, reasons and exceptions

- Do not reorder or rewrite surrounding sentences: each sentence's ordering claim is part of the contract and criterion 3 only asks for the scope fix.
- Do not mention landing-pages by name: the check is unconditional on workspace after U1; naming a workspace reintroduces a scope (a real exception would be a revised brief from A).
- Do not edit `deploy-core.ts` or any test: out of scope.
- Restated: scope is the four sentences; anything wider returns a mismatch with evidence unless A revises the brief.

## 6. Ordered steps

1. Edit the four sentences (criteria 1-4).
2. Grep the four files for `website workspace` (criterion 5).

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `akrogon run-check --name c3-docs -- sh -c 'if grep -n "website workspace" .claude/skills/dev-cf-workers-deploy/SKILL.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md; then exit 1; fi'`

## 8. Done-when, evidence and report

The four sentences restated without workspace scoping and the grep clean, kept through `akrogon run-check` citing the `check <label>: <exit> <path>` line. Commit only the four files with a message naming plan D1; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
