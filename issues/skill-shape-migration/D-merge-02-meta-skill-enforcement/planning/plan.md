# 02 Meta Skill Enforcement Planning

## User Intent Snapshot

**Requested change:** Update meta-skills and templates so future generated artifacts already match the issue 01 skill-shape contract.
**Outcome sought:** New skills, subroutine additions, and blueprints stop recreating oversized `SKILL.md` bodies and the legacy singular-`subroutine` framing; partitioned `SKILL.md` files actively support Direct Mode best-fit subroutine planning from an advertised catalog.
**Why this matters now:** Issue 01 froze the contract. Without generation-time enforcement, every new artifact created after issue 01 lands silently re-introduces the problem the migration is designed to remove, and migration issues 05-08 will pay the cost.
**Constraints and exclusions:** Do not migrate any existing skill, do not change runtime hooks or schema validation (issue 03), do not change line-count scanner thresholds (issue 04), do not rename the meta-skills' own optional `subroutine` input fields (issue 03 owns the input-manifest migration), do not slim templates for size (issues 04 / 05-08).
**Decision trigger:** Approve generation-time enforcement now that issue 01 has merged and the contract is stable.

## Scope

This issue is purely generation-time enforcement against the issue 01 contract. It updates the three meta-skills, the canonical skill template, the meta-create-skill kit templates, the meta-update-skill-subroutines spec template and writer, the meta-create-blueprint detection subroutine and frontmatter contract, and the global blueprint template. It optionally introduces two shared anchors in `_shared/common-boilerplate.md` so the dispatch contract and catalog format have one canonical citation-bound restatement that templates reference instead of duplicating.

## Non-Goals

- No edits to existing skills' bodies, including oversized ones (`meta-create-skill`, `dev-build-astro`, etc. — owned by issues 05-08).
- No runtime hook, schema, or resolver changes — owned by issue 03.
- No line-count scanner threshold changes — owned by issue 04.
- No renaming of the meta-skills' own optional `subroutine` input fields — owned by issue 03's resolver migration.
- No template slimming for size; only removal of scaffolding made redundant by the new dispatch contract or by the new shared anchors is in scope.
- No runtime context registration changes for spawned skills — the shared-anchor strategy below is chosen specifically so no runtime context change is needed.

## Deliverables

1. Two new shared anchors in `/.claude/skills/_shared/common-boilerplate.md`:
   - `#dispatch-contract` — generator-friendly procedural restatement of the three-branch mode-independent dispatch rule, citing `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` as canonical.
   - `#subroutines-catalog` — required column format (`id`, `purpose`, `use when`, `multi-fit`) plus optional columns (`key inputs`, `key outputs`) and lexicographic ordering rule, citing the workflow contract anchors as canonical.
2. Rewritten `/.claude/skills/_template/SKILL.md` whose body has a single `## Subroutines` section (catalog table when partitioned, single-sentence whole-skill statement otherwise) and a single `## Dispatch` section that defers to `#dispatch-contract`. Legacy `BLOCKING PREREQUISITE` / `Subroutine Dispatcher` snippets are removed where their content is now carried by the shared anchors or by the new sections.
3. Rewritten `meta-create-skill` kit templates:
   - `kit/skill-template.md` — single-deliverable shape, no subroutines block at all.
   - `kit/partitioned-skill-template.md` — full catalog plus `## Dispatch` section.
   - `kit/quickref-template.md` and `kit/contracts-template.md` — one-bullet pointers to `#dispatch-contract` and `#subroutines-catalog` so authors do not duplicate the contract.
4. Updated `/.claude/skills/meta-create-skill/SKILL.md`:
   - Two-question decision tree at the top of the process: "Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?". Whole-skill remains a first-class branch.
   - Step 6.5 populates the `## Subroutines` catalog from spec metadata when the partitioned branch is taken.
   - Step 6.6 inserts the canonical Direct Mode local-planning block plus the `See: ...#dispatch-contract` reference.
   - Step 10 placeholder check fails when `## Subroutines` is present but lacks any required column.
   - The `Skill is 80-150 lines` validation item is softened to a non-blocking guideline that names issue 04 as the threshold owner.
   - Every generated *template-snippet* example that referenced singular `subroutine: [partition]/[name]` is replaced with plural `subroutines: ["[partition]/[name]"]`. The meta-skill's own optional input field is left unchanged in this issue.
5. Updated `meta-update-skill-subroutines`:
   - `kit/feature-subroutine-template.md` row format matches the new four-column catalog.
   - `subroutines/updater/skill-table.md` enforces required columns, lexicographic ordering by `id`, and rejects specs missing `use_when` or `multi_fit`.
   - `kit/subroutine-spec-template.yaml` requires `use_when` and `multi_fit` up front, plus the broader spec fields Codex's position calls out: `subroutine_id`, target skill, purpose, required inputs, outputs written, HALT conditions, verification, whether Direct Mode or whole-skill behavior changes, required SKILL.md table updates, multi-subroutine suitability, and `context_targets` binding when the target skill has `context_loading.mode: conditional`.
   - The new four-column-catalog enforcement does not regress existing `context_targets` validation.
6. Updated `meta-create-blueprint`:
   - Frontmatter Phase Contract states explicitly: a phase that pre-pins targets MUST emit a non-empty ordered `subroutines:` array; a phase that delegates MUST omit the `subroutines:` key entirely (preferred over `subroutines: []`, which the contract treats as identical but is less clear).
   - `subroutines/detection/subroutine-scanning.md` parses the new catalog format, surfaces multi-fit, and refuses to emit empty arrays.
   - New Step 4.5 emits per-phase prose stating "this phase delegates" or "this phase hard-pins", so blueprint readers see the contract behavior the orchestrator will honor.
7. Rewritten `/.claude/workspaces/global/blueprints/_template.md` to show two phases — one delegated (no `subroutines:`) and one pre-selected (non-empty ordered `subroutines:`) — each annotated with the dispatch behavior.
8. Updated tracker `issues/skill-shape-migration/README.md` row for issue 02 reflecting durable-state advances at every workflow pass.

## Inputs Reviewed

- `/.claude/workflow/skill-shape-contract.md` — canonical contract from issue 01, especially `#mode-independent-dispatch`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#plural-subroutines-field`.
- `issues/skill-shape-migration/README.md` — dependency graph and migration status.
- `/.claude/skills/_template/SKILL.md` — current template (376 lines, includes legacy `BLOCKING PREREQUISITE` and `Subroutine Dispatcher` snippets).
- `/.claude/skills/_shared/common-boilerplate.md` — current anchor pattern (`#input-validation`, `#log-requirements`, `#size-check`, `#subroutine-execution-contract`).
- `/.claude/skills/meta-create-skill/SKILL.md` (612 lines, oversized — owned by issue 07) and its `kit/*` templates.
- `/.claude/skills/meta-update-skill-subroutines/SKILL.md` (382 lines, has `context_loading.mode: conditional` with `context_targets` enforcement) and its `kit/*` templates plus `subroutines/updater/skill-table.md`.
- `/.claude/skills/meta-create-blueprint/SKILL.md` (385 lines) and `subroutines/detection/subroutine-scanning.md`.
- `/.claude/workspaces/global/blueprints/_template.md`.
- Both consultant files in this folder.

## Inherited Agreements (from issue 01)

- The dispatch surface field name is plural `subroutines` on every surface — Blueprint phase frontmatter, handoff JSON, Direct Mode handoff, SKILL.md catalog, generator examples.
- A length-1 selected target is `subroutines: ["partition/name"]`, never `subroutine: "partition/name"`.
- `subroutines:` on a Blueprint phase is selected-and-mandatory targets, never an "available targets list". The advertised catalog of available targets lives in `SKILL.md ## Subroutines`.
- Mode-independent dispatch: a Blueprint first-spawn handoff with `subroutines:` omitted or empty is treated identically to a Direct Mode handoff with `subroutines:` omitted. Both delegate to the spawned skill's local planning. There is no Blueprint-Mode-only "delegation forbidden" branch, and the generator must not encode one.
- `handoff.mode` does not gate dispatch; it governs workspace, log path, deliverable path, and checkpoint policy.

## Findings

Both consultant positions converged after one rebuttal round on every material decision. The synthesizer dedupes overlap and resolves the small residual nuance below.

- Convergent: scope, four file surfaces, four-column catalog (`id`, `purpose`, `use when`, `multi-fit`, plus optional `key inputs` / `key outputs`), `meta-update-skill-subroutines` execution-grade specifics, runtime/scanner/migration boundary, mechanical testability requirement, tracker row freshness as verification, plural-array contract on every dispatch surface, Blueprint-phase-may-delegate.
- Adopted from Codex: two-question decision tree as the canonical entry point of `meta-create-skill`'s process; anti-pattern list as the partitioned-template authoring guidance ("no long reference manuals, no every-target-specific step, no duplicated template prose, no branch-specific instructions in the body"); broader spec field list for `meta-update-skill-subroutines` including `context_targets` binding; tracker row freshness as explicit acceptance item; "remove only obsolete scaffold made redundant by the new contract" template-trimming language.
- Adopted from Claude: concrete file surface list including `kit/quickref-template.md`, `kit/contracts-template.md`, `subroutines/detection/subroutine-scanning.md`, and the global blueprint template; the new shared anchors `#dispatch-contract` and `#subroutines-catalog` in `_shared/common-boilerplate.md`; the three-branch dispatch behavior (mandatory ordered execution / delegated local planning / HALT NEEDS_CLARIFICATION); Step 6.5 / 6.6 numbering for catalog population and local-planning block insertion in `meta-create-skill`; lexicographic ordering rule for catalog rows; `subroutines: []` is contract-equivalent to omission but generators must emit omission for clarity.

## Judge Synthesis

One residual nuance was left after the rebuttal round, on the shared-anchor strategy.

Claude's position: prefer shared anchors `#dispatch-contract` and `#subroutines-catalog` in `_shared/common-boilerplate.md`, with citation-only authority pinned to the workflow contract; if anchors are deferred, the partitioned template must carry the three-branch dispatch text verbatim with citation, because spawned skills' runtime context loads the skill folder, the `context_loading` libraries, and `_shared/common-boilerplate.md` includes the skill body references — but does not load `/.claude/workflow/skill-shape-contract.md`. A pure reference fallback that points the runtime worker at `/.claude/workflow/...` therefore points at a file that may not be in the worker's runtime context.

Codex's position: prefer shared anchors with citation-only authority, OR short direct references from templates and meta-skill checklists to the canonical workflow contract anchors plus only the minimal local examples needed to make generated artifacts usable. Verbatim duplicate contracts are themselves a drift risk and should be avoided.

Resolution: shared anchors in `_shared/common-boilerplate.md` are the authoritative implementation strategy for this issue, not the preferred-among-alternatives strategy. They close the runtime-context question (the shared file is already in the spawned skill's runtime context via the existing include pattern) and they close the drift question (one citation-bound restatement, not three). The implementation may not defer the anchors and fall back to a verbatim restatement across multiple templates; the anchors are part of the deliverables. If implementation review surfaces a concrete reason the anchors cannot land — the only realistic case is a structural conflict inside `_shared/common-boilerplate.md` itself — the issue blocks and is escalated rather than silently accepting a free-standing duplicate contract.

This resolves Claude's runtime-context concern (anchors are in runtime context) and Codex's drift concern (one canonical citation-bound block, no inline duplication across templates). It is the strongest position both rebuttal addendums are compatible with.

One framing cleanup is also recorded here. Codex's independent Position contained the line "Blueprint generation must not rely on Direct Mode local planning. Blueprint Mode should stay explicit." Codex's rebuttal-of-rebuttal accepted Claude's correction that Blueprint phases may delegate and treated the original framing as superseded. The merged plan retracts that framing explicitly: Blueprint Mode and Direct Mode use the same dispatch rule. A Blueprint phase MAY pre-pin a non-empty ordered `subroutines:` array, OR it MAY omit `subroutines:` to delegate; both are contract-blessed. The blueprint generator's job is to make the choice unambiguous, not to disallow delegation.

## Decision

Proceed with generation-time enforcement against the issue 01 contract, scoped to the eight deliverables above.

1. Add `#dispatch-contract` and `#subroutines-catalog` to `_shared/common-boilerplate.md` with citation-only authority pinned to the workflow contract anchors.
2. Rewrite `_template/SKILL.md`, the `meta-create-skill` kit templates, and the global blueprint template around those shared anchors.
3. Update the three meta-skills' generation steps and validation checklists so the new shape is emitted, the four-column catalog is populated, the local-planning block is inserted, the omit-vs-non-empty blueprint behavior is enforced, and `context_targets` validation is preserved.
4. Defer existing-skill migration, runtime hooks, scanner thresholds, meta-skill input renames, and broad template slimming to their owning issues.

## Dependencies

- Hard prerequisite: issue 01 (skill-shape contract) must be merged. It is.
- Soft prerequisite: this issue should land before issues 05-08 begin so existing-skill migrations can use the new generator behavior to validate their migrated shape against generated reference outputs.
- Downstream consumer: issue 03 (runtime hooks) consumes the mechanically-inspectable shape this issue produces. Issue 04 (line-count scanner) consumes the shape and the threshold deferral.

## Detailed Checklist

### Workstream 1 — Shared anchors

- [ ] Add `#dispatch-contract` to `/.claude/skills/_shared/common-boilerplate.md`. The block must:
  - open with `Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`.
  - state the three branches in deterministic generator-friendly language: (a) `handoff.subroutines` is a non-empty array → read each `subroutines/<partition>/<name>.md` in array order and execute inline; do not substitute, reorder, skip, or fall back; record the executed plan in the log; (b) `handoff.subroutines` is omitted or empty → read `handoff.objective` plus resolved `handoff.inputs.*`, plan one subroutine or an ordered set from the advertised `## Subroutines` catalog, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION` when no safe plan exists; record the chosen plan and rationale in the execution log, including an empty plan when whole-skill is chosen; (c) `handoff.mode` does not gate dispatch — it governs workspace, log path, deliverable path, checkpoint policy.
  - state that `subroutines: []` is treated identically to omission per the contract, but generators must emit omission for clarity.
- [ ] Add `#subroutines-catalog` to `/.claude/skills/_shared/common-boilerplate.md`. The block must:
  - open with `Canonical: /.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding` and `#plural-subroutines-field`.
  - require columns `id` (exact `<partition>/<name>`), `purpose` (one line), `use when` (concrete trigger), `multi-fit` (yes / no / ordered-only).
  - allow optional columns `key inputs` and `key outputs`, included whenever a non-trivial routing decision needs them.
  - require lexicographic ordering by `id`.
  - state explicitly that whole-skill skills (no `subroutines/` folder) MUST NOT carry this catalog.
- [ ] Verify the two anchors are semantically equivalent to their canonical workflow anchors at synthesis sign-off and at implementation review. A diff that changes anchor language without a corresponding workflow change is a contract violation.

### Workstream 2 — `_template/SKILL.md` and meta-create-skill kit templates

- [ ] Rewrite `/.claude/skills/_template/SKILL.md`:
  - Replace the legacy `Subroutine Dispatcher` snippet with a `## Dispatch` section whose body is a single `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract` line plus a one-paragraph summary that names the three branches without restating their procedure.
  - Replace the legacy `## Subroutines` section with a partitioned-shape block that uses the catalog format and is followed by a one-paragraph local-planning instruction block plus a `See: ...#dispatch-contract` reference. For the whole-skill shape, the section is replaced with the single sentence `This skill has no subroutines; it always executes the whole-skill path documented below.`
  - Remove the `BLOCKING PREREQUISITE` snippet whose content is now carried by `## Dispatch`.
  - Remove only the legacy comment scaffolds whose content moved to `_shared` or to the new sections. Made redundant by the new dispatch contract or by the new shared anchors; no other slimming is in scope.
- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/skill-template.md` (single-deliverable shape) to drop the partitioned subroutines block entirely and reference the new `## Dispatch` section structure.
- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` to use the new four-column catalog format plus the `## Dispatch` section that references `#dispatch-contract`. Include a worked example showing whole-skill is a legitimate choice for a partitioned skill in Direct Mode (so the local-planning block does not imply "must always pick a subroutine").
- [ ] Update `/.claude/skills/meta-create-skill/kit/quickref-template.md` and `kit/contracts-template.md` with one bullet each pointing to `#dispatch-contract` and `#subroutines-catalog`.
- [ ] Replace every generated *template-snippet* example referencing singular `subroutine: [partition]/[name]` with plural `subroutines: ["[partition]/[name]"]`. Leave the meta-skill's own optional input field unchanged in this issue.

### Workstream 3 — `meta-create-skill/SKILL.md` generation steps

- [ ] Add a two-question decision tree at the top of `meta-create-skill`'s process (before today's Step 1 or as Step 0): "Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?". The tree explicitly preserves whole-skill generation as a first-class branch.
- [ ] Add Step 6.5 (partitioned branch only): populate the `## Subroutines` catalog from input metadata — `id`, `purpose`, `use-when`, `multi-fit`, plus optional `key inputs` / `key outputs` when the spec provides them.
- [ ] Add Step 6.6 (partitioned branch only): insert the canonical Direct Mode local-planning instruction block (a one-paragraph block that names the three branches: pick best-fit advertised subroutine, run an ordered set, run whole-skill, HALT with NEEDS_CLARIFICATION) plus the `See: ...#dispatch-contract` reference. Skip on the whole-skill branch and assert the catalog/dispatch sections were stripped by the template.
- [ ] Extend Step 10 placeholder check: when `## Subroutines` is present, fail when any of the four required columns is missing.
- [ ] Soften the `Skill is 80-150 lines` validation item to `Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here).`
- [ ] Add the partitioned anti-pattern list to the partitioned-template authoring guidance: no long reference manuals; no every-target-specific step; no duplicated template prose; no branch-specific instructions in the body.

### Workstream 4 — `meta-update-skill-subroutines`

- [ ] Rewrite `/.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` row format to match the four-column catalog.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` to enforce the four required columns, lexicographic ordering by `id`, and rejection of specs missing `use_when` or `multi_fit`. Verify by inspection that the existing `context_targets` validation for `context_loading.mode: conditional` target skills is not regressed by the new column enforcement.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` to require: `subroutine_id`, target skill path/name, purpose, required inputs, outputs written, HALT conditions, verification, whether Direct Mode or whole-skill behavior changes, required SKILL.md table updates, `use_when`, `multi_fit`, and `context_targets` binding when applicable.

### Workstream 5 — `meta-create-blueprint`

- [ ] Tighten `/.claude/skills/meta-create-blueprint/SKILL.md` Frontmatter Phase Contract: a phase that pre-pins targets MUST emit a non-empty ordered `subroutines:` array; a phase that delegates MUST omit the `subroutines:` key entirely. Document that `subroutines: []` is contract-identical to omission but generators emit omission for clarity.
- [ ] Update `/.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md` to parse the new catalog format, surface multi-fit when known, and refuse to emit empty arrays (return omission instead).
- [ ] Add Step 4.5 to `/.claude/skills/meta-create-blueprint/SKILL.md` that emits per-phase prose stating "this phase delegates" (no `subroutines:`) or "this phase hard-pins" (non-empty `subroutines:`) so blueprint readers see the contract behavior the orchestrator will honor.
- [ ] Explicitly retract any residual "Blueprint Mode must stay explicit / must not rely on Direct Mode local planning" framing from generator prose. Generated blueprint prose must say: Blueprint Mode and Direct Mode use the same dispatch rule.

### Workstream 6 — Global blueprint template

- [ ] Rewrite `/.claude/workspaces/global/blueprints/_template.md` to show two phases — one delegated (no `subroutines:`) and one pre-selected (non-empty ordered `subroutines:`) — each annotated with the dispatch behavior the orchestrator will honor.

### Workstream 7 — Tracker freshness and durable-state advance

- [ ] Update `issues/skill-shape-migration/README.md` for issue 02's row at planning sign-off, implementation sign-off, and check: folder link, `state-prefix`, dependencies, blocks, done evidence. Stale row = contract failure.
- [ ] Advance issue 02 root prefix `P-synth → I-draft` after planning synthesis is approved by the user. Apply the rename in both the main checkout and this active worktree before any further phase transition. Reconcile any same-slug duplicate roots first.
- [ ] Confirm by inspection that no migration of an existing skill, hook, or scanner happens inside this issue.

## Acceptance Criteria

1. Future generated artifacts use plural `subroutines` on every dispatch surface — generated SKILL.md, generated blueprint phase frontmatter, generated dispatcher/handoff examples.
2. `meta-create-skill` preserves whole-skill generation for simple skills via the two-question decision tree; partitioned skills get the four-column catalog plus the local-planning block.
3. Partitioned generated `SKILL.md` files make Direct Mode local planning discoverable without requiring users to know subroutine IDs — the catalog carries `purpose` / `use when` / `multi-fit` and the local-planning block names the three branches.
4. `meta-update-skill-subroutines` rejects specs missing `use_when` or `multi_fit`, preserves lexicographic ordering, and does not regress `context_targets` validation for conditional target skills.
5. `meta-create-blueprint` emits delegated phases with `subroutines:` omitted (not `subroutines: []`), emits pre-selected phases with non-empty ordered `subroutines:`, and prints per-phase dispatch behavior in generated prose.
6. The global blueprint template shows both phase shapes with dispatch annotations.
7. The two new shared anchors in `_shared/common-boilerplate.md` carry only citation-bound restatements of the workflow contract anchors. A side-by-side check at synthesis sign-off and implementation review confirms semantic equivalence.
8. Generated artifacts are mechanically inspectable: `## Subroutines` is a stable markdown table with the required column header signature; `## Dispatch` ends with the canonical `See: ...#dispatch-contract` reference; a delegated blueprint phase has no `subroutines:` key in its frontmatter rather than an empty list. Issue 03 and issue 04 consume this shape; this issue does not over-specify the markdown serialization beyond what those downstream issues need.
9. Tracker row freshness for issue 02 in `issues/skill-shape-migration/README.md` is verified at planning sign-off, implementation sign-off, and check.
10. No existing skill migration, runtime hook change, scanner threshold change, meta-skill input rename, or broad template slimming is included in the diff.

## Done Means

Planning is complete when implementation can update the three meta-skills, the canonical template, the meta-create-skill kit templates, the meta-update-skill-subroutines spec/writer, the meta-create-blueprint detection and frontmatter contract, the global blueprint template, and `_shared/common-boilerplate.md` — without touching any existing skill body, runtime hook, or scanner threshold — and produce the eight deliverables above.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Generated `SKILL.md` files must include an advertised subroutine catalog with purpose/use-when detail and guidance that encourages best-fit local subroutine planning when Direct Mode handoffs omit `subroutine`.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Non-empty = mandatory exact ordered execution; omitted/empty = delegated to SKILL.md (which may pick one or more advertised subroutines). Generator deliverables must encode the plural field name in `_template/SKILL.md`, `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint`. Blueprint generation should emit `subroutines:` (plural ordered array) per phase, not singular. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-26: Planning synthesis written from both consultant files plus their rebuttal addendums and the user-requested deeper-debate round. Convergence on every material decision; one residual nuance on the shared-anchor fallback resolved in favor of "anchors are part of the deliverables" rather than "anchors are preferred with verbatim-inline fallback". Synthesis explicitly retracted Codex's residual "Blueprint Mode must stay explicit" framing. Issue root advanced from `P-draft` to `P-synth` when both consultant files reached substantive-position-plus-rebuttal during the rebuttal pass; remains `P-synth` pending user approval to advance to `I-draft`.
