# 02 Meta Skill Enforcement ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Implementation

## Inherited Intent Snapshot

**Requested change:** Update the framework's meta-skills and templates so newly created skills, subroutines, blueprints, and phases follow the issue 01 skill-shape contract by default.

**Execution outcome sought:** Future framework generation produces slim universal `SKILL.md` files, partitioned skills with a four-column advertised catalog, subroutine specs with execution-grade detail, and blueprint phases that either pre-pin a non-empty ordered `subroutines:` array or omit the key entirely.

**Why this implementation matters now:** Migrating existing skills (issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08) is wasted effort if `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint` keep generating the legacy shape after issue 01 lands.

**Constraints and exclusions:** Do not migrate any existing skill body. Do not change runtime hooks, schemas, or resolvers (issue 03). Do not change line-count scanner thresholds (issue 04). Do not rename the meta-skills' own optional `subroutine` input fields (issue 03). Do not slim templates for size; only remove scaffolding made redundant by the new dispatch contract or by the new shared anchors.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing scaffolding when safe instead of layering parallel paths. Generation-time text only ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â no new TypeScript validators, hooks, scripts, or scanners in this issue.

**Execution trigger:** Issue 01 (skill-shape contract) is merged and stable. Implementation may begin once this synthesis is approved.

## Scope

This issue is purely generation-time enforcement against the issue 01 contract. Eight deliverables, executed as seven workstreams of ordered, dependency-respecting edits across the canonical template, the three meta-skills, the meta-skill kit templates, the global blueprint template, the shared boilerplate, and the umbrella tracker.

## Non-Goals

- No edits to existing skill bodies, including oversized ones (`meta-create-skill`, `dev-build-astro`, etc.) ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â owned by issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08.
- No runtime hook, schema, or resolver changes ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â owned by issue 03.
- No line-count scanner threshold changes ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â owned by issue 04.
- No renaming of the meta-skills' own optional `subroutine` input fields ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â owned by issue 03's resolver migration.
- No template slimming for size; only removal of scaffolding made redundant by the new dispatch contract or by the new shared anchors is in scope.
- No runtime context registration changes for spawned skills ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â the shared-anchor strategy below is chosen specifically so no runtime context change is needed.
- No new TypeScript validators, hooks, scripts, or scanners in this issue ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â issues 03 and 04 own runtime enforcement.

## Target Surfaces

- `/.claude/skills/_shared/common-boilerplate.md` (244 lines, existing anchor pattern with `{#anchor-id}` markers ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `#input-validation`, `#no-fill-in-contract`, `#subroutine-execution-contract`, `#size-check`, `#log-requirements`, `#validation-checklist`, `#halt-protocol`, `#acceptance-criteria`, `#delta-acceptance`).
- `/.claude/skills/_template/SKILL.md` (376 lines; legacy `## Subroutines (Optional)` block at line 136; `BLOCKING PREREQUISITE` snippet at line 152; `Subroutine Dispatcher` snippet at lines 155ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ159 still using singular `subroutine: [partition]/[name]`; frontmatter examples at lines 57 and 86 still singular).
- `/.claude/skills/meta-create-skill/SKILL.md` (612 lines ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â oversized, owned by issue 07 for migration; surgical edits only).
- `/.claude/skills/meta-create-skill/kit/`: `skill-template.md`, `partitioned-skill-template.md`, `quickref-template.md`, `contracts-template.md`, `unit-subroutine-template.md`, `feature-subroutine-template.md`, `quickref.md`.
- `/.claude/skills/meta-update-skill-subroutines/SKILL.md` (382 lines, has `context_loading.mode: conditional` with `context_targets` enforcement that must not regress).
- `/.claude/skills/meta-update-skill-subroutines/kit/`: `feature-subroutine-template.md`, `quickref.md`, `subroutine-spec-template.yaml`.
- `/.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md`.
- `/.claude/skills/meta-create-blueprint/SKILL.md` (385 lines), `subroutines/detection/subroutine-scanning.md`, `libraries/blueprint-quickref.md`.
- `/.claude/workspaces/global/blueprints/_template.md`.
- `issues/skill-shape-migration/README.md` (in both worktree and main checkout ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â synced by every durable-state advance).

## Mental Model

The implementation must ensure three generated artifact types each emit exactly one shape per the dispatch contract:

```text
generated SKILL.md
  -> whole-skill only (no ## Subroutines, single-sentence statement)
  -> or partitioned (## Subroutines four-column catalog + ## Dispatch citing #dispatch-contract)

generated blueprint phase
  -> omit the subroutines: key entirely  (delegated -> SKILL.md local-plans)
  -> or emit non-empty ordered subroutines: array  (hard-pinned -> mandatory exact ordered execution)
  -> never subroutines: []  (contract-equivalent to omission, but ambiguous to humans)

generated subroutine spec
  -> declares subroutine_id, target skill, purpose, inputs, outputs, HALT, verification,
     direct-mode/whole-skill impact, required SKILL.md table updates, use_when, multi_fit,
     and context_targets when target skill has context_loading.mode: conditional
```

Length-1 selected targets are still plural arrays: `subroutines: ["partition/name"]`, never `subroutine: "partition/name"`. The plural-array shape is the highest-risk drift surface because authors thinking in plain English will reach for the singular form when they have only one target.

## Required Behavior

- Newly generated whole-skill `SKILL.md` files carry no `## Subroutines` catalog and no `## Dispatch` block beyond a one-line whole-skill statement.
- Newly generated partitioned `SKILL.md` files carry a four-column `## Subroutines` catalog (`id`, `purpose`, `use when`, `multi-fit`, plus optional `key inputs` / `key outputs`) followed by a one-paragraph local-planning instruction block, plus a `## Dispatch` section that ends with `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`.
- Newly generated subroutine specs declare execution-grade structure (purpose, inputs, outputs, HALT conditions, verification) plus the spec-template fields above.
- Newly generated blueprint phases either pre-pin a non-empty ordered `subroutines:` array (mandatory exact ordered execution) or omit the key entirely (delegated to SKILL.md local planning). `subroutines: []` is contract-equivalent to omission but generators must emit omission for clarity.
- Blueprint Mode and Direct Mode use the same dispatch rule. The blueprint generator does not get a mode-specific delegation ban.
- The advertised `## Subroutines` catalog in `SKILL.md` and the phase frontmatter `subroutines:` field have orthogonal meanings: the catalog lists everything available with routing metadata; the phase array carries only exact selected-and-mandatory targets, never an "available targets list."
- Meta-skills must not generate hidden internal phase orchestration inside `SKILL.md`.
- The scanner output ordering for blueprint phase `subroutines:` arrays must come from the user-declared spec ordering, never from the catalog's lexicographic ordering. The catalog ordering exists for human reading; the phase array ordering is the orchestrator's execution order.

## Ordered Execution Plan

The plan is a strict dependency-ordered sequence of seven workstreams. Shared anchors must exist before templates cite them; templates must exist before `meta-create-skill` process steps populate them; the blueprint generator must settle the frontmatter contract before the global blueprint template demonstrates it.

How the implementer commits the seven workstreams is a judgment call about repository state and review surface. The contract is **boundary verification, not per-commit verification**: every coherent change boundary must run all three verification gates plus the targeted greps before moving on. A reasonable implementer can ship as one patch (and accept losing rollback isolation if a runtime regression surfaces in issues 03 or 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08) or as several patches. The recommended shape preserves rollback isolation:

- ship `_shared/common-boilerplate.md` anchors as their own unit;
- ship `_template/SKILL.md` and the meta-create-skill kit templates as their own unit;
- ship `meta-create-skill/SKILL.md` process edits as their own unit;
- ship `meta-update-skill-subroutines` edits as their own unit;
- ship `meta-create-blueprint` edits as their own unit;
- ship the global blueprint template as its own unit;
- ship the tracker freshness pass as its own unit.

The anchors-versus-citations boundary (Workstream 1 versus Workstream 2) should remain intact even when other units collapse, because `_shared/common-boilerplate.md` is included by every skill at runtime and downstream issues 03 and 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08 will read these anchors as canonical and cite them in their own diffs.

### Workstream 1 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Shared anchors in `_shared/common-boilerplate.md`

Add `## Dispatch Contract {#dispatch-contract}` and `## Subroutines Catalog {#subroutines-catalog}` to `/.claude/skills/_shared/common-boilerplate.md`. Place them after the existing `#subroutine-execution-contract` anchor block (around line 80, before `#size-check`) so the runtime contract anchors are grouped. The two new anchors are additive ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â they do not replace `#subroutine-execution-contract`, which carries the orthogonal "how to execute when invoked" rules.

Each anchor block follows the existing `_shared` convention: a `## Heading {#anchor-id}` marker, one or more `Canonical:` reference lines pinning authority to the workflow contract, and a body that contains a generator-friendly procedural restatement.

`#dispatch-contract` opens with `Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` and encodes the three branches deterministically:

1. `handoff.subroutines` non-empty array ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ read each `subroutines/<partition>/<name>.md` in array order and execute inline. Do not substitute, reorder, skip, or fall back. Record the executed plan in the log.
2. `handoff.subroutines` omitted or empty ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ read `handoff.objective` plus resolved `handoff.inputs.*`, plan one subroutine or an ordered set from the advertised `## Subroutines` catalog, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION` when no safe plan exists. Record the chosen plan and rationale in the execution log, including an empty plan when whole-skill is chosen.
3. `handoff.mode` does not gate dispatch. It governs workspace, log path, deliverable path, checkpoint policy.

The `#dispatch-contract` body explicitly notes that `subroutines: []` is treated identically to omission per the contract, but generators emit omission for clarity.

`#subroutines-catalog` opens with two `Canonical:` lines pointing at `/.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding` and `#plural-subroutines-field`. The body lists the four required columns (`id` exact `<partition>/<name>`, `purpose` one line, `use when` concrete trigger, `multi-fit` yes/no/ordered-only), the two optional columns (`key inputs`, `key outputs`), the lexicographic ordering rule, and the explicit prohibition that whole-skill skills (no `subroutines/` folder) MUST NOT carry the catalog.

After this workstream is staged, run a side-by-side diff between the new anchors and `/.claude/workflow/skill-shape-contract.md` to confirm semantic equivalence with the canonical contract anchors. Record the verification result in the implementation log (see Implementation Log Discipline below). Any change to anchor language must be paired with a corresponding change to the workflow contract anchor it cites; the anchors are citation-bound, not authoritative.

### Workstream 2 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `_template/SKILL.md` and `meta-create-skill/kit/*` templates

Rewrite `/.claude/skills/_template/SKILL.md`:

- Replace the `## Subroutines (Optional)` block at line 136 with two sections:
  - `## Subroutines` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â partitioned shape (catalog table using the new four-column format) followed by a one-paragraph local-planning instruction block plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`. For the whole-skill shape, the entire section reduces to the single sentence `This skill has no subroutines; it always executes the whole-skill path documented below.`
  - `## Dispatch` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â one paragraph naming the three branches without restating their procedure, ending with `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`.
- Remove the `BLOCKING PREREQUISITE` snippet at line 152 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â its content is now carried by `## Dispatch`.
- Replace the `Subroutine Dispatcher:` snippet at lines 155ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ159 with the new `## Dispatch` section.
- Migrate frontmatter examples at lines 57 and 86 from singular `subroutine: ...` to plural `subroutines: [...]` ordered-array form.
- Keep the `## Subroutine Execution Contract` reference at line 161 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â it points at the orthogonal `#subroutine-execution-contract` anchor and stays valid.
- Remove only legacy comment scaffolds whose content moved to `_shared` or to the new sections; no size-driven slimming.

Rewrite `meta-create-skill` kit templates:

- `kit/skill-template.md` (single-deliverable shape): drop the partitioned subroutines block entirely; add a one-line `## Dispatch` section that defers to `#dispatch-contract` and notes the whole-skill behavior.
- `kit/partitioned-skill-template.md`: full four-column catalog plus `## Dispatch` section. Include a worked example inside the template comments showing whole-skill is a legitimate Direct-Mode choice for a partitioned skill ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that example prevents the local-planning block from being read as "must always pick a subroutine." Foreground the length-1 plural-array case (`subroutines: ["partition/name"]`) in the authoring guidance alongside the anti-pattern list, because the length-1 case is the highest-risk drift surface.
- `kit/quickref-template.md`: one bullet pointing at `#dispatch-contract` and one bullet pointing at `#subroutines-catalog`. Convenience surface; the bullet only records the canonical anchor location, not the contract.
- `kit/contracts-template.md`: same one-bullet-each treatment.
- `kit/unit-subroutine-template.md`: plural-sweep only. Replace any singular `subroutine: [partition]/[name]` template-snippet examples with plural `subroutines: ["[partition]/[name]"]`. Do not substantively rewrite the template ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â execution-grade subroutine spec structure (procedure, inputs, outputs, HALT, verification) is owned by Workstream 4's `subroutine-spec-template.yaml`, not by the kit's unit-subroutine-template.

Replace every singular `subroutine: [partition]/[name]` example inside generated template-snippet contexts with plural `subroutines: ["[partition]/[name]"]`. Leave the meta-skill's own optional input-field references unchanged ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that rename is owned by issue 03.

### Workstream 3 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `meta-create-skill/SKILL.md` process steps

Surgical edits only ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `meta-create-skill/SKILL.md` is 612 lines and owned by issue 07 for migration. The Workstream 3 diff must be limited to: decision tree insertion, three step inserts (6.5, 6.6, Step 10 extension), one validation-item rewrite, one anti-pattern list addition. Anything more is an out-of-scope creep flag.

- Insert the two-question decision tree at the top of the process (before today's Step 1, or as a numbered Step 0): "Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?". Whole-skill remains a first-class branch when neither question's positive trigger fires.
- Insert Step 6.5 (partitioned branch only): populate the `## Subroutines` catalog from input metadata (`id`, `purpose`, `use-when`, `multi-fit`, plus optional `key inputs` / `key outputs` when the spec provides them).
- Insert Step 6.6 (partitioned branch only): insert the canonical Direct Mode local-planning instruction block (one paragraph naming the three branches: pick best-fit advertised subroutine, run an ordered set, run whole-skill, HALT with `NEEDS_CLARIFICATION`) plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`. Skip on the whole-skill branch and assert the catalog/dispatch sections were stripped by the template.
- Extend Step 10 placeholder check: when `## Subroutines` is present and uses the new four-column header signature (presence of `multi-fit` column), fail when any of the four required columns is missing. Legacy two-column tables do not match the gate and are owned by issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08 for migration.
- Soften the existing `Skill is 80-150 lines` validation item to: `Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here).`
- Add the partitioned-template anti-pattern list to the partitioned-template authoring guidance: no long reference manuals; no every-target-specific step; no duplicated template prose; no branch-specific instructions in the body.

**Entry-condition check at Workstream 3 start.** Before extending Step 10, read today's placeholder-check behavior. If extending it to enforce the four required columns would cause it to fail against legacy two-column `## Subroutines` tables in not-yet-migrated existing skills, the header-signature gate above (presence of `multi-fit`) is required and must be implemented. If today's check is already structured so that legacy two-column tables fall through (for example, the check is itself header-signature-aware), do not add scaffolding that does nothing ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â preserve the existing gate and document the decision in the implementation log.

### Workstream 4 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `meta-update-skill-subroutines`

- Rewrite `/.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` row format to match the four-column catalog (`id`, `purpose`, `use when`, `multi-fit`), with the optional `key inputs` / `key outputs` columns when the spec includes them.
- Update `/.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` to enforce the four required columns, lexicographic ordering by `id`, and rejection of specs missing `use_when` or `multi_fit`. The two checks (catalog-shape and `context_targets`) are orthogonal and both belong in the writer step.
- Verify by direct grep against the writer source that the existing `context_targets` validation block for `context_loading.mode: conditional` target skills is untouched after Workstream 4 lands. Run the existing `bun run contracts:verify` against a known-conditional target skill to confirm the writer still rejects specs missing `context_targets`.
- Update `/.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` to require: `subroutine_id`, target skill path/name, purpose, required inputs, outputs written, HALT conditions, verification, whether Direct Mode or whole-skill behavior changes, required SKILL.md table updates, `use_when`, `multi_fit`, and `context_targets` binding when the target skill has `context_loading.mode: conditional`.

Record the `context_targets` regression-check result in the implementation log.

### Workstream 5 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `meta-create-blueprint`

- Tighten `/.claude/skills/meta-create-blueprint/SKILL.md` Frontmatter Phase Contract: a phase that pre-pins targets MUST emit a non-empty ordered `subroutines:` array; a phase that delegates MUST omit the `subroutines:` key entirely. Document explicitly that `subroutines: []` is contract-identical to omission but generators emit omission for clarity.
- Update `/.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md`:
  - Parse the new four-column catalog format.
  - Surface `multi-fit` when known.
  - Refuse to emit empty arrays ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â return omission instead.
  - The scanner's output ordering for the phase `subroutines:` array must come from the user-declared spec ordering, never from the catalog's lexicographic ordering. The catalog ordering exists for human reading; the phase array ordering is the orchestrator's execution order and is selected by the spec author.
  - Do not produce a separate hidden execution order anywhere downstream of the parse step.
- Add Step 4.5 to `/.claude/skills/meta-create-blueprint/SKILL.md` that emits per-phase prose stating "this phase delegates" (no `subroutines:` key) or "this phase hard-pins" (non-empty `subroutines:`) so blueprint readers see the contract behavior the orchestrator will honor.
- Explicitly retract any residual "Blueprint Mode must stay explicit / must not rely on Direct Mode local planning" framing from generator prose in `meta-create-blueprint/SKILL.md` and in `libraries/blueprint-quickref.md`. Generated blueprint prose must say: Blueprint Mode and Direct Mode use the same dispatch rule.

**Entry-condition check at Workstream 5 start.** Before extending the parser, read today's `subroutine-scanning.md` behavior against partitioned skills with two-column legacy catalogs:

- If the parser already handles legacy two-column catalogs, preserve that handling and surface the new `multi-fit` column when present. Do not add new fallback parsing.
- If the parser would reject legacy catalogs after the four-column-format edit, that rejection blocks blueprint generation against any not-yet-migrated partitioned skill. The implementer must either add a minimum-necessary format-detection branch (with an explicit removal owner pinned to issue 08 close) or escalate to the user before proceeding. Escalation is the right answer if format-detection would require a substantive parser rewrite ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that surface area is owned by issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08's migration work, not by issue 02.

The deliverable surface remains "scanner parses the new format and refuses empty arrays"; the entry-condition check is the implementer's decision procedure when legacy compatibility is at stake. Record the entry-condition decision in the implementation log.

### Workstream 6 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Global blueprint template

Rewrite `/.claude/workspaces/global/blueprints/_template.md` to show two phases:

- One delegated phase with no `subroutines:` key, annotated with the dispatch behavior the orchestrator will honor (delegated ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ SKILL.md local planning).
- One pre-selected phase with a non-empty ordered `subroutines:` array, annotated with the dispatch behavior the orchestrator will honor (mandatory exact ordered execution).

Keep the existing template structure for everything else.

### Workstream 7 ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â Tracker freshness and durable-state advance

- Read `issues/skill-shape-migration/README.md` in both the worktree and the main checkout. Verify issue 02's `## Subissue Status` row carries the current folder link, `state-prefix`, dependencies, blocks, and done-evidence at every sign-off.
- Verify by inspection that no row in `## Migration Status` was changed by any workstream ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â issue 02 does not migrate any existing skill.
- After implementation synthesis is approved by the user, advance the issue root prefix `I-synth ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ I-ready` in both checkouts. Apply the rename via `git mv` from the worktree (where the source root is tracked) and the equivalent operation in the main checkout. Run the Duplicate-State Guard before each rename: filesystem and `git ls-files --stage -- issues` must agree on a single canonical root for the slug.
- Update tracker README rows in both checkouts to reflect the `I-ready` advance.

## Scope Control Rules

These rules govern what is in and out of scope at every implementation boundary:

1. Shared anchors in `_shared/common-boilerplate.md` are mandatory, citation-bound, and additive. Implementation may not defer them and substitute a reference-only fallback that points the runtime at `/.claude/workflow/skill-shape-contract.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that file is not in the spawned skill's runtime context.
2. `_template/SKILL.md` and `meta-create-skill/kit/*` changes precede `meta-create-skill/SKILL.md` process prose.
3. `meta-create-skill/SKILL.md` edits are surgical because issue 07 owns its migration. Decision tree, Step 6.5, Step 6.6, Step 10 extension, line-count item softening, anti-pattern list addition. Nothing more.
4. Plural `subroutines` arrays everywhere generated examples select exact targets. Length-1 case is `subroutines: ["partition/name"]`.
5. Delegated blueprint phases omit `subroutines:` entirely. Generators do not emit `subroutines: []`.
6. `context_targets` validation in `meta-update-skill-subroutines` is preserved. The new four-column-catalog enforcement is additive.
7. Tracker freshness and Duplicate-State Guard apply to every durable-prefix change in both the main checkout and the active worktree.
8. No new TypeScript validators, hooks, scripts, or scanners. If implementation review surfaces "the column-presence check should be enforced by a hook," the answer is "issue 03's job, not this one." If it surfaces "the line-count threshold should ship now," the answer is "issue 04's job, not this one."

## Risks

- **Anchor language drift from the workflow contract.** A shared anchor that restates the contract slightly differently from `/.claude/workflow/skill-shape-contract.md` becomes a parallel canonical source. Mitigation: every anchor opens with `Canonical:` reference lines; the side-by-side diff at Workstream 1 sign-off and at implementation synthesis sign-off is recorded in the implementation log; any future change to the anchor must be paired with a corresponding workflow-contract change.

- **`_shared/common-boilerplate.md` runtime blast radius.** The file is included by every skill at runtime. A malformed anchor or a broken reference at the top of the file ripples through every skill execution. Mitigation: stage the two new anchors as additive blocks (no edits to surrounding anchors); run `bun run hooks:verify` and `bun run contracts:verify` after the anchor change is staged and before any template starts citing the anchor. Ship the anchor change as its own unit if anything looks off; the anchors-versus-citations boundary is the recommended unit boundary specifically because of this blast radius.

- **`meta-create-skill/SKILL.md` surgical-edit drift.** The file is 612 lines and owned by issue 07 for migration. The temptation in implementation review will be to "while I'm here" clean up adjacent prose. Mitigation: the implementation diff for Workstream 3 is constrained to six exact edits (decision tree, Step 6.5, Step 6.6, Step 10 extension, line-count item softening, anti-pattern list addition). Anything more is an out-of-scope creep flag.

- **Step 10 placeholder check over-firing.** Extending Step 10 to fail on missing catalog columns will trigger on legacy two-column generated skills that have not yet been migrated by issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08. Mitigation: gate the column-presence check on the new catalog's header signature (presence of `multi-fit` column) so legacy two-column tables fall through. Same gate `subroutine-scanning.md` uses for backward compatibility during the migration window. The Workstream 3 entry-condition check determines whether the gate is required or whether today's check already handles this case.

- **`subroutine-scanning.md` legacy-format compatibility.** Issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08 migrate existing skills' `## Subroutines` catalogs to the new four-column format. Until those land, the blueprint generator must still produce sensible output for skills with the old format. Mitigation: the Workstream 5 entry-condition check determines whether the existing scanner already supports legacy catalogs (preserve that handling), or whether a minimum-necessary format-detection bridge is needed (add it with an explicit removal owner pinned to issue 08 close), or whether substantive parser rewrite is required (escalate to the user ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that surface area is owned by issues 05ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ08).

- **`context_targets` regression in `meta-update-skill-subroutines`.** The existing writer enforces `context_targets` for target skills with `context_loading.mode: conditional`. Adding column enforcement on top must be additive. Mitigation: direct grep against the writer source after Workstream 4 confirms the `context_targets` block is untouched; `bun run contracts:verify` against a known-conditional target skill confirms the writer still rejects specs missing `context_targets`. Result is recorded in the implementation log.

- **Whole-skill-still-correct regression.** The new generation path must not make every skill carry subroutines. Whole-skill-only output is still correct for simple skills, and the new partitioned-template carries more apparatus (catalog, dispatch section, local-planning block) that reviewers will be tempted to trigger even for small single-purpose skills "to be safe." Mitigation: the two-question decision tree preserves whole-skill as a first-class branch when neither question's positive trigger fires; the partitioned template includes a worked example showing whole-skill is a legitimate Direct-Mode choice for a partitioned skill; the validation checklist asserts the catalog/dispatch sections are stripped on the whole-skill branch.

- **Singular-`subroutine` drift in length-1 cases.** Authors thinking in plain English will reach for `subroutine: "partition/name"` when they have only one target. Mitigation: the partitioned-template authoring guidance foregrounds the length-1 plural-array case (`subroutines: ["partition/name"]`); the verification grep `rg -nE 'subroutine: ' ...` surfaces any singular-form drift in generated template-snippet contexts at every boundary; the meta-skill's own optional input-field references are explicitly excluded from the grep target list because issue 03 owns that rename.

- **Empty-array drift in generated blueprints.** Authors reading "delegated" as "no subroutines" may write `subroutines: []` instead of omitting the key. Mitigation: the verification grep `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` returns empty by design at every boundary; a non-empty result is a regression signal, not noise; the scanner refuses to emit empty arrays in Workstream 5.

- **Tracker drift between worktree and main checkout.** Every durable-state prefix change must apply in both checkouts in the same operation. Mitigation: the rename to `I-ready` (after implementation synthesis approval) and any later `D-merge` advance must each verify both filesystems and `git ls-files --stage -- issues` agree on a single canonical root before the rename, and verify after the rename that no duplicate-prefix root remains.

- **Bun typecheck blind spots for markdown changes.** Most of the implementation work is markdown ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â templates, SKILL.md bodies, common-boilerplate anchors. `bun run hooks:typecheck` only catches TypeScript errors. `contracts:verify` is the markdown-aware gate. Mitigation: run all three (`hooks:typecheck`, `hooks:verify`, `contracts:verify`) at every boundary, not only at PR-ready time.

- **Verification-grep noise.** A broad grep for `subroutine: ` will surface meta-skill input-field references that issue 03 owns alongside generated template-snippet examples. Operators reviewing the diff need a clean signal. Mitigation: scope the grep to `.claude/skills/_template`, `.claude/skills/meta-create-skill/kit`, `.claude/skills/meta-update-skill-subroutines/kit`, and `.claude/workspaces/global/blueprints/_template.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that path set excludes the meta-skill input-field surface owned by issue 03 while still catching every generated template-snippet drift case.

## Simpler Alternative

The only acceptable simplification is to keep the implementation strictly textual and template-focused. No new TypeScript validators, hooks, scripts, or scanners are added in this issue, even if implementation review surfaces a place where one would be useful. Issue 03 owns runtime hooks; issue 04 owns the line-count scanner; this issue is generation-time text only.

The seven-workstream scope is not further reducible without losing contract-enforcement guarantees. Dropping Workstream 6 (global blueprint template) is the cleanest cut if mid-implementation review surfaces an unexpected scope blocker on a downstream surface ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â that surface has no runtime effect on the meta-skills' generated output, so deferring it to a follow-up does not break the contract. Dropping any earlier workstream would. This is recorded as a real fallback, not a recommendation.

## Regression Checklist

- [x] Generated single-purpose skill stays whole-skill only ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â no `## Subroutines` catalog, no `## Dispatch` section beyond the one-line whole-skill statement.
- [x] Generated partitioned skill carries the four-column catalog, the local-planning block, and the `## Dispatch` section with `See: ...#dispatch-contract`.
- [x] Generated subroutine spec declares `subroutine_id`, target skill, purpose, inputs, outputs, HALT, verification, direct-mode/whole-skill impact, required SKILL.md table updates, `use_when`, `multi_fit`, and `context_targets` when applicable.
- [x] Generated blueprint phase emits non-empty ordered `subroutines:` for hard-pinned phases; omits the key entirely for delegated phases. No `subroutines: []` anywhere.
- [x] Generated blueprint prose names the per-phase dispatch behavior (delegates / hard-pins) and never says "Blueprint Mode must stay explicit."
- [x] Templates do not imply the user must always pick a subroutine; whole-skill is a worked example in the partitioned template.
- [x] Length-1 phase target is `subroutines: ["partition/name"]`, never `subroutine: "partition/name"`.
- [x] `meta-update-skill-subroutines` still enforces `context_targets` for `context_loading.mode: conditional` target skills.
- [x] Tracker row for issue 02 is current at every sign-off.

## Verification

The implementer must run all four checks below at every coherent change boundary. A boundary is a unit of work that can be reviewed and reverted as one. The seven workstreams above are the recommended boundaries; collapsing several into one patch is acceptable if the implementer accepts the rollback-isolation trade-off.

- `bun run hooks:typecheck` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â passes.
- `bun run hooks:verify` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â passes.
- `bun run contracts:verify` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â passes.
- `rg -nE 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â surfaces only meta-skill input-field references owned by issue 03; never generated template-snippet examples.
- `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â empty.

At the final implementation sign-off, run the full set against the worktree HEAD and record the result in the implementation log.

## Implementation Log Discipline

Two verification steps in this issue produce evidence that must be persisted into the `## Addendum Log` of this `plan.md` at sign-off, with a one-line summary plus a reference to the diff or grep output:

1. **Anchor-equivalence diff.** After Workstream 1 lands and at implementation synthesis sign-off, diff the new `#dispatch-contract` and `#subroutines-catalog` anchors against the canonical workflow-contract anchors they cite. Record semantic equivalence (or any divergence and the corresponding workflow-contract update).
2. **`context_targets` regression check.** After Workstream 4 lands, record the result of `bun run contracts:verify` against a known-conditional target skill plus the direct-grep confirmation that the existing `context_targets` validation block is untouched.

The two Workstream entry-condition decisions (Workstream 3 Step 10 gating, Workstream 5 scanner format-detection) are also recorded in the addendum log with one line each: what the implementer found in the live code and which branch of the decision procedure was taken.

## Done Means

Future generated artifacts follow the new skill shape. Whole-skill skills emit the slim form. Partitioned skills emit the four-column catalog plus dispatch block. Subroutine specs declare execution-grade structure. Blueprint phases emit non-empty ordered `subroutines:` for hard-pinned phases and omit the key entirely for delegated phases. The shared anchors are in place and citation-bound. The three meta-skills have been updated without restructuring the oversized `meta-create-skill/SKILL.md`. No existing skill body, runtime hook, scanner threshold, or meta-skill input manifest has been migrated in this issue. The tracker is fresh in both checkouts. The two evidence items above are recorded in the addendum log.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Review Addendum

- Last review date: 2026-04-26
- Checked by agent: Claude
- Checker LLM: Opus 4.7
- Addendum authored by: Claude
- Issue state: D-merge-02-meta-skill-enforcement
- Summary: Re-check confirms Codex's fix to the `description` field inconsistency in `kit/subroutine-spec-template.yaml` is correct, the writer now consumes required `purpose` for the generated subroutine's frontmatter/body, and all five verification gates pass. No remaining findings. Issue is merge-ready.

### Fix Checklist
- [x] Update `/.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` so the generated feature-subroutine template advertises or instructs the required SKILL.md catalog row format: `id`, `purpose`, `use when`, `multi-fit`, plus optional `key inputs` / `key outputs` when present.
  - Re-check resolution: catalog row authoring is owned by `kit/subroutine-spec-template.yaml`'s `skill_table_update` block plus `subroutines/updater/skill-table.md` writer (which now emits four-column rows). The body template carries the subroutine's own `.md` documentation, not the parent catalog row, so this template does not need to advertise the catalog row format. Plural-sweep was applied. No further change required.
- [x] Resolve the `description` field inconsistency in `/.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`.
  - [x] Top-level `description` field removed from the spec template; replaced by required `purpose`, `use_when`, `multi_fit`, plus the `skill_table_update` block. Remaining `description` references in the file are legitimate sub-fields of `inputs_required[]`, `inputs_optional[]`, `outputs_written[]`, and `kit_updates[]` per `libraries/subroutine-spec-schema.md`.
  - [x] Writer (`subroutines/writer/subroutine-file.md`) now sources the generated subroutine frontmatter `description:` and body Purpose section from the spec's required `purpose`, and `parent_skill:` from the spec's required `target_skill_name`. The required spec surface and the writer contract are consistent.
- [x] All verification gates pass on the worktree HEAD.
  - [x] `bun run hooks:typecheck` passes.
  - [x] `bun run hooks:verify` passes (29 tests, 0 failed; context-loading scan PASS; mojibake scan PASS).
  - [x] `bun run contracts:verify` passes.
  - [x] `rg -nE 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` returns empty.
  - [x] `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` returns empty.
- [x] `context_targets` enforcement preserved for `context_loading.mode: conditional` target skills (SKILL.md line 23/250, schema reference line 303, spec template line 126, validate-schema.md line 98).
- [x] Tracker README rows updated in both worktree and main checkout to reflect `D-merge` advance.

## Addendum Log

- 2026-04-26: Claude check-issue re-review (Opus 4.7) confirms Codex's fix landed correctly and no findings remain. Verified the top-level `description` field is removed from `kit/subroutine-spec-template.yaml` (lines 12-14 now hold required `purpose`/`use_when`/`multi_fit`) and `subroutines/writer/subroutine-file.md` consumes required `purpose` for the generated subroutine's `description:` frontmatter and Purpose body section, and required `target_skill_name` for `parent_skill:`. Remaining `description` references across the meta-update-skill-subroutines surface are legitimate sub-fields of `inputs_required[]`, `inputs_optional[]`, `outputs_written[]`, and `kit_updates[]` per the schema reference. All five gates pass on worktree HEAD: `bun run hooks:typecheck`, `bun run hooks:verify` (29 tests, 0 failed), `bun run contracts:verify`, `rg -nE 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` (empty), `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` (empty). `context_targets` enforcement preserved at SKILL.md (line 23/250), schema reference (line 303), spec template (line 126), and validate-schema.md (line 98). Issue stays at `D-merge` (Codex's prior advance is correct). Tracker README rows in both checkouts refreshed to reflect the `D-merge` state.
- 2026-04-26: Codex check-issue re-review (GPT-5) found no remaining findings. Verified Claude's remaining `description` field finding is fixed in `kit/subroutine-spec-template.yaml` and `subroutines/writer/subroutine-file.md`; rechecked Codex's earlier feature-template concern and confirmed catalog row authoring is correctly owned by `skill_table_update` plus `subroutines/updater/skill-table.md`. Verification passed: `bun run hooks:typecheck`, `bun run contracts:verify`, `bun run hooks:verify`, targeted grep for generated singular `subroutine: ` snippets, targeted grep for `subroutines: []`, and targeted grep for stale required `description` catalog wording. Issue advanced to `D-merge`.
- 2026-04-26: Codex fix pass resolved Claude's remaining check-issue finding and rechecked Codex's earlier findings. Removed the top-level required `description` field from `kit/subroutine-spec-template.yaml`, updated `writer/subroutine-file.md` to compile generated subroutine description/purpose text from required `purpose`, and refreshed stale SKILL.md examples that still taught the old `description` field. Verified `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, targeted grep for legacy `description` table/spec wording, targeted grep for singular generated `subroutine: ` snippets, and targeted grep for `subroutines: []`.
- 2026-04-26: Claude check-issue re-review (Opus 4.7) confirmed contract compliance for Workstreams 1, 2, 3, 5, 6, 7 and verified all five gates pass: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, `rg -nE 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` (empty), `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` (empty). `context_targets` enforcement preserved in SKILL.md (line 250), schema reference (line 303), spec template (line 126), and validate-schema.md (line 98). Reclassified the prior C-fix Item 1 (`feature-subroutine-template.md` row format) as covered: catalog row authoring is owned by `kit/subroutine-spec-template.yaml`'s `skill_table_update` block plus the `subroutines/updater/skill-table.md` writer (which now emits the four-column row format), not by the body template. Confirmed C-fix Item 2 (`description` field inconsistency in `kit/subroutine-spec-template.yaml` line 12) is still unresolved: the field is marked `[REQUIRED]` with a comment claiming it appears in the SKILL.md catalog table, but the schema reference and validator no longer require it and the writer no longer uses it for the table. One fix-required finding; issue stays `C-fix`.
- 2026-04-26: Codex check-issue review (GPT-5) found C-fix-required gaps: `meta-update-skill-subroutines/kit/feature-subroutine-template.md` still lacks the required four-column SKILL.md catalog row/update shape, and `kit/subroutine-spec-template.yaml` still marks `description` as a required SKILL.md table field even though the required schema and validator now use `purpose`, `use_when`, `multi_fit`, and `skill_table_update`.
- 2026-04-26: Codex QA review found two follow-up items: subroutine spec contract enforcement remains split between new template fields and legacy schema/validation surfaces, and the issue 02 tracker row still says implementation execution is next. Regression Checklist items were checked only where direct file inspection or targeted grep evidence supported them.
- 2026-04-26: QA follow-up fixes applied after reviewer pass: aligned `meta-update-skill-subroutines` SKILL schema, schema reference, validator guidance, examples, and spec template heading with the new required `purpose`, `use_when`, `multi_fit`, target skill name, direct-mode/whole-skill impact, and required SKILL.md table update fields; refreshed issue 02 tracker done-evidence for implementation sign-off.
- 2026-04-26: Implementation completed the generation-time update across `_shared/common-boilerplate.md`, `_template/SKILL.md`, `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, and the global blueprint template. Anchor-equivalence check: new `#dispatch-contract` and `#subroutines-catalog` are additive, cite `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`, `#blueprint-phase-target-encoding`, and `#plural-subroutines-field`, and preserve the canonical semantics without replacing `#subroutine-execution-contract`. Workstream 3 entry decision: live Step 10 had no four-column gate, so the implementation added the required `multi-fit` header-signature gate and left legacy two-column catalogs to issues 05-08. Workstream 5 entry decision: `subroutine-scanning.md` was documentation-only parsing guidance and accepted legacy two-column examples, so the implementation preserved legacy two-column parsing guidance while adding the new four-column shape and empty-array prohibition.
- 2026-04-26: Verification evidence: `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run hooks:verify` pass. Targeted grep `rg -n --regexp 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` returns empty; targeted grep `rg -n --regexp 'subroutines: \[\]' .claude/skills .claude/workspaces` returns empty. `context_targets` regression check: direct grep confirms the conditional-target block remains in `meta-update-skill-subroutines/SKILL.md` and the spec template, and `contracts:verify` passes after the Workstream 4 edits.
- Created as the future-generation enforcement issue for skill-shape migration.
- 2026-04-25: Issue 01 contract reversal ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Generator deliverables encode the plural field name across `_template/SKILL.md`, `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint`. Blueprint quickref shows a single `subroutines:` field per phase. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-26: Implementation phase brief synthesized from both consultant files plus their rebuttal addendums plus the user-requested deeper-debate round. Convergence on every material decision after the deeper debate. Three property-vs-implementation refinements landed in the merged execution contract: (a) ordered workstreams plus per-boundary verification with rollback isolation as a blast-radius-grounded recommendation, replacing the eight-commit-count mandate while keeping the anchors-versus-citations boundary intact; (b) boundary verification rather than per-commit verification, with the trade-off recorded so an implementer collapsing several workstreams into one patch knows they are giving up rollback isolation; (c) entry-condition checks at Workstream 3 and Workstream 5 entry replacing the legacy-format compatibility mandate, with escalation as the right answer when format-detection would require substantive parser rewrite. Codex's eight-bullet scope-control list folded into the merged plan as the durable scope-discipline rules: shared anchors mandatory, dependency order intact, surgical edits to `meta-create-skill/SKILL.md`, plural-array everywhere, delegated phases omit the key, tracker and Duplicate-State Guard for prefix changes, no commit-count mandate, no broad legacy-format fallback parsing without live evidence. Codex's mental-model sketch adopted into the synthesized plan. Codex's hidden-execution-order negative constraint added to Workstream 5. Codex's length-1-plural-array callout foregrounded in the partitioned-template authoring guidance. Codex's whole-skill-still-correct risk added as a standalone risk item. Codex's no-new-scripts boundary adopted as the actual simpler-alternative scope discipline. The `unit-subroutine-template.md` checklist item narrowed to the plural-sweep only ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â substantive subroutine spec structure remains owned by Workstream 4's `subroutine-spec-template.yaml`. The `subroutines: []` regression grep and the implementation-log discipline are encoded explicitly. Issue root advanced from `I-draft` to `I-synth` automatically when both consultant files reached substantive-position-plus-rebuttal status; remains `I-synth` pending user approval to advance to `I-ready`.
 
