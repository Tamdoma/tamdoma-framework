# Brief 1: check-page-plan refuses TYPEs the writer cannot map (U1)

## 1. Goal

`check-page-plan.ts` refuses every IA tree row whose TYPE the writer's `classify()` cannot map in the plan's scope, with code `UNMAPPED_IA_PAGE`. Plan decisions D1, D2, D3, D6 (plan.md in the leaf folder).

- D1: `ia-plan.ts` adds `unmappedProblems(context)`. For each row in `context.rows` (from `parseIaRows`), `classify(row, scope, hasEcommerce) === null` gives `problem('UNMAPPED_IA_PAGE', \`${row.name} | ${row.type} | ${row.route} | ${scope}\`)`, the same detail the writer prints (`map-unit-types.ts:210`). It joins the check list in `checkPagePlan` (line ~525). Import `classify` beside `parseIaRows` at line 39. `ROLE_TYPES` stays unchanged.
- D2: scope is `inputs.kind === 'city' ? 'LOCAL' : market.ecommerce_model !== undefined ? 'ECOMMERCE' : 'NATIONAL'`, read from `context` (same branch order as `frontmatterProblems`). Type it as `Parameters<typeof classify>[1]`; do not edit `map-unit-types.ts`.
- D3: `hasEcommerce = context.market.ecommerce_model !== undefined`.
- D6: add `UNMAPPED_IA_PAGE` to the code list in the `check-page-plan.ts` header comment and to the `Codes:` line in `arch-create-ia/SKILL.md` Page Plan Check (line ~332). No other text.

## 2. Numbered acceptance criteria

1. A local plan with an INDUSTRY row fails with one `UNMAPPED_IA_PAGE ... | INDUSTRY | <route> | LOCAL` line. The same row typed SERVICE passes.
2. A national plan with an INDUSTRY row passes.
3. An e-commerce plan (market.yaml has `ecommerce_model`) refuses INDUSTRY with `| ECOMMERCE` and accepts COLLECTION.
4. A local plan accepts a PRODUCT row when market.yaml has `ecommerce_model` and refuses it with `| LOCAL` without it.
5. The recorded Buffalo, national and e-commerce plans still pass (`[ia-c1]`, `[ia-c9]`, `[ipd-c1]`).

Planned tests (already committed, `39b2ac757`): the four `[spas-c1]`/`[spas-c2]` cases in `.claude/hooks/tests/ia-spine.test.ts` stage 4. You write and edit no test.

## 3. Read-first list

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` lines 37-41, 330-526
- `.claude/skills/write-content/scripts/map-unit-types.ts` lines 92-152 (`classify`)
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` header
- `.claude/skills/arch-create-ia/SKILL.md` lines 314-334
- Pattern to copy: `frontmatterProblems` in ia-plan.ts (reads `inputs.kind` and `market` from Context)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `ia-plan.ts`: import `classify`; add one scope function and `unmappedProblems`; append it to the list in `checkPagePlan`.
- `check-page-plan.ts`: header comment code list gains `UNMAPPED_IA_PAGE`.
- `SKILL.md`: Page Plan Check `Codes:` line gains `\`UNMAPPED_IA_PAGE\``.
- Interface: `classify(row: IaRow, scope: 'LOCAL'|'NATIONAL'|'ECOMMERCE', hasEcommerce: boolean): UnitType | null`.
- Owned paths: the three files above. Prerequisites: none. Shared test resource: committed ia-spine fixtures (read only). Worktree created at `39b2ac757`.

## 5. Do-not, reasons and exceptions

- Do not edit `map-unit-types.ts` or `ROLE_TYPES`: the writer's table is the single source, and a scope-split copy is rejected by the locked decision.
- Do not edit any test or fixture: tests are locked after planning. A red planned test once your code is right is a mismatch you return.
- Do not touch files outside the owned paths (contracts.md and extract-unit-specs.md belong to other workers).
- Never run any `git stash` subcommand: all worktrees share one stash. To set work aside, make a WIP commit, and before returning `git reset --soft 39b2ac757` and make the one unit commit.
- Do not stop processes by pattern (`pkill -f`, `killall`).
- Reasons and exceptions: the writer table and tests are locked; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `ia-plan.ts` (criteria 1-5).
3. Edit the header comment in `check-page-plan.ts` and the Codes line in `SKILL.md`.
4. Run the commands in section 7; all green.
5. Commit once: `feat(check-page-plan): refuse TYPEs the writer cannot map in the plan's scope`. No co-author line.

Advisory size: 3 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u1-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`
- `akrogon run-check --name u1-skills-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

All commands green, one commit. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
