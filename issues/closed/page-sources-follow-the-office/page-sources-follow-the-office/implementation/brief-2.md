# Brief 2: page brief sources follow the page, and PageBrief carries office (U2, D2–D5)

## 1. Goal
Assembly computes each page brief section `source` from that page (lock #710 step 2), stops loud on a stale office, and writes `office` on the page brief (plan D2–D5).

## 2. Numbered acceptance criteria
1. `PageView` (assemble-wireframes.ts:50) gains `route: string` and `office?: string`, both set from `page` in the per-page loop.
2. In `pageSection`, the entry `source` (now `{ kind: section.source_tier, ref: section.source_name }`) becomes:
   - `client_fact`: `{ kind: 'client_fact', ref }`, where `ref` is the sidecar ref with a leading `locations/<segment>/` replaced by `locations/<view.office>/`. A ref not starting `locations/` is kept as is.
   - `default`: `{ kind: 'default', ref: section.source_name }`.
   - Any other tier: `required[0]?.source ?? { kind: 'default', ref: section.id }`.
   The stem brief entry (line ~166) stays unchanged.
3. Stale-office halt: a `client_fact` sidecar ref matching `^locations/[^/]+/` on a page whose view has no `office` throws `new WireframeScriptError('EVIDENCE_STALE', …)`. The message names `layout.sidecar(stem)`, the section id, the ref and the page route, and ends `; rerun plan-units.ts`. It must not go through `staleEvidence` (whose text names pool-cards.ts and count-topics.ts).
4. The `PageBrief` literal gets `...(page.office === undefined ? {} : { office: page.office })` right after `stem`.
5. `_shared/libraries/wireframe/wireframe.ts`: `PageBrief` type gains `office?: string;` after `stem`, and the strict `PAGE_BRIEF` shape gains `office: optional(text),` after `stem`. Without this the strict reader refuses briefs with `office`.
6. Planned proof (run by A after the wave lands): `[wf-c13]`, `[wf-c14]`.

## 3. Read-first list
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` (whole file; `PageView` :50, `staleEvidence` :101, `pageSection` :135-155, view :243, brief literal :251).
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` :77-85 (`PageBrief`), :174-192 (`PAGE_BRIEF`).
- /home/ivan/Work/infra/tamdoma/framework/issues/open/page-sources-follow-the-office/page-sources-follow-the-office/plan.md D2–D5.
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces
- One module-level `const OFFICE_SEGMENT = /^locations\/[^/]+\//;` next to `DISCLOSURE_REF`. A small closure `officeRef(section, view)` inside the stem loop (it needs `layout` and `stem`) holds the halt and the replace, and `pageSection` uses it in the `client_fact` branch.
- Owned paths: `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`, `.claude/skills/_shared/libraries/wireframe/wireframe.ts`.
- Must land first: none for the code. The criterion proofs need U1 (`plan-units.ts` office) and U3 (gate), so they are A's to run.
- Shared test resource: none.
- Worktree created at commit: 1f2acc96529387628799003e4457346e5f2343ec.

## 5. Do-not, reasons and exceptions
- Edit only the paths this unit owns. A change outside them, or to an interface below, is a mismatch returned to A with evidence. Exception: a revised brief from A.
- Write and edit no test, `.claude/hooks/tests/ia-spine.test.ts` included. A planned test that is wrong is a mismatch.
- Never run any `git stash` subcommand: every worktree of this repo shares one stash. To set work aside, make a WIP commit, then before returning run `git reset --soft <creation commit>` and make the single unit commit.
- Never stop a process by pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Add no fallback, try/catch, comments on unchanged code, or new helpers beyond what is named. Follow repo style (strict types, no `any`).
Reasons: owned paths keep the wave's picks conflict-free, and tests are locked after planning. The shared stash can lift a sibling's edit. Exceptions: only a revised brief from A.
- Do not change stem brief sources, `hasBrief`/`hasRouteFacts`, or carry. Reason: locked scope (D3, D7).

## 6. Ordered steps
1. Read section 3.
2. Edit wireframe.ts (criterion 5).
3. Edit assemble-wireframes.ts (criteria 1–4).
4. Run section 7, then commit once as `feat(wireframe): page brief sources follow the page's own office`, with no co-author line.
Advisory size: 2 files, under 10 turns.

## 7. Commands
- `akrogon run-check --name u2-skills-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u2-hooks-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-wireframe-reader -- bun run test:wireframe-reader`
Do not run the ia-spine stage 6 tests: without U1, the hand sets' city pages have no office and the new halt fires by design.

## 8. Done-when, evidence and report
All three commands exit 0, there is one commit, and you return its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with the `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
