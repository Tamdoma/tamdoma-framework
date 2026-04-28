# Position

The two oversized skills must be migrated using the same shape proven by `dev-build-astro` (290 lines, issue 05) and the two design skills (184 / 183 lines, issue 06): `SKILL.md` keeps universal rules, startup, dispatcher, catalog; obligation-bearing prose is relocated into `subroutines/<partition>/<name>.md` files; whole-skill Direct Mode routes are concrete `phases/whole-skill-*` subroutines; the singular `subroutine` field is removed in favor of the plural `subroutines` array; tracker and scanner are updated atomically with the move.

The two skills are not symmetric. `test-audit-technical-seo` already has a deep subroutine catalog (17 files across `planning/`, `validation/`, `prep/`, `batch/`, `finalize/`) and a four-mode controller (`setup`, `crawl`, `planning`, `validation`) baked into the SKILL body. Migration here is mostly relocation plus per-mode `phases/` subroutines to preserve Direct Mode for each mode without growing the user mental model. `meta-create-skill` has only two subroutines (`semantic/description-generation`, `validation/placeholder-scanning`) and a single deliverable per run, but its 13-step authoring pipeline lives entirely in SKILL.md prose. Migration here means choosing the smallest set of new partitions that lets `phases/whole-skill-default` run inline while keeping the prose authoritative inside named subroutines.

Issue 06's done evidence is the contract for "do not delete obligations": whole-skill procedures must be restored verbatim at the destination, orchestration-flow prose moves to `kit/orchestration.md` (not deleted), relocation tables must include anchors, and any context-loading rationale must be recorded. The same standard applies here.

# Recommended Direction

## Shape decisions

`test-audit-technical-seo`:
- Keep the existing partitions: `planning/`, `validation/`, `prep/`, `batch/`, `finalize/`.
- Add a new `phases/` partition with one subroutine per mode:
  - `phases/whole-skill-setup` (S1-S4 from current SKILL.md)
  - `phases/whole-skill-crawl` (C1-C2)
  - `phases/whole-skill-planning` (P0-P6, including the LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch matrix)
  - `phases/whole-skill-validation` (V1-V10, environment detection, implementation verification)
- The four modes feed each other through on-disk artifacts (`seo/<site-slug>/...`, planning deliverables, prior_meta_mapping). They are independent phase subroutines, not chained dispatchers.
- Partitioned `## Subroutines` catalog gets every existing leaf plus the four new phase rows. Catalog uses the canonical six-column shape `id | purpose | use when | multi-fit | key inputs | key outputs`.
- SKILL.md retains: frontmatter (with cleaned inputs), startup contract, catalog, dispatch + local-planning paragraph, universal rules table, prohibited operations table, sources. Mode-detection prose moves into `kit/orchestration.md` (reference, not execution).

`meta-create-skill`:
- Add a new `phases/` partition with `phases/whole-skill-default` carrying the full 13-step pipeline.
- Add a small set of named subroutines that genuinely deserve to be addressable on their own:
  - `prep/scope-fit-validation` (Step 1 + Scope Fit Gate)
  - `prep/shape-decision` (Step 0.5 whole-skill vs. partitioned)
  - `build/skill-skeleton` (Step 3 + Step 6 folder structure, both whole-skill and partitioned cases)
  - `build/catalog-population` (Step 6.5 catalog table population)
  - `build/dispatch-section` (Step 6.6 Direct Mode + dispatch paragraphs)
  - `finalize/qa-rule-pack` (Step 13 stub QA rule pack)
  - `finalize/handoff-prep` (Step 11 + Step 12 discoverability check)
  - `validation/discoverability-check` (Step 12, optional separate addressable surface)
  - keep existing `semantic/description-generation` and `validation/placeholder-scanning`
- Resist over-partitioning: if a step is two sentences and only ever runs as part of the whole pipeline, leave it inline inside `phases/whole-skill-default`. The 13 steps do not have to become 13 subroutines.
- SKILL.md retains: frontmatter (with cleaned inputs), startup contract, catalog, dispatch + local-planning paragraph, "When This Skill Is Used" + "When NOT to Use" universal rules, prohibited operations, sources. The 13-step `## Process` block is removed from SKILL.md and re-homed inside `phases/whole-skill-default`.

## Frontmatter cleanup (both skills)

- Remove the singular `subroutine` input from `inputs.optional`.
- Add `subroutines` (plural array) to `inputs.optional` with the canonical description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
- Remove the `## Subroutines` two-column table; replace with the six-column catalog table.
- Remove the legacy `Subroutine Dispatcher: When invoked with subroutine: [partition]/[name]...` block.
- Remove the legacy `If no subroutine is provided, HALT: INVALID_HANDOFF: subroutine required` line. The plural-aware contract delegates to local planning when the array is omitted/empty.
- For `test-audit-technical-seo`, the per-scope `inputs.variants` block stays — those are input requirements per scope, independent of dispatch.

## Local-planning rules (both skills)

For `test-audit-technical-seo`, local planning resolves from `handoff.objective` plus inputs:
- `scope: setup` -> `phases/whole-skill-setup`
- `scope: crawl` -> `phases/whole-skill-crawl`
- `scope: planning` -> `phases/whole-skill-planning`
- `scope: validation`, `full`, `crawl-only`, `architecture-only`, `security-only` -> `phases/whole-skill-validation`
- Empty/missing scope with no other signal -> `HALT: NEEDS_CLARIFICATION`

For `meta-create-skill`, local planning resolves to `phases/whole-skill-default` whenever the required name + description + output-type + process-steps + validation-checks inputs are present. Targeted subroutine selection is reserved for re-running individual steps against a partially-built skill (rare, but valid).

The internal LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch in `phases/whole-skill-planning` is a deterministic in-phase computation, not an external local plan. The phase subroutine reads each selected `subroutines/planning/<name>.md` file inline. This matches the design migration pattern where `phases/whole-skill-default` reads sibling subroutine files inline rather than spawning new Tasks.

## Tracker + scanner mechanics

- During implementation: flip both rows to `in-migration` with the current line counts as `line-budget` to avoid scanner-blocking growth-during-migration. After completion: flip both to `migrated` with `line-budget: -`.
- Update `issues/skill-shape-migration/README.md` `## Migration Status` and the `## Subissue Status` row for issue 07 in the same change.
- The implementation pass must run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` and confirm zero exit codes. Both target skills must report COMPLIANT in the scanner output.

## Self-test for `meta-create-skill`

Because this skill is the generator, the implementation must regression-test it by generating two trial skills against the migrated body:
- one whole-skill-shape skill (e.g., a throwaway `test-meta-trial-whole/`) — confirm the generator emits the canonical shape, plural `subroutines` field, and no singular residue
- one partitioned-shape skill (e.g., a throwaway `test-meta-trial-partitioned/`) — confirm the generator emits the catalog, dispatch paragraph, and `phases/whole-skill-default`
- Delete the trial skills before merge. Record the trial output paths in the implementation log.

# Risks

1. **Setup/crawl modes are short and currently undocumented as subroutines.** Promoting them to `phases/whole-skill-setup` / `phases/whole-skill-crawl` is correct shape-wise but adds files for very small bodies (4 steps and 2 steps respectively). Mitigation: keep them as the smallest viable phase files, do not invent additional sub-subroutines under `setup/` or `crawl/` partitions.
2. **Validation V1-V10 phases mostly read existing libraries.** Tempting to break each V-step into a separate `validation/` subroutine, but most are already covered by existing subroutines (`validation/crawling-analysis`, `validation/security-audit`, `validation/spider-findings-ingest`, `validation/spider-findings-triage`, etc.). Mitigation: do NOT create new `validation/` siblings for V-steps that are pure library reads. Instead, `phases/whole-skill-validation` reads the libraries directly inline.
3. **Planning matrix data flow.** The P2-P4 dispatch table maps `(scope, has_ecommerce)` to ordered subroutine arrays. If the phase subroutine misorders or skips a row, ecommerce add-on flows silently lose schema/meta tags. Mitigation: the phase file must include the matrix verbatim and the implementation pass must verify all five rows against the current SKILL.md.
4. **`meta-create-skill` body change has blast radius across every future skill.** A subtle drift in catalog format, dispatch paragraph wording, or template fill-in changes every generated skill thereafter. Mitigation: enforce the two-skill self-test gate above, and diff the generated skeletons against `kit/skill-template.md` and `kit/partitioned-skill-template.md` literally before merge.
5. **Scanner exemption window timing.** If `in-migration` is set before the actual implementation begins, the scanner stops blocking growth before the migration code lands; if it is set after, the implementation can fail mid-migration when SKILL.md temporarily exceeds the old budget. Mitigation: implementation pass moves both rows to `in-migration` in its first commit and to `migrated` in its final commit.
6. **Singular `subroutine` residue.** Both SKILL.md files still declare `inputs.optional.subroutine` (singular). The runtime validation issue (03) already migrated dispatch, so leaving this residue produces `singular_field_residue` findings even after the body is restructured. Mitigation: explicit checklist item to remove it.
7. **Orchestration prose loss.** Issue 06's check-pass found that the original SKILL.md mode-detection / orchestration flow was being deleted rather than relocated. Mitigation: this plan explicitly creates `kit/orchestration.md` for both skills (or extends the existing `kit/quickref.md` if the prose fits) to hold the relocated overview, and the implementation pass diff must show 0 deletions of obligation-bearing prose.

# Simpler Alternative

If the `phases/` partition feels heavy for `meta-create-skill`, the simpler alternative is to skip new `prep/`, `build/`, `finalize/` subroutines entirely and only add `phases/whole-skill-default`. The 13-step pipeline becomes one phase file. The catalog still lists `phases/whole-skill-default`, the existing `semantic/description-generation`, and `validation/placeholder-scanning` — that is the catalog. Direct Mode local planning has exactly one route (`phases/whole-skill-default`); targeted dispatch is reserved for the two existing surgical subroutines.

This satisfies the contract minimally:
- SKILL.md is universal-rules-only.
- Subroutines own execution procedure (one big phase file, plus two surgical helpers).
- Direct Mode is preserved.
- Scanner reports COMPLIANT.

I recommend this simpler version for `meta-create-skill` unless the implementation discovers that one of the build steps genuinely needs to be addressable from outside `phases/whole-skill-default` (for example, if a different skill or blueprint phase needs to call `validation/placeholder-scanning` standalone — which is already true). For `test-audit-technical-seo`, the four-phase split is not optional: the four modes have genuinely different inputs and a single `phases/whole-skill-default` cannot cleanly multiplex them without becoming a mode-dispatcher with the same shape problem the SKILL body has today.

# Checklist

## Shared preflight

- [ ] Confirm `issues/skill-shape-migration/README.md` `## Migration Status` rows for `test-audit-technical-seo` and `meta-create-skill` show status `oversized` with line-budgets 639 and 646.
- [ ] Confirm both SKILL.md files still carry the singular `subroutine` input field and the legacy two-column `## Subroutines` table (drift check).
- [ ] Confirm `issues/skill-shape-migration/D-merge-06-design-skill-migrations` is not present in the worktree (it is merged) but the design skills exist at the agreed shape.

## test-audit-technical-seo migration

### Frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with canonical description.
- [ ] Keep `inputs.variants` block per scope unchanged.
- [ ] Keep `kit:`, `libraries:`, `context_loading.mode`, `parallelizable`, `parallel_dimension`, `parallel_max`, `unit_execution`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`.
- [ ] Remove the `# PE2: Parallel Execution Flags` comment if it is dead.

### Body
- [ ] Replace the two-column `## Subroutines` table with the six-column catalog (`id | purpose | use when | multi-fit | key inputs | key outputs`), sorted lexicographically by `id`, including all 17 existing subroutines plus the four new `phases/` rows.
- [ ] Add `## Startup Contract` matching the design migrations (read handoff, validate `$schema: handoff-v1`, resolve inputs/outputs, run startup before any output, log to `handoff.outputs.log_path`).
- [ ] Add `## Dispatch and Local Planning` paragraph: non-empty `handoff.subroutines` runs verbatim; omitted/empty resolves to one of the four phase subroutines per the local-planning rules above; halt with `NEEDS_CLARIFICATION` when the objective and inputs do not identify a safe route. Reference `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, log-path discipline, scope-driven mode dispatch, planning-mode IA dependence, validation-mode environment detection, severity classification source-of-truth, deliverable atomization per mode, no cross-page `@id` references in planning schema templates.
- [ ] Add `## Prohibited Operations` table covering: silent input invention, severity inflation, non-evidence-backed findings, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block: validation checklist references move to subroutines; SKILL-level verification names the scanner, typecheck, and `framework:verify` gates.
- [ ] Add `## Sources` listing canonical contract anchors and library files.
- [ ] Remove all per-mode procedural prose from the SKILL body (Setup S1-S4, Crawl C1-C2, Planning P0-P6, Validation V1-V10, Final Step Write Execution Log, Return Format, Output, Validation Checklist, Quality Criteria, Handoff Requirements). Verify zero deletion of obligation-bearing prose by relocating each block to the destination phase or kit file.

### Subroutines
- [ ] Create `subroutines/phases/whole-skill-setup.md` with S1-S4 verbatim and the canonical phase frontmatter shape (name, parent_skill, version, description, inputs, outputs).
- [ ] Create `subroutines/phases/whole-skill-crawl.md` with C1-C2 verbatim.
- [ ] Create `subroutines/phases/whole-skill-planning.md` with P0-P6 verbatim, including the full LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch matrix (all 5 rows preserved). Inline reads of selected `subroutines/planning/<name>.md` files documented as load-and-execute, not Task spawn.
- [ ] Create `subroutines/phases/whole-skill-validation.md` with V1-V10 verbatim, including environment detection, library reads, implementation verification, findings report generation, log write, return format.
- [ ] Confirm no existing leaf subroutine in `planning/`, `validation/`, `prep/`, `batch/`, `finalize/` is modified beyond optional frontmatter cleanup. Each is a leaf executor.

### Kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated mode-detection and orchestration-flow prose. Pure reference; not part of execution.
- [ ] Verify `kit/audit-report-template.md`, `kit/meta-mapping-template.md`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, `kit/quickref.md` are unchanged or updated only to reflect plural-field naming if referenced.

### Tracker
- [ ] Move row from `oversized | 639` to `in-migration | 639` in the first implementation commit.
- [ ] Move row to `migrated | -` in the final implementation commit.
- [ ] Notes column: empty or "migrated under issue 07".

## meta-create-skill migration

### Frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with canonical description.
- [ ] Keep `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`.

### Body
- [ ] Replace the two-column `## Subroutines` table with the six-column catalog. Catalog rows: `phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`, plus any additional partitions chosen during implementation. Sort lexicographically by `id`.
- [ ] Add `## Startup Contract` matching the design migrations.
- [ ] Add `## Dispatch and Local Planning` paragraph: omitted/empty `handoff.subroutines` resolves to `phases/whole-skill-default` when required inputs are present; targeted runs of `validation/placeholder-scanning` or `semantic/description-generation` are valid for surgical re-runs.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, semantic-description gate, placeholder-scan gate, no-removed-router-artifact, kit/libraries structure invariants, output-path discipline.
- [ ] Add `## Prohibited Operations` table covering: inventing inputs, skipping the scope fit gate, leaving placeholder text, generating skills that violate the plural `subroutines` field shape, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block naming scanner, typecheck, and `framework:verify` gates plus the two-trial-skill self-test.
- [ ] Add `## Sources` listing canonical contract anchors and library files.
- [ ] Remove the entire 13-step `## Process` block (Step 0 through Step 13 + Final Step), `## Validation Checklist`, `## Quality Criteria`, `## Handoff Requirements`, `## Output` body prose, `## Subroutine Execution Contract`, and `## Folder Structure` from the SKILL body. Relocate every obligation to `phases/whole-skill-default.md` or to a named subroutine.

### Subroutines
- [ ] Create `subroutines/phases/whole-skill-default.md` carrying the full 13-step pipeline verbatim, including Step 0 handoff load, scope fit gate, shape decision, content generation, semantic optimization, process step verification, folder structure creation, parallelism gate, catalog population, dispatch section insertion, validation checklist build, quality criteria, robustness layers, placeholder check, handoff prep, discoverability check, QA rule pack stub, log write, return format.
- [ ] Decide implementation-time whether to additionally create `prep/scope-fit-validation`, `prep/shape-decision`, `build/skill-skeleton`, `build/catalog-population`, `build/dispatch-section`, `finalize/qa-rule-pack`, `finalize/handoff-prep`, `validation/discoverability-check`. Default to NOT creating them unless an external caller (blueprint phase, other skill, runtime test) needs them as addressable surfaces. The simpler alternative path keeps only `phases/whole-skill-default` plus the two existing subroutines.
- [ ] Confirm `subroutines/semantic/description-generation.md` and `subroutines/validation/placeholder-scanning.md` remain leaf executors. Frontmatter cleanup only.

### Kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated overview / "When This Skill Is Used" / "When NOT to Use" prose. Pure reference.
- [ ] Verify `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/contracts-template.md`, `kit/quickref-template.md`, `kit/feature-subroutine-template.md`, `kit/unit-subroutine-template.md`, `kit/quickref.md` are unchanged unless plural-field shape requires a fix (issue 02 should already have done this).

### Self-test
- [ ] Generate one whole-skill trial skill against the migrated `meta-create-skill` body. Confirm: plural `subroutines` field, no singular residue, no `## Subroutines` catalog (whole-skill shape), `kit/quickref.md` present, `scripts/.gitkeep` present.
- [ ] Generate one partitioned trial skill against the migrated body. Confirm: plural `subroutines` field, six-column catalog, dispatch + local-planning paragraph, `phases/whole-skill-default.md` present.
- [ ] Run `bun run skills:scan --json` against both trials. Both must report COMPLIANT.
- [ ] Delete both trial skill folders before merge. Record their paths and the scanner output in the implementation log.

### Tracker
- [ ] Move row from `oversized | 646` to `in-migration | 646` in the first implementation commit.
- [ ] Move row to `migrated | -` in the final implementation commit.
- [ ] Notes column: empty or "migrated under issue 07".

## Cross-cutting verification

- [ ] `bun run skills:scan --json` exits 0; both target skills report COMPLIANT.
- [ ] `bun run hooks:typecheck` exits 0.
- [ ] `bun run framework:verify` exits 0.
- [ ] `git --no-pager diff` shows zero deletion of obligation-bearing prose; relocations only.
- [ ] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 07 reflects the durable next state.
- [ ] No new partition appears in either skill that is not listed in `_shared/subroutines/README.md` recognized partitions or in the contract's "Recognized partitions are informative, not exhaustive" rule.
- [ ] No subroutine added under this migration calls `Task` or `Agent` against a sibling subroutine. Phase subroutines load-and-execute inline.

## Acceptance

- [ ] Both SKILL.md bodies are within the same range as the design migrations (target <= 250 lines, hard ceiling matching `dev-build-astro` at 290 lines).
- [ ] Both skills carry the canonical six-column catalog and dispatch paragraph (or, for any future whole-skill-only variant, the documented no-catalog shape — not applicable here).
- [ ] Direct Mode preservation verified: a Direct Mode handoff with no `subroutines` and a clear objective resolves to a phase subroutine for each mode (SEO) or to `phases/whole-skill-default` (meta).
- [ ] Generated trial skills via `meta-create-skill` self-test pass scanner.
- [ ] Tracker rows updated atomically with the implementation commits.

## Done Means

Implementation can migrate the two skills only, in two commits per skill (in-migration tracker move, then migrated tracker move + body cut), and the final state passes scanner + typecheck + `framework:verify` with zero regressions and zero obligation deletions.

## Rebuttal Addendum

Codex's position is mostly compatible with mine, but there are three concrete points I am adopting, two factual corrections to make, and three places where I disagree.

### Adopting from Codex

1. **Default-loaded library preservation (SEO).** Codex is right to call this out separately. `test-audit-technical-seo` has 8 libraries with `default_load: true` and `context_loading.mode: legacy_full`. The migration must not silently flip any of those to `default_load: false`, drop them from `libraries.required`, or change `context_loading.mode`. That is a context-loading contract change, which is not in this issue's scope (issue 01 contract `#skill-md-allowed-content` notes context-loading is a separate concern). My checklist already keeps the frontmatter block, but I am explicitly adding "no library is dropped, demoted, or flagged conditional" as an inspection item.

2. **Obligation Relocation Table as a concrete deliverable.** Codex's `Obligation | Source section | New location | Verification` table is a stronger artifact than my "diff shows zero obligation deletion" check. The implementation pass should produce one such table per migrated skill, included in the implementation log. Each row names a source heading and line range in the pre-migration SKILL.md, the destination file (subroutine path or `kit/orchestration.md`), and the verification step that proves the obligation still runs. This is a Codex contribution and should be merged into the synthesized `plan.md`.

3. **Post-issue-02 preflight check for `meta-create-skill`.** Codex is correct that the migration target must be the post-issue-02 body, not an older form. My plan implicitly assumed this; Codex's framing makes it explicit. Concrete check: confirm `_schema_version: "3.0.0"`, the plural-`subroutines`-aware generation guidance, and any issue-02 Direct Mode local-planning instructions are present in the current SKILL.md before any change is made. If the body looks pre-issue-02, halt and reconcile against the merged issue-02 result before continuing.

### Factual corrections

1. **Line count for `meta-create-skill` is 646, not 612.** Codex's body and inventory diagram both record `612 lines`. The umbrella tracker row records `meta-create-skill | 07 | oversized | 646` and the worktree filesystem confirms 646. The 34-line gap matters because the tracker line-budget is the scanner's enforcement value during the `in-migration` window — using 612 would cause the scanner to fail on the unchanged file. The implementation pass should treat 646 as the source of truth.

2. **Singular `subroutine` residue in Codex's own checklist.** Codex's checklist items at "Ensure SEO `SKILL.md` encourages best-fit advertised audit subroutine selection when `handoff.subroutine` is omitted" and "Ensure meta `SKILL.md` encourages best-fit advertised generation subroutine selection when `handoff.subroutine` is omitted" both reference singular `handoff.subroutine`. Codex's own 2026-04-25 contract-reversal addendum acknowledges the field is now plural `subroutines`. The plan and implementation must use plural everywhere; both checklist items should read `handoff.subroutines` and the implementation must verify no singular `subroutine` field survives in either skill's frontmatter, body, or generated kit prose.

### Disagreements

1. **Forced sequential migration order ("SEO first, then meta") is unnecessary friction.** Codex argues sequencing because meta is a generator with blast radius. I do not see the coupling: the two skills do not share files, the scanner gates each independently, and the meta self-test (two trial skills + scanner pass) is its own boundary. Either skill can be migrated first, or both in parallel within the same implementation pass. The risk Codex names is real — drift in `meta-create-skill` propagates to future skills — but the mitigation is the self-test gate, not ordering. The implementation plan should permit either order and require both done before issue close.

2. **"Over-splitting meta procedures" risk conflicts with the contract.** Codex's risk says "some generation rules are universal and belong in `SKILL.md`." The contract anchor `#skill-md-allowed-content` is explicit: per-target procedure belongs in subroutines; only universal rules, startup, dispatcher, catalog, navigation, and skill-wide invariants stay in SKILL.md. The 13-step generation process is target-specific procedure (the target is "produce one new skill folder"). What can legitimately stay in SKILL.md per the contract is the Scope Fit Gate framing as a universal rule, the prohibited-operations table, and the `When NOT to Use` block. The 13 steps themselves cannot stay. My recommended direction already preserves the universal-rule items; the body procedure is correctly relocated.

3. **Simpler alternative of deferring `meta-create-skill` to issue 08 violates issue scope.** The phase brief's `Done Means` says "Planning is complete when implementation can migrate the two named skills only." Pushing meta to issue 08 leaves issue 07 half-done and changes 08's scope from "remove remaining exceptions" to "finish meta migration plus remove remaining exceptions." The umbrella tracker's row for issue 08 already lists `arch-design-landing-wireframe` as the only `oversized` skill it owns; adding meta there would require a tracker amendment. My recommended simpler alternative for `meta-create-skill` (one `phases/whole-skill-default` plus the two existing surgical subroutines, no new prep/build/finalize subroutines) achieves the size reduction within issue 07 without slipping scope.

### What I am updating in the synthesized plan

- Add an Obligation Relocation Table as a required implementation deliverable (one per skill).
- Add an explicit preflight check that no default-loaded library is dropped, demoted, or made conditional.
- Add an explicit preflight check that `meta-create-skill/SKILL.md` is the post-issue-02 body before any edit.
- Use the canonical line counts 639 / 646 throughout.
- Use plural `handoff.subroutines` in every checklist item.
- Permit either migration order; reject the deferral-to-issue-08 alternative.
- Keep the `phases/whole-skill-*` partition decision and the two-trial-skill self-test gate unchanged.

## Rebuttal of Rebuttal

The user explicitly asked for a deeper debate round. This addendum responds to Codex's first `## Rebuttal Addendum` (Codex answering Claude's independent position) and briefly acknowledges Codex's own `## Rebuttal of Rebuttal` (Codex answering Claude's first rebuttal).

### Accepting Codex's two narrowings of Claude's first rebuttal

1. **Commit-boundary prescription.** Codex is right that wording like "two commits per skill" and "first implementation commit / final implementation commit" leaks an implementation choice into the planning brief. The durable requirement is atomic file state at pass end: tracker rows reflect the true status, the body is migrated, the scanner is green, and obligations are preserved. The implementer chooses commit structure unless the user asks for a specific shape. The synthesized `plan.md` should drop the per-commit phrasing and require "by the end of the implementation pass: tracker shows `migrated`, scanner reports COMPLIANT, obligation relocation table is in the implementation log."

2. **Line-count target as compliance gate, not hard ceiling.** Claude's first rebuttal carried over a "hard ceiling matching `dev-build-astro` at 290 lines" from the original position. Codex's narrowing is correct: the canonical gates are scanner compliance plus obligation preservation. If preserving an obligation leaves the migrated SKILL body at, say, 305 lines, that is acceptable provided every relocated block has a destination and the scanner reports COMPLIANT. The synthesized plan should reframe this as "target range matching the proven design migrations (180-290 lines); over-budget bodies are acceptable only when an obligation cannot be relocated without loss and the relocation table records why."

### Acknowledging Codex's `## Rebuttal of Rebuttal`

Codex's second-round addendum already accepts the factual corrections (646 lines, plural `subroutines` everywhere) and the three Claude-adopted Codex contributions (library preservation, relocation table, post-issue-02 preflight). It also concedes that the 13-step authoring pipeline must move out of `SKILL.md` per contract anchor `#skill-md-allowed-content`, and that deferring `meta-create-skill` to issue 08 is acceptable only as a true `Status: Blocked` path, not as a convenience scope move.

The remaining disagreement reduced to migration order. Codex's compromise wording — "preferred order: SEO first, then meta; implementation may choose another order if each skill's verification gate stays independent" — is a reasonable middle position. Claude accepts it. The synthesized plan can adopt that exact phrasing: SEO-first is the default sequence for a single implementer because `test-audit-technical-seo` is mostly relocation over an already-deep catalog, while `meta-create-skill` carries generator blast radius. Either order is permitted as long as each skill's scanner pass and (for meta) the two-trial-skill self-test stay independent of the other skill's state.

### Net effect on the synthesized plan

- Drop "first commit / final commit" wording. Replace with "by the end of the implementation pass."
- Reframe line-count target as a range plus scanner-compliance gate, not a hard ceiling.
- Adopt Codex's preferred-order language (SEO-first default, either order permitted under independent verification gates).
- Carry forward all earlier adoptions: `phases/` partitions, plural-`subroutines` cleanup, obligation relocation table, default-loaded library preservation rule, post-issue-02 preflight, two-trial-skill self-test, tracker mechanics with atomic pass-end state.

### What does not need user resolution

The debate has converged. There are no remaining real forks where the evidence does not clearly favor one path. Synthesis can finalize `plan.md` without escalating a decision to the user.

## Addendum Log

- Placeholder restored during canonical issue-structure migration.
- 2026-04-28: Independent Claude planning position written. Read planning/plan.md, the skill-shape contract, the umbrella tracker, both target SKILL.md bodies (test-audit-technical-seo at 639 lines, meta-create-skill at 646 lines), the migrated design SKILL.md bodies as templates, the dev-build-astro proof case, the shared common-boilerplate dispatch + subroutine-execution contracts, and the scanner schema. Did not read codex.md.
- 2026-04-28: Rebuttal Addendum written against Codex's independent position. Adopted three Codex contributions (library preservation rule, obligation relocation table, post-issue-02 preflight check). Corrected two factual issues (line count 646 not 612; plural subroutines in checklist). Disagreed on three points (forced sequential order, over-splitting concern vs. contract, deferring meta to issue 08). Did not read Codex's rebuttal addendum.
- 2026-04-28: Rebuttal of Rebuttal written at user request for a deeper debate round. Read Codex's `## Rebuttal Addendum` and `## Rebuttal of Rebuttal`. Accepted Codex's two narrowings of Claude's first rebuttal (commit-boundary prescription and line-count hard-ceiling) and adopted Codex's compromise migration-order wording. Recorded that the debate has converged and synthesis can proceed without user escalation.
