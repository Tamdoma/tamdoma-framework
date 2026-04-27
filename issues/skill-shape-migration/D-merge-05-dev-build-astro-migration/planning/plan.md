# 05 Dev Build Astro Migration Planning

## User Intent Snapshot

**Requested change:** Migrate `dev-build-astro` as the first large proof-case skill into the contract-shaped form (slim `SKILL.md` + leaf-static subroutines + advertised catalog + Direct Mode local-planning block).
**Outcome sought:** Prove the new shape on the largest representative skill in the inventory before the smaller migrations in 06/07/08, and validate that contract, generators, runtime validation, and scanner work end-to-end on a real skill body.
**Why this matters now:** Issues 01-04 are at `D-merge` (contract, generator/templates, runtime validation, scanner+exceptions), so the prerequisites for a real proof migration are in place. Picking a smaller skill first would weaken the proof.
**Constraints and exclusions:** Do not migrate unrelated skills in this issue. Preserve Direct Mode behavior. Preserve `parallel_mode: internal` and the 12 default-loaded libraries. No re-architecture - this is reductive relocation, not a redesign.
**Decision trigger:** Approve this synthesized planning brief, advance issue root to `P-synth`, and gate implementation on the plural-frontmatter rewrite plus the inventory-backed orphan-phase split.

## Scope

- Plan the contract-shape migration of `.claude/skills/dev-build-astro/` (currently `SKILL.md` 2136 lines, 20 subroutine files across `phases`, `analytics`, `prep`, `batch`, `finalize`, `targeted`, 12 default-loaded libraries, `parallel_mode: internal`).
- Reconcile every per-phase walkthrough in current `SKILL.md` against the matching on-disk subroutine before any deletion (subroutine becomes the canonical source of truth first).
- Reshape the existing `## Subroutines` table to the contract catalog schema (`id | purpose | use when | multi-fit | key inputs | key outputs`).
- Add the contract's Direct Mode local-planning instruction block plus a concrete log-shape for chosen plan and rationale, including the empty-plan / whole-skill-default case.
- Rewrite frontmatter to use plural `subroutines` for the optional input and for `variants[].when.subroutines`; preserve the rest of the frontmatter as a closed set.
- Apply an inventory-backed decision rule to the ~13 orphan phases that have no current subroutine: split into a new subroutine when (a) another skill or blueprint targets it on its own today, (b) Direct Mode local planning has plausible objectives that select only that phase without the surrounding DAG, or (c) the phase has a clearly defined input-output contract that other surfaces could plausibly target. Otherwise bundle under one `subroutines/phases/whole-skill-default.md` ordered-DAG metadata file.
- Update cross-references across `.claude/skills/`, `.claude/workflow/`, `issues/` so anchors that pointed into deleted SKILL.md sections now point at the new subroutine or library.
- Update `issues/skill-shape-migration/README.md` migration row and subissue row at every real prefix gate.

## Non-Goals

- Do not redesign the Astro pipeline, the phase order, the `parallel_mode: internal` semantics, or the library-loading contract.
- Do not migrate any other skill in this issue.
- Do not invent new advertised target names that the inventory has not justified.
- Do not introduce a new maintained tool (e.g., a catalog generator). The durable requirement is exact catalog surjection against on-disk subroutine ids; the mechanism to write the table is implementation-local.

## Deliverables

- Migrated `dev-build-astro/SKILL.md` carrying only universal rules, startup contract, dispatcher, advertised catalog, Direct Mode local-planning block (with logging schema), final verification reference, and frontmatter.
- Reconciled subroutine bodies: any SKILL.md detail richer than the current subroutine is merged into the subroutine before SKILL.md deletion.
- New subroutine files for any orphan phase the decision rule promotes to a standalone target.
- One `subroutines/phases/whole-skill-default.md` ordered-DAG metadata file documenting the bundled orphan-phase sequence and the canonical whole-skill path (lists target ids, does not dispatch to siblings - leaf-static rule preserved).
- `implementation/notes/skill-md-delta.md` recording the inventory mapping (current SKILL.md section -> destination, reconciliation action, verification evidence) as a durable migration artifact.
- Updated `issues/skill-shape-migration/README.md` rows at every prefix gate.
- Updated cross-references everywhere `dev-build-astro/SKILL.md#<anchor>` was cited.
- Verification evidence: clean `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, plus three spot-check handoffs (Direct Mode no-targets, Direct Mode empty-array, Blueprint Mode non-empty-array).

## Inputs Reviewed

- `issues/skill-shape-migration/README.md` (umbrella tracker, migration status, close criteria).
- `.claude/workflow/skill-shape-contract.md` (frozen anchors `#mode-independent-dispatch`, `#omitted-target-local-planning`, `#explicit-target-execution`, `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#blueprint-phase-target-encoding`, `#direct-mode-preservation`, plus the field-shape table and the plural-handoff field).
- `.claude/hooks/scripts/scan-skill-shape.ts` (hard threshold 500; `oversized` / `in-migration` line-budget exemption; catalog presence + id surjection + plural-field visibility + singular-residue absence + leaf-static checks; **frontmatter is not caught by the YAML/JSON-fence singular-residue regex - frontmatter cleanup is a planning obligation, not a static-enforcement automatic**).
- Live `.claude/skills/dev-build-astro/` tree: `SKILL.md` 2136 lines; 20 subroutine files (`phases/{environment-check, mockup-analysis, content-extraction, media-asset-integration, team-data-integration, component-library-analysis, component-build, page-assembly, build-verify, font-setup, verification-gates}`, `analytics/{gtm, ga4-direct, apply-config}`, `prep/{compute-batch-assignments, compute-content-batch-assignments}`, `batch/{content-extraction-batch, page-assembly-batch}`, `finalize/content-extraction-finalize`, `targeted/apply-change`); 12 default-loaded libraries with `default_load: true`.
- `planning/claude.md` (independent position, rebuttal addendum, user-authorized rebuttal-of-rebuttal).
- `planning/codex.md` (independent position, rebuttal addendum, user-authorized rebuttal-of-rebuttal).

## Findings

- The skill is already partitioned. 11 of 18 numbered phases in the current SKILL.md have a corresponding `subroutines/phases/<name>.md` file. The remaining ~13 phases (Setup, Tailwind Setup, Content Collections, Layouts, Islands, Middleware, SEO, Optimize, Testing, Verify Mockup, Document, Post-Execution Verification, Pre-Page Assembly Checkpoint Gate) live entirely in `SKILL.md`. The migration is therefore reductive relocation plus a small structural decision about orphan phases.
- `SKILL.md` is in places richer than the matching subroutine (e.g., the full Phase 4D media manifest table). Deleting before reconciliation would silently drop binding behavior. The reconciliation step is the implementation gate for safe deletion.
- The current `## Subroutines` table has only two columns (`Subroutine | Description`) and does not satisfy the contract catalog schema. Surjection against on-disk ids will fail the scanner unless the table is rebuilt.
- `SKILL.md` does not currently log local-plan choices. The contract requires logging chosen plan plus rationale (including empty plan when whole-skill default is chosen). The migration must add this behavior.
- The frontmatter contains an optional input `subroutine: <string>` and four `variants[].when.subroutine: "..."` predicates - legacy singular surfaces from before issue 01's plural-handoff reversal. The scanner's singular-residue regex inspects YAML/JSON fenced examples and `handoff.subroutine` text but does **not** inspect `---`-delimited frontmatter. Frontmatter cleanup is a planning obligation, not a scanner-enforced automatic.
- The `## Key Principles` section (lines 220-432) and `## PROHIBITED Operations` section (lines 1845-2009) mix universal contract (component-first, content-separation, mockup fidelity, no inline HTML in pages, no centralized bundles) with execution detail (overflow rendering pseudocode, `set:html` sanitization patterns, `contentAreaClasses` declaration, `grep` validation commands). Universal contract belongs in slimmed `SKILL.md`; execution detail belongs in the subroutine that performs the step or in `libraries/`.
- The 12 default-loaded libraries and the `targeted/apply-change` fast path are behavior-bearing and easy to lose during a frontmatter or catalog rewrite. Both must be promoted to named regression-checklist items.
- `parallel_mode: internal` plus the `parallel_notes` block are orchestration semantics that must remain intact in `SKILL.md` frontmatter.
- The issue-state machine has real gates: `P-draft -> P-synth -> I-draft -> I-synth -> I-ready -> C-ready -> (C-fix?) -> D-merge`. The tracker must update at every gate, not only at terminal merge.
- Issues 01-04 are at `D-merge`, so the prerequisites are in place; this issue can proceed.

## Judge Synthesis

Both consultant files converge on: reductive extraction, inventory before deletion, preserve `parallel_mode: internal`, preserve the 12 default-loaded libraries, preserve `targeted/apply-change`, plural-frontmatter rewrite, contract-exact dispatch semantics, `migrated -` as the acceptance bar with disciplined fallback, local-planning log as a deliverable, tracker synchronization at every prefix gate, and exact catalog surjection without mandating a maintained generator. The remaining real disagreement is narrow: how concrete the orphan-phase posture should be in planning. Claude wanted an explicit hybrid commit; Codex wanted the inventory to drive the call. The merged answer is to commit the **decision rule** in planning (with three concrete bar-criteria) and let implementation apply the rule against the inventory and record the resulting split in `implementation/plan.md`. This honors Codex's "inventory proves it" insistence while preventing the architectural call from migrating into implementation under deadline pressure. On every other point the two positions agree, so there is no fork that needs user escalation.

## Decision

Proceed with `dev-build-astro` as the proof-case migration on the merged path below. Implementation executes Workstreams A through D in order, lands one PR with `SKILL.md` + reconciled subroutines + new orphan-phase subroutines (per the decision rule) + ordered-DAG metadata + updated cross-references + updated tracker, and verifies with the scanner and framework hooks. Acceptance bar is `migrated -` for the `dev-build-astro` row; `intentionally-deferred` or `exempt` is reserved as a recorded fallback only if behavior preservation demonstrably blocks reaching `migrated`, and any such fallback ships with a follow-up issue capturing the residue.

## Dependencies

- Issue 01 `skill-shape-contract` (D-merge): contract anchors and plural-handoff field.
- Issue 02 `meta-skill-enforcement` (D-merge): generators and templates so any new subroutine file scaffolds correctly.
- Issue 03 `runtime-validation` (D-merge): handoff target validation honors plural ordered array.
- Issue 04 `skill-size-scanner` (D-merge): catalog/surjection/singular/plural/leaf checks plus line-budget exemption for the `in-migration` window.

## Detailed Checklist

### Workstream A - Inventory and reconciliation (read-only first, then reconciliation merges)

- [ ] Produce `implementation/notes/skill-md-delta.md` mapping every numbered section of `dev-build-astro/SKILL.md` to one of: `keep-in-skill-md`, `relocate-to-subroutine:<id>`, `relocate-to-library:<path>`, `delete-as-duplicate-of:<path>`. Use the **expected destination matrix** below as the starting set; treat each row as evidence-driven (current section, expected destination, reconciliation action, verification evidence) and update from inventory rather than treating it as an unconditional final map.

  | Current SKILL.md section | Expected destination | Reconciliation action |
  |---|---|---|
  | Phase 1 Environment Check | `subroutines/phases/environment-check.md` | Diff prose; merge any SKILL.md detail subroutine is missing into subroutine first |
  | Phase 3 Mockup Analysis | `subroutines/phases/mockup-analysis.md` | Diff prose; merge missing detail into subroutine |
  | Phase 3B Component Library Analysis | `subroutines/phases/component-library-analysis.md` | Diff prose; merge missing detail |
  | Phase 4 / 4C Content Extraction | `subroutines/phases/content-extraction.md` (+ `batch/content-extraction-batch.md`, `finalize/content-extraction-finalize.md`, `prep/compute-content-batch-assignments.md` for batch fan-out) | Confirm subroutines cover serial + batch flows |
  | Phase 4D Media Asset Integration | `subroutines/phases/media-asset-integration.md` | Merge full media manifest table into subroutine before SKILL.md deletion |
  | Phase 4E Team Data Integration | `subroutines/phases/team-data-integration.md` | Merge missing detail |
  | Phase 7 / 7B Components / Fidelity | `subroutines/phases/component-build.md` | Merge fidelity rules into subroutine |
  | Phase 10 Pages | `subroutines/phases/page-assembly.md` (+ `batch/page-assembly-batch.md`, `prep/compute-batch-assignments.md` for batch fan-out) | Confirm subroutines cover serial + batch flows |
  | Phase 15 Build | candidate orphan: apply decision rule | New `subroutines/phases/build.md` if rule fires; otherwise bundle in `phases/whole-skill-default.md` |
  | Phase 18 Post-Execution Verification | `subroutines/phases/build-verify.md` (existing) **or** new `subroutines/phases/post-verification.md` per inventory | Reconcile against `build-verify`; only split if scope is genuinely distinct |
  | Pre-Page Assembly Checkpoint Gate | `subroutines/phases/verification-gates.md` (existing) | Merge gate detail into existing subroutine |
  | Phase 2 Setup | candidate orphan: apply decision rule | Likely bundled in `phases/whole-skill-default.md`; split only if rule fires |
  | Phase 5 Tailwind Setup | candidate orphan: apply decision rule | Likely bundled; split only if rule fires |
  | Phase 6 Content Collections | candidate orphan: apply decision rule | Likely bundled |
  | Phase 8 Layouts | candidate orphan: apply decision rule | Likely bundled; split only if downstream skill targets it |
  | Phase 9 Islands | candidate orphan: apply decision rule | Likely bundled |
  | Phase 11 Middleware | candidate orphan: apply decision rule | Likely bundled |
  | Phase 12 SEO | candidate orphan: apply decision rule | Likely bundled |
  | Phase 13 Optimize | candidate orphan: apply decision rule | Likely bundled |
  | Phase 14 Testing | candidate orphan: apply decision rule | Likely bundled |
  | Phase 16 Verify Mockup | candidate orphan: apply decision rule | Likely bundled |
  | Phase 17 Document | candidate orphan: apply decision rule | Likely bundled |
  | Analytics phases (gtm, ga4-direct, apply-config) | `subroutines/analytics/*.md` (existing) | Confirm subroutines authoritative |
  | Targeted change | `subroutines/targeted/apply-change.md` (existing - preserve as fast-path) | Confirm advertised; preserve in catalog |
  | Font setup | `subroutines/phases/font-setup.md` (existing) | Confirm authoritative |
  | `## Key Principles` (universal contract) | `keep-in-skill-md` (slim to one-sentence rules + pointers) | Slim, retain pointers |
  | `## Key Principles` (overflow rendering pseudocode lines 316-432) | `relocate-to-library:libraries/content-separation-patterns.md` (or new `libraries/overflow-rendering.md`) and into `subroutines/phases/page-assembly.md` / `subroutines/phases/component-build.md` | Move execution detail |
  | `## Key Principles` (`contentAreaClasses` declarations lines 1162-1300) | `relocate-to-library:libraries/content-separation-patterns.md` | Move declarations |
  | `## PROHIBITED Operations` (universal prohibitions) | `keep-in-skill-md` (named-prohibition table + rationale + script pointer) | Slim |
  | `## PROHIBITED Operations` (`grep` validation commands, pseudocode) | `relocate-to-subroutine:phases/verification-gates` and into `scripts/verify-astro-architecture.js` help text | Move execution detail |

- [ ] For every `relocate-to-subroutine` row, diff SKILL.md prose against subroutine body. Where SKILL.md is richer, merge missing detail into the subroutine first, commit, then proceed to deletion in Workstream C. The subroutine must be at least as authoritative as SKILL.md before any SKILL.md section is removed.
- [ ] For every orphan-phase row, apply the **orphan-phase decision rule**: a phase becomes its own subroutine if (a) any other skill or blueprint targets it on its own today, **or** (b) Direct Mode local planning has plausible objectives that select only that phase without the surrounding DAG, **or** (c) the phase has a clearly defined input-output contract that other surfaces could plausibly target. Otherwise bundle under `subroutines/phases/whole-skill-default.md`. Record the rule outcome (per phase: split vs bundled, plus the rule clause that fired) inside `implementation/plan.md` so the architectural call is auditable.

### Workstream B - SKILL.md catalog + local planning + dispatcher

- [ ] Replace the existing `## Subroutines` table with the contract catalog schema: `id | purpose | use when | multi-fit | key inputs | key outputs`. Every on-disk subroutine has a row; ids are exact `<partition>/<name>` matching disk paths; no id is typed by hand. Catalog surjection is the durable invariant - the mechanism to write the table is implementation-local (no maintained generator tool required).
- [ ] Add the local-planning instruction block per contract `#omitted-target-local-planning`. Specify: when `handoff.subroutines` is omitted or empty, read `handoff.objective` plus resolved `handoff.inputs.*`; choose an advertised subroutine, an ordered set, the whole-skill default path, or HALT with `NEEDS_CLARIFICATION`. **When `handoff.subroutines` is non-empty, the skill executes the listed targets in array order with no substitution, no preference, and no "catalog has a better fit" override** - this is the contract-exact phrasing from `#mode-independent-dispatch`.
- [ ] Include the **local-planning log shape** in the same block. Minimum fields:

  ```yaml
  execution_log_entry:
    chosen_plan: ["<subroutine-id>", ...]   # array, possibly empty
    rationale: "<short string>"
  ```

  Examples to ship in `SKILL.md`:

  ```yaml
  # Case 1 - single advertised subroutine
  chosen_plan: ["targeted/apply-change"]
  rationale: "objective is one-shot CSS class swap; matches targeted fast-path"

  # Case 2 - ordered set
  chosen_plan: ["phases/mockup-analysis", "phases/component-library-analysis", "phases/component-build"]
  rationale: "objective requires fresh component derivation from a new mockup; analysis-then-library-then-build covers it"

  # Case 3 - whole-skill default (empty plan)
  chosen_plan: []
  rationale: "objective is a full Astro build from scratch; whole-skill/default DAG is the right fit"
  ```

- [ ] Tighten the dispatcher block (currently lines 208-218) to cite `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`; remove duplicated wording.
- [ ] Encode the whole-skill/default-path entry: a `subroutines/phases/whole-skill-default.md` metadata file lists the ordered DAG of phase ids that the bundled orphan phases plus their pre-existing peers run through. The DAG file is metadata, not a Blueprint Mode controller - it lists targets, it does not call them, so it does not violate the leaf-static rule.

### Workstream C - Relocate per-phase procedure out of SKILL.md

- [ ] Delete from SKILL.md the detailed walkthroughs for: Phase 1 Environment Check, Phase 3 Mockup Analysis, Phase 3B Component Library Analysis, Phase 4/4C Content Extraction, Phase 4D Media Asset Integration, Phase 4E Team Data Integration, Phase 7/7B Components/Fidelity, Phase 10 Pages, Phase 15 Build, Phase 18 Post-Execution Verification, Pre-Page Assembly Checkpoint Gate. Deletion happens **after** the matching subroutine is reconciled and at least as authoritative.
- [ ] Create new `subroutines/phases/<name>.md` files for any orphan phase the decision rule promotes to a standalone target. Each new file uses the contract frontmatter (`name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`) and runs as a leaf executor (no Task / Agent calls, no sibling dispatch, no own `subroutines:` array).
- [ ] Bundle the remaining orphan phases under `subroutines/phases/whole-skill-default.md` as ordered-DAG metadata. The file documents the phase sequence, lists target ids, and explicitly does not dispatch to siblings.
- [ ] Confirm each subroutine's `## Process` covers what was in SKILL.md verbatim or with documented improvement, and cross-references unchanged or updated.

### Workstream D - Universal-rule consolidation, frontmatter cleanup, cross-reference repair, verification

- [ ] Slim `## Key Principles` to a tight enumeration of universal rules with one-sentence bodies plus a pointer to the subroutine or library that owns the executable detail. Move the overflow rendering code block (lines 316-432) and the `contentAreaClasses` declarations (lines 1162-1300) to `libraries/content-separation-patterns.md` (or a new `libraries/overflow-rendering.md`) and into `subroutines/phases/page-assembly.md` and `subroutines/phases/component-build.md` where they apply.
- [ ] Slim `## PROHIBITED Operations` to a named-prohibition table with rationale plus pointer to `scripts/verify-astro-architecture.js` and the relevant subroutine. Move full `grep` validation commands into `subroutines/phases/verification-gates.md` and the verification scripts' help text.
- [ ] **Frontmatter rewrite (closed-set rule):** replace optional input `subroutine: <string>` with `subroutines: <array>`. Rewrite each `variants[].when.subroutine: "..."` clause as `variants[].when.subroutines: ["..."]` (an `includes` predicate against the plural array). **Preserve every other behavior-bearing field as a closed set:** `parallelizable`, `parallel_mode: internal`, `parallel_notes`, `libraries.required` (with all 12 entries and their `default_load: true` semantics), `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`, plus the input manifest types/required/optional set apart from the singular dispatch surface. The scanner does not inspect `---`-delimited frontmatter for singular residue, so frontmatter cleanup is a planning obligation enforced by this checklist.
- [ ] Preserve `targeted/apply-change` as a continuing first-class advertised target in the new catalog (it is a behavior-bearing fast path and must survive the reshape).
- [ ] Search for cross-skill references to `dev-build-astro/SKILL.md` anchors across `.claude/skills/`, `.claude/workflow/`, `issues/`, and update them to the new subroutine or library locations.
- [ ] **Tracker synchronization at every prefix gate** - update `issues/skill-shape-migration/README.md` in the same change as the prefix change:
  - On `P-synth`: tracker `## Subissue Status` row 05 reads `P-synth`; migration row stays `oversized 2136`.
  - On `I-draft` / `I-synth` / `I-ready`: tracker row 05 advances correspondingly; migration row may move from `oversized 2136` to `in-migration <new-budget>` once implementation begins editing `SKILL.md`.
  - On `C-ready` (and any `C-fix`): tracker row 05 advances; migration row records the working line count.
  - On `D-merge`: tracker row 05 reads `D-merge`; migration row reads `migrated -`.
- [ ] Run verification:
  - `bun run skills:scan --json` - no `violations` for `dev-build-astro`; `shape_checks` all `ok`; row in tracker resolves correctly.
  - `bun run hooks:typecheck` - clean.
  - `bun run framework:verify` - exit 0.
- [ ] Spot-check three handoffs:
  - Direct Mode no-targets (orchestrator handoff with `subroutines` omitted, real `objective`) reaches the expected local plan and writes a log entry shaped like the schema above.
  - Direct Mode empty-array (`subroutines: []`, real `objective`) reaches the expected local plan and writes the same log shape.
  - Blueprint Mode non-empty (`subroutines: ["phases/mockup-analysis"]`) dispatches to exactly that subroutine in array order with no substitution.

## Acceptance Criteria

- `dev-build-astro/SKILL.md` is contract-shaped: universal rules, startup, dispatcher, advertised catalog, Direct Mode local-planning block (with logging schema), final verification reference, frontmatter. The hard requirement is contract conformance plus zero behavior loss; line count drops out as a side effect.
- The `## Subroutines` catalog matches the contract schema (`id | purpose | use when | multi-fit | key inputs | key outputs`); every advertised id resolves to an on-disk file; every on-disk catalogued subroutine appears in the catalog; surjection is exact.
- Direct Mode handoffs without `subroutines` continue to produce correct artifacts; the chosen plan plus rationale appears in the execution log per the documented schema (including the empty-plan case).
- Blueprint Mode handoffs with non-empty `subroutines` dispatch to exactly the listed targets in array order with no substitution, no preference, and no override.
- Per-phase procedure formerly in SKILL.md now lives in the subroutine that owns the phase, with no behavioral drift; reconciliation evidence is captured in `implementation/notes/skill-md-delta.md`.
- Universal Key Principles and Prohibitions remain in SKILL.md as short rules plus pointers; full executable detail lives in `libraries/` or the relevant subroutine.
- Frontmatter `subroutine: string` legacy input is replaced by plural `subroutines: array`; variant predicates use the plural form. Every other behavior-bearing frontmatter field is preserved as a closed set including `parallelizable`, `parallel_mode: internal`, `parallel_notes`, the 12 `libraries.required` entries with `default_load: true`, `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`.
- `targeted/apply-change` survives as a first-class advertised target with no behavior change.
- Cross-references to `dev-build-astro/SKILL.md` anchors are updated everywhere (`.claude/skills/`, `.claude/workflow/`, `issues/`).
- `bun run skills:scan` clean (no `violations`, no `regressions`, no `tracker_orphans`); `bun run hooks:typecheck` clean; `bun run framework:verify` exit 0.
- Tracker `## Subissue Status` and `## Migration Status` rows updated in the same change as every prefix gate. **The dev-build-astro migration-status row reaches `migrated -` at terminal `D-merge`.** `intentionally-deferred` or `exempt` is reserved as a recorded fallback only if behavior preservation demonstrably blocks reaching `migrated`, and any such fallback ships with a follow-up issue capturing the residue.

## Done Means

Implementation can pick up this brief and execute Workstreams A through D in order, producing one PR that lands a contract-shaped `SKILL.md`, reconciled subroutines, new orphan-phase subroutines (per the decision rule), one ordered-DAG `phases/whole-skill-default.md` metadata file, updated libraries, updated cross-references, and a tracker that has been synchronized at every prefix gate, all verified by the scanner and the framework hooks, with `dev-build-astro` ending at `migrated -`.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. `dev-build-astro` migration must keep a `SKILL.md` advertised subroutine catalog and encourage best-fit Direct Mode local planning across one or multiple dev subroutines.
- 2026-04-25: Issue 01 contract reversal - `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Migrated SKILL.md local-planning instructions reference the plural field name. Any blueprints that target this skill use `subroutines:` (plural ordered array). See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-27: Planning synthesis pass. Both consultant files contained substantive independent positions plus substantive rebuttal addendums plus a user-authorized rebuttal-of-rebuttal round; synthesis merged the two paths. The merged decisions are: A-D workstream structure (both agreed); reconciliation-before-deletion as the implementation gate (both agreed); explicit expected-destination matrix for the 11 phases that already have subroutines (Claude's commit, accepted); orphan-phase decision rule with three concrete bar-criteria, applied during inventory and recorded in `implementation/plan.md` (compromise - Claude wanted hybrid pre-commit, Codex wanted inventory-only, merged on rule); plural-frontmatter rewrite with explicit closed-set preservation list (both agreed); contract-exact dispatch phrasing from `#mode-independent-dispatch` with no "prefer" softening (Claude's re-press, accepted); concrete local-planning log schema with three case examples shipped inside SKILL.md (Claude's re-press, accepted); `migrated -` as the acceptance bar with disciplined fallback discipline (Claude's re-press, accepted); 12 default-loaded libraries and `targeted/apply-change` fast-path promoted to named regression-checklist items (both agreed); tracker synchronization required at every prefix gate, not only at terminal merge (Codex's correction, accepted); catalog surjection as the durable invariant without mandating a maintained generator tool (Codex's narrowing, accepted); cross-reference repair across `.claude/skills/`, `.claude/workflow/`, `issues/` (both agreed). Issue root advances `P-draft -> P-synth` in both the main checkout and the active worktree; tracker row 05 advances `P-draft -> P-synth` in the same change.
