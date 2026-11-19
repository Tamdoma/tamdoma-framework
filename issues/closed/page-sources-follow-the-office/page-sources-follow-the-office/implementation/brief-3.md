# Brief 3: gate acceptance edits in resolve (U3, D6)

## 1. Goal
The traceability gate accepts the two locked source forms and refuses a `<office>` stem ref on a stem with no office page (plan D6).

## 2. Numbered acceptance criteria
1. `checkSections` takes `brief: 'stem' | 'page'`. The stem-brief caller (:187) passes `'stem'` and the page-brief caller (:193) passes `'page'`. `resolve` receives `brief` and `sectionId: string | null` (the section id for `section.source`, `null` for topic sources).
2. `default`: unresolved only when `!patterns.has(ref)` and not (`brief === 'page'` and `ref === sectionId`).
3. The business-record branch (the final `else`):
   - When `brief === 'stem'` and the file part holds `<office>`, check the record once per distinct `office` of `stemPages` (route facts), with `<office>` replaced and ` for office <office>` appended to the detail (`names no business record for office <o>`, `key … is missing or empty for office <o>`).
   - When no stem page has an office, report `unresolved('names <office>, and no page of the stem has an office')`.
   - A page-brief `<office>` ref is not expanded (it falls to the existing check).
4. Detail lines keep the existing `SOURCE_UNRESOLVED: <subject> <field>: <where>: <kind> <ref> <detail>` form.
5. Planned proof (run by A after the wave lands): `[wf-c14]`.

## 3. Read-first list
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` :116-147 (`resolve`, `checkSections`), :187, :193.
- `RouteFactsPage.office?: string` in `.claude/skills/_shared/libraries/wireframe/wireframe.ts`. `unique` is already imported from `./wireframe-scripts`.
- /home/ivan/Work/infra/tamdoma/framework/issues/open/page-sources-follow-the-office/page-sources-follow-the-office/plan.md D6.
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces
- Owned paths: `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` only.
- Must land first: none. Shared test resource: none.
- Worktree created at commit: 1f2acc96529387628799003e4457346e5f2343ec.

## 5. Do-not, reasons and exceptions
- Edit only the paths this unit owns. A change outside them, or to an interface below, is a mismatch returned to A with evidence. Exception: a revised brief from A.
- Write and edit no test, `.claude/hooks/tests/ia-spine.test.ts` included. A planned test that is wrong is a mismatch.
- Never run any `git stash` subcommand: every worktree of this repo shares one stash. To set work aside, make a WIP commit, then before returning run `git reset --soft <creation commit>` and make the single unit commit.
- Never stop a process by pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Add no fallback, try/catch, comments on unchanged code, or new helpers beyond what is named. Follow repo style (strict types, no `any`).
Reasons: owned paths keep the wave's picks conflict-free, and tests are locked after planning. The shared stash can lift a sibling's edit. Exceptions: only a revised brief from A.
- Add no new GateCode and no new check. Reason: the lock says no new check, only two acceptance edits plus the `SOURCE_UNRESOLVED` correction.

## 6. Ordered steps
1. Read section 3.
2. Make edits for criteria 1–4.
3. Run section 7, then commit once as `feat(wireframe): gate resolves page-brief own-id defaults and <office> stem refs per office`, with no co-author line.
Advisory size: 1 file, under 6 turns.

## 7. Commands
- `akrogon run-check --name u3-skills-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u3-section-traceability -- bun run test:section-traceability`
- `akrogon run-check --name u3-hand-stage6 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-c(2|3|4|5|11|12)\]'`

## 8. Done-when, evidence and report
All three commands exit 0, there is one commit, and you return its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with the `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
