# Sub-brief 2: composer guidance (rule 17 out, action rule in)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/action-function-checks-u2

## 1. Goal

Remove the CTA-terminal rule from composer guidance and install the shared action-function rule plus the never-invent-closing-CTA instruction. Implements plan D1–D2 (guidance side).

## 2. Numbered acceptance criteria

1. `kit/contracts.md`: rule 17 block deleted; rules 18, 19, 21 keep their numbers. The Candidate Binding CTA-rule paragraph becomes the action-function rule: every action the approved design shows works wherever it sits; label+target kept as pair; no blank/placeholder target; internal routes and fragments resolve; phone/email match the business source; forms per form-integration stages with delivery unproven-not-unwired; conditional actions checked where their condition applies; position and presence follow approved evidence; the composer never invents a closing CTA and reports missing/conflicting evidence in rationale.
2. `kit/quickref.md`: the "Every composition ends on its CTA" line replaced with a one-line citation of the action-function rule (no restatement).
3. `subroutines/build/page-composition.md`: Step 6c Composition Structure paragraph drops the terminal mandate (keeps one-geo-surface); validation checklist drops the terminal item, keeps geo. Same for `subroutines/build/template-composition.md` Step 4.6 rule 1 + checklist.
4. `grep -rnE "rule 17|Rule 17|CTA_TERMINAL_MISSING"` over the four owned files returns nothing.
5. `bun run contracts:verify` exits 0 (no shape contract broken by doc edits).

## 3. Read-first

- Leaf `plan.md` D1–D2.
- The four owned files (current terminal-rule wording).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` Steps 1/4/5/6a headings (cite stage names correctly).
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (U2 only):
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/kit/quickref.md`
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`

No code interfaces. The action-function rule paragraph in `kit/contracts.md` is the single source; the other three files cite it in one line each. Wave: 1 of 2. Must land first: nothing. Shared test resource: none. Consumed by: U5 (re-record reads this guidance).

## 5. Do-not, reasons and exceptions

- Do not touch the validator doc, verifiers, or fixtures — U3 owns them. Return a mismatch with evidence instead.
- Do not renumber rules 18/19/21.
- Do not restate the rule in three places — one paragraph + one-line citations (stale-copy risk).
- Do not add a universal presence rule under a new name (foreclosed by the locked design).
- Reasons: minimal doc diff, single source of truth. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files. (AC all)
2. Edit `kit/contracts.md` per AC1. (AC1)
3. Edit `kit/quickref.md`, `page-composition.md`, `template-composition.md` per AC2–3. (AC2–3)
4. Run the AC4 grep + section 7 command. (AC4–5)

Advisory size: 4 files, ~16 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`

Plus the AC4 grep. Install first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

Four files committed on detached HEAD, AC1–5 hold with pasted outputs. Commit: `docs(action-function-checks): replace CTA-terminal guidance with action-function rule`. No `Test-Change:` trailer (no test-path files touched). Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
