# Implementation Brief

Seed: `issues/open/output-declaration-unrepresentable.md`
Planning brief: `issues/open/output-declaration-unrepresentable/planning/plan.md`

## Inherited Intent Snapshot

**Requested change** — Make a blueprint's framework-declared `artifact_root` a legal handoff output location, and make the deliverable requirement track what the resolved target actually produces.

**Execution outcome sought** — Pending planning synthesis. The execution brief is written only after `planning/plan.md` carries an approved decision with active decision IDs.

**Why this implementation matters now** — Pending planning synthesis.

**Constraints and exclusions** — Inherited from `planning/plan.md` `## User Intent Snapshot` and `## Non-Goals`. Containment must not be weakened generally; artifact roots must not move under `.spec/`; the deliverable field must not become unconditionally optional.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Implementation planning begins only after planning synthesis is approved.

## Ordered Execution Steps

Pending implementation synthesis.

## Concrete Target Surfaces

Pending implementation synthesis.

## Regression Sub-Checklists

Pending implementation synthesis.

## Verification Steps

Pending implementation synthesis.

## Frozen Fork Brief - IF1-no-selection-posture-authority

**Unresolved choice** — When `handoff.subroutines` is empty, what framework-owned evidence is strong enough to let an `output-type: log` skill omit `outputs.deliverable_path` / `outputs.deliverable_dir`?

**Slot A round-1 claim** — "audit all fourteen `output-type: log` skills against their live write behavior, correct every false declaration, and record the audit." Under this path, D8 keeps `getSkillByName(h.skill)?.outputType === 'log'` as the complete no-selection rule after the declarations are audited and corrected. `dev-build-astro` may therefore be reclassified, but no runtime catalog-presence primitive is added.

**Slot B round-1 claim** — "the skill-level exemption is legal only when the resolved skill is `output-type: log` **and has no selectable subroutine catalog**." Under this path, catalog presence is an uncertainty boundary: catalog-bearing skills with no explicit target keep the deliverable requirement, and `subroutine-registry.ts` gains one catalog-presence predicate because neither `SkillInfo` nor the registry's current public API exposes that fact.

**Shared evidence** — `SkillInfo` parses `outputType` but carries no subroutine-catalog field (`.claude/hooks/infrastructure/skill-registry.ts` - `SkillInfo`, `skillInfoFromFrontmatter`). The public subroutine registry resolves or loads an already-known target but does not enumerate a skill's catalog (`.claude/hooks/infrastructure/subroutine-registry.ts` - exported functions). A whole-tree enumerator exists only as the private `subroutineFiles` helper in the static posture scanner (`.claude/hooks/validation/validate-subroutine-output-posture.ts` - `subroutineFiles`). The live tree has fourteen `output-type: log` declarations; `dev-build-astro` is one of them despite owning a workspace-artifact-root build path, while `test-verify` is log-typed and has selectable verification targets (`.claude/skills/dev-build-astro/SKILL.md` - frontmatter and `inputs.output_path`; `.claude/skills/test-verify/SKILL.md` - frontmatter and `## Subroutines`).

**Consequences of Slot A's path** — The implementation adds a bounded metadata audit and declaration corrections instead of a new registry primitive. Every audited no-selection log skill becomes deliverable-exempt, so ongoing correctness depends on `output-type` remaining aligned with all behavior reachable without an authored target.

**Consequences of Slot B's path** — The implementation adds one filesystem-backed catalog-presence primitive and narrows the exemption to catalog-free log skills. This is more conservative for unresolved local planning, but catalog-bearing skills that perform genuinely log-only local work continue to require a deliverable until their target is explicitly authored and marked.

**Round-2 question** — Which no-selection authority should D8 use: audited `output-type` alone, or `output-type: log` plus catalog absence? Each response must address future metadata drift, genuinely log-only catalog-bearing skills, the `admin-activate-workspace` acceptance case, and whether `dev-build-astro` is reclassified in this issue.

## Grounding Anchors

- `.claude/docs/reference-index.md` - targeted index slices for the handoff validator, skill registry, subroutine registry, posture scanner, and handoff contract surfaces.
- `.claude/docs/llm-context.md` - configured vocabulary for skill/subroutine hierarchy, `output-type`, and authored subroutine catalogs.
- `.claude/docs/framework-overview.md` - configured vocabulary for skills, subroutines, handoffs, and deliverables.
- `.claude/hooks/infrastructure/skill-registry.ts` - live `outputType` parsing and `SkillInfo` shape.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - live public target-resolution and posture-loading API.
- `.claude/hooks/validation/validate-handoff-schema.ts` - live selected-target deliverable exemption and unconditional batch rule.
- `.claude/hooks/validation/validate-subroutine-output-posture.ts` - live private whole-tree subroutine enumeration precedent.
- `.claude/skills/_template/SKILL.md` - authored meaning of `artifact` versus `log` output posture.
- `.claude/skills/admin-activate-workspace/SKILL.md` - catalog-free log-skill acceptance case.
- `.claude/skills/dev-build-astro/SKILL.md` - log-typed skill with a workspace-artifact-root project build input.
- `.claude/skills/test-verify/SKILL.md` - log-typed skill with a selectable subroutine catalog.

## Doc/Code Tensions

- `.claude/skills/_template/SKILL.md` defines `artifact` as "deliverable IS the work" and `log` as "work elsewhere, this documents it," while live `dev-build-astro` declares `output-type: log` and owns a project build rooted at `inputs.output_path`. Round 2 must decide whether this is repaired as metadata drift or bounded at runtime by catalog presence.
- The implementation scaffold still says planning synthesis is pending even though authoritative lifecycle state is `I-draft` and `planning/plan.md` contains active decisions D1-D13. The implementation synthesis must replace the stale scaffold prose rather than carry it forward.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import. No implementation planning has run.
- 2026-08-07 — Auto round-2 classification found one observable policy fork, IF1: audited `output-type` alone versus `output-type: log` plus catalog absence as the no-selection deliverable-exemption authority. Frozen neutral claims and consequences for symmetric round-2 responses.
