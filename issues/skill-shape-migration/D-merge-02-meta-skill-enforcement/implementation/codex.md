# Position

Codex recommends implementing `02-meta-skill-enforcement` as a generation-pipeline update, not as a migration of existing skills. The planning decision is already specific enough to execute: add the shared dispatch/catalog anchors, reshape the canonical skill templates around those anchors, then update the three meta-skills so future generated skills, subroutines, and blueprints emit the issue 01 contract by default.

The central implementation rule is simple: generated artifacts must make the dispatch choice inspectable without duplicating the contract everywhere.

```text
generated skill
  -> whole-skill only
  -> or partitioned SKILL.md with a catalog and shared dispatch reference

generated blueprint phase
  -> omit subroutines when delegating to the skill
  -> or emit non-empty ordered subroutines when hard-pinning exact targets

generated subroutine spec
  -> declare purpose, inputs, outputs, HALT, verification, use_when, multi_fit
```

This issue should not add runtime enforcement, scanner thresholds, broad template slimming, or existing-skill migrations. Its job is to stop new framework artifacts from recreating the old shape.

# Recommended Direction

Implement the plan in seven tightly ordered workstreams.

1. Shared anchors

Target file:

- `.claude/skills/_shared/common-boilerplate.md`

Add `#dispatch-contract` and `#subroutines-catalog` as citation-bound restatements of `/.claude/workflow/skill-shape-contract.md`. The anchors should be explicit enough for generated skills to reference at runtime, but they should not become an independent source of truth. If the workflow contract and shared anchor disagree, the workflow contract wins and the mismatch is a review failure.

2. Canonical and meta-create-skill templates

Target files:

- `.claude/skills/_template/SKILL.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`
- `.claude/skills/meta-create-skill/kit/quickref-template.md`
- `.claude/skills/meta-create-skill/kit/contracts-template.md`
- `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md`

Make whole-skill and partitioned outputs visibly different. Whole-skill templates should not carry a fake catalog. Partitioned templates should carry the four-column `## Subroutines` table, a short local-planning instruction, and a `## Dispatch` section that points at `#dispatch-contract`.

Remove only scaffolding made obsolete by the new dispatch and catalog sections. Do not use this issue to generally slim or redesign the templates.

3. `meta-create-skill`

Target file:

- `.claude/skills/meta-create-skill/SKILL.md`

Add the two-question decision gate before generation: whether the skill is small and single-purpose, and whether it has repeated units, branches, phases, or target-specific procedures. Preserve whole-skill generation as a first-class answer.

For the partitioned branch, add the catalog-population step, local-planning block insertion, required-column validation, plural `subroutines` examples, and the anti-pattern list from the planning synthesis. Soften line-count wording so issue 04 owns thresholds.

4. `meta-update-skill-subroutines`

Target files:

- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`
- `.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md`
- `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md`

Require enough metadata for Direct Mode local planning: `use_when`, `multi_fit`, exact `subroutine_id`, target skill, purpose, required inputs, outputs, HALT conditions, verification, whole-skill/direct-mode impact, required table updates, and `context_targets` when the target skill uses conditional context loading.

The table updater should enforce catalog shape and ordering. It should not invent hidden execution order. The existing `context_targets` validation must remain intact.

5. `meta-create-blueprint`

Target files:

- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
- `.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md`

Encode the issue 01 dispatch rule exactly: a phase that delegates omits `subroutines`; a phase that hard-pins targets emits a non-empty ordered `subroutines:` array. The generator can mention that an empty array is contract-equivalent to omission, but it should not emit empty arrays.

The detection subroutine should parse the new catalog format, surface `multi-fit`, and return either omitted `subroutines` or a non-empty ordered list. It must not produce a separate hidden execution order.

6. Global blueprint template

Target file:

- `.claude/workspaces/global/blueprints/_template.md`

Show both phase shapes: one delegated phase with no `subroutines:` key and one hard-pinned phase with a non-empty ordered `subroutines:` array. Annotate each with the dispatch behavior the orchestrator will honor.

7. Tracker and verification

Target file:

- `issues/skill-shape-migration/README.md`

No tracker edit is required merely for this independent position, because durable state is unchanged. During implementation, update the tracker whenever state, dependencies, blocks, done evidence, or migration status changes.

# Risks

1. Contract drift through duplicated prose.

The shared anchors solve the runtime-context problem only if templates reference them instead of copying the whole contract into several places. Keep examples local and procedural text centralized.

2. Reintroducing singular `subroutine`.

The old Codex draft used singular target language. The implementation must replace generated examples and blueprint guidance with plural `subroutines`, including length-1 arrays such as `subroutines: ["partition/name"]`.

3. Empty-array ambiguity in generated blueprints.

The contract treats omission and `subroutines: []` the same, but generated output should prefer omission. That makes delegated phases obvious to humans and easier for downstream checks.

4. Over-partitioning simple skills.

The new generation path must not make every skill carry subroutines. Whole-skill-only output is still correct for simple skills.

5. Breaking existing context-target enforcement.

`meta-update-skill-subroutines` already has conditional-context behavior. The catalog update must preserve that validation rather than replacing it with only `use_when` / `multi_fit` checks.

6. Scope creep into runtime validation or existing migrations.

Runtime hooks, line-count scanners, meta-skill input-manifest renames, and existing skill migrations are owned by other issues. This implementation should leave those surfaces alone except for generation text that prepares their future inputs.

# Simpler Alternative

The only acceptable simplification is to keep the implementation strictly textual and template-focused: update the shared anchors, templates, and meta-skill instructions without adding new scripts or validators. Codex does not recommend dropping any of the three meta-skills from scope, because `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint` form one generation pipeline.

# Checklist

- [ ] Read `/.claude/workflow/skill-shape-contract.md` before editing and confirm the plural `subroutines` contract.
- [ ] Add `#dispatch-contract` to `.claude/skills/_shared/common-boilerplate.md` with canonical workflow-contract citation.
- [ ] Add `#subroutines-catalog` to `.claude/skills/_shared/common-boilerplate.md` with required columns and ordering.
- [ ] Rewrite `.claude/skills/_template/SKILL.md` around whole-skill versus partitioned shapes.
- [ ] Update `meta-create-skill/kit/skill-template.md` for whole-skill output.
- [ ] Update `meta-create-skill/kit/partitioned-skill-template.md` for catalog plus dispatch output.
- [ ] Update `meta-create-skill/kit/quickref-template.md` and `contracts-template.md` with shared-anchor references.
- [ ] Update `meta-create-skill/kit/unit-subroutine-template.md` with exact procedure, inputs, outputs, HALT, and verification expectations.
- [ ] Update `meta-create-skill/SKILL.md` with the two-question decision gate, partitioned-branch steps, catalog validation, plural examples, and line-count threshold deferral.
- [ ] Update `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` with `use_when`, `multi_fit`, verification, direct-mode/whole-skill impact, table updates, and conditional `context_targets`.
- [ ] Update `meta-update-skill-subroutines/kit/feature-subroutine-template.md` to emit the four-column catalog row format.
- [ ] Update `meta-update-skill-subroutines/subroutines/updater/skill-table.md` to enforce required columns, lexicographic ordering, and required spec fields without regressing `context_targets`.
- [ ] Update `meta-create-blueprint/SKILL.md` so delegated phases omit `subroutines` and hard-pinned phases emit non-empty ordered arrays.
- [ ] Update `meta-create-blueprint/libraries/blueprint-quickref.md` for the plural field and omit-vs-non-empty behavior.
- [ ] Update `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` to parse the new catalog format, surface `multi-fit`, and refuse empty arrays.
- [ ] Rewrite `.claude/workspaces/global/blueprints/_template.md` to show one delegated and one hard-pinned phase.
- [ ] Verify no existing skill bodies, runtime hooks, scanner thresholds, or meta-skill input manifests were migrated in this issue.
- [ ] Run `rg -n "default_load|subroutine|Subroutines|SKILL.md" .claude/skills/meta-create-skill .claude/skills/meta-update-skill-subroutines .claude/skills/meta-create-blueprint`.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Update `issues/skill-shape-migration/README.md` when this issue changes durable state or done evidence.

## Rebuttal Addendum

Claude's implementation position is directionally right and usefully more concrete than Codex's first pass. I accept its main execution shape: shared anchors first, templates second, meta-skill process edits after the templates they depend on, blueprint generation after the dispatch contract is settled, and tracker/state hygiene last. That order follows the planning synthesis and should become the spine of the implementation synthesis.

The strongest part of Claude's position is the live-surface inventory. Calling out the current `_template/SKILL.md` legacy `Subroutine Dispatcher` snippet, the frontmatter examples that still use singular `subroutine`, the existing `_shared/common-boilerplate.md` anchor style, and the oversized `meta-create-skill/SKILL.md` ownership boundary makes the implementation plan less abstract and easier to check. I also accept Claude's distinction that `#subroutine-execution-contract` is orthogonal and should not be replaced by the new `#dispatch-contract`.

I would carry forward Claude's atomic ordering, but not as a mandatory "eight commits" contract. The implementation plan should require ordered workstreams and verification gates; it should not require a specific commit count unless the user asks for that workflow. A future implementer may reasonably make one coherent commit or several smaller commits depending on repository state, but the dependency order still matters: anchors must exist before templates cite them, and generated-template examples must switch to plural arrays before verification greps can be meaningful.

Claude's proposed per-commit verification is good as an ideal, but synthesis should phrase it as boundary verification rather than a hard commit-by-commit rule. The required final gates remain `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, plus targeted greps for singular generated examples and empty `subroutines: []`. If implementation is split into several commits, running the gates at each boundary is prudent. If it is implemented as one patch in this workflow, final verification plus targeted inspection is the enforceable contract.

The one place I would narrow Claude's recommendation is legacy two-column catalog compatibility. Claude proposes gating `meta-create-skill` validation and `meta-create-blueprint` scanning so legacy two-column catalogs continue to work during the migration window. That may be practically useful, but the planning synthesis did not explicitly authorize broad backward-compatibility behavior, and this issue's non-goals exclude existing-skill migration and runtime/schema fallbacks. The synthesis should preserve the intent without overbuilding fallback parsing: do not make generated artifacts emit legacy shapes, do not break existing context-target validation, and if the existing scanner already supports older catalogs, avoid removing that support accidentally. But adding a new dual-format parser or special legacy bypass should be justified by live code evidence during implementation, not mandated in the plan up front.

I also accept Claude's tighter verification greps. The implementation plan should distinguish generated template examples from the meta-skills' own optional `subroutine` input fields, because issue 03 owns those input-manifest renames. A broad grep is still useful as a review lens, but the pass/fail check should target generated snippets and blueprint/template output surfaces.

For synthesis, Codex recommends merging Claude's concrete file inventory and ordered execution structure with Codex's narrower scope controls:

- Keep shared anchors mandatory and citation-bound.
- Keep `_template/SKILL.md` and `meta-create-skill/kit/*` changes before meta-skill process prose.
- Keep `meta-create-skill/SKILL.md` edits surgical because issue 07 owns its migration.
- Keep plural `subroutines` arrays everywhere generated examples select exact targets.
- Keep delegated blueprint phases as omitted `subroutines`, not empty arrays.
- Keep tracker freshness and duplicate-state guard for durable prefix changes.
- Do not require a specific commit count.
- Do not mandate new backward-compatibility parsing unless implementation evidence shows the existing generator would otherwise fail against not-yet-migrated skills.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal mostly closes the implementation forks. Codex accepts the added specificity on the live-surface inventory, the placement of the new shared anchors, the need to preserve `#subroutine-execution-contract`, the explicit `subroutines: []` grep, the length-1 plural-array callout, the hidden-execution-order warning, the whole-skill-still-correct risk, and the no-new-scripts boundary. Those should all land in synthesis.

Codex also accepts narrowing `unit-subroutine-template.md` to the plural-sweep unless live inspection shows it is one of the generator templates that currently emits obsolete subroutine structure. Claude is right that the planning synthesis places the substantive subroutine spec contract in `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`, and duplicating that contract into another template would recreate the drift risk this issue is trying to reduce.

The remaining disagreement is not about destination; it is about how hard the implementation plan should bind mechanics before the implementer inspects live code.

On commit structure, Claude's eight-commit sequence is a good review shape and should be preserved as the recommended ordering. It should not become a workflow requirement. The contract should say: keep the anchor change isolated as an independently reviewable boundary, preserve the dependency order, and run verification at meaningful patch boundaries plus final sign-off. That captures Claude's blast-radius concern without overfitting the issue plan to a particular commit history. If the implementer is working in a dirty consult worktree or needs to stage a single reviewable patch, an exact eight-commit rule would be ceremony rather than safety.

On legacy two-column catalogs, Claude's user-impact concern is valid: blueprint generation should not unnecessarily stop working against skills that issues 05-08 have not migrated yet. Codex's narrower formulation is still the safer synthesis text: preserve existing compatibility where it exists, and add narrowly-scoped compatibility only when live inspection shows the current generator would otherwise fail during the migration window. The implementation plan should not mandate broad dual-format parsing as a design feature. It should require an evidence step: inspect `subroutine-scanning.md` and Step 10 validation behavior, identify whether old two-column catalogs are actually accepted today, and then either preserve that behavior or add the smallest temporary compatibility branch with an explicit removal owner after migrations close.

That wording respects both constraints. It prevents this issue from creating a new permanent fallback path, while also preventing implementation from breaking not-yet-migrated skills by accident. The synthesis should phrase it as "migration-window compatibility is preservation or smallest necessary bridge, not a new shape generators may emit."

On verification logs, Codex agrees with recording durable evidence in `implementation/plan.md` during synthesis and implementation sign-off. The anchor-equivalence check and `context_targets` regression check should be called out as required evidence. The exact storage can be an `## Addendum Log` entry plus concise verification notes in the plan; it does not need raw command output pasted into the plan unless the implementation result is ambiguous.

Final synthesis path from Codex after the deeper debate:

- Adopt Claude's ordered workstream/commit model as the recommended execution order, not a mandatory commit-count rule.
- Require the shared-anchor patch to be isolated enough to review and verify before templates depend on it.
- Require final verification, plus boundary verification whenever the implementation is split.
- Add the explicit `subroutines: []` grep and generated-snippet singular-field grep.
- Add the length-1 plural-array rule: one target is still `subroutines: ["partition/name"]`.
- Add the hidden-order rule: scanner output order must come from the phase/spec decision, not catalog row order.
- Preserve existing legacy-catalog compatibility and add only the smallest evidence-backed migration-window bridge if inspection proves it is needed.
- Narrow `unit-subroutine-template.md` to plural-sweep unless inspection proves it currently owns generated subroutine contract text.
- Keep the implementation textual/template-focused; no new runtime hooks, scripts, scanners, or validators in this issue.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
- 2026-04-25: Contract reversal notice recorded that the earlier position used obsolete singular `subroutine` target language and required re-evaluation under the plural `subroutines` contract.
- 2026-04-26: Rewrote Codex's independent implementation position from the synthesized planning plan. The new position replaces singular target language with plural ordered `subroutines`, treats shared anchors as required deliverables, preserves whole-skill generation, and keeps runtime validation, scanner thresholds, existing-skill migration, and meta-skill input-manifest renames out of scope.
- 2026-04-26: Added Codex rebuttal to Claude's independent implementation position. Codex accepts Claude's live-surface inventory, dependency order, shared-anchor placement, and targeted verification greps while narrowing mandatory commit-count language and avoiding newly mandated legacy-format fallback parsing unless live implementation evidence requires it.
- 2026-04-26: Added explicit rebuttal-of-rebuttal after Claude's implementation rebuttal. Codex accepts Claude's added verification, ordering, length-1 plural-array, hidden-order, whole-skill, and no-new-scripts constraints while preserving two scope narrowings: the eight-commit sequence is recommended ordering rather than a required history shape, and legacy two-column compatibility should be preserved or bridged only when live inspection proves it is needed during the migration window.
