# Brief 1: plan-units writes every local page's office (U1, D1)

## 1. Goal
`route-facts.yaml` gives every local page the office the locked rule names (plan D1, lock #710 step 1).

## 2. Numbered acceptance criteria
1. `plan-units.ts` sets `office` from `officeOf(entry)`: the entry's own `office`, else `offices[0].office` (a landing), else its parent's `officeOf` (recursively). No office is written when the rule names none.
2. National and e-commerce route facts are unchanged (their entries hold no office, offices or office parent).
3. Planned proof (run by A after the wave lands, not by you): `[wf-c13]` in `.claude/hooks/tests/ia-spine.test.ts`.

## 3. Read-first list
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` (whole file, about 120 lines; `entryOf` closure, the `pages` map).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` `StampedEntry` (fields `office?`, `offices?: {office, office_type}[]`, `parent?: {route, lock?}`).
- /home/ivan/Work/infra/tamdoma/framework/issues/open/page-sources-follow-the-office/page-sources-follow-the-office/plan.md D1 and Implementation notes.
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces
- `plan-units.ts`: beside `entryOf`, add the locked closure verbatim:
  `const officeOf = (e: PlanEntry): string | undefined => e.office ?? e.offices?.[0]?.office ?? (e.parent === undefined ? undefined : officeOf(entryOf(e.parent.route)));`
  In the `pages` map callback, compute `const office = officeOf(entry);` and replace `...(entry.office === undefined ? {} : { office: entry.office }),` with `...(office === undefined ? {} : { office }),`.
- Owned paths: `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` only.
- Must land first: none. Shared test resource: none (recorded fixtures are read-only).
- Worktree created at commit: 1f2acc96529387628799003e4457346e5f2343ec.

## 5. Do-not, reasons and exceptions
- Edit only the paths this unit owns. A change outside them, or to an interface below, is a mismatch returned to A with evidence. Exception: a revised brief from A.
- Write and edit no test, `.claude/hooks/tests/ia-spine.test.ts` included. A planned test that is wrong is a mismatch.
- Never run any `git stash` subcommand: every worktree of this repo shares one stash. To set work aside, make a WIP commit, then before returning run `git reset --soft <creation commit>` and make the single unit commit.
- Never stop a process by pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Add no fallback, try/catch, comments on unchanged code, or new helpers beyond what is named. Follow repo style (strict types, no `any`).
Reasons: owned paths keep the wave's picks conflict-free, and tests are locked after planning. The shared stash can lift a sibling's edit. Exceptions: only a revised brief from A.

## 6. Ordered steps
1. Read the files in section 3 (criterion 1).
2. Make the change in section 4 (criteria 1, 2).
3. Install deps if `node_modules` is absent (`bun install --frozen-lockfile --backend=copyfile`), then run the section 7 commands.
4. Commit once as `feat(wireframe): plan-units writes every local page's office`, with no co-author line.
Advisory size: 1 file, under 6 turns.

## 7. Commands
- `akrogon run-check --name u1-skills-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u1-hand-stage6 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-c(2|3|4|5|11|12)\]'` (existing hand tests, expected green)

## 8. Done-when, evidence and report
Both commands exit 0, there is one commit, and you return its ID. The recorded-replay tests (`wf-c1`, `wf-c8` …) are expected red until A regenerates recordings: do not run or fix them.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with the `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
