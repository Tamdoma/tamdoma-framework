# 07 Test Meta Skill Migrations Planning

## User Intent Snapshot

**Requested change:** Migrate the two oversized test/meta skills (`test-audit-technical-seo`, `meta-create-skill`) after the design migrations under issue 06 validated the pattern.
**Outcome sought:** Bring both skills into the agreed skill-shape contract: `SKILL.md` keeps universal rules, startup, dispatcher, catalog, and navigation; obligation-bearing per-target procedure is relocated to `subroutines/<partition>/<name>.md` files; whole-skill Direct Mode routes are concrete `phases/whole-skill-*` subroutines; the singular `subroutine` field is removed in favor of plural `handoff.subroutines`.
**Why this matters now:** `test-audit-technical-seo` enforces the framework's audit quality on built sites; `meta-create-skill` is the generator that produces every future skill. Mistakes in either propagate widely. The proof case (`dev-build-astro`, 290 lines) and the design migrations (`design-create-components` 184 lines, `design-create-mockup` 183 lines) have settled the migration shape, so issue 07 can finally land both targets.
**Constraints and exclusions:** Do not migrate unrelated skills. Preserve current default-loaded library behavior. Preserve issue 02's generator contract for `meta-create-skill`. Do not change context-loading mode. Do not delete obligations — relocate them.
**Decision trigger:** Implementation runs after this synthesized plan is approved.

## Scope

- Migrate `test-audit-technical-seo` (currently 639 lines) to the partitioned skill-shape contract with a `phases/` partition holding one phase per operating mode.
- Migrate `meta-create-skill` (currently 646 lines, not 612 — confirmed against the worktree filesystem and the umbrella tracker `## Migration Status` row) to the partitioned skill-shape contract with one `phases/whole-skill-default` and the two existing surgical subroutines (`semantic/description-generation`, `validation/placeholder-scanning`).
- Preserve every audit category obligation, severity classification rule, evidence requirement, and report format from `test-audit-technical-seo`.
- Preserve every generator invariant from `meta-create-skill` post-issue-02: scope fit gate, semantic-description rules, naming/frontmatter expectations, generated folder structure, kit/libraries shape, delegation boundary with `meta-update-skill-subroutines`, and Direct Mode local planning instructions.
- Preserve Direct Mode by replacing the legacy two-column `## Subroutines` table with the canonical six-column catalog (`id | purpose | use when | multi-fit | key inputs | key outputs`) plus the dispatch + local-planning paragraph that points at the right phase subroutine when `handoff.subroutines` is omitted or empty.
- Update `issues/skill-shape-migration/README.md` `## Migration Status` rows for both skills (`oversized` -> `in-migration` during the pass, `migrated` by pass end) and the `## Subissue Status` row for issue 07 atomically with the implementation work.

## Non-Goals

- No new `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines for `meta-create-skill` unless implementation discovers a real external caller. The default is one `phases/whole-skill-default` plus the two existing leaves.
- No changes to `default_load: true` libraries, `libraries.required` lists, or `context_loading.mode` on either skill.
- No changes to other skills, hooks, scanner thresholds, generator templates, runtime validation, or the canonical contract. Those are owned by issues 02-04 (already merged).
- No tracker amendments that move `meta-create-skill` to issue 08. Deferring meta is acceptable only as a true `Status: Blocked` path with named blocker and reconciliation.

## Deliverables

- Migrated `/.claude/skills/test-audit-technical-seo/SKILL.md` plus four new files under `subroutines/phases/`:
  - `subroutines/phases/whole-skill-setup.md`
  - `subroutines/phases/whole-skill-crawl.md`
  - `subroutines/phases/whole-skill-planning.md`
  - `subroutines/phases/whole-skill-validation.md`
- Migrated `/.claude/skills/meta-create-skill/SKILL.md` plus one new file:
  - `subroutines/phases/whole-skill-default.md`
- Per-skill **Obligation Relocation Table** in the implementation log with this shape:
  ```text
  | Obligation | Source section (heading + line range in pre-migration SKILL.md) | New location (subroutine path or kit/orchestration.md) | Verification step |
  ```
- Per-skill **Direct Mode preservation evidence**: a Direct Mode handoff with no `subroutines` plus a clear `objective` resolves to the correct phase subroutine and writes the chosen plan to the execution log.
- For `meta-create-skill`, **two-trial-skill self-test evidence**: one whole-skill trial and one partitioned trial, both passing `bun run skills:scan --json`, both deleted before merge, paths and scanner output recorded in the implementation log.
- Optional `kit/orchestration.md` (or extended `kit/quickref.md`) on each skill carrying the relocated overview/orchestration prose. Pure reference; not part of execution.
- Updated `issues/skill-shape-migration/README.md` rows in the same change as the implementation.

## Inputs Reviewed

- This phase brief (`plan.md`) and prior addendum log entries.
- `claude.md` (Position, Recommended Direction, Risks, Simpler Alternative, Checklist, Rebuttal Addendum, Rebuttal of Rebuttal).
- `codex.md` (Position, Recommended Direction, Risks, Simpler Alternative, Checklist, Rebuttal Addendum, Rebuttal of Rebuttal).
- Canonical contract: `/.claude/workflow/skill-shape-contract.md` and the cited anchors `#skill-md-allowed-content`, `#mode-independent-dispatch`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#plural-subroutines-field`.
- Shared dispatch/contract docs: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract` and `#dispatch-contract`.
- Umbrella tracker: `issues/skill-shape-migration/README.md` (Subissue Status, Migration Status, Global Guardrails, Umbrella Close Criteria).
- Pre-migration SKILL.md bodies for both targets (639 and 646 lines).
- Migrated reference shapes: `dev-build-astro/SKILL.md` (290 lines), `design-create-components/SKILL.md` (184 lines), `design-create-mockup/SKILL.md` (183 lines).
- Scanner contract: `.claude/hooks/scripts/scan-skill-shape.ts` (status values, line-budget enforcement, exempt_via format).

## Findings

The two consultant files agreed on substantially the same plan after one rebuttal round and one user-requested deeper-debate round. The areas of agreement are:

1. **Shape decisions.** Both skills migrate to the partitioned shape. SEO gets a four-phase `phases/` partition because its four modes (`setup`, `crawl`, `planning`, `validation`) have genuinely different inputs and stop conditions. Meta gets a single `phases/whole-skill-default` carrying the 13-step authoring pipeline; additional `prep/`, `build/`, or `finalize/` subroutines are added only when implementation finds an external addressable caller.
2. **Frontmatter cleanup.** Remove the legacy singular `subroutine` input, add the plural `subroutines` array input with the canonical description, replace the two-column `## Subroutines` table with the six-column catalog, remove the legacy `Subroutine Dispatcher` block, remove the legacy `If no subroutine is provided, HALT` line.
3. **Direct Mode local planning.** SEO local-plans by `scope` to one of the four phase subroutines or `HALT: NEEDS_CLARIFICATION` if no safe route. Meta local-plans to `phases/whole-skill-default` when required inputs are present; targeted re-runs of the two surgical subroutines remain valid.
4. **Preservation guardrails.** No default-loaded library is dropped, demoted to `default_load: false`, or flagged conditional. SEO's eight default-loaded libraries are preserved with `context_loading.mode: legacy_full`. Meta's two default-loaded libraries are preserved.
5. **Pre-implementation preflight.** Confirm the current `meta-create-skill/SKILL.md` is the post-issue-02 body (`_schema_version: "3.0.0"`, plural-aware generation guidance) before any edit. If the body looks pre-issue-02, halt and reconcile.
6. **Obligation Relocation Table** is required. One per skill, in the implementation log, naming source heading + line range, destination file, and verification step for every relocated block.
7. **Tracker mechanics**: rows go `oversized` -> `in-migration` (with current line count as `line-budget`) during the pass, then `migrated` (`line-budget: -`) by pass end. Do not prescribe commit structure; the durable requirement is atomic file state at pass end.
8. **Migration order**: SEO-first is the preferred default for a single implementer because SEO is mostly relocation over an already-deep catalog while meta carries generator blast radius. Either order is permitted as long as each skill's verification gate (scanner + meta self-test) stays independent.
9. **Two-trial-skill self-test for `meta-create-skill`** is mandatory. One whole-skill trial, one partitioned trial, both pass scanner, both deleted before merge, paths and scanner output recorded.
10. **Verification gates**: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all exit 0; both target skills report COMPLIANT.
11. **Line-count framing**: target range matching the proven design migrations (180-290 lines); over-budget bodies are acceptable only when an obligation cannot be relocated without loss and the relocation table records why. Scanner compliance plus obligation preservation are the hard gates.
12. **Leaf-executor rule**: no subroutine added under this migration calls `Task` or `Agent` against a sibling. Phase subroutines load-and-execute inline (`Read` the sibling subroutine file, run it, do not delegate).
13. **Deferral policy**: pushing `meta-create-skill` to issue 08 is acceptable only as a true `Status: Blocked` path with named blocker and tracker reconciliation. Convenience deferral is rejected.

## Judge Synthesis

Codex framed the issue around risk asymmetry — meta is a generator, SEO audits the framework's outputs. Claude framed the issue around concrete shape: which partitions, which phase files, which inline-execution rules, and which preservation gates. The merged plan keeps Codex's risk posture and Claude's concrete shape. Two of Codex's contributions improved Claude's draft (Obligation Relocation Table, default-loaded library preservation rule); two of Claude's narrowings corrected Codex's wording (line count 646 not 612, plural `subroutines` everywhere); Codex's two narrowings of Claude's first rebuttal corrected over-prescription (no commit-boundary mandate, line count is a target range not a hard ceiling). The remaining migration-order question was resolved by Codex's compromise wording: SEO-first preferred default, either order permitted under independent verification gates. No real fork remains; synthesis closes without user escalation.

## Decision

Proceed with the partitioned migration of both `test-audit-technical-seo` and `meta-create-skill` under issue 07. SEO gets four phase subroutines under `subroutines/phases/`; meta gets one. Frontmatter is cleaned of singular `subroutine` residue and gets the plural `subroutines` input. The body of each `SKILL.md` is reduced to universal rules + startup + catalog + dispatch + universal rules + prohibited operations + final verification + sources, mirroring the proven design migrations. Tracker rows update atomically with the implementation. Implementation pass produces an Obligation Relocation Table per skill and runs the two-trial-skill self-test for the meta generator before merge.

## Dependencies

- **Inherits from (all merged):** issue 01 (skill-shape contract), issue 02 (meta-skill enforcement, generator templates), issue 03 (runtime validation, plural-field hooks), issue 04 (skill-size scanner with migration-status enforcement), issue 05 (`dev-build-astro` proof case), issue 06 (design migrations).
- **Blocks:** issue 08 (remaining skill cleanup) for the SEO and meta tracker rows.
- **External coordination:** none — both target skills are self-contained for migration purposes.

## Detailed Checklist

### Shared preflight

- [ ] Confirm `issues/skill-shape-migration/README.md` `## Migration Status` rows for `test-audit-technical-seo` and `meta-create-skill` show status `oversized` with line-budgets 639 and 646.
- [ ] Confirm both pre-migration SKILL.md files still carry the legacy two-column `## Subroutines` table, the `Subroutine Dispatcher: When invoked with subroutine: [partition]/[name]` block, the `HALT: INVALID_HANDOFF: subroutine required` line, and the singular `inputs.optional.subroutine` field. (Drift check.)
- [ ] Confirm `meta-create-skill/SKILL.md` is the post-issue-02 body: `_schema_version: "3.0.0"`, plural-`subroutines`-aware generation guidance present (or absent at the same level as in the merged issue 02). If the body looks pre-issue-02, halt and reconcile against the merged issue 02 result before continuing.
- [ ] Confirm no default-loaded library will be dropped, demoted to `default_load: false`, removed from `libraries.required`, or made conditional during the migration. SEO has 8 such libraries; meta has 2.
- [ ] Confirm `D-merge-06-design-skill-migrations` is not present in the worktree (it is merged) but `design-create-components/SKILL.md` and `design-create-mockup/SKILL.md` exist at the agreed shape and serve as the reference template.

### `test-audit-technical-seo` migration

#### Frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with the canonical description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
- [ ] Keep `inputs.variants` block per scope unchanged (those are per-scope input requirements, not dispatch routing).
- [ ] Keep `kit:`, `libraries:`, `context_loading.mode: legacy_full`, `parallelizable`, `parallel_dimension`, `parallel_max`, `unit_execution`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` unchanged.
- [ ] Remove the `# PE2: Parallel Execution Flags` comment if it is dead weight.

#### Body (target shape ~180-290 lines)
- [ ] Replace the legacy two-column `## Subroutines` table with the six-column catalog `id | purpose | use when | multi-fit | key inputs | key outputs`, sorted lexicographically by `id`, including all 17 existing subroutines plus the four new `phases/` rows.
- [ ] Add `## Startup Contract` paragraph mirroring the design migrations: read handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*` and `handoff.outputs.*`, run startup before any output is written, write execution logs exactly to `handoff.outputs.log_path`.
- [ ] Add `## Dispatch and Local Planning` paragraph: non-empty `handoff.subroutines` runs the listed targets verbatim in array order; omitted/empty resolves by `scope` to one of the four phase subroutines (`setup` -> `phases/whole-skill-setup`; `crawl` -> `phases/whole-skill-crawl`; `planning` -> `phases/whole-skill-planning`; `validation`/`full`/`crawl-only`/`architecture-only`/`security-only` -> `phases/whole-skill-validation`); halt with `NEEDS_CLARIFICATION` when no safe route exists. Reference `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, log-path discipline, scope-driven mode dispatch, planning-mode IA dependence, validation-mode environment detection, severity classification source-of-truth, deliverable atomization per mode, no cross-page `@id` references in planning schema templates.
- [ ] Add `## Prohibited Operations` table covering: silent input invention, severity inflation, non-evidence-backed findings, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block: SKILL-level verification names the scanner, typecheck, and `framework:verify` gates. Detailed validation checklists move into the relevant phase subroutines.
- [ ] Add `## Sources` listing canonical contract anchors and library files.
- [ ] Remove all per-mode procedural prose from the SKILL body: Setup S1-S4, Crawl C1-C2, Planning P0-P6, Validation V1-V10, Final Step Write Execution Log, Return Format, Output, Validation Checklist, Quality Criteria, Handoff Requirements. Every removed block must have a destination row in the Obligation Relocation Table.

#### Subroutines
- [ ] Create `subroutines/phases/whole-skill-setup.md` with S1-S4 (run doctor first, drive preflight forward, confirm target URL, stop until ready) and the canonical phase frontmatter shape (`name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`).
- [ ] Create `subroutines/phases/whole-skill-crawl.md` with C1-C2 (run remote crawl, verify crawl outputs).
- [ ] Create `subroutines/phases/whole-skill-planning.md` with P0-P6 (determine planning scope, read IA deliverable, scope-dispatched meta tags + schema generation matrix, generate planning deliverables, write execution log). The full LOCAL/NATIONAL/ECOMMERCE x `has_ecommerce` matrix (all five rows) must be preserved verbatim. Inline reads of selected `subroutines/planning/<name>.md` files documented as load-and-execute, not Task spawn.
- [ ] Create `subroutines/phases/whole-skill-validation.md` with V1-V10 (environment detection, crawling/indexation analysis, site architecture, schema/structured data, international SEO, security/technical, mobile indexing, on-page SEO, implementation verification, findings report) plus log write and return format. Library reads inline.
- [ ] Confirm no existing leaf subroutine in `planning/`, `validation/`, `prep/`, `batch/`, `finalize/` is modified beyond optional frontmatter cleanup. Each remains a leaf executor.

#### Kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated mode-detection and orchestration-flow prose. Pure reference; not part of execution.
- [ ] Verify `kit/audit-report-template.md`, `kit/meta-mapping-template.md`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, `kit/quickref.md` are unchanged or updated only to reflect plural-field naming if they reference it.

#### Tracker
- [ ] Move row to `in-migration | 639` during the implementation pass.
- [ ] Move row to `migrated | -` by the end of the implementation pass.
- [ ] Notes column: empty or "migrated under issue 07".

### `meta-create-skill` migration

#### Frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with the canonical description.
- [ ] Keep `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` unchanged.

#### Body (target shape ~180-290 lines)
- [ ] Replace the legacy two-column `## Subroutines` table with the six-column catalog. Default catalog rows: `phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`. Sort lexicographically by `id`.
- [ ] Add `## Startup Contract` paragraph mirroring the design migrations.
- [ ] Add `## Dispatch and Local Planning` paragraph: omitted/empty `handoff.subroutines` resolves to `phases/whole-skill-default` when required inputs (name, description, output-type, process-steps, validation-checks) are present; targeted runs of `validation/placeholder-scanning` or `semantic/description-generation` are valid for surgical re-runs.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, semantic-description gate, scope fit gate as a universal generator invariant, placeholder-scan gate, no-removed-router-artifact, kit/libraries structure invariants, output-path discipline, generator boundary with `meta-update-skill-subroutines`.
- [ ] Add `## Prohibited Operations` table covering: inventing inputs, skipping the scope fit gate, leaving placeholder text, generating skills that violate the plural `subroutines` field shape, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block naming scanner, typecheck, and `framework:verify` gates plus the two-trial-skill self-test.
- [ ] Add `## Sources` listing canonical contract anchors and library files.
- [ ] Remove the entire 13-step `## Process` block (Step 0 through Step 13 + Final Step), `## Validation Checklist`, `## Quality Criteria`, `## Handoff Requirements`, `## Output` body prose, `## Subroutine Execution Contract`, and `## Folder Structure` from the SKILL body. Every removed block must have a destination row in the Obligation Relocation Table.

#### Subroutines
- [ ] Create `subroutines/phases/whole-skill-default.md` carrying the full 13-step pipeline verbatim: Step 0 handoff load, scope fit gate, shape decision, content generation, semantic optimization, process step verification, folder structure creation, parallelism gate, catalog population (six-column shape, lexicographic sort), dispatch section insertion (Direct Mode local-planning paragraph + dispatch paragraph), validation checklist build, quality criteria, robustness layers, placeholder check, handoff prep, discoverability check, QA rule pack stub, log write, return format.
- [ ] Default to NOT creating additional `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines for meta. Add them only if implementation finds a real external caller (blueprint phase, other skill, runtime test) needing addressable surfaces beyond `phases/whole-skill-default`, `semantic/description-generation`, and `validation/placeholder-scanning`.
- [ ] Confirm `subroutines/semantic/description-generation.md` and `subroutines/validation/placeholder-scanning.md` remain leaf executors. Frontmatter cleanup only.

#### Kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated overview / "When This Skill Is Used" / "When NOT to Use" prose. Pure reference.
- [ ] Verify `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/contracts-template.md`, `kit/quickref-template.md`, `kit/feature-subroutine-template.md`, `kit/unit-subroutine-template.md`, `kit/quickref.md` are unchanged unless plural-field shape requires a fix (issue 02 should already have done this).

#### Self-test
- [ ] Generate one whole-skill trial skill against the migrated `meta-create-skill` body (e.g., a throwaway `test-meta-trial-whole/`). Confirm: plural `subroutines` field, no singular residue, no `## Subroutines` catalog (whole-skill shape), `kit/quickref.md` present, `scripts/.gitkeep` present.
- [ ] Generate one partitioned trial skill against the migrated body (e.g., a throwaway `test-meta-trial-partitioned/`). Confirm: plural `subroutines` field, six-column catalog, dispatch + local-planning paragraph, `phases/whole-skill-default.md` present.
- [ ] Run `bun run skills:scan --json` against both trials. Both must report COMPLIANT.
- [ ] Delete both trial skill folders before merge. Record their paths and the scanner output in the implementation log.

#### Tracker
- [ ] Move row to `in-migration | 646` during the implementation pass.
- [ ] Move row to `migrated | -` by the end of the implementation pass.
- [ ] Notes column: empty or "migrated under issue 07".

### Cross-cutting verification

- [ ] Produce an Obligation Relocation Table per skill in the implementation log. One row per relocated block with: source heading + pre-migration line range, destination file (subroutine path or kit file), verification step.
- [ ] `bun run skills:scan --json` exits 0; both target skills report COMPLIANT.
- [ ] `bun run hooks:typecheck` exits 0.
- [ ] `bun run framework:verify` exits 0.
- [ ] `git --no-pager diff` shows zero deletion of obligation-bearing prose; relocations only. Spot-check by sampling at least three deleted blocks in each SKILL.md and confirming each is present (verbatim or restructured into the new frontmatter shape) at the destination.
- [ ] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 07 reflects the next durable state.
- [ ] No new partition appears in either skill that is not listed in `_shared/subroutines/README.md` recognized partitions or the contract's "Recognized partitions are informative, not exhaustive" rule.
- [ ] No subroutine added under this migration calls `Task` or `Agent` against a sibling. Phase subroutines load-and-execute inline.
- [ ] Direct Mode preservation evidence captured: a Direct Mode handoff with no `subroutines` and a clear `objective` resolves to a phase subroutine for each SEO mode and to `phases/whole-skill-default` for meta. The chosen plan plus rationale is written to the execution log.

### Migration order

- [ ] Preferred default: migrate `test-audit-technical-seo` first, then `meta-create-skill`. SEO is mostly relocation over an already-deep catalog; meta carries generator blast radius and benefits from going second so the implementer is fully calibrated by the time they touch the generator.
- [ ] Either order is permitted as long as each skill's verification gate (scanner pass; for meta, the two-trial-skill self-test) stays independent of the other skill's state.
- [ ] If a true blocker emerges on `meta-create-skill` mid-pass (e.g., the post-issue-02 preflight fails or the self-test cannot run), record `Status: Blocked` plus blocker plus unblock condition under that skill's section in the implementation log and reconcile the umbrella tracker. Do not silently move meta to issue 08.

## Acceptance Criteria

- Both named skills follow the partitioned skill-shape contract: universal rules + startup + catalog + dispatch + prohibited operations + final verification + sources in `SKILL.md`; per-target procedure in `subroutines/<partition>/<name>.md`.
- Both `SKILL.md` bodies are within the proven migrated range (180-290 lines). Bodies above 290 lines are acceptable only when an obligation cannot be relocated without loss and the Obligation Relocation Table records the specific reason.
- Existing test/meta workflows remain intact: SEO audit categories, severity classification, evidence requirements, report format, unit execution behavior, planning mode dispatch matrix; meta scope fit gate, semantic-description rules, naming/frontmatter expectations, generated folder structure, two-trial self-test passes scanner.
- Direct Mode preservation verified per skill: a Direct Mode handoff with no `subroutines` and a clear objective resolves to the correct phase subroutine. SEO routes by `scope`; meta routes to `phases/whole-skill-default`. The chosen plan and rationale are written to the execution log.
- All 8 SEO default-loaded libraries and both meta default-loaded libraries are present, `default_load: true`, in `libraries.required`, with `context_loading.mode: legacy_full`.
- No singular `subroutine` field, dispatcher block, or `HALT: INVALID_HANDOFF: subroutine required` line survives in either skill's frontmatter, body, or kit prose.
- Scanner reports both skills COMPLIANT; `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all exit 0.
- Obligation Relocation Table is in the implementation log for each skill; the diff shows zero deletion of obligation-bearing prose, only relocations.
- For `meta-create-skill`: two-trial-skill self-test ran, both trials passed scanner, both deleted before merge, paths and scanner output recorded in the implementation log.
- `issues/skill-shape-migration/README.md` is updated atomically with the implementation: `## Migration Status` rows for both skills moved to `migrated | -`, `## Subissue Status` row for issue 07 reflects the next durable state by pass end.

## Done Means

By the end of the implementation pass: both `SKILL.md` bodies are migrated to the partitioned skill-shape contract; the four SEO phase subroutines and the one meta phase subroutine exist; tracker rows show `migrated`; scanner reports both COMPLIANT; the Obligation Relocation Tables are in the implementation log; the meta two-trial-skill self-test ran cleanly; no obligation was deleted, only relocated.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Test/meta skill migrations must preserve Direct Mode by exposing advertised subroutine catalogs and encouraging best-fit local planning across one or multiple audit/meta subroutines.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Migrated test/meta SKILL.md local-planning instructions reference the plural field name. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-28: Synthesis pass folded both consultant files (independent positions, first rebuttals, deeper-debate rebuttal-of-rebuttal addenda) into one coherent decision brief. Adopted: phases/ partition decisions (4 phases for SEO, 1 phase for meta default), plural-`subroutines` cleanup, six-column catalog, default-loaded library preservation rule, post-issue-02 preflight check, Obligation Relocation Table as deliverable, two-trial-skill self-test for meta, atomic pass-end tracker mechanics (no commit-boundary prescription), line-count target as range with scanner-compliance + obligation-preservation as hard gates, SEO-first preferred default order with either order permitted under independent verification gates, leaf-executor rule (phases load-and-execute inline). No real fork remains; synthesis closed without user escalation.
