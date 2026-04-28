# 08 Remaining Skill Cleanup Planning

## User Intent Snapshot

**Requested change:** Finish remaining skill-shape cleanup after major migrations.
**Outcome sought:** No unreviewed oversized `SKILL.md` files or stale old-shape guidance remain. The umbrella `skill-shape-migration` can close.
**Why this matters now:** The migration needs an explicit closure pass. Issues 01–07 have landed the contract, generators, runtime validation, scanner, and the named individual migrations. Without a closure pass, partitioned skills with non-blocking INFO findings stay live as "stale old-shape guidance" and contradict the umbrella's claim.
**Constraints and exclusions:** Do not chase aesthetic symmetry. Do not migrate already-compliant skills. Do not delete obligations to reduce line count.
**Decision trigger:** Approve final cleanup after scanner and named migrations are complete (already true: issues 05/06/07 are at `D-merge`).

## Scope

Issue 08 is the umbrella's closure pass. The plan must drive every partitioned framework skill to one of two terminal states:

- COMPLIANT in `bun run skills:scan` (no `INFO`, `FAIL`, or `REGR` markers), or
- an explicit `intentionally-deferred` / `exempt` row in `issues/skill-shape-migration/README.md` `## Migration Status` with a recorded reason and follow-up handle.

In addition the plan must:

- migrate the one remaining oversized skill (`arch-design-landing-wireframe`, 533 lines)
- repair both leaf-executor contract violations the scanner now surfaces
- purge residual singular `handoff.subroutine` references left by the issue 01 contract reversal
- amend `## Umbrella Close Criteria` to require terminal status for *shape* findings, not only *size*
- verify Direct Mode local-planning preservation across already-migrated and newly-cleaned skills
- run the static scanner, runtime target validation, typecheck, and `framework:verify` before close

## Non-Goals

- Refactoring already-compliant skills for symmetry.
- Restructuring procedures inside subroutine files beyond what the contract forces.
- Touching libraries (`*.md` under `libraries/`) of any skill not migrated by this issue.
- Changing runtime behavior unless required by a broken cross-skill reference.
- Spawning new umbrella issues; remaining work, if any, lands as scoped follow-up issues, not a parallel cleanup umbrella.

## Deliverables

- `arch-design-landing-wireframe` migrated to the partitioned shape (catalog with `id` column, plural `handoff.subroutines` Direct Mode local-planning block, content relocated into the four existing partition folders, libraries preserved as `default_load: true`).
- 13 partitioned skills with INFO catalog/plural/surjection findings driven to COMPLIANT — or, if any individual finding proves too large for issue 08, recorded as a `Migration Status` deferral row with reason and handle.
- Two leaf-executor contract violations resolved: `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` and `write-content/subroutines/batch/batch-writer.md`.
- Singular-residue purge across all framework markdown.
- `## Umbrella Close Criteria` amendment in `issues/skill-shape-migration/README.md` covering shape findings.
- Direct Mode local-planning verification across migrated skills.
- Stale-doc sweep across `/.claude/workflow/`, `/.claude/skills/_principles/`, `/.claude/skills/_shared/`, `/.claude/skills/_template/`.
- Broken-reference pass for cross-skill anchors and partition-relative paths affected by issues 05/06/07.
- Closure verification: `skills:scan` exit 0 with `failures=0 shape_findings=0 regressions=0 orphans=0`, `hooks:typecheck` exit 0, runtime target validation pass on every touched skill, `framework:verify` exit 0, tracker rows reconciled.

## Inputs Reviewed

- `issues/skill-shape-migration/P-synth-08-remaining-skill-cleanup/planning/plan.md` (this file, pre-synthesis seed).
- `issues/skill-shape-migration/P-synth-08-remaining-skill-cleanup/planning/claude.md` (Claude's independent position + first-round rebuttal + second-round rebuttal-of-rebuttal).
- `issues/skill-shape-migration/P-synth-08-remaining-skill-cleanup/planning/codex.md` (Codex's independent position + rebuttal).
- `issues/skill-shape-migration/README.md` (umbrella tracker).
- `.claude/workflow/skill-shape-contract.md` (durable contract, anchors `#omitted-target-local-planning`, `#subroutine-as-execution-procedure`, `#blueprint-phase-target-encoding`, `#plural-subroutines-field`).
- `.claude/hooks/scripts/scan-skill-shape.ts` (static scanner, finding kinds, exit codes, exempt format).
- Live `bun run skills:scan` output: `compliant=14 exempt=0 failures=0 shape_findings=146 regressions=0 orphans=0`.

## Inherited Agreements

- Direct Mode preservation: `SKILL.md` must include a local-planning instruction block (`skill-shape-contract.md#omitted-target-local-planning`) that uses `handoff.objective` plus resolved inputs to plan when `handoff.subroutines` is omitted or empty.
- Plural-field contract: every surface uses `handoff.subroutines` (plural ordered array, 0..N). The singular `handoff.subroutine` field has been deprecated since issue 01's contract reversal.
- Leaf-executor rule: subroutines must not contain `Task(`/`Agent(` calls and must not declare their own `subroutines:` arrays (`skill-shape-contract.md#subroutine-as-execution-procedure`).
- Obligations relocate, never delete: shape pressure (line count) does not justify removing behavior; behavior moves to the right file.
- Scanner exempt format is fixed: `Migration Status: <status> (owner=<id>, line-budget=<N>)`. The scanner already reads `Migration Status` rows as exempt-equivalent.
- Issues 05/06/07 are at `D-merge`. Issue 08 is sequenced last and inherits their done-evidence.

## Findings

The live scanner reports `compliant=14 exempt=0 failures=0 shape_findings=146 regressions=0 orphans=0`. Decomposing the 146 shape findings:

| Skill | Lines | Failure kinds | Tracker row? | Edit tier |
|---|---|---|---|---|
| `arch-design-landing-wireframe` | 533 | size + catalog + plural_field + surjection | yes (`oversized`, owner=08, budget=533) | **oversized** |
| `arch-create-analytics-config` | 289 | catalog + plural_field + surjection (16 subroutines) | no | **catalog/plural/surjection** |
| `arch-create-ia` | 235 | catalog + plural_field + surjection (14 subroutines) | no | **catalog/plural/surjection** |
| `arch-create-wireframe` | 210 | catalog + plural_field + surjection (7 subroutines) | no | **catalog/plural/surjection** |
| `cast-broadcast-framework-update` | 290 | catalog + plural_field + surjection (2 subroutines) | no | **catalog/plural/surjection** |
| `design-create-compositions` | 362 | catalog + plural_field + surjection (5 subroutines) | no | **catalog/plural/surjection** |
| `design-create-design-system` | 388 | catalog + plural_field + surjection (3 subroutines) | no | **catalog/plural/surjection** |
| `meta-create-blueprint` | 392 | leaf_static (4 hits in `detection/subroutine-scanning.md`) | no | **leaf-static** |
| `meta-update-skill-subroutines` | 404 | plural_field + singular_residue | no | **catalog/plural/surjection** |
| `test-audit-deliverable` | 416 | catalog + plural_field + surjection + 3 singular_residue | no | **catalog/plural/surjection** |
| `test-review-code` | 447 | catalog + plural_field + surjection (5 subroutines) | no | **catalog/plural/surjection** |
| `test-verify` | 106 | catalog + plural_field + surjection (5 subroutines) | no | **catalog/plural/surjection** |
| `write-content` | 430 | catalog + plural_field + surjection + leaf_static (`Task(` in `batch/batch-writer.md`) | no | **catalog/plural/surjection** + **leaf-static** |
| `write-draft-landing-copy` | 379 | catalog + plural_field + surjection (10 subroutines) | no | **catalog/plural/surjection** |

Already-migrated and COMPLIANT (must not regress): `dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`, plus all unpartitioned `admin-*` skills.

## Judge Synthesis

Claude and Codex converged on direction, scanner-driven evidence, restraint over symmetry, library preservation, and the necessity of repairing the two leaf-executor contract violations. The residual forks were narrow and have been resolved on evidence rather than authorship:

1. **Default close direction.** *Codex wins.* The user intent snapshot ("no stale old-shape guidance remains" + "do not migrate already-compliant skills") already decides between broad and narrow close. The plan defaults to broad close: every partitioned skill becomes COMPLIANT. Deferral is an exception path, not a primary fork. Claude conceded this in the second-round rebuttal.

2. **Edit-depth framing.** *Codex wins.* Three tiers — **oversized**, **catalog/plural/surjection**, **leaf-static** — are clearer than a flat "docs-only edit" workstream because they tell the implementer the allowed edit depth per skill. Claude conceded this in the second-round rebuttal.

3. **Leaf-static repair posture.** *Claude wins.* Codex's "hoist only if the live procedure truly needs orchestration" framing is contractually wrong: `skill-shape-contract.md#subroutine-as-execution-procedure` has three independent defenses for the leaf-executor rule, and a real `Task(` call inside a leaf is a contract breach regardless of orchestration design. Three valid resolutions only — docs restructure for documentation-only matches, hoist to controller for real spawns, defer with conditional close for too-large-for-08.

4. **Runtime validation in verification surface.** *Merged (both originally agreed).* Codex's independent position included it; Codex's rebuttal collapsed verification to scanner+typecheck+framework:verify. Synthesis restores Codex's original position.

5. **`Umbrella Close Criteria` amendment.** *Claude wins.* Codex's rebuttal acknowledged the gap but left the amendment as an implicit consequence inside a recipe block. Synthesis promotes it to a named checklist item with an explicit edit target.

6. **Deferral mechanism.** *Merged.* Both effectively agree: extend the existing `## Migration Status` table to allow shape-only `intentionally-deferred`/`exempt` rows. Rationale: the scanner already reads `Migration Status` rows as exempt-equivalent, so a parallel deferral surface would split the source of truth.

7. **Per-tier allowed-edits whitelist.** *Claude's new constraint, adopted.* Codex's restraint principle becomes mechanically enforceable: each tier carries an exhaustive list of allowed edits. Edits outside the list are out of scope and route to a follow-up issue.

Folded-in points that needed no debate: library preservation for `arch-design-landing-wireframe` (Codex), broader stale-doc keyword set (Codex), broken-reference grep pass for issues 05/06/07 residue (Codex), full target enumeration with line counts and partition counts (Claude), dedicated singular-residue purge with the `\bhandoff\.subroutine\b(?!s)` regex (Claude), highest-risk single-item flag for `write-content/batch/batch-writer` (Claude).

## Decision

Proceed with **broad close** as the default. Issue 08 drives every partitioned skill to COMPLIANT, repairs both leaf-executor contract violations, purges singular-field residue, amends `## Umbrella Close Criteria`, and verifies Direct Mode local planning. Deferral is allowed for any individual finding that proves too large or too risky during implementation, recorded as a `Migration Status` row with reason and handle.

The execution model is the three-tier edit-depth framework: each skill is routed by failure kind to **oversized**, **catalog/plural/surjection**, or **leaf-static** workstream, and edits inside each tier are bounded by a per-tier allowed-edits whitelist that codifies Codex's restraint principle.

## Per-Tier Allowed-Edits Whitelist

This whitelist is the mechanical scope guard. Edits outside it are out of scope for issue 08 and route to a follow-up.

**Oversized cleanup tier** (`arch-design-landing-wireframe` only):
- inherits all middle-tier edits, plus
- content relocation: per-target phase walkthroughs move from `SKILL.md` to `subroutines/<partition>/<name>.md`
- hard guard: no obligation deletion; relocation only
- libraries listed in YAML frontmatter remain `default_load: true` and byte-equivalent unless the contract forces a change

**Catalog/plural/surjection cleanup tier** (the 13 INFO-flagged skills, exhaustive):
- (i) add or rebuild `## Subroutines` table with `id` as column 1 plus the canonical metadata columns (`purpose`, `use when`, `key inputs/outputs`, `multi-subroutine fit`, plus skill-specific column matching issues 06/07 parity)
- (ii) add or align the local-planning instruction block per `skill-shape-contract.md#omitted-target-local-planning`
- (iii) remove singular `subroutine` keys from YAML frontmatter and JSON fenced examples
- (iv) update YAML input-key naming where the singular field directly contradicts the plural contract
- not allowed: rewriting prose, restructuring procedures, adding new content, renaming partitions, touching libraries, changing runtime behavior

**Leaf-static cleanup tier** (`meta-create-blueprint/detection/subroutine-scanning.md` and `write-content/batch/batch-writer.md`):
- documentation-only matches: restructure the doc so the scanner does not trigger (e.g., switch from YAML/JSON syntax to non-syntax reference)
- real declarations or spawns: hoist to the parent skill's controller (catalog or orchestration layer); leave the leaf as a single-pass procedure
- if hoisting exceeds a small refactor: defer with a `Migration Status` row and mark the umbrella close as conditional, not closed
- not allowed: leaving the violation in place because "the procedure needs it"

## Detailed Checklist

### Workstream A — Plan and umbrella scope

- [ ] This `plan.md` synthesis is the first deliverable; subsequent edits are integrative, not stacked.
- [ ] Update `issues/skill-shape-migration/README.md` `## Umbrella Close Criteria` to require terminal status for shape findings (COMPLIANT or `Migration Status` deferred), not only size.
- [ ] Update the tracker README's `## Migration Status` preamble to document that the table now records shape-only deferrals as well as oversized rows.
- [ ] Update the tracker README's `## Subissue Status` row for issue 08 with each durable state change as the implementation progresses.

### Workstream B — `arch-design-landing-wireframe` migration (oversized tier)

- [ ] Confirm baseline: 533 lines, four partitions on disk (`ascii/`, `conversion/`, `layout/`, `social/`), tracker row `oversized`, line-budget=533, owner=08.
- [ ] Rebuild `SKILL.md` `## Subroutines` as the canonical six-column catalog with `id` as column 1 (`<partition>/<name>`), plus `purpose`, `use when`, `key inputs/outputs`, `multi-subroutine fit`, and the skill-specific column used by issues 06/07.
- [ ] Add the local-planning instruction block per `skill-shape-contract.md#omitted-target-local-planning`. The block must: name `handoff.subroutines` in plural, describe best-fit advertised subroutine selection, name the whole-skill default route, and require `NEEDS_CLARIFICATION` halt on insufficient input.
- [ ] Remove the singular `subroutine` input key from YAML frontmatter (current lines 56–58) and the singular dispatcher prose at the catalog footer.
- [ ] Decompose the 533-line `SKILL.md` so per-target phase walkthroughs live in their `subroutines/<partition>/<name>.md` files. Preserve every obligation by relocating, not deleting.
- [ ] Keep `libraries/conversion-patterns.md` and `libraries/section-library.md` as `default_load: true`, byte-equivalent unless the contract forces a change. Manual library-loading spot check after migration (mirrors issues 06/07).
- [ ] Update the tracker `Migration Status` row: status `oversized` -> `migrated`, line-budget `533` -> `-`, notes record post-migration shape (partitioned, plural manifest, Direct Mode local-planning route, libraries preserved).
- [ ] Re-run scanner; confirm `arch-design-landing-wireframe: COMPLIANT`.

### Workstream C — Catalog/plural/surjection cleanup batch (middle tier)

For each skill below, apply the catalog/plural/surjection allowed-edits whitelist exactly. No prose rewrites, no procedure restructuring, no library edits. If any individual skill resists mechanical cleanup, defer it via a `Migration Status` row with reason and follow-up handle and proceed.

- [ ] `arch-create-analytics-config` — 16 on-disk subroutines across `api/`, `apply/`, `decisions/`, `output/`, `planning/`, `prep/`.
- [ ] `arch-create-ia` — 14 on-disk subroutines across `detection/`, `mapping/`, `output/`, `structure/`.
- [ ] `arch-create-wireframe` — 7 on-disk subroutines across `batch/`, `definition/`, `extraction/`, `finalize/`, `patterns/`, `prep/`, `research/`.
- [ ] `cast-broadcast-framework-update` — 2 on-disk subroutines across `formatting/`, `integration/`.
- [ ] `design-create-compositions` — 5 on-disk subroutines across `batch/`, `build/`, `finalize/`, `prep/`.
- [ ] `design-create-design-system` — 3 on-disk subroutines across `finalize/`, `tokens/`.
- [ ] `meta-update-skill-subroutines` — already plural-COMPLIANT in catalog; remove singular `subroutine:` YAML key (1 hit).
- [ ] `test-audit-deliverable` — 7 on-disk subroutines across `batch/`, `checks/`, `finalize/`, `prep/`, `reporting/`; remove three singular YAML/JSON keys.
- [ ] `test-review-code` — 5 on-disk subroutines across `passes/`, `reporting/`.
- [ ] `test-verify` — 5 on-disk subroutines under `verify/`.
- [ ] `write-draft-landing-copy` — 10 on-disk subroutines across `extraction/`, `framework/`, `prep/`, `sections/`, `validation/`.
- [ ] After each skill is touched, re-run scanner for that skill; confirm COMPLIANT before moving to the next.

### Workstream D — Leaf-executor contract repair (leaf-static tier)

These are unconditional: the leaf-executor rule has three independent defenses and the contract treats violations as breaches, not aesthetic findings.

- [ ] `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` — relocate the four `subroutines:` array declarations out of the leaf. Preferred: move into the parent `SKILL.md` `## Subroutines` catalog. Acceptable: rewrite the leaf prose using non-YAML reference syntax that does not trigger the scanner. Not acceptable: leave in place.
- [ ] `write-content/subroutines/batch/batch-writer.md` — resolve the `Task(` call. Determine whether the call is documentation-only inside a fenced example (then restructure the doc) or a real spawn (then hoist to the parent controller and leave the leaf as a single-pass procedure). If hoisting exceeds a small refactor, defer with a `Migration Status` row and mark the umbrella close as conditional.
- [ ] Re-run scanner; confirm `leaf_static: ok` for both skills, or recorded deferral with conditional umbrella close.

### Workstream E — Singular-field residue purge

- [ ] Grep all framework markdown for `\bhandoff\.subroutine\b(?!s)` and YAML/JSON `subroutine:` keys. Expected hits today: `arch-design-landing-wireframe/SKILL.md` (closed by Workstream B), `meta-update-skill-subroutines/SKILL.md` (closed by Workstream C), `test-audit-deliverable` (×3, closed by Workstream C), plus any orphans elsewhere.
- [ ] Replace each hit with the plural form, or remove if no longer needed. Preserve the surrounding obligation per the contract.
- [ ] Re-run scanner; confirm `singular_residue: ok` framework-wide.

### Workstream F — Direct Mode local-planning verification

- [ ] Spot-check the local-planning instruction block in every already-migrated skill: `dev-build-astro/SKILL.md`, `design-create-components/SKILL.md`, `design-create-mockup/SKILL.md`, `test-audit-technical-seo/SKILL.md`, `meta-create-skill/SKILL.md`.
- [ ] Confirm each block names `handoff.subroutines` in plural, describes best-fit advertised selection, names the whole-skill default, and requires `NEEDS_CLARIFICATION` halt.
- [ ] Confirm none accidentally re-introduced orchestrator-side subroutine selection prose.
- [ ] Apply the same check to `arch-design-landing-wireframe` (post-Workstream-B) and to every newly cleaned-up partitioned skill from Workstream C.

### Workstream G — Stale-doc and broken-reference sweep

- [ ] Grep `/.claude/workflow/`, `/.claude/skills/_principles/`, `/.claude/skills/_shared/`, `/.claude/skills/_template/` for: `default_load`, `SKILL.md exceeds`, `put in SKILL.md`, `subroutine required`, `overview and navigation`, plus orchestrator-side Direct Mode subroutine-selection prose.
- [ ] Grep the same set for residual singular `handoff.subroutine` and singular YAML `subroutine:` references.
- [ ] Reconcile findings in-place; relocate obligations, never delete them.
- [ ] Confirm `_template/SKILL.md` (issue 02 deliverable) carries the canonical local-planning block so future generated skills are born compliant.
- [ ] Broken-reference pass: grep for in-repo anchor links (`#...`) and partition-relative paths into the migrated skills (`dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`, plus the new `arch-design-landing-wireframe`). Fix every dangling target in place.

### Workstream H — Closure verification

- [ ] `bun run skills:scan` exits 0 with `failures=0 shape_findings=0 regressions=0 orphans=0`. Any non-zero count must correspond to a `Migration Status` deferral row.
- [ ] `bun run hooks:typecheck` exits 0.
- [ ] Runtime target validation passes for every skill whose `SKILL.md` was edited in this issue. Either invoke directly or confirm `framework:verify` exercises the runtime hook through the affected paths.
- [ ] `bun run framework:verify` exits 0.
- [ ] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 08 shows `D-merge` with done-evidence naming the scanner result, the migrated and cleaned-up skills, the leaf-static repairs, the singular-residue purge, the close-criteria amendment, and any deferrals.
- [ ] `issues/skill-shape-migration/README.md` `## Migration Status` is internally consistent and matches scanner output (every `migrated` row is COMPLIANT, every `oversized`/`in-migration`/`intentionally-deferred`/`exempt` row carries the right line-budget cell).
- [ ] `issues/skill-shape-migration/README.md` `## Umbrella Close Criteria` is satisfied for every subissue 00–08 and the umbrella is ready to mark complete.

## Acceptance Criteria

- Every partitioned framework skill is at COMPLIANT in `bun run skills:scan` or has an explicit `intentionally-deferred`/`exempt` row in `## Migration Status` with reason and follow-up handle.
- `arch-design-landing-wireframe` is `migrated` (not exempt) and the scanner reports it COMPLIANT, libraries preserved as `default_load: true`.
- Both leaf-executor contract violations (`meta-create-blueprint/detection/subroutine-scanning`, `write-content/batch/batch-writer`) are resolved at the source or deferred under a conditional close declared in writing.
- No framework-wide singular `handoff.subroutine` reference or singular YAML `subroutine:` key remains.
- Every migrated skill's `SKILL.md` exposes a local-planning instruction block aligned with `skill-shape-contract.md#omitted-target-local-planning`.
- `## Umbrella Close Criteria` covers shape findings, not only size.
- `framework:verify`, `hooks:typecheck`, `skills:scan`, and runtime target validation all pass for every touched skill.
- No edits outside the per-tier allowed-edits whitelist landed in this issue.

## Done Means

The umbrella `skill-shape-migration` can close: every subissue 00–08 is at `D-merge` (or carries the conditional-close declaration above), every framework skill that exposes subroutines is COMPLIANT or consciously deferred, the tracker is the single source of truth for any remaining deferred work, and `bun run skills:scan` plus `bun run framework:verify` both exit 0.

## Risks

- **Scope creep into a second migration umbrella.** Mitigated by the per-tier allowed-edits whitelist and by re-running the scanner per skill rather than at the end of a batch.
- **Behavioral regressions on Direct Mode.** Mitigated by anchoring every local-planning instruction block in `skill-shape-contract.md#omitted-target-local-planning` and by the Workstream F spot-check pass.
- **`write-content/batch/batch-writer` `Task(` removal is the highest-risk single item.** May not be a docs edit. Mitigated by the contract-forced three-option resolution (docs restructure / hoist / conditional defer), with an explicit declaration in writing if hoisting is too large for issue 08.
- **`meta-create-blueprint/detection/subroutine-scanning` array declarations** are likely outer-skill catalog metadata that drifted into the leaf. Mitigated by relocation to the parent `## Subroutines` catalog.
- **Tracker drift from extending `Migration Status` semantics.** Mitigated by Workstream A's preamble update and `## Umbrella Close Criteria` amendment landing in the same issue.
- **Plural manifest residue in already-migrated skills.** Mitigated by Workstream E's dedicated regex pass plus Workstream F's spot-check.
- **Stale-doc sweep can be lossy.** Mitigated by the "obligations relocate, never delete" rule from the contract, applied verbatim.
- **Broken cross-skill references** from issues 05/06/07's content moves. Mitigated by Workstream G's broken-reference pass.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Final cleanup must verify remaining partitioned skills and stale docs preserve best-fit Direct Mode local planning from advertised `SKILL.md` subroutine catalogs.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Final cleanup verifies any remaining partitioned `SKILL.md` files reference the plural field name in their local-planning instructions; remove stale singular-field references from blueprints and docs. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-28: Synthesis pass merged Claude's and Codex's positions and rebuttals. Default close direction set to broad close per Codex's reading of user intent (Claude conceded). Three-tier edit-depth model adopted (Codex). Per-tier allowed-edits whitelist added as the mechanical scope guard (Claude's new constraint, both restraint principles honored). Leaf-static repair posture set to contract-forced three-option resolution (Claude's push). Runtime target validation preserved as a verification surface (both originally agreed). `## Umbrella Close Criteria` amendment promoted to a named deliverable in Workstream A (Claude). Deferral mechanism set to extending the existing `## Migration Status` table because the scanner already reads it as exempt-equivalent (merged). All folded-in points integrated: library preservation for `arch-design-landing-wireframe`, broader stale-doc keyword set, broken-reference pass for issues 05/06/07 residue, full target enumeration with line counts and partition counts, dedicated singular-residue purge regex, highest-risk single-item flag for `write-content/batch/batch-writer`. No unresolved decision fork remains; the plan is execution-ready pending user approval.
