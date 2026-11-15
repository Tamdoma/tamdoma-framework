# Sub-brief 2 — join-form-gate U2: blueprint and SKILL.md docs

Worktree: /home/ivan/.akrogon/worktrees/framework/join-form-gate-u2
Leaf branch HEAD: 7fb95327b3

## 1. Goal

Implement plan decision D7: the landing blueprint's join-mode prep steps and the deploy skill's Join Mode section say join prep checks every form of the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/join-form-gate/plan.md`.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, section `### Phase 6-prep: Deployment Prep`, block `**Actions (join mode):**`, contains one step saying join prep checks every form of the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer.
2. `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `## Join Mode` section, contains one sentence stating the same fact (join prep on a static hub, unless dry run, runs the form check over the candidate build after the unchanged-output gate and before the evidence write, halting `FORM_DELIVERY_FAILED` naming the owning offer).

## 3. Read-first list

- `plan.md` at the leaf folder — D7.
- Blueprint block at `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` ~lines 955-962 (current steps: 1 hub check, 2 unchanged-output gate, 3 receipt, 4 no-write + push checkpoint). New step goes between current steps 2 and 3; renumber to 1-5.
- `SKILL.md` `## Join Mode` paragraph at ~line 228. Append one sentence at the paragraph's end, same prose style.
- `kit/quickref.md` needs no change (already lists `FORM_DELIVERY_FAILED`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`. No prerequisites, consumes nothing from workers.

Two doc edits only. Match existing numbering and voice: steps are "Skill <verb>..."; SKILL.md Join Mode is declarative prose.

## 5. Do-not, reasons and exceptions

- Do not edit any other file, test, or section — other sections of the blueprint are owned by leaf landing-form-gate; exception: none, return a mismatch.
- Do not paraphrase the halt code or invent detail beyond criterion 1-2 content (e.g., do not document owner-resolution tiers in the blueprint — that is code behavior, not operator guidance).
- Do not renumber or touch the create-mode actions or other phases. Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit the blueprint join-mode block (criterion 1).
2. Append the SKILL.md sentence (criterion 2).
3. Run the section-7 command.
4. Commit both files on the detached HEAD: `docs(deploy): join prep form check in blueprint and skill` (no Test-Change trailer — no test file touched).

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-doc-claim -- sh -c 'awk "/Phase 6-prep/,/Phase 6-bringup/" .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md | awk "/Actions \\(join mode\\)/,/Hard gate/" | grep -q "FORM_DELIVERY_FAILED" && awk "/Phase 6-prep/,/Phase 6-bringup/" .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md | awk "/Actions \\(join mode\\)/,/Hard gate/" | grep -q "owning offer" && awk "/## Join Mode/,/## Startup/" .claude/skills/dev-cf-workers-deploy/SKILL.md | grep -q "FORM_DELIVERY_FAILED"'`

Never run `akrogon verify` or `checks` — those are A's.

## 8. Done-when, evidence and report

The doc command exits 0; both edits committed. Report the commit ID, the `check <label>: <exit> <path>` line, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
