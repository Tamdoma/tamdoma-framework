# Worker brief 2 — resolver-log-path U2: docs + lessons

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path-u2` (detached at leaf HEAD 9314bf19b5). No product code lands in this unit; the canonical contract is already decided (D1, D6, D7 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/plan.md`): `outputs.log_path` is filled by `handoff-resolver.ts` from one builder `skillLogPath(skill, activeWorkspace(), handoff.id)`; the filename is `<UTC YYYY-MM-DD>-<handoff id lowercased, non-[a-z0-9] runs → one hyphen>.md`; folders are `/.spec/workspaces/<ws>/logs/<category>/<full-skill-name>/` with a workspace and `/.spec/<category>/logs/<full-skill-name>/` without; category comes from `PREFIX_TO_CATEGORY` (admin→administration, arch→architecture, cast→broadcasting, dev→development, meta→meta, test→testing, write→writing, design→design).

## 1. Goal

Every agent/human doc the plan names teaches the resolver-owned contract and shows only judge-allowed log paths; the 2026-09-19 lesson line is retired with an `Applied` record; one new lesson is appended. Done-criteria 4, 6, 7.

## 2. Numbered acceptance criteria

1. `mini-blueprint-plan.md` `## Planner Log Location` says the resolver fills `outputs.log_path` on the resolved draft — both workspace and root locations with the `<date>-<normalized id>` filename rule — and Session-Crash Resume reads `outputs.log_path` from the resolved draft (the section must literally contain `outputs.log_path` and `resolver`, and the crash section must name `Planner Log Location`).
2. `admin-mini-blueprint/SKILL.md` steps no longer tell the caller to set `outputs.log_path`; it drops the key when drafting and reads the resolved `draft_handoff.outputs.log_path`. `admin-mini-blueprint` keeps no `output-type` frontmatter (criterion 8 stays MISSING).
3. Every `.spec…logs…*.md` example in the owned docs is canonical (`logs/<category>/<full-skill-name>/<YYYY-MM-DD>-<slug>.md`, `[workspace]` allowed only inside `workspaces/[workspace]`, no `<angle>` placeholders, no `client-changelog/` or `<skill-name>` folders) **or the key is dropped with resolver-filled wording**. Wrong folder names (`landing-page-wireframe`, `design-system`, `components`, `mockup`, `create-blueprint`, `create-skill`, `deliverable-qa`, `technical-seo`, `landing-page-copy`) become the full skill name.
4. `handoff-schema.md` (example l.33 + line 750 missing-category path + Outputs section wording), `input-resolution.md` (l.207-221), `invoke-contract.md` (Step 5 + `Log:` example l.137), `handoff-drafting.md` (Outputs section: resolver-managed, not caller-supplied), `batching.md` (continuation example), `parallel.md` (batch example l.171), `halt.md` (l.118 `admin` category), `workspace-activation.md`/`orchestrator.md` (dir mentions stay dir-level), `.claude/docs/architecture.md` (l.44-48 placeholders) are all consistent with the contract.
5. `_template/SKILL.md`, `_shared/common-boilerplate.md`, `_shared/subroutines/logging/execution-log.md` examples canonical or dropped; `cast-draft-changelog/{SKILL.md,kit/quickref.md}` `run.json` defaults untouched.
6. `learnings/LESSONS.md`: the `2026-09-19 … handoff-log-path-date-prefix` line removed; `learnings/history/2026-09-19-handoff-log-path-date-prefix.md` gains `Applied 2026-11-12 by <file:line or commit>: <what stops it>`; one new active line + `learnings/history/2026-11-12-resolver-owned-log-path.md` per D9.
7. `bun test ./.claude/hooks/tests/batch-scripts.test.ts -t 'doc log-path'` passes — the scan's failure list is empty.

## 3. Read-first list

- `plan.md` D6/D7 and the affected-docs list; `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `invoke-contract.md` (Step 5 region), `handoff-schema.md` (full `log_path` example set), `input-resolution.md` (l.200-230), `batching.md` (l.230-245), `parallel.md` (l.165-180), `halt.md` (l.110-125), `handoff-drafting.md` (Outputs section), `workspace-activation.md` (l.46-56), `orchestrator.md` (l.30-56); `.claude/skills/admin-mini-blueprint/SKILL.md` (full), `_template/SKILL.md` (l.345-355), `_shared/common-boilerplate.md` (l.155-280), `_shared/subroutines/logging/execution-log.md` (full), `.claude/docs/architecture.md` (l.40-52); `learnings/LESSONS.md` + `learnings/history/2026-09-19-handoff-log-path-date-prefix.md`; this skill folder's `ponytail.md`.
- Copy pattern: the canonical handoff example at `handoff-schema.md` l.33 (`/.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md` — category+skill folder+dated) for examples that stay.

## 4. Change list and needed interfaces

Docs (edit only these): the files in AC1-AC6 plus SKILL/subroutine docs of `arch-design-landing-wireframe`, `design-create-design-system`, `design-create-components/subroutines/phases/whole-skill-default.md`, `design-create-mockup/subroutines/prep/variant-planner.md`, `meta-create-blueprint`, `meta-create-skill` (`kit/partitioned-skill-template.md`, `subroutines/phases/whole-skill-default.md`), `meta-update-skill-subroutines` (`libraries/subroutine-spec-schema.md` l.184), `test-audit-deliverable` (`SKILL.md`, `libraries/rules/*.md`), `test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`, `write-draft-landing-copy`. Rule-of-thumb inside them: checklist lines `Log exists at <dir>/` may keep the directory only when it is the canonical `logs/<category>/<full-skill-name>/` folder; any `*.md` path token must be judge-allowed per AC3. `test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` line 51 already names the canonical folder — leave it.

Interfaces consumed: none from wave-1 siblings (this unit is documentation only); your edits are consumed by U3's `mini-blueprint-entry` tests (the `## Planner Log Location` section must literally contain `outputs.log_path` and `resolver`; `## Session-Crash Resume` must literally name `Planner Log Location`).

## 5. Do-not, reasons and exceptions

- Do not edit `.ts` or test files — U1/U3/U4 own them; a doc assertion that cannot be satisfied without a code change is a mismatch to A.
- Do not change `cast-draft-changelog` `run.json` examples, `.spec/orchestrator/` paths, or non-`.md` tokens — criterion 6's scope is `.spec…logs…*.md` examples plus the resolver-fill rule.
- Do not reformat or rewrite sections beyond the log-path surface — the diff must stay minimal.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Reason restated: the plan owns which docs change; anything outside that list is another leaf.

## 6. Ordered steps

1. `mini-blueprint-plan.md` + `admin-mini-blueprint/SKILL.md` (AC1, AC2).
2. Orchestrator docs (AC4), then `_template`/`_shared`/`architecture.md` (AC5).
3. Skill SKILL/subroutine docs (AC3 sweep).
4. `LESSONS.md` retirement + Applied line + new lesson line + history file (AC6).
5. Run the doc-scan test (§7); iterate any refusal it lists.
6. Commit per §8.

Advisory size: about 25 files and under 100 turns.

## 7. Commands

Keep output through run-check:

- `akrogon run-check --name u2-docs -- bun test ./.claude/hooks/tests/batch-scripts.test.ts -t 'doc log-path'`
- `akrogon run-check --name u2-lesson -- sh -c "grep -c '2026-09-19' learnings/LESSONS.md; grep -n 'Applied 2026-11-12' learnings/history/2026-09-19-handoff-log-path-date-prefix.md"`

(Second command is informational: first grep must print `0`, second must print the Applied line.)

## 8. Done-when, evidence and report

All ACs green; no `.ts` file touched; commits clean; report cites each `check <label>:` line. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
