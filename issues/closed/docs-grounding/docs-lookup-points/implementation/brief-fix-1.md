# Repair brief 1: fetch-docs stale inputs manifest + two nits

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Repair review-B F1 (blocking) and nits N1/N2 against reviewed head `462687177`.

## 2. Findings being repaired

- **F1**: `api/fetch-docs` is now a route entry in `arch-create-analytics-config` routes `default`/`plan`, so its `inputs.required` (`container_type`, `tracking_spa_mode`, `consent_mode`) is flatMapped into the effective handoff manifest (`validate-handoff-schema.ts` `resolveEffectiveInputManifest`). Those inputs are derived in-run; no handoff carries them, so every `default`/`plan` handoff fails `handoff-schema-invalid` with `Missing required input: container_type` etc. Reproduced: `validateHandoffSchema` on a minimal direct handoff returns those three errors.
- **N1**: `dev-assemble-batch/SKILL.md` lookup-turn condition says "the preloaded parent evidence does not answer it" — workers receive declarations, not evidence; the condition is uncheckable.
- **N2**: `fetch-docs.md` frontmatter description still says "Retrieves GTM dataLayer docs, consent mode docs, and SPA tracking docs" and the `## Input` table still lists the removed inputs.

## 3. Acceptance criteria

1. `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` frontmatter `inputs:` block is removed entirely (the subroutine reads the skill's declared `docs:` list, not handoff inputs) — or, if removal trips a shape check, `required:` becomes empty and the three entries move under `optional:` with descriptions noting they are derived in-run. Prefer removal; verify with the commands below.
2. The `## Input` table in the same file is updated to describe the declared `docs:` list as the input (no `container_type`/`tracking_spa_mode`/`consent_mode` rows), and the frontmatter `description:` is updated to reflect the declared-list behavior.
3. `.claude/skills/dev-assemble-batch/SKILL.md` lookup-turn condition is reworded so the trigger is checkable: a boundary question arising from turn-1 content that the worker cannot answer from the injected context (declarations, libraries, subroutine docs) — drop the "preloaded parent evidence" phrasing.
4. Repro passes: `validateHandoffSchema` on a minimal `arch-create-analytics-config` direct handoff (`{"$schema":"handoff-v1","id":"t","skill":"arch-create-analytics-config","mode":"direct","route":"default","objective":"t","inputs":{"project_slug":"x"},"outputs":{"log_path":".spec/logs/x.md","deliverable_dir":".spec/deliverables/x"}}`) no longer reports `Missing required input: container_type|tracking_spa_mode|consent_mode`.
5. `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` green.

## 4. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — frontmatter `inputs:` :9-19, `## Input` table :46-50, `description:` :6-8
- `.claude/skills/dev-assemble-batch/SKILL.md` — lookup-turn paragraph :49-51
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1178-1197 (context only; do not edit)
- `ponytail.md` in this skill folder

## 5. Do-not, reasons and exceptions

- Do not touch `validate-handoff-schema.ts` or the skill's `routes:` — the reorder is required by criterion 4; the defect is the stale manifest.
- Do not weaken the `docs:` behavior or the metadata-only output rule.
- Do not regenerate `checksums.json` — B does that after the repair lands.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B. Restated: two files only; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. Edit `fetch-docs.md`: remove `inputs:` frontmatter block, fix `description:`, fix `## Input` table.
2. Edit `dev-assemble-batch/SKILL.md`: reword the lookup-turn trigger.
3. Run the repro one-liner:
   `bun -e 'const {validateHandoffSchema,createHandoffValidationContext}=require("./.claude/hooks/validation/validate-handoff-schema.ts");const r=validateHandoffSchema({"$schema":"handoff-v1","id":"t","skill":"arch-create-analytics-config","mode":"direct","route":"default","objective":"t","inputs":{"project_slug":"x"},"outputs":{"log_path":".spec/logs/x.md","deliverable_dir":".spec/deliverables/x"}},"arch-create-analytics-config",createHandoffValidationContext());console.log(r.errors.filter(e=>/container_type|tracking_spa_mode|consent_mode/.test(e)))'` — expect `[]`.
4. Run section-7 commands; paste results.

Advisory size: 2 files, under 10 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c`, plus `bun run hooks:selftest` (doc-shape scans cover edited files) and the repro one-liner above.

## 8. Done-when, evidence and report

All criteria verified; repro output and command results pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
