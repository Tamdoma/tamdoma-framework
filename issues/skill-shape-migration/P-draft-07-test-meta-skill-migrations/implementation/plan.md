# 07 Test Meta Skill Migrations

## Inherited Intent Snapshot

**Requested change:** Migrate remaining high-priority oversized framework skills in testing and meta domains: `test-audit-technical-seo` and `meta-create-skill`.

**Execution outcome sought:** Testing and meta skills follow the universal SKILL.md plus subroutine pattern while preserving enforcement, generation, and audit quality.

**Why this implementation matters now:** These skills shape framework quality. `meta-create-skill` also affects future skill generation, so its own migration must happen after its enforcement behavior is updated.

**Constraints and exclusions:** Do not weaken audit gates. Do not change meta-skill generated outputs beyond the already-approved contract from issue 02.

**Complexity posture:** Preserve behavior first; slim only by relocating detailed procedures.

**Execution trigger:** Execute after issues 02, 03, 04, and preferably after the first migration proof issues.

## Scope

- `.claude/skills/test-audit-technical-seo/`
- `.claude/skills/meta-create-skill/`
- Related subroutines, kit, and libraries.
- Tests and docs that reference these skills.

## Non-Goals

- Do not change SEO audit methodology.
- Do not change meta-create-skill contract beyond approved meta enforcement.
- Do not migrate all test or meta skills.

## Ordered Execution Plan

1. Inventory `test-audit-technical-seo` procedures, libraries, unit execution, and outputs.
2. Move specific SEO audit procedures into subroutines.
3. Keep universal test/audit rules in SKILL.md.
4. Verify audit outputs and unit execution.
5. Inventory `meta-create-skill` procedures and templates.
6. Move detailed creation/update steps into subroutines or kit files as appropriate.
7. Keep universal meta-skill rules in SKILL.md.
8. Verify `meta-create-skill` still generates contract-compliant skills.
9. Update scanner baseline.

## Regression Checklist

- [ ] SEO audit still validates required technical surfaces.
- [ ] SEO unit execution still works.
- [ ] Meta-create-skill still creates valid skill structure.
- [ ] Meta-create-skill generated SKILL.md follows issue 02 contract.
- [ ] No meta template references stale old-shape rules.
- [ ] Logs and return formats unchanged.

## Verification

- [ ] Run skill registry manifests for both skills.
- [ ] Run scanner from issue 04.
- [ ] Run tests for manifest enforcement and batch/unit execution.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

The largest testing/meta skill bodies are migrated without weakening audit quality or future skill generation.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the testing/meta migration issue.
