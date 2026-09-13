# Sub-brief 3: docs, skills, schema, checksums, leaf log (plan D8/D10/D11/D12/D14/D15 doc parts)

## 1. Goal

Finish the non-code surface: `reentry_reference` removal in schema/skill/docs, the 10 cross-skill sentence carriers, all doc prose updates per plan D11, checksums regeneration, and `implementation/leaf-log.md` per D15.

## 2. Acceptance criteria

1. `grep -rn 'reentry_reference' .claude/ docs/` returns nothing; `resume-state.schema.yaml` park_role enum is `["armed_gate","empty"]`.
2. `grep -rn 'parallel_phase_tracker\|\.libraries\.md\|spawn-gate\|library-injection\|SubagentStart' .claude/hooks .claude/workflow .claude/skills .claude/settings.json` returns nothing.
3. `bun .claude/hooks/scripts/scan-skill-shape.ts` reports no `cross_skill_lane` findings.
4. `.claude/hooks/checksums.json` regenerated and matches current hook files.
5. `implementation/leaf-log.md` exists with the verbatim records listed in section 4.
6. `bun run contracts:verify` exits 0 (schema/skill edits must stay contract-clean).

## 3. Read-first list

- `../plan.md` D8, D10, D11, D12, D14, D15 (authoritative).
- `.claude/schemas/resume-state.schema.yaml`, `.claude/skills/admin-create-resume-state/SKILL.md` + `kit/quickref.md`.
- `.claude/workflow/skill-shape-contract.md` (new sentence + the stale-scanner note to remove).
- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/implementation/leaf-log.md` (leaf-log format to follow; its doc sweep recorded "none" and coverage baseline 9).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

D8 doc/schema parts: `resume-state.schema.yaml` enum → `["armed_gate","empty"]`; `admin-create-resume-state/SKILL.md` + `kit/quickref.md` drop the `reentry_reference` role; `startup.md`, `compact-boundary-resume.md`, `resume-round-trip-example.md`, `docs/concepts.md`, `docs/framework-overview.md`, `docs/llm-context.md` drop the role mentions.

D10 carriers (old verbatim sentence → contract-doc Skill-lane sentence, same edit brief-2 made in the scanner): `.claude/skills/_template/SKILL.md`, `admin-factory-update`, `admin-satellite-decommission`, `admin-satellite-decommission-abort`, `admin-satellite-decommission-stage2`, `admin-satellite-publish-cadence`, `admin-satellite-status` SKILL.md files, `meta-create-skill/kit/orchestration.md`, `meta-create-skill/kit/partitioned-skill-template.md`, `meta-create-skill/kit/skill-template.md`. Also remove the "scanner still matches the previous sentence" note in `skill-shape-contract.md` and update `skill.schema.yaml` `lane` description ("canonical Agent worker" → Skill-tool fork).

D11 doc prose (each is a small targeted edit, not a rewrite):
- `docs/input-resolution.md` — 2× "canonical `Agent` spawn lane" → Skill lane.
- `docs/craftsmanship.md` — "canonical spawn-lane" → canonical Skill lane.
- `docs/state-and-modes.md`, `docs/spec.md` — drop `spawn_gate` rows.
- `docs/state-template.md` — "Blocks Agent spawns" → Skill.
- `docs/handoff-drafting.md` — "spawn-authority classification" → dispatch gating.
- `.claude/workflow/startup.md`, `compact-boundary-resume.md`, `resume-round-trip-example.md` — reentry role (D8 overlap).
- `docs/architecture.md` — gate list + `last_task_artifact` field.
- `docs/validation.md` — `spawn_gate` row, "Agent dispatch" → Skill, `posttool-agent.ts` mention.
- `docs/batched-delivery.md`, `docs/framework-overview.md` — Agent spawn lane + `.libraries.md` publication prose.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — PROCEED/Agent-spawn prose → Skill dispatch.
- `.claude/skills/digital-pr-angles/SKILL.md` — library-injection parenthetical.
- `.claude/skills/meta-create-skill/kit/quickref.md` — library-injection → inject-context.
- `.claude/skills/dev-build-astro/**/verification-gates.md` — "Agent/Skill spawns" → Skill.
- `.claude/skills/meta-create-skill/kit/contracts-template.md` — "via Agent spawn" → Skill.
- `.claude/skills/design-create-mockup/**/whole-skill-mockup-refine.md` — "through Agent" → Skill.
- `.claude/hooks/README.md` — pretool-agent tree line.
- No doc is deleted (orchestrator-docs-skill-lane recorded zero Agent-only docs).

D12: verify `.claude/agents/` still referenced by `check-skill-deps-sync.ts` + `validate-yaml-frontmatter.ts`; record retention rationale in leaf log.

D14: `bun .claude/hooks/scripts/generate-checksums.ts` after all edits.

D15: write `implementation/leaf-log.md` in the registered checkout leaf dir (`/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-lane-rebuild/agent-lane-teardown/agent-lane-removal/implementation/leaf-log.md`) recording verbatim: per-file test disposition list (deleted/rewritten/kept for every file in both the 22-file and 25-path counts, plan L5), `.claude/agents/` retention rationale, Agent-only-docs list ("none"), both merge-recipe-coverage counts (baseline 9 vs final — run `bun run docs:check-merge-recipe-coverage 2>&1 | grep -c '"passed": false'` for the final), and open limitations L1–L5 from plan.md.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/` source or tests (except `checksums.json` regeneration and `README.md`) — briefs 1/2 own them.
- Do not edit `docs/reference-packs/` (frozen run evidence) or `.claude/workspaces/` (verified clean).
- Do not delete any doc file — the sweep recorded zero Agent-only docs.
- Do not commit anything under `issues/` in the worktree — leaf artifacts live only in the registered checkout.
- Mismatch → return evidence to B. Exception: revised brief from B.

Reasons restated: code ownership is settled; frozen evidence stays frozen; the leaf log is an artifact, not worktree content.

## 6. Ordered steps

1. `resume-state.schema.yaml` + `admin-create-resume-state` skill/quickref (D8).
2. Workflow docs reentry mentions (D8).
3. 10 sentence carriers + `skill-shape-contract.md` note + `skill.schema.yaml` (D10).
4. Remaining D11 doc prose edits.
5. `generate-checksums.ts` (D14).
6. Run criterion 1–3 greps + `scan-skill-shape.ts` + `contracts:verify`; fix fallout.
7. Run merge-recipe-coverage for the final count; write `leaf-log.md` (D15).

Advisory size: ~25 files, under 100 turns.

## 7. Commands

```text
AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also: `bun .claude/hooks/scripts/scan-skill-shape.ts` and `bun run docs:check-merge-recipe-coverage` (for the count).

## 8. Done-when, evidence and report

Criteria 1–6 verified with pasted output; leaf log written at the registered-checkout path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
