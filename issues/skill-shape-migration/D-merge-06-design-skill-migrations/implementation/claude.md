# Position

The current implementation `plan.md` is a pre-synthesis stub from when the umbrella subissues were first scaffolded. Its 10-step "Ordered Execution Plan" predates the synthesized planning decisions and does not encode any of: the sequenced mockup-first ordering, the six-condition mechanical checkpoint, the named default gate owners with recorded-override rule, the verbatim-relocation principle, the scanner-driven residue inventory, the two whole-skill phase subroutines for mockup, or the singular-to-plural manifest cleanup. The implementation phase brief must be rewritten during synthesis to match the planning brief; until then, my independent position is a proposed execution recipe that translates the planning decisions into a concrete sequence of file edits, commit boundaries, and verification checkpoints.

Concretely, the implementation has four moving parts that the synthesized planning brief named but did not specify the execution mechanics for: (1) **edit order within a single skill** — manifest changes, subroutine bodies, SKILL.md rewrite, and library relocation can land in any of several orders, but only some orders keep the scanner and manifest validator in a useful state during the work; (2) **commit boundary discipline** — the planning brief requires the tracker `## Migration Status` row update to land in the same commit as the skill edits, but does not say whether the mockup migration is one commit or several; (3) **verbatim-relocation verification** — the planning brief mandates verbatim text moves but does not name the mechanical check that proves no paraphrase slipped in; (4) **subroutine body schema** — the planning brief says "match the proof case shape" for `SKILL.md` but does not pin the schema for the new `phases/whole-skill-*.md` bodies. My position commits to a specific answer for each.

The execution risk that the planner could not predict is shape drift across the design subroutines that already exist on disk. `design-create-components` has 8 subroutine files; `design-create-mockup` has 11. Their pre-existing frontmatter schemas may diverge from the proof-case schema (which was written for `dev-build-astro` after issue 02 retemplated the meta-skill generators). The implementer must either upgrade those existing subroutine bodies to the current schema as part of issue 06, or accept a mixed-schema inventory and let issue 08 reconcile. My position picks the first option for any subroutine that the migration touches and the second option for the rest, with a recorded rationale per file.

# Recommended Direction

The implementation phase synthesis should rewrite `implementation/plan.md` to match the planning brief, then execute the rewritten plan in the order below. Specifically:

1. **Per-skill commit strategy with workstream-aligned boundaries.** One commit per workstream from the planning brief (Workstream 0 inventory capture, Workstream 1 mockup migration, Workstream 2 checkpoint verification, Workstream 3 components migration, Workstream 4 cross-skill verification + tracker reconciliation, Workstream 5 Direct Mode preservation gates). Six commits, each self-consistent: the scanner state at every commit boundary is well-formed, the typecheck passes, and the tracker state matches the on-disk state. This bounds blast radius — if Workstream 3 fails, Workstream 1 is already merged and not at risk of rollback. It also gives the checker (issue 06's `C-ready` phase) a clean per-workstream review surface.

2. **Within each skill, edit order: subroutine bodies first, then SKILL.md, then manifest.** The reason is fail-fast on validation. If subroutine bodies are written first, they exist on disk in the correct shape before SKILL.md references them. If SKILL.md is rewritten next, the catalog rows can be validated against the on-disk subroutine paths immediately. The manifest comes last because any singular-to-plural rewrite of `inputs:` must be validated against the issue 03 schema, which is itself runtime-validated by the hook stack — so a broken manifest is a hard-fail signal that catches a mistake while the skill is still pre-rewrite-recoverable. Reverse order (manifest first) would leave the manifest validating against a not-yet-existing target catalog, which produces ambiguous failure modes.

3. **Verbatim-relocation verification by `git show HEAD:` diff.** Before any edit, the legacy `SKILL.md` content is recoverable via `git show HEAD:.claude/skills/<skill>/SKILL.md`. After the migration, every named procedure that the relocation table moved should appear as a literal text block in the new owner file. The mechanical check: for each named procedure, run `git show HEAD:.claude/skills/<skill>/SKILL.md | sed -n '<start>,<end>p'` to extract the legacy block, then `grep -F` (fixed-string) the first non-trivial sentence of that block against the new owner file. A grep miss is evidence of paraphrase and must be fixed before the workstream commit lands. This is a manual, fast, mechanical check — not a script, not a test — and the implementer captures the per-procedure pass/fail in the relocation table's Verification column.

4. **Singular-residue baseline captured to `implementation/baseline-scanner.json`.** Run `bun run skills:scan --json > issues/skill-shape-migration/I-draft-06-design-skill-migrations/implementation/baseline-scanner.json` once at the start of Workstream 0. The closed-inventory rule applies: anything not in this JSON file at start time is **not** in scope for issue 06 cleanup. After each workstream commit, re-run the scanner and confirm the residue list strictly shrinks. The baseline JSON file is an implementation artifact, kept under the issue folder, not committed to the skill tree.

5. **Subroutine body schema: match the proof case `dev-build-astro/subroutines/phases/whole-skill-default.md` verbatim.** Read the proof-case body once, capture its frontmatter and section structure as the schema template, and apply it to all new subroutine bodies created in this issue. For pre-existing subroutine bodies that the migration touches (gates being relocated into them), upgrade their frontmatter to the same schema. For pre-existing subroutine bodies that the migration does not touch, leave them at their current schema and record them in the implementation log as "deferred to issue 08 schema cleanup." This bounds scope without pretending divergence does not exist.

6. **Resolve `design-create-mockup`'s `subroutine_inputs:` block by relocation, not by `variants:` expansion.** The non-contract `subroutine_inputs:` block currently keys per-subroutine required inputs off singular subroutine names. The cleanest contract-aligned answer is to move each block's contents into the corresponding subroutine body's Inputs section (matching the proof-case body schema), then delete the `subroutine_inputs:` block from the manifest entirely. The alternative — folding each entry into a `variants:` `when:` clause — keeps the manifest noisy and conflates dispatch logic with input declaration. Subroutines as execution procedures should declare their own inputs in their own bodies; the manifest's job is dispatch metadata only.

7. **Direct Mode paper-handoff exercise captured as `implementation/direct-mode-handoff-walk.md`.** Workstream 5 requires walking two paper handoffs per skill. The walk is recorded as a markdown file under the implementation folder, with one section per handoff: `Inputs given`, `Local plan generated`, `Subroutine selected`, `Rationale`. Recording it as an artifact (a) makes the verification check inspectable by the checker, (b) prevents the implementer from declaring "I walked it" without committing to the steps, and (c) gives the eventual `C-ready` phase a paper trail to audit.

8. **Scanner gate and typecheck run before every commit.** Each of the six workstream commits must pass `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` before the commit lands. Failures rewind the workstream, not the migration. This catches schema drift, regex regressions in the scanner, and singular-residue introduction at workstream boundary, not at end-of-migration when the diagnosis cost is much higher.

9. **Tracker `## Migration Status` row is updated in the workstream commit that completes the skill.** Workstream 1 commit flips `design-create-mockup` row to `migrated`, line-budget `-`. Workstream 3 commit flips `design-create-components`. The atomic-with-skill-edits rule from the planning brief is honored at the commit-message level, not at the issue-merge level.

# Risks

1. **Subroutine schema drift on existing files.** Both skills have pre-existing subroutine files (8 for components, 11 for mockup) whose frontmatter may not match the proof-case schema. Migrating only the touched subroutines leaves an inconsistent inventory. Mitigation: explicit per-file disposition recorded in the implementation log — touched (upgraded to current schema) vs untouched (deferred to issue 08, with rationale). This makes the inconsistency visible and bounded rather than silent.

2. **Edit tool mechanical limits on large doctrine moves.** Pulling "Component Taxonomy" (10-category table), "Tailwind-Only Rule" prose, "Design Thinking", and "Frontend Aesthetics Guidelines" out of `SKILL.md` will require many discrete `Edit` operations because the `Edit` tool requires `old_string` to be unique in the file. Strategy: do large doctrine relocations by `Read` to capture the full text, `Write` the new library file with the captured text, then a single `Edit` against the original `SKILL.md` to delete the relocated block (with enough surrounding context to make `old_string` unique). This is two operations per doctrine block, not many.

3. **Frontmatter library-loading silent demotion on `design-create-mockup`.** The four `default_load: true` libraries plus `_schema_version` and `context_loading.mode: legacy_full` must survive the manifest rewrite verbatim. Risk: a YAML reformat that "modernizes" the manifest accidentally changes the loading semantics. Mitigation: capture the existing `libraries:`, `context_loading:`, and `_schema_version` blocks verbatim before the SKILL.md rewrite, paste them into the new manifest unchanged, and run a YAML-level diff on those three blocks specifically as a pre-commit check.

4. **Mockup→components checkpoint is not enforceable by tooling.** The six-condition checkpoint is mechanical, but it is not enforced by a hook or a gate. Mitigation: the workstream commit message between Workstream 1 and Workstream 3 must list each of the six conditions and its pass/fail state. This puts the checkpoint into the audit trail. The checker reviewing `C-ready` looks for that commit message.

5. **The paper-handoff routing exercise can be gamed.** Recording "I walked it and it routed correctly" without actually working through the input-presence logic is a silent quality leak. Mitigation: the `direct-mode-handoff-walk.md` artifact must show the actual `use when` text being matched against the input set, not just a yes/no answer. The checker can re-run the routing logic from the recorded inputs.

6. **Verbatim-relocation discipline degrades under fatigue.** Long migrations make implementers paraphrase to "improve clarity." Mitigation: the per-procedure `grep -F` check from Recommended Direction item 3 is mechanical and fast. The relocation table's Verification column carries a literal grep result for each procedure. The discipline is enforced by checklist, not by willpower.

7. **Workstream commits may bisect awkwardly.** If Workstream 1 lands a partial migration and Workstream 3 fails, `git bisect` against a regression in `design-create-mockup` would bisect to a transitional state. Mitigation: each workstream commit is self-consistent (scanner passes, typecheck passes, framework verify passes) — bisect lands on a good state, not a partial state. The cost is six discrete commits instead of one. This is the right cost for the blast radius reduction.

8. **Out-of-scope blueprint references discovered mid-migration may tempt scope expansion.** Workstream 4 audits blueprint and workflow doc references; if a blueprint phase still uses singular `subroutine: <id>` against either design skill, the temptation is to fix it inline. The planning brief is explicit: observational-only, record as dependency finding. Mitigation: a single bullet at the top of the implementation phase brief reminding the implementer that blueprint rewrites belong to issue 03 or 08, plus a hard rule that any blueprint edit aborts the workstream commit.

9. **Scanner false negatives on `singular_residue`.** The scanner regex for singular-residue may miss creative formulations (e.g., commented-out `subroutine:` lines, prose that mentions "the subroutine" without the YAML colon). Mitigation: after Workstream 4's scanner run, also `Grep` both skill trees for the literal token `subroutine:` (singular YAML key) and for the literal phrase `subroutine required` to catch any HALT reason code residue.

10. **Concurrent edits on the worktree branch.** This issue's worktree is on `worktree-06-design-skill-migrations`. Other agents or sessions could push to the branch between workstream commits. Mitigation: each workstream commit is preceded by `git fetch origin && git status --short` from the worktree to confirm no upstream divergence. If divergence is detected, stop and reconcile before continuing.

# Simpler Alternative

A genuinely simpler implementation path exists: collapse Workstream 1 and Workstream 3 into a single workstream, do both skill migrations as one commit, and run the cross-skill verification once at the end.

I do not recommend this. The planning brief explicitly mandated the sequenced order and the mechanical checkpoint between the two skills; collapsing the workstreams discards Codex's safety control without paying down any complexity. The complexity claimed by the simpler path is "fewer commits to write" — but each commit is small (scoped to one workstream) and the workstream boundary is the diagnosis surface. A single combined commit is harder to bisect, harder to review, and provides no protection if the second skill's migration uncovers an issue with the first skill's pattern.

A second, narrower simplification is real and worth taking: do **not** create the `direct-mode-handoff-walk.md` artifact as a separate file if the workstream commit message already records the four paper-handoff routes (one per skill mode) in its body. Recording the route in the commit message keeps the audit trail in `git log`, does not add an implementation-phase artifact that survives merge, and reaches the same checker-inspectable outcome. The cost is that the commit message is longer; the saving is one fewer file to maintain. I lean toward this narrower simplification.

A third candidate simplification — using a script to perform the verbatim-relocation diff rather than manual `grep -F` — is not worth it. The script would have to enumerate every named procedure block and its line ranges, which is itself the work the implementer is doing manually. Automating it does not save effort; it just relocates the effort into script-debugging.

# Checklist

## Workstream 0 — Pre-implementation inventory and synthesis-driven plan rewrite

- [ ] Synthesize `implementation/plan.md` to match the planning brief: encode all six workstreams from `planning/plan.md`, the per-workstream ordered steps, the verification gates, the regression checklist, and the rollout notes. The current 10-step "Ordered Execution Plan" is replaced wholesale.
- [ ] Run `bun run skills:scan --json > issues/skill-shape-migration/I-draft-06-design-skill-migrations/implementation/baseline-scanner.json`. Confirm both `design-create-mockup` and `design-create-components` appear with their current `singular_residue` finding lists. This file is the closed-inventory anchor.
- [ ] Build the four-column obligation relocation table for `design-create-mockup` first, save under `implementation/relocation-mockup.md`. Columns: `Current obligation | Keep in SKILL.md | Move to subroutine | Verification`. Verification column lists the `grep -F` literal text used to confirm verbatim relocation.
- [ ] Build the same table for `design-create-components`, save under `implementation/relocation-components.md`.
- [ ] For each skill, list every existing subroutine file and its current frontmatter schema. Mark each as "touched" (will be edited in this issue) or "untouched" (deferred to issue 08 schema cleanup). Save under `implementation/subroutine-disposition.md`.
- [ ] `Grep` both `SKILL.md` files and both `kit/` trees for `HALT:`, `BLOCKING`, `Gate`, `Census`, `Independence Test`. Add each named safety check to the relocation table with default owner subroutine pre-assigned per the planning brief.
- [ ] `Grep` both `SKILL.md` files and both manifests for the literal token `subroutine:` (singular YAML key). List every occurrence in the relocation table.

## Workstream 1 — `design-create-mockup` migration (one commit)

- [ ] `Read` `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` once. Capture its frontmatter shape, section structure, and prose conventions as the schema template.
- [ ] `Read` `.claude/skills/design-create-mockup/SKILL.md`. Identify the line ranges of every procedure, doctrine block, and validation gate the relocation table moves.
- [ ] Capture verbatim text for each relocation target by `Read`-ing the legacy file and copying the literal text into the new file. Verify by running `git show HEAD:.claude/skills/design-create-mockup/SKILL.md` against the captured text — the captured text must appear as a literal substring of the legacy file.
- [ ] Create `subroutines/phases/whole-skill-homepage-variants.md` with the captured Step 0 → Step 8 homepage flow as inline procedure. Frontmatter matches the proof-case template. `use when` text: "homepage variant exploration when chosen_variant_path and composition_maps_path are both absent".
- [ ] Create `subroutines/phases/whole-skill-page-mockups.md` with the captured Page Mockups Mode prep → build → finalize procedure as inline single-agent procedure. Frontmatter matches the proof-case template. `use when` text: "page mockups composition when chosen_variant_path and composition_maps_path are both present".
- [ ] Exception only: if live inventory inspection during the relocation table build proved an existing phase subroutine provides equivalent unambiguous mode selection, reuse that route and skip the duplicate file. Record the reuse decision in `implementation/subroutine-disposition.md` with one-line rationale.
- [ ] Create skill-local `libraries/aesthetic-doctrine.md` with captured "Design Thinking" and "Frontend Aesthetics Guidelines" prose. No framework-wide consolidation.
- [ ] Create skill-local `libraries/variant-html-template.md` (or `kit/pattern-mockup-template.html` if more appropriate) with captured "HTML Format" template.
- [ ] Push captured Validation Checklist gates verbatim into default owners. Override allowed only with one-line rationale recorded in `implementation/relocation-mockup.md` Verification column:
  - Per-Variant Validation → `subroutines/build/variant-builder.md` plus `subroutines/finalize/variant-assembler.md`.
  - Photo Path Resolution containment check → `subroutines/build/variant-builder.md`.
  - Photo Treatment Deliverable → `subroutines/finalize/variant-assembler.md`.
  - Industry Research checks → `subroutines/prep/variant-planner.md` plus `subroutines/research/industry-trends.md`.
- [ ] For every touched subroutine body: confirm frontmatter matches proof-case schema; confirm the body contains no inspection of `handoff.subroutines` (leaf-executor rule); confirm no `Task`/`Agent` spawn against another skill.
- [ ] Move "Three-Phase Parallel Flow" orchestrator-flow prose to `kit/orchestration.md` (or to the relevant blueprint phase frontmatter — record the destination decision in `implementation/relocation-mockup.md`).
- [ ] Move the "Page Mockups Mode" mode-discrimination table out of `SKILL.md` into `kit/mode-discrimination.md` or into the two whole-skill subroutine bodies.
- [ ] Rewrite `SKILL.md` to the proof-case shape: slim frontmatter, one-line purpose, startup contract paragraph, `## Subroutines` catalog with all required columns (id, purpose, use when, multi-fit, key inputs, key outputs), `## Dispatch and Local Planning` referencing `_shared/common-boilerplate.md` anchors, `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources`.
- [ ] Pin the `libraries:` block verbatim with all four `default_load: true` entries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`). Pin `_schema_version` and `context_loading.mode: legacy_full` unchanged.
- [ ] YAML-level diff the new `libraries:`, `context_loading:`, and `_schema_version` blocks against `git show HEAD:.claude/skills/design-create-mockup/SKILL.md` extracted equivalents. They must be byte-identical aside from comment whitespace.
- [ ] Update the `inputs:` manifest. Replace singular `subroutine` with plural `subroutines` in `inputs.optional`. Rewrite every `variants:` `when:` clause to use `subroutines: ["<id>"]`.
- [ ] Resolve the non-contract `subroutine_inputs:` block by relocating each entry's contents into the corresponding subroutine body's Inputs section, then deleting the `subroutine_inputs:` block from the manifest. Confirm the issue 03 manifest validator accepts the rewritten shape.
- [ ] Verify on-disk `SKILL.md` line count ≤ 500. Record post-migration count in the workstream commit message.
- [ ] Verbatim-relocation verification: for each relocated procedure, run `grep -F "<first non-trivial sentence>"` against the new owner file. Pass = literal hit. Fail = paraphrase, fix and re-verify.
- [ ] Run `bun run skills:scan --json`. Confirm `design-create-mockup` shows `size: ok`, `exempt_via: null`, zero `singular_residue` findings.
- [ ] Run `bun run hooks:typecheck`. Confirm exit 0.
- [ ] Run `bun run framework:verify`. Confirm exit 0.
- [ ] Update `issues/skill-shape-migration/README.md` `## Migration Status` row for `design-create-mockup`: status `migrated`, line-budget `-`.
- [ ] Commit. Commit message body lists each relocation table row with verbatim verification result. Include the post-migration line count.

## Workstream 2 — Mockup→components checkpoint (no commit; gate before Workstream 3)

All six conditions must hold before Workstream 3 starts:

- [ ] `bun run skills:scan --json` reports `design-create-mockup` with `size: ok` and `exempt_via: null`.
- [ ] Same scan reports zero `singular_residue` findings against any file inside `.claude/skills/design-create-mockup/`.
- [ ] Both whole-skill phase subroutines (or validated reuse equivalent) exist on disk and appear in the `## Subroutines` catalog with non-empty mutually-exclusive `use when` text on `chosen_variant_path` + `composition_maps_path` presence.
- [ ] Four `default_load: true` libraries survive verbatim in the migrated frontmatter; `_schema_version` and `context_loading.mode` unchanged.
- [ ] Migrated `SKILL.md` line count recorded in the Workstream 1 commit message and ≤ 500.
- [ ] Paper-handoff routing recorded: `chosen_variant_path` + `composition_maps_path` present → `phases/whole-skill-page-mockups`; both absent → `phases/whole-skill-homepage-variants`. Recording goes either to `implementation/direct-mode-handoff-walk.md` or directly into the Workstream 5 commit message.

## Workstream 3 — `design-create-components` migration (one commit)

- [ ] `Read` `.claude/skills/design-create-components/SKILL.md`. Identify the line ranges of every procedure, doctrine block, and validation gate the relocation table moves.
- [ ] Capture verbatim text for each relocation target by `Read`-ing the legacy file. Verify against `git show HEAD:.claude/skills/design-create-components/SKILL.md`.
- [ ] Create `subroutines/phases/whole-skill-default.md` with the captured Step 0 → Step 9 procedure as inline single-agent procedure (handoff load, business data discovery, photo inventory load, input validation, variant read, token read, content-driven section inventory, IA navigation cross-reference, gap analysis, image-eligibility classification, component-library construction, component-map generation, content specimen, validation gates, log write). Frontmatter matches proof-case template. `use when` text: "full design component library extraction or omitted-target whole-skill default path".
- [ ] Create skill-local `libraries/component-taxonomy.md` with captured 10-category Atomic Design table and category assignment rules.
- [ ] Create skill-local `libraries/tailwind-rule.md` with captured Tailwind-Only Rule prose.
- [ ] Create skill-local `libraries/naming-convention.md` (or fold into `kit/contracts.md`) with captured Naming Convention table and design-vs-Astro terminology.
- [ ] Create skill-local `libraries/aesthetic-doctrine.md` with captured "Design Thinking" and "Frontend Aesthetics Guidelines" prose. No framework-wide consolidation; cross-skill consolidation deferred to issue 08.
- [ ] Push captured Validation Checklist gates verbatim into default owners. Override allowed only with one-line rationale in `implementation/relocation-components.md` Verification column:
  - Tailwind Utility Gate → `subroutines/build/component-construction.md`.
  - Content Shape Coverage Gate → `subroutines/build/component-construction.md` or `subroutines/analysis/gap-analysis.md`.
  - IA Navigation Coverage Gate → `subroutines/analysis/gap-analysis.md`.
  - Image Variants Independence Test → `subroutines/build/component-construction.md`.
  - Paragraph Census → `subroutines/validation/visual-validation.md`.
  - Photo Integration checks → `subroutines/validation/visual-validation.md`.
- [ ] For every touched subroutine body: confirm frontmatter matches proof-case schema; confirm no inspection of `handoff.subroutines`; confirm no `Task`/`Agent` spawn against another skill.
- [ ] Rewrite `SKILL.md` to the proof-case shape (same structure as Workstream 1). Reference `libraries/component-taxonomy.md`, `libraries/tailwind-rule.md`, `libraries/aesthetic-doctrine.md` from `## Universal Rules`.
- [ ] Update the `inputs:` manifest. Replace the singular `subroutine` optional input with plural `subroutines` (type: array, description aligned with the proof case). Rewrite every `variants:` `when:` clause from `subroutine: "<id>"` to `subroutines: ["<id>"]`. Confirm the issue 03 manifest validator accepts the rewritten shape.
- [ ] Verify on-disk `SKILL.md` line count ≤ 500. Record post-migration count in the workstream commit message.
- [ ] Verbatim-relocation verification: same `grep -F` discipline as Workstream 1.
- [ ] Run `bun run skills:scan --json`. Confirm `design-create-components` shows `size: ok`, `exempt_via: null`, zero `singular_residue` findings against the skill tree.
- [ ] Run `bun run hooks:typecheck`. Confirm exit 0.
- [ ] Run `bun run framework:verify`. Confirm exit 0.
- [ ] Update `issues/skill-shape-migration/README.md` `## Migration Status` row for `design-create-components`: status `migrated`, line-budget `-`.
- [ ] Commit. Commit message body lists relocation verification result and post-migration line count.

## Workstream 4 — Cross-skill verification and observational blueprint audit (one commit)

- [ ] Run `bun run skills:scan --json` from repo root. Confirm both skills appear with `size: ok` and `exempt_via: null`. Confirm zero `singular_residue` or `legacy_shape` shape findings against either skill's tree.
- [ ] Run `bun run hooks:typecheck`. Confirm no regressions.
- [ ] Run `bun run framework:verify`. Confirm exit 0.
- [ ] `Grep` `.claude/workflow/` and all blueprint files for both skill names. List every reference. For each reference, classify: in-scope (used by migrated manifests for validation) or out-of-scope (broader blueprint usage).
- [ ] Fix in-scope references to use plural `subroutines:` shape. Record out-of-scope references as dependency findings against the blueprint's owning issue (issue 03 or issue 08). Save findings under `implementation/blueprint-audit-findings.md`.
- [ ] Confirm `## Subissue Status` row for issue 06 in `issues/skill-shape-migration/README.md` is current.
- [ ] Re-`Grep` the framework for `subroutine:` (singular YAML key) referencing either design skill in any non-test surface. Confirm zero remaining hits inside either skill's tree (kit/, libraries/, subroutines/, SKILL.md).
- [ ] Re-`Grep` for the literal phrase `subroutine required` (HALT reason code residue). Confirm zero hits in either skill tree.
- [ ] Commit. Commit message body lists the audit findings file path, the residue grep results, and the cross-skill verification results.

## Workstream 5 — Direct Mode preservation gates (one commit)

- [ ] Construct paper handoff for `design-create-components` with `handoff.subroutines` omitted and `handoff.objective` populated (e.g., "extract component library for landing page"). Walk the local-planning branch on paper. Confirm planner picks `phases/whole-skill-default.md` without ambiguity.
- [ ] Construct paper handoff #1 for `design-create-mockup` with `handoff.subroutines` omitted, `chosen_variant_path` + `composition_maps_path` both absent, and `handoff.objective` populated (e.g., "explore homepage variants for finance vertical"). Confirm planner picks `phases/whole-skill-homepage-variants.md`.
- [ ] Construct paper handoff #2 for `design-create-mockup` with `handoff.subroutines` omitted, `chosen_variant_path` + `composition_maps_path` both present, and `handoff.objective` populated (e.g., "compose page mockups from chosen variant"). Confirm planner picks `phases/whole-skill-page-mockups.md`.
- [ ] Confirm `SKILL.md` for both skills records the chosen plan and rationale in the execution log even when the plan is empty (whole-skill path). This is a `SKILL.md` instruction-text check, not a runtime check.
- [ ] Confirm neither `SKILL.md` HALTs with `INVALID_HANDOFF: subroutine required` when `handoff.subroutines` is omitted. The HALT path is reserved for `NEEDS_CLARIFICATION` when the objective is genuinely unparseable.
- [ ] Either record all three paper-handoff walks in `implementation/direct-mode-handoff-walk.md` (recording each handoff's `Inputs given` / `Local plan generated` / `Subroutine selected` / `Rationale` blocks), or record them inline in the Workstream 5 commit message body. Pick one, not both.
- [ ] Commit. Commit message body confirms all three routes resolved correctly and references the paper-handoff walk recording (file path or inline body).

## Post-migration cleanup

- [ ] Issue root prefix advances `I-draft → I-synth → I-ready → C-ready` along the workflow as the consult/check loop progresses. Each transition is applied in both the worktree and the main checkout per the Issue State Sync Rule.
- [ ] On final merge (D-merge), remove the implementation artifacts (`baseline-scanner.json`, `relocation-mockup.md`, `relocation-components.md`, `subroutine-disposition.md`, `blueprint-audit-findings.md`, `direct-mode-handoff-walk.md`) along with the issue folder per the umbrella close rule.

## Rebuttal Addendum

Codex's implementation position and mine agree on the substance — both treat the migration as preservation work, both rely on the synthesized planning brief as the contract, both demand mockup-first sequencing with the mechanical checkpoint, both pin verbatim gate preservation, both keep doctrine skill-local, both gate acceptance on scanner output. The disagreements are about execution mechanics that Codex left open and my position commits to. Where Codex pulls toward "what must hold at the end," my position pulls toward "how the implementer gets there step by step." Both shapes deserve to land in the synthesized brief.

### Where Codex's position improves on mine and the synthesis should adopt it

1. **Named output-file contracts as verbatim preservation targets.** Codex names `_component-library.html`, `_component-map.json`, and `_component-notes.md` as specific output-contract artifacts whose language must survive the components migration verbatim. My position handles output contracts only abstractly via the "verbatim relocation" principle. The synthesis should adopt Codex's three filenames into the Workstream 3 checklist as explicit preservation targets, with the relocation table's Verification column showing a `grep -F` literal hit on each filename in the new owner subroutine. Equivalent named artifacts for `design-create-mockup` (`<vertical>/variants/<n>.html`, `motion.json`, `composition-map.json`, etc.) should be pulled from the legacy `SKILL.md` and added to the Workstream 1 checklist with the same discipline.

2. **`INVALID_HANDOFF: subroutine required` named as the Direct Mode regression symptom.** Codex's Risk #4 explicitly names the legacy HALT reason code that conflicts with the issue 01 plural contract. My position has this buried in Workstream 5 ("confirm neither `SKILL.md` HALTs with `INVALID_HANDOFF: subroutine required` when `handoff.subroutines` is omitted"). Naming the reason code at the top of the risks list — as Codex does — makes the regression check unmissable. The synthesis should promote it from a Workstream 5 verification bullet into a top-level risk and a top-level Workstream 0 inventory item (i.e., grep both `SKILL.md` files for `INVALID_HANDOFF: subroutine required` and explicitly require its removal).

3. **"Preservation migration with mechanical gates" as the framing sentence.** Codex's position opens with this clean framing. My position opens with "four moving parts the planning brief did not specify." Codex's framing is more memorable and more accurately describes the implementer's mental model. The synthesis should adopt Codex's framing as the implementation-phase one-liner.

### Where Codex's position is too soft and the synthesis should hold my line

1. **Edit order within a single skill is unspecified.** Codex's Recommended Direction sequences the workstreams (inventory → mockup → checkpoint → components → verify) but is silent on the order of edits *within* a single skill. The implementer can land manifest-first, SKILL.md-first, or subroutine-bodies-first, and each order produces different failure modes during the work. My position commits to subroutine-bodies-first → SKILL.md → manifest because it keeps the manifest validator and the catalog-vs-on-disk-paths consistent at every intermediate state. This is genuinely an execution-grade decision and the synthesis should keep my answer named, not deferred to implementer judgment.

2. **Commit boundary policy is missing.** Codex's checklist is flat — 24 bullets without commit-boundary annotations. Without a commit policy, the implementer either lands one giant commit (poor bisect surface, hard checker review) or makes ad-hoc commits at fatigue points (no audit guarantee that any intermediate state was self-consistent). My position commits to one commit per workstream, with each commit passing scanner + typecheck + framework verify before landing. The synthesis must have a named policy here. (See item below in "where I should pull back" — six commits may be too many; four is likely the right number.)

3. **Verbatim verification mechanics are unspecified.** Codex's Recommended Direction item 4 says "literal preservation: gate names, HALT reason codes, BLOCKING wording, and schema/output terms should not be paraphrased away" — but does not name the mechanical check that proves preservation. This is exactly the soft framing the planning round retired ("preserve output quality" → "Tailwind Utility Gate at `build/component-construction.md`"). My position commits to a concrete check: extract the legacy block via `git show <pre-impl-snapshot>:.claude/skills/<skill>/SKILL.md | sed -n '<start>,<end>p'`, then `grep -F` the first non-trivial sentence against the new owner file, capturing the result in the Verification column. The synthesis should keep the mechanical check named, not the principle alone.

   - **Refinement to my own position triggered by writing this rebuttal:** my Recommended Direction item 3 says "before any edit, the legacy `SKILL.md` content is recoverable via `git show HEAD:`." That is correct only at Workstream 0. Once Workstream 1 lands, `git show HEAD:` would already reflect the migrated mockup state. The verification commit must reference a stable pre-implementation snapshot — either `git merge-base origin/main HEAD` or an explicit tag captured during Workstream 0 (e.g., `git tag pre-issue-06-snapshot HEAD` at Workstream 0 start). The synthesis should name the snapshot mechanism explicitly so the verbatim check works for both Workstream 1 and Workstream 3.

4. **Subroutine body schema is not pinned.** Codex's position does not commit to a schema template for new subroutine bodies. My position pins to `dev-build-astro/subroutines/phases/whole-skill-default.md` as the verbatim template, with a scope-bounded upgrade rule (touched-only). This avoids two failure modes: (a) the implementer inventing a fresh schema that diverges from the proof case, and (b) silent inconsistency between newly-written and pre-existing subroutine bodies. The synthesis should keep my answer named.

5. **`subroutine_inputs:` block resolution is unspecified.** Codex's checklist says "resolve `subroutine_inputs:`" without naming the mechanism. The two real options are: fold each entry into `variants:` `when:` clauses (manifest-only fix), or relocate each entry's contents into the corresponding subroutine body's Inputs section (subroutine-body fix). My position commits to the second because subroutines should declare their own inputs in their own bodies (subroutine-as-execution-procedure principle), and the manifest's job is dispatch metadata only. The synthesis should keep this answer named, not deferred.

6. **Implementation artifact locations are unspecified.** Codex says "save the two target skills' findings as the closed residue inventory" without naming the file path. My position commits to `issues/skill-shape-migration/I-draft-06-design-skill-migrations/implementation/baseline-scanner.json`, with parallel artifacts (`relocation-mockup.md`, `relocation-components.md`, `subroutine-disposition.md`, `blueprint-audit-findings.md`, optionally `direct-mode-handoff-walk.md`). Naming the artifact paths makes the implementation log discoverable and gives the eventual `C-ready` checker a fixed audit surface. The synthesis should keep the named artifact paths.

7. **Pre-commit verification gate is not specified per workstream.** Codex's verification block runs at the very end (item 5: "Verify through scanner, typecheck, framework verification"). My position runs scanner + typecheck + framework verify before every workstream commit. End-of-migration verification catches problems too late — by then the diagnosis cost is high and the rollback cost (reverting four commits) is even higher. Per-commit verification catches problems while the failing workstream is still hot. The synthesis should keep per-commit verification.

### Where Codex's narrowing is fair and I should pull mine back

1. **Six commits is probably too many.** My position counts six commits (one per workstream). Codex's flat checklist implicitly suggests fewer. On reflection, Workstream 4 (cross-skill verification + observational blueprint audit) and Workstream 5 (Direct Mode preservation gates) are mostly verification surfaces. Their blast-radius isolation value is low — if either one finds a real issue, it points back at Workstream 1 or Workstream 3, which are already merged. Folding W4+W5 into a single tail commit keeps the audit trail (commit message body lists all the verification results) without paying for two separate commits.

   The right count is four commits: (1) Workstream 0 inventory + Workstream 1 mockup migration combined — both inside one commit because Workstream 0 is a few-minutes-of-scanner-and-grep prep that does not warrant its own commit; (2) Workstream 2 is a no-commit checkpoint pause (the conditions are evaluated against the Workstream 1 state, no new files needed); (3) Workstream 3 components migration; (4) Workstream 4 + Workstream 5 verification + Direct Mode gates combined. This refines my position from six commits to four.

2. **Flat checklist organization may be more usable than nested.** My checklist is grouped by workstream (Workstream 0/1/2/3/4/5 with sub-bullets). Codex's checklist is flat (24 bullets). For an implementer working through the migration linearly, the flat shape is easier to tick off because each bullet is a single action. The workstream grouping helps with mental model and review, but it can hide a single forgotten bullet inside a deep workstream tree. The synthesis should keep the workstream grouping for the structural clarity (each workstream commits separately) but ensure each bullet inside a workstream is a single executable action with no further nesting. My current checklist mostly satisfies this; the synthesis should normalize any sub-sub-bullets into top-level bullets within their workstream.

3. **The mockup paper-handoff artifact may not need its own file.** My Simpler Alternative section already conceded this: recording the paper-handoff walks in the Workstream 4+5 tail commit body (instead of a separate `direct-mode-handoff-walk.md` file) reaches the same checker-inspectable outcome with one fewer artifact. Codex's position does not name an artifact at all, which implicitly votes for "in commit message body." The synthesis should adopt the commit-message-body approach and drop `direct-mode-handoff-walk.md` from the named-artifact list. The relocation tables and the scanner baseline JSON still live as files because they are too long for a commit message.

### Net synthesis position

The synthesized implementation brief should keep Claude's specificity (edit-order-within-skill, commit-boundary policy with the four-commit refinement, mechanical verbatim verification with pre-implementation snapshot, named subroutine body schema, named `subroutine_inputs:` resolution, named implementation artifact paths, per-commit verification gate) and incorporate Codex's framing improvements (Codex's "preservation migration with mechanical gates" opening, Codex's named output-file contracts as verbatim preservation targets, Codex's promotion of `INVALID_HANDOFF: subroutine required` to a top-level risk and a Workstream 0 inventory item). The two positions are not in real conflict; they differ on grain size and framing. The synthesis should land at Claude's grain size for execution mechanics, and at Codex's grain size for framing and named preservation targets.

I do not see any user-decision fork remaining. The synthesis can finalize `## Decision` directly without escalation.

## Counter-Rebuttal

The user explicitly requested a deeper debate round. Codex's `## Rebuttal Addendum` accepts the substance of Claude's position (artifacts as the closed contract, scanner-baseline JSON, `subroutine_inputs:` relocation into subroutine bodies, touched/untouched schema disposition, mechanical verbatim verification, inspectable Direct Mode paper-handoff evidence) and pushes back on six over-prescriptions in my position. The pushbacks are mostly correct. The counter-rebuttal concedes five of the six in full, refines the sixth, and adds one refinement of my own that the rebuttals have not yet pinned down: the mockup checkpoint must remain a hard gate against Workstream 3 even when commit boundaries are removed.

### Convergence acknowledgment

Codex's rebuttal explicitly accepts: scanner-baseline JSON as implementation artifact; `subroutine_inputs:` resolution by relocation into subroutine bodies (not `variants:` expansion); touched/untouched subroutine schema disposition file; mechanical verbatim verification (not reviewer vibes); inspectable Direct Mode paper-handoff evidence. The synthesizer should treat all of those as settled and pull them in verbatim from my position.

The substantive disagreements have collapsed to grain-size and ergonomics. Codex is the better-grain side on five of six points below; my position is over-prescribed on git topology, framework-verify cadence, edit-order rigidity, schema upgrade conditionality, verbatim-verification recipe, and artifact-cleanup wording.

### Where Codex's rebuttal is correct and the synthesis should adopt

1. **Drop the commit-boundary requirement; replace with artifact-boundary requirement.** Codex is right that the consult/implement contract should be about file changes and verification evidence, not git topology. The implementer may commit once at the end, four times per workstream, or ten times at fatigue points — the contract holds either way as long as the durable artifacts under `implementation/` reflect the migration's intermediate states. The synthesis should drop "one commit per workstream" entirely. The mockup checkpoint enforcement does not depend on commits (see refinement below).

2. **Soften the `framework:verify` cadence to Codex's three-gate proposal, with one refinement.** Codex is right that running `framework:verify` after every workstream is overkill — it duplicates verification cost without proportionally increasing confidence. The cadence should be:
   - After Workstream 0: capture `bun run skills:scan --json` baseline only.
   - After mockup migration: `bun run skills:scan --json` plus `bun run hooks:typecheck`, plus the mockup checkpoint conditions.
   - After components migration: `bun run skills:scan --json` plus `bun run hooks:typecheck`.
   - At cross-skill verification: full `bun run framework:verify`.
   - **Refinement Codex did not name**: also run `bun run framework:verify` at the mockup checkpoint, not only at the final cross-skill gate. The reason is that the checkpoint is where mockup migration mistakes would otherwise propagate into components migration. A manifest-validation regression caught at the checkpoint is contained; the same regression caught at cross-skill verification means components is already in flight against a broken upstream. The framework:verify run at the checkpoint is cheap insurance with high marginal value at exactly that gate.

3. **Drop the rigid edit-order invariant; keep it as a default with workstream-end validation.** Codex is right that "subroutine bodies first, then SKILL.md, then manifest" is too brittle. Frontmatter, catalog rows, and moved procedure text often need to be shaped together to keep references coherent. The synthesis should phrase it as: default order is subroutine bodies → SKILL.md → manifest, but the binding contract is workstream-end validation — at workstream commit (or at workstream-complete artifact, per the artifact-boundary refinement above), the catalog paths resolve to on-disk files, the manifest validates against the issue 03 schema, the scanner reports clean, and the typecheck passes. Intermediate ordering is implementer preference within those final-state guarantees.

4. **Schema upgrade for touched subroutines is conditional, not unconditional.** Codex is right that forcing schema upgrades for every touched subroutine broadens the diff and increases review noise. The minimal-diff principle applies: if a gate can be relocated into `build/component-construction.md` without changing that file's frontmatter, the schema upgrade is unnecessary. The touched/untouched disposition artifact should record the schema decision per file with one-line rationale. Three permissible decisions: "schema upgraded (frontmatter previously incompatible with new content)", "schema preserved (frontmatter compatible, no upgrade needed)", "schema deferred to issue 08 (file not touched in this issue)". This is the right control surface; mandating upgrades for touched files removes the control.

5. **Drop the `git show HEAD: | sed -n` line-range recipe; keep `grep -F` against destination.** Codex is right that line numbers drift during a long migration and that the invariant is language preservation, not the shell recipe. The relocation table only needs three stable anchors per row: the heading name, the first distinctive sentence (long enough to be unique), and the destination file. Verification is `grep -F "<first distinctive sentence>" <destination>` — pass = literal hit, fail = paraphrase, fix and re-verify. The `git show HEAD:` extraction was a specific way to recover the legacy text; once the implementer has the relocation table populated with the source headings and distinctive sentences (which they will during Workstream 0 inventory), the legacy `SKILL.md` stops being the verification source. The synthesis should keep mechanical verification (`grep -F` against destination) and drop the line-range extraction.

6. **Drop the artifact-cleanup checklist item; defer to the umbrella close rule.** My checklist's "Post-migration cleanup" section says "On final merge (D-merge), remove the implementation artifacts ... along with the issue folder per the umbrella close rule." Codex misread this as a pre-`C-ready` deletion, which would indeed remove review evidence too early. The wording is ambiguous enough that it should just be dropped — the umbrella close rule already covers issue-folder removal at `D-merge`, and the artifacts disappear automatically when the folder is removed. Adding a separate cleanup checklist item creates the false impression that the implementation phase owns the deletion. The synthesis should drop the cleanup section entirely; the umbrella close rule is the only artifact-lifecycle owner.

### Where I want to add one refinement Codex did not name

**The mockup checkpoint must remain a hard gate against Workstream 3, enforced by an artifact precondition.** Codex's rebuttal converts the commit-boundary contract into an artifact-boundary contract, which is correct in the abstract. But the mockup checkpoint specifically must keep its teeth — the planning brief and both rebuttal addendums agree that components migration cannot start until the mockup migration passes the six-condition checkpoint. Without a commit boundary, the enforcement mechanism becomes "implementer claims they checked," which is exactly the soft framing Codex's earlier round explicitly retired ("scanner exceptions are reduced" → "size: ok and exempt_via: null").

The refinement is mechanical: the components migration cannot start until `issues/skill-shape-migration/I-draft-06-design-skill-migrations/implementation/mockup-checkpoint-evidence.md` exists in the implementation folder with all six conditions named and their pass/fail state recorded:

- scanner JSON output for `design-create-mockup` showing `size: ok` and `exempt_via: null`;
- scanner JSON `singular_residue` finding list against `.claude/skills/design-create-mockup/` (must be empty);
- both whole-skill phase subroutine paths plus their `use when` text from the migrated catalog (mutually exclusive on `chosen_variant_path` + `composition_maps_path` presence);
- migrated frontmatter `libraries:` block excerpt showing all four `default_load: true` entries plus `_schema_version` and `context_loading.mode`;
- migrated `SKILL.md` line count with `wc -l` evidence;
- two paper-handoff routing walks (one per mode) with `Inputs given` / `Subroutine selected` / `Rationale`.

The artifact's existence with all six conditions populated is the gate. If any condition fails, the implementer fixes it in the mockup workstream before creating the file. The check-issue phase audits this file as the checkpoint evidence. This converts "implementer claims" into "implementer wrote it down with scanner output and inputs", which is the same enforcement strength as a commit-boundary requirement, but without prescribing git topology.

The same artifact pattern applies to the final cross-skill verification. The `cross-skill-verification-evidence.md` (or equivalent — name negotiable) records the final scanner output, typecheck result, framework:verify result, blueprint-audit findings, and Direct Mode paper-handoff routes for both skills. Its existence with all conditions populated is the issue-completion gate before the prefix advances to `C-ready`.

### Net counter-rebuttal position

Codex's rebuttal is right on five of six concrete pushbacks. The synthesis should:

- **Concede** the commit-boundary requirement (replace with artifact boundaries).
- **Concede** the framework:verify cadence to Codex's three-gate proposal, with one refinement: also run framework:verify at the mockup checkpoint.
- **Concede** the rigid edit-order invariant (default order with workstream-end final-state validation).
- **Concede** the unconditional schema upgrade for touched subroutines (conditional, recorded in disposition artifact).
- **Concede** the `git show HEAD: | sed -n` line-range recipe (drop the recipe; keep `grep -F` against destination, with relocation table recording the heading name and first distinctive sentence as stable anchors).
- **Concede** the artifact-cleanup checklist item (drop it; umbrella close rule owns artifact lifecycle).
- **Add** the artifact-precondition gate for the mockup checkpoint (`mockup-checkpoint-evidence.md` with six conditions named and populated) and the parallel cross-skill verification artifact, so the checkpoint enforcement strength survives the loss of commit boundaries.

The two positions converge on artifact-driven evidence as the implementation contract, with the synthesis keeping Codex's lower-friction mechanical gates and Claude's specificity around named gates, named files, and the artifact precondition for the mockup checkpoint. There is no remaining user-decision fork. The synthesis should finalize `## Decision` directly without escalation.

## Addendum Log

- 2026-04-27: Initial independent Claude implementation position written from `implementation/plan.md` (the pre-synthesis stub) and the synthesized sibling `planning/plan.md` plus live repo context. `implementation/codex.md` not read. Position is execution-mechanics-focused: per-skill commit boundaries, subroutine-bodies-first edit order within a skill, `git show HEAD:` based verbatim-relocation verification, scanner-baseline JSON as closed-inventory anchor, proof-case body schema as template for new subroutines, `subroutine_inputs:` block resolved by relocation into subroutine bodies (not by `variants:` expansion), paper-handoff exercise recorded as a commit-message or implementation artifact.
- 2026-04-27: Claude rebuttal addendum written. Read `claude.md`, `plan.md`, sibling `planning/plan.md`, and Codex's independent position in `codex.md` (above its Rebuttal Addendum). Did not read or answer Codex's rebuttal addendum. Adopts Codex's named output-file preservation targets and "preservation migration with mechanical gates" framing; holds Claude's edit-order, commit-boundary, mechanical verbatim verification, named subroutine body schema, named `subroutine_inputs:` resolution, named artifact paths, and per-commit verification gate; refines own commit count from six to four; refines verbatim verification snapshot to a captured pre-implementation tag rather than `git show HEAD:`; concedes paper-handoff artifact can be folded into commit message body.
- 2026-04-27: Claude counter-rebuttal written at user request for a deeper debate round. Read Codex's `## Rebuttal Addendum`. Concedes commit-boundary requirement, framework:verify cadence (with refinement: also run at mockup checkpoint), rigid edit-order invariant, unconditional schema upgrade, `git show HEAD: | sed -n` recipe, and artifact-cleanup checklist item. Adds artifact-precondition gate for mockup checkpoint (`mockup-checkpoint-evidence.md` with six conditions) so checkpoint enforcement strength survives the loss of commit boundaries.
- Placeholder created with the umbrella subissue.
