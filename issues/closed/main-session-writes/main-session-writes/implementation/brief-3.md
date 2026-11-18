# U3: technical-seo-fix blueprint user plan path, root promotion record, no consumers append

## 1. Goal

Brief criteria 4 and 5 (#661). Plan decision D4. `.claude/workspaces/website/blueprints/technical-seo-fix.md` names `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md` as the manual plan path, deliverable-discovery reads the pack-root `promotion.yaml` and lists site packs beneath it, and the `consumers:` append in `consumption-finalize` is deleted.

## 2. Numbered acceptance criteria

1. The `### review-and-plan` section and the `### Review and Plan -> Apply Approved Fixes` handoff name `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md`; `deliverables/seo/technical-seo-fix` no longer appears in `review-and-plan`.
2. The `### deliverable-discovery` section names the single root `promotion.yaml` at `.spec/shared/deliverables/seo/technical-seo-audit/` and lists the site packs (each holding `remediation-plan.md` and `findings.json`) under it. Note: promotion writes ONE `promotion.yaml` at the `technical-seo-audit/` root (pack root) with each `<site-slug>/` as a subtree beneath it — the old text reads a `promotion.yaml` per pack directory, which never exists.
3. The `### consumption-finalize` section contains no `consumers:`, no `.spec/shared/`, and no `promotion.yaml` text — it appends nothing to the shared record; the workflow diagram's `append promotion consumer record` line is updated likewise.

Planned tests (already committed on the lane as `926334d2b6`, file `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, three `website/technical-seo-fix ...` cases) must pass after your edit. You write and edit no test: a planned test that is wrong or red once your doc edit is correct is a mismatch, return it.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — the whole file (161 lines): frontmatter phases (unchanged), Workflow diagram, Phase Intent `deliverable-discovery` / `review-and-plan` / `consumption-finalize`, Handoffs `Review and Plan -> Apply Approved Fixes`.
- `.claude/hooks/infrastructure/shared-promotion.ts` `writePromotionMetadata` (~line 319) — the record fields (`promoted_from`, `original_path`, `consumers`); one record per pack root.
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — the three new `technical-seo-fix` tests for the asserted section content.
- `.claude/hooks/infrastructure/shared-promotion.ts` `canonicalDeliverableRoots` — `deliverables/seo/technical-seo-audit/<site-slug>` parses as category `seo`, name `technical-seo-audit`, rel `<site-slug>`: one root record, site packs beneath.
- Skill folder `ponytail.md`.

## 4. Change list and needed interfaces

File this unit owns: `.claude/workspaces/website/blueprints/technical-seo-fix.md` only.

- Workflow diagram: `CONSUMPTION FINALIZE` bullet `append promotion consumer record` → replace with a line matching the new finalize intent (e.g. `record consumption outcome for the operator`).
- `deliverable-discovery` bullets: enumerate the site packs under `.spec/shared/deliverables/seo/technical-seo-audit/` and read the pack root `promotion.yaml` (provenance for the selected pack), keeping the `remediation-plan.md` + `findings.json` completeness requirement.
- `review-and-plan` step 5 and the `Review and Plan -> Apply Approved Fixes` handoff bullet: `.spec/workspaces/website/deliverables/seo/technical-seo-fix/<site-slug>/execution-plan.md` → `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md`.
- `consumption-finalize` bullets: delete the `consumers:` append bullet and the fenced `consumers:` YAML block; the phase records the consumption outcome in the workspace run state/logs and directs the operator back to the SEO workspace for verification re-crawl — `consumer_artifact_dir` naming still names the artifact dir that carried the consumption (keep the `user/` path consistent with step 5).
- Constraints and frontmatter unchanged. `execution_plan_path` downstream readers (`remediation-coverage.md`, `apply-change.md`) read it from the handoff — no other file edit.

Wave: 1 of 1 (shares with U1, U2). Owned path: the blueprint file. Shared test resource: none. Worktree creation commit: 926334d2b6.

## 5. Do-not, reasons and exceptions

- Do not edit frontmatter phase names or checkpoint flags — cadence tests pin them. No exception.
- Do not leave `deliverables/seo/technical-seo-fix` anywhere in `review-and-plan` or the handoff — a stale path strand the plan write in a lane the main session cannot write. The `consumer_artifact_dir` mention inside `consumption-finalize` is the only place a deliverables path may remain, and only if the section still records the artifact directory for the operator.
- Do not edit any other file (no `shared-promotion.ts`, no consumer docs, no tests). Return a mismatch with evidence; the exception is a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work. Creation commit: 926334d2b6.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep|xargs kill`); stop a run with `akrogon stop-run <run-id>` only, or report it stuck.

Restated: every exclusion exists because this is a single-file contract-text fix; scope beyond the blueprint file is a mismatch returned to A.

## 6. Ordered steps

1. Read the blueprint and the three committed test cases (criteria 1–3).
2. Edit the four surfaces (diagram line, discovery bullets, review-and-plan step 5 + handoff, consumption-finalize bullets and YAML block removal).
3. Run the targeted test command below; all tests pass.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
cd <worktree> && bun install --frozen-lockfile --backend=copyfile
bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All tests in `blueprint-checkpoint-cadence.test.ts` pass, including the three technical-seo-fix cases, and only the blueprint file changed. Commit once on the detached head with a message like `fix(#661): technical-seo-fix names user plan path and root promotion record` and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
