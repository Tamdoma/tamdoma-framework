# Implementation Brief - export-schema-unvalidated

## Inherited Intent Snapshot

- **Requested change:** Pending planning synthesis. Inherited intent is to stop delivering an artifact addressed to a named external product that the product refuses.
- **Execution outcome sought:** Pending planning synthesis.
- **Why this implementation matters now:** Pending planning synthesis.
- **Constraints and exclusions:** No credentials or network access in any check. Inherit the non-goals recorded in `../planning/plan.md`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Pending planning approval.

## Ordered Execution Steps

Pending planning synthesis and approval.

## Target Surfaces

Pending planning synthesis.

## Regression Sub-Checklists

Pending planning synthesis.

## Verification Steps

Pending planning synthesis.

## Acceptance Criteria

Pending planning synthesis.

## Done Means

Pending planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for the analytics skill, its existing gate and fixture corpus, the rules-module precedent, and the worktree index-audit script.
- `.claude/skills/arch-create-analytics-config/SKILL.md` - active input, `produces:`, output, tool, and phase-flow contracts.
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` - analytics-requirements, output-artifact, apply-branch, public-ID, and Clarity contracts inherited by implementation.
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` - live desired-state builder, including its existing top-level `_metadata` object.
- `.claude/skills/arch-create-analytics-config/kit/templates/gtm-desired-state.json.j2` - alternate desired-state materialization surface, which currently omits the builder's `_metadata` object.
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` - governed `analytics-config-v1` Clarity shape.
- `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` - emitted analytics-config Clarity block and current manual-Constant guidance.
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` - single output writer and current prose-executed generation pattern.
- `.claude/skills/arch-create-analytics-config/verification-gates.json` - native multiple-gate registry shape for `analytics-apply-execute`.
- `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` - CommonJS rules-module precedent.
- `issues/.scripts/audit-reference-index-drift.ts` - live `--worktree <slug>` audit path and separate fixture-only `--self-test` path.
- `package.json` - verification graph, existing analytics hook coverage, rules-module self-test precedent, and dependency-generation commands.

## Doc/Code Tensions

1. `subroutines/planning/generate-desired-state.md` builds `gtm-desired-state-v1` with a top-level `_metadata` object containing `clarity_enabled`, but `kit/templates/gtm-desired-state.json.j2` omits `_metadata`. The implementation must not assume these two desired-state surfaces are schema-identical; fork F1 determines whether the new Clarity fidelity value joins either surface or the separately governed analytics config.
2. Planning D18 names `bun run docs:audit-drift` as the check for new reference-index rows, but `package.json` binds that command to `audit-reference-index-drift.ts --self-test`, which exercises in-file fixtures rather than the issue worktree diff. The live worktree audit flag is `--worktree <slug>`.

## Frozen Fork Brief - implementation-contract-boundaries

Round 1 converged on the main execution shape: use the non-mutation path unless the operator supplies both D4 evidence artifacts; add `analytics_requirements.clarity.project_id`; source the declined branch's GA4 measurement ID from credential checking; invoke a deterministic CommonJS serializer through an explicit Bash command; reject duplicate names before assigning IDs; add a separate blocking gate with applicable and non-applicable branch fixtures; leave SKILL.md frontmatter `produces:` and `skill-dependencies.yaml` unchanged; preserve the current apply gate; and verify index coverage with `--worktree`, not the fixture-only package command. Two consequence-bearing contract choices remain unresolved.

**F1 - Which declared artifact carries the expected Clarity project ID used for import fidelity?**

- Choice 1: extend `analytics-config-v1` and `analytics-config.yaml`'s existing `analytics.clarity` block with `project_id`; the serializer and gate read the value from that governed config artifact.
- Choice 2: extend the desired-state builder's existing `_metadata` object with declined-branch `import_requirements`, including Clarity enablement and `project_id`; the serializer and gate read the value from the internal intent artifact.
- Consequence: Choice 1 adds a non-secret import prerequisite to the broader generated config consumed downstream and requires coordinated schema, template, docs, and fixture edits, but avoids import-only data in desired state. Choice 2 keeps the value beside the resource intent used by the fidelity join and avoids expanding analytics config, but it must resolve the existing divergence between the desired-state builder, which already emits `_metadata`, and the Jinja template, which does not.
- Round-1 claims: slot A - "The better carrier is ... extend `analytics-config.yaml`'s existing `clarity:` block with `project_id`." Slot B - "record the applicable import requirements in the desired-state metadata before serialization so the validator can compare Clarity enablement and the exact project ID."

**F2 - Does the rules module carry an API-named consent representation before API evidence exists?**

- Choice 1: include an `api` entry that mirrors the shipped `clarity-tag.json` shape, label it template-mirroring rather than API-verified, and assert template parity in the gate self-test.
- Choice 2: include only the supported import representation and shared predicates in `gtm-import-rules.js`; keep the unchanged API-facing template outside that module and test its representation-neutral consent requirement separately in the existing hook test.
- Consequence: Choice 1 gives the shipped template an executable parity source but places an unverified shape under an API-named key. Choice 2 avoids implying API acceptance before D4 evidence and keeps serializer/gate parity limited to the import consumer, but executable parity no longer spans the unchanged template and the import representation through one module.
- Round-1 claims: slot A - add "an `api` entry whose value is the shipped template's current shape ... until D4 evidence says otherwise." Slot B - "do not promote its representation to `rules.api`" and make parity mean that "the serializer and gate consume the same import rule."

## Addendum Log

- 2026-08-07 - Automatic implementation round-2 classification found two observable contract forks after round 1 and froze them for symmetric slot responses before synthesis: the declared artifact that carries the Clarity project ID for fidelity, and whether an unverified template shape appears under an API-named rules entry.
- 2026-08-07 - Seeded during portable seed import; awaiting planning synthesis and approval.
