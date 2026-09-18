# Design: forms-declaration-route

## Binding decisions, verbatim

### forms-declaration-route/forks/output-root.md · Taken
Operator 2026-09-18: "3a"
- A: `finalize/forms-declaration` route with its own single-root handoff, finalize returns form_entries, five blueprints gain the dispatch step, orchestrator-write block lists active windows' handoff paths. Reason: keeps one root per handoff. Foreclosed: multiple output roots per handoff.

Carries: handoff outputs are log_path plus one deliverable_dir (`validate-handoff-schema.ts:292-316` output parity); LESSONS 2026-09-12: routed subroutine manifests replace the skill manifest, so inputs go on the subroutine.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: verification is handoff validation on a consumer for both the entries and no-entries case, plus blueprint validation. Negative test mandatory: a page batch attempting to write `forms.yaml` is blocked. Agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` (new), `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, `.claude/skills/dev-build-astro/SKILL.md` route table, `.claude/skills/_shared/schemas/forms-config.md:79-82` (writer name), the five blueprints listed in the brief, `.claude/hooks/validation/validate-orchestrator-work.ts:246-256`, tests and fixtures under `.claude/hooks/tests/`.

Interfaces: page-assembly-finalize log gains `form_entries: [...]` in the forms-config entry shape; forms-declaration handoff `inputs.form_entries_log: <page-assembly-finalize log_path>`, `outputs.deliverable_dir: /.spec/workspaces/[workspace]/deliverables/development/forms/`; blueprint step `name: development-forms-declaration, skill: dev-build-astro, scope: forms-declaration, route: finalize/forms-declaration`.

Exclusions: no multi-root handoffs, no schema change to handoff outputs, no change to page batch contracts.

Dependencies: none.

Credentials: none.
