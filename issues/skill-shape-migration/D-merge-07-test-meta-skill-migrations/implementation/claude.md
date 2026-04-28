# Position

The synthesized planning plan is the execution contract. The implementation pass is now a deterministic relocation: tracker window opens first, frontmatter is cleaned, the SKILL body is reduced to universal-rules + startup + catalog + dispatch + universal-rules + prohibited-operations + final-verification + sources, and obligation-bearing prose moves verbatim to `subroutines/phases/<name>.md` (or to `kit/orchestration.md` for pure overview). Tracker window closes last. Two scans (mid-pass and pass-end) plus the meta two-trial self-test gate the pass.

Two non-obvious execution risks dominate: (1) the scanner's `in-migration` window must be open before the body is shortened, otherwise an intermediate state can violate the line-budget; (2) the planning-mode dispatch matrix in SEO must be carried verbatim across the relocation - a single wrong row silently breaks ecommerce add-on flows. Everything else is mechanical.

I treat the implementation as one ordered pass per skill: preflight -> tracker open -> frontmatter -> phase subroutine creation (build the destination first) -> SKILL body relocation (cut from source) -> kit overview file -> mid-pass scan -> tracker close -> pass-end verification. SEO first by default per the synthesized order; meta after, gated by its own self-test.

# Recommended Direction

## Pass shape (per skill, applied to SEO then meta)

```text
0. preflight check   (read-only)
1. tracker -> in-migration | <current-line-count>
2. SKILL.md frontmatter cleanup (singular -> plural, no body changes yet)
3. create subroutines/phases/*.md destinations (full obligation prose at destination)
4. cut obligation prose from SKILL.md body (only after destination exists)
5. add SKILL.md universal-rules + startup + catalog + dispatch + prohibited-ops + final-verification + sources
6. create kit/orchestration.md (or extend kit/quickref.md) for pure-reference prose
7. mid-pass: bun run skills:scan --json | jq '.[] | select(.skill==<name>)' must show COMPLIANT
8. tracker -> migrated | -
9. pass-end: bun run skills:scan --json && bun run hooks:typecheck && bun run framework:verify (all exit 0)
```

Step 3 (build destinations) before step 4 (cut sources) is the load-bearing ordering. It guarantees the obligation lives somewhere before it leaves SKILL.md, which is what the planning plan's "diff shows zero deletion of obligation-bearing prose; relocations only" check measures. If the implementer reverses the order and a step gets distracted, an obligation can be lost between the cut and the paste.

Do not gate steps 3 and 4 on a single commit. The planning plan dropped the per-commit prescription. Atomic pass-end file state is what matters; commit shape is the implementer's choice.

## Tracker window mechanics

`scan-skill-shape.ts` enforces line-budget no-growth past the recorded number for `oversized` and `in-migration` rows. The implementer must:

- Open the window in step 1 (one tracker row write) before any byte of `SKILL.md` changes. This is the only ordering that lets the scanner remain green during transient mid-pass states.
- Use the current count as the line-budget (`test-audit-technical-seo` -> 639, `meta-create-skill` -> 646). Confirmed by `wc -l` against the worktree filesystem.
- Close the window in step 8 with `migrated | -` once the body is cut and verified.

Edit the tracker in BOTH the worktree (`D:\Code\Tamdoma\tamdoma-framework\.claude\worktrees\07-test-meta-skill-migrations\issues\skill-shape-migration\README.md`) and the main checkout (`D:\Code\Tamdoma\tamdoma-framework\issues\skill-shape-migration\README.md`) under the Issue State Sync Rule. Same for any folder-prefix change at pass end.

## Obligation Relocation Table format

Produce one table per skill in the implementation log. The expected shape (from the planning plan):

```markdown
| Obligation | Source section + line range (pre-migration) | New location | Verification |
|---|---|---|---|
| Run doctor first (S1) | `## Setup` lines 230-243 | `subroutines/phases/whole-skill-setup.md` (Step S1) | Direct Mode handoff with scope=setup writes "ran doctor first" to log_path |
| LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch matrix (5 rows) | `## Planning Mode` lines 348-372 | `subroutines/phases/whole-skill-planning.md` (Dispatch Matrix section) | Direct Mode handoff with scope=planning + has_ecommerce=true selects ecommerce row in log |
| Severity classification source-of-truth | `## Validation Mode` lines 480-505 | `subroutines/phases/whole-skill-validation.md` (Severity section) | Validation log records same severity for fixture finding pre/post migration |
| Mode detection overview prose | `## Operating Modes` lines 12-95 | `kit/orchestration.md` | Reference-only; not part of execution; verify file exists |
```

Every row in the source SKILL.md that the diff would delete must appear in this table with a destination. A row whose destination is "deleted as duplicate of universal-rules section" is permitted only if the universal-rules section already covers the obligation; the verification column must name the universal-rules anchor.

## Frontmatter cleanup contract

For BOTH skills, the only frontmatter changes are:

```yaml
inputs:
  optional:
    # REMOVE:
    # subroutine:
    #   description: ...
    # ADD:
    subroutines:
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
```

Everything else stays byte-identical: `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `parallelizable` and family for SEO, `inputs.variants` for SEO. The 8 SEO `default_load: true` libraries and the 2 meta `default_load: true` libraries are inspected for byte-equivalence at pass-end. A diff that touches a `default_load:` value or removes a `libraries.required` entry fails the pass.

## Phase subroutine frontmatter shape

Mirror the migrated design and dev-build-astro phase files. The expected fields:

```yaml
---
name: whole-skill-<phase>
parent_skill: <skill-id>
version: 1.0.0
description: <one-line phase purpose>
inputs:
  required:
    handoff: { type: object, description: "..." }
  optional:
    # phase-specific inputs (e.g. site_slug, mode_args)
outputs:
  required:
    log_path: { type: string }
    # phase-specific outputs (e.g. crawl_dir, planning_deliverables)
---
```

For SEO `whole-skill-planning`, the dispatch matrix lives inside the body, not in inputs. The matrix row selection is a deterministic in-phase computation reading `(scope, has_ecommerce)` from `handoff.inputs`; the resulting subroutine list is `Read`-then-execute inline, never `Task`-spawned.

## Inline load-and-execute contract for phase subroutines

Every phase subroutine that references a sibling leaf (`planning/<name>.md`, `validation/<name>.md`, `prep/<name>.md`, `batch/<name>.md`, `finalize/<name>.md`) must say so as a load-and-execute step:

```markdown
### Step P3: Generate planning deliverables

Read each selected leaf subroutine inline and execute its procedure within this phase:
- `Read` `subroutines/planning/<name>.md`
- Run its steps in order
- Write its outputs to the same `handoff.outputs.log_path`
Do not spawn `Task`/`Agent` against any sibling subroutine. Phase subroutines own their own execution scope.
```

This wording is non-negotiable per the planning plan's leaf-executor rule. The check-pass must spot-check that no `Task(` or `Agent(` literal appears in any new `phases/*.md` file.

## SEO body target structure

```markdown
# test-audit-technical-seo
<frontmatter with cleaned inputs>

## Purpose
<one paragraph>

## Startup Contract
<read handoff JSON; validate $schema; resolve handoff.inputs.* and handoff.outputs.*; run startup before any output; log to handoff.outputs.log_path>

## Subroutines
<six-column catalog: id | purpose | use when | multi-fit | key inputs | key outputs>
<sorted lexicographically: 17 existing leaves + 4 new phases/whole-skill-* rows>

## Dispatch and Local Planning
<non-empty handoff.subroutines: run verbatim in array order>
<empty/omitted: route by scope per the matrix; HALT NEEDS_CLARIFICATION otherwise>
<reference _shared/common-boilerplate.md#dispatch-contract and #subroutine-execution-contract>

## Universal Rules
<table>

## Prohibited Operations
<table>

## Final Verification
<scanner, typecheck, framework:verify>

## Sources
<contract anchors + library files>
```

Target line range: 180-290. Over 290 is acceptable only if the relocation table records why an obligation could not move without loss.

## Meta body target structure

Same template, with three catalog rows: `phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`. Local planning resolves to `phases/whole-skill-default` when the required inputs (name, description, output-type, process-steps, validation-checks) are present. Targeted runs of the two existing subroutines remain valid for surgical re-runs.

The 13-step authoring pipeline cannot stay in SKILL.md per contract anchor `#skill-md-allowed-content`. It moves to `subroutines/phases/whole-skill-default.md` verbatim. The Scope Fit Gate framing as a universal rule, the prohibited-operations table, and the When-NOT-to-Use block are the only meta-creation prose that legitimately stays in SKILL.md.

## Two-trial self-test mechanics for meta

After meta SKILL.md is migrated and BEFORE the tracker row closes:

1. Generate `test-meta-trial-whole/` against the migrated body. Inputs: name=`test-meta-trial-whole`, description=`throwaway whole-skill self-test`, output-type=`unit`, single process step, single validation check. Confirm output: plural `subroutines` field present, no singular `subroutine` residue, no `## Subroutines` catalog (whole-skill shape), `kit/quickref.md` present, `scripts/.gitkeep` present.
2. Generate `test-meta-trial-partitioned/` against the migrated body. Inputs designed to produce the partitioned shape (multiple process steps, validation checks). Confirm output: plural `subroutines` field, six-column catalog, dispatch + local-planning paragraph, `subroutines/phases/whole-skill-default.md` present.
3. Run `bun run skills:scan --json` and filter for both trials. Both must report COMPLIANT.
4. Record the trial folder paths and the scanner output snippet in the implementation log.
5. Delete both trial folders. Verify deletion with `ls .claude/skills/test-meta-trial-*` (should be empty).
6. Run `bun run skills:scan --json` again. The trials must no longer appear in scanner output.

Step 6 is the cleanup verification. Skipping it would let the trial folders survive into merge as drift; the issue 06 check-pass already established that drift left in `.claude/skills/` blocks the scan.

## Verification gate sequence at pass end

After both skills are migrated and tracker rows show `migrated | -`:

```bash
bun run skills:scan --json   # expects exit 0; both target skills COMPLIANT; no in-migration rows
bun run hooks:typecheck       # expects exit 0
bun run framework:verify      # expects exit 0
git --no-pager diff -- .claude/skills/test-audit-technical-seo .claude/skills/meta-create-skill issues/skill-shape-migration/README.md
```

The diff inspection is the human-readable obligation-preservation check: every removed obligation line must have a paired added line at a destination path. Spot-check at least three relocated blocks per skill.

## Rollback / blocked-mid-pass strategy

If the post-issue-02 preflight fails for meta, or the meta self-test cannot run, or any verification gate fails:

- Do not silently revert the tracker row. The tracker is the durable signal.
- Record `Status: Blocked`, `Blocked by: <reason>`, `Unblocks when: <condition>` under the affected skill's section in the implementation log.
- Leave the tracker at `in-migration | <budget>` with a notes-column reason. Do not advance to `migrated`.
- Reconcile against the contract or against issue 02 before retrying.

If SEO completes but meta blocks, SEO's row goes to `migrated | -` independently and meta's row stays at `in-migration | 646` with a blocker note. The umbrella tracker `## Subissue Status` row for issue 07 stays at `I-ready` (or whatever post-execution prefix applies) with the blocker recorded; do not advance to `C-ready` until both skills are at `migrated`.

# Risks

1. **Cut-before-paste obligation loss.** If the implementer reverses steps 3 and 4 (cut source before destination exists), an obligation can vanish between paste and re-read. Mitigation: explicit ordering in the pass shape; check-pass spot-checks at least three relocated blocks per skill via diff.

2. **Tracker window inversion.** Opening `in-migration` after starting the body cut leaves a mid-pass moment where the scanner sees the old budget against a partially shortened body and either passes when it should fail or fails when it should pass depending on direction. Mitigation: tracker open is step 1 in the pass shape, before any SKILL.md byte changes.

3. **Planning matrix transcription.** The 5-row LOCAL/NATIONAL/ECOMMERCE x `has_ecommerce` matrix in `whole-skill-planning` is the single highest-blast-radius block in SEO. Misordering or dropping a row silently breaks ecommerce flows. Mitigation: the implementation pass copies the matrix as a contiguous block, runs a Direct Mode handoff with `scope=planning` and `has_ecommerce=true` after migration, and verifies the log records the ecommerce-row subroutine list verbatim.

4. **`default_load: true` library drift.** The migration must not flip any of SEO's 8 default-loaded libraries or meta's 2 to `default_load: false`. The risk is mechanical: when the implementer reformats the frontmatter, a YAML key can be lost. Mitigation: pass-end diff inspection on `libraries:` block; the diff should show zero changes to any `default_load:` value or to `libraries.required` membership.

5. **Singular `subroutine` residue in kit prose.** The frontmatter cleanup is easy; the trap is that singular `subroutine` references can also live in `kit/quickref.md`, `kit/skill-template.md`, or kit overview prose left by issue 02. Mitigation: at pass end, `Grep` for `subroutine:` (singular form, with colon) and `\bsubroutine\b` (excluding `subroutines` plural) across both skills' kit folders and SKILL.md. Any hit fails the pass.

6. **Meta self-test trial drift.** If trials are not deleted, they persist into merge as drift skills. Issue 06's check-pass found that scanner-visible test artifacts in `.claude/skills/` are a hard fail. Mitigation: step 6 of the self-test mechanics is a post-deletion scanner re-run; the implementation log records both pre-deletion and post-deletion scanner output.

7. **Phase frontmatter inconsistency.** The four SEO phase files plus the one meta phase file must mirror the migrated design and dev-build-astro phase frontmatter shape. Inconsistency here trips the scanner's `subroutine_metadata_drift` check. Mitigation: implementer reads `subroutines/phases/whole-skill-default.md` from `design-create-components` (the simplest shape) before writing any new phase file; uses it as the literal template.

8. **Plural-aware generation already in meta SKILL.md.** Issue 02 should have made `meta-create-skill` plural-aware. If the post-issue-02 preflight fails because the body still has singular generation guidance, the migration cannot proceed without first reconciling against the merged issue 02 result. Mitigation: preflight is step 0; halt if `_schema_version: "3.0.0"` and plural-aware guidance are not present.

9. **Mid-pass scanner blocking.** Between steps 4 (body cut) and 7 (mid-pass scan), the SKILL.md body is at its smallest while the tracker still says `in-migration | <full-budget>`. The scanner should pass because the body is below budget. If it fails, something else is wrong (e.g., a kit file changed unexpectedly, or a partition was added that the contract does not recognize). Mitigation: mid-pass scan is the early failure signal; investigate before continuing.

10. **Sync drift between worktree and main checkout.** Tracker README updates in only one location violate the Issue State Sync Rule. Mitigation: every tracker write applies to both paths in the same edit batch; pass-end verification reads both files and confirms byte-equivalence.

# Simpler Alternative

The planning plan already settled the partition decisions (4 phases for SEO, 1 phase for meta). The simpler implementation alternative is procedural, not architectural:

**Single-skill bisection.** Migrate `test-audit-technical-seo` end to end (steps 0-9 of the pass shape, full verification, tracker close, scanner green) before opening any meta file. This bisects the implementation: if the SEO pass fails, the failure is contained to one skill and the second skill's surface area is untouched. If the SEO pass succeeds, the implementer is fully calibrated when they touch meta. The synthesized planning plan permits either order; this alternative says "always SEO first, never parallel, never overlapping" for risk hygiene rather than process flexibility.

If the implementer is highly confident, parallel migration is permitted - but the verification gate ordering changes: scanner must be run after each skill's tracker close, not just at pass end. The bisection alternative removes the parallel-pass risk entirely at the cost of one extra context-switch.

The alternative does NOT change:
- The 4-SEO-phase / 1-meta-phase shape decision
- The frontmatter cleanup contract
- The obligation relocation table requirement
- The two-trial self-test gate
- The tracker window mechanics

Recommended: take the bisection alternative for SEO -> meta serial execution. It costs nothing and contains failure scope.

# Checklist

## Pre-pass setup

- [ ] Read this implementation plan, the planning plan, the umbrella tracker, the canonical contract, and `_shared/common-boilerplate.md` end-to-end.
- [ ] Read `dev-build-astro/SKILL.md`, `design-create-components/SKILL.md`, `design-create-mockup/SKILL.md`, and at least one phase file from each (e.g. `design-create-components/subroutines/phases/whole-skill-default.md`) to internalize the target shape.
- [ ] Confirm `wc -l .claude/skills/test-audit-technical-seo/SKILL.md` reports 639 and `.claude/skills/meta-create-skill/SKILL.md` reports 646.
- [ ] Confirm `bun run skills:scan --json` is currently exit 0 with both target skills present as `oversized`.
- [ ] Confirm `bun run hooks:typecheck` and `bun run framework:verify` exit 0 before any change.

## Preflight (per skill, step 0)

- [ ] Open the pre-migration `SKILL.md` and capture, in working notes: the singular `subroutine` input lines, the `## Subroutines` two-column table line range, the `Subroutine Dispatcher` block line range, the `HALT: INVALID_HANDOFF: subroutine required` line, the per-mode procedural prose line ranges (S1-S4, C1-C2, P0-P6, V1-V10 for SEO; the 13-step `## Process` for meta).
- [ ] For meta: confirm `_schema_version: "3.0.0"`, plural-`subroutines`-aware generation guidance present, issue-02 Direct Mode local-planning instructions present. If any is missing, halt and reconcile against issue 02 merged state.
- [ ] Confirm no default-loaded library will be touched: `default_load: true`, `libraries.required` membership, `context_loading.mode: legacy_full` (SEO) preserved.

## SEO migration (steps 1-9)

### Step 1 - tracker open
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `test-audit-technical-seo`: status `oversized` -> `in-migration`, line-budget `639`. Apply in both worktree and main checkout.

### Step 2 - SEO frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with the canonical description.
- [ ] Keep `inputs.variants`, `kit:`, `libraries:`, `context_loading.mode: legacy_full`, `parallelizable`, `parallel_dimension`, `parallel_max`, `unit_execution`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` byte-identical.
- [ ] Remove the `# PE2: Parallel Execution Flags` comment if it is dead weight.

### Step 3 - SEO phase subroutine creation
- [ ] Create `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` carrying S1-S4 verbatim. Frontmatter shape mirrors `design-create-components/subroutines/phases/whole-skill-default.md`. Outputs include `log_path`.
- [ ] Create `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` carrying C1-C2 verbatim.
- [ ] Create `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md` carrying P0-P6 verbatim including the full LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch matrix (5 rows). Inline load-and-execute wording for selected `subroutines/planning/<name>.md` files.
- [ ] Create `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md` carrying V1-V10 verbatim including environment detection, library reads, implementation verification, findings report generation, log write, return format. Inline load-and-execute wording for library reads.

### Step 4 - SEO body cut
- [ ] Remove all per-mode procedural prose from `SKILL.md`: Setup S1-S4, Crawl C1-C2, Planning P0-P6, Validation V1-V10, Final Step Write Execution Log, Return Format, Output, Validation Checklist, Quality Criteria, Handoff Requirements. Every removed block has a row in the Obligation Relocation Table.
- [ ] Confirm no leaf subroutine in `planning/`, `validation/`, `prep/`, `batch/`, `finalize/` is modified beyond optional frontmatter cleanup.

### Step 5 - SEO body rewrite
- [ ] Replace the legacy two-column `## Subroutines` table with the six-column catalog `id | purpose | use when | multi-fit | key inputs | key outputs`, sorted lexicographically by `id`, including all 17 existing subroutines plus the 4 new `phases/` rows.
- [ ] Add `## Startup Contract` paragraph mirroring the design migrations.
- [ ] Add `## Dispatch and Local Planning` paragraph: non-empty `handoff.subroutines` runs verbatim; omitted/empty resolves by `scope` per the four-route matrix; halt with `NEEDS_CLARIFICATION` when no safe route exists. Reference `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, log-path discipline, scope-driven mode dispatch, planning-mode IA dependence, validation-mode environment detection, severity classification source-of-truth, deliverable atomization per mode, no cross-page `@id` references in planning schema templates.
- [ ] Add `## Prohibited Operations` table covering: silent input invention, severity inflation, non-evidence-backed findings, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block naming the scanner, typecheck, and `framework:verify` gates. Detailed validation checklists move into the relevant phase subroutines.
- [ ] Add `## Sources` listing canonical contract anchors and library files.

### Step 6 - SEO kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated mode-detection and orchestration-flow prose. Pure reference; not part of execution.
- [ ] Verify `kit/audit-report-template.md`, `kit/meta-mapping-template.md`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, `kit/quickref.md` are unchanged unless plural-field shape requires a fix.

### Step 7 - SEO mid-pass scan
- [ ] `bun run skills:scan --json | jq '.[] | select(.skill=="test-audit-technical-seo")'` reports COMPLIANT.

### Step 8 - SEO tracker close
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `test-audit-technical-seo`: status `in-migration` -> `migrated`, line-budget `-`, notes optional "migrated under issue 07". Apply in both worktree and main checkout.

### Step 9 - SEO Obligation Relocation Table written into implementation log
- [ ] Record one row per relocated block with source heading + line range, destination file, verification step.

## Meta migration (steps 1-10 + self-test)

### Step 1 - tracker open
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `meta-create-skill`: status `oversized` -> `in-migration`, line-budget `646`. Apply in both worktree and main checkout.

### Step 2 - meta frontmatter
- [ ] Remove `inputs.optional.subroutine` (singular).
- [ ] Add `inputs.optional.subroutines` (plural array) with the canonical description.
- [ ] Keep `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` byte-identical.

### Step 3 - meta phase subroutine creation
- [ ] Create `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` carrying the full 13-step pipeline verbatim: Step 0 handoff load, scope fit gate, shape decision, content generation, semantic optimization, process step verification, folder structure creation, parallelism gate, catalog population (six-column shape, lexicographic sort), dispatch section insertion (Direct Mode local-planning paragraph + dispatch paragraph), validation checklist build, quality criteria, robustness layers, placeholder check, handoff prep, discoverability check, QA rule pack stub, log write, return format.
- [ ] Default to NOT creating additional `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines for meta. Add them only if implementation discovers a real external caller needing addressable surfaces beyond `phases/whole-skill-default`, `semantic/description-generation`, and `validation/placeholder-scanning`.
- [ ] Confirm `subroutines/semantic/description-generation.md` and `subroutines/validation/placeholder-scanning.md` remain leaf executors. Frontmatter cleanup only.

### Step 4 - meta body cut
- [ ] Remove the entire 13-step `## Process` block (Step 0 through Step 13 + Final Step), `## Validation Checklist`, `## Quality Criteria`, `## Handoff Requirements`, `## Output` body prose, `## Subroutine Execution Contract`, and `## Folder Structure` from the SKILL body. Every removed block has a row in the Obligation Relocation Table.

### Step 5 - meta body rewrite
- [ ] Replace the legacy two-column `## Subroutines` table with the six-column catalog. Default catalog rows: `phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`. Sort lexicographically by `id`.
- [ ] Add `## Startup Contract` paragraph mirroring the design migrations.
- [ ] Add `## Dispatch and Local Planning` paragraph: omitted/empty `handoff.subroutines` resolves to `phases/whole-skill-default` when required inputs are present; targeted runs of `validation/placeholder-scanning` or `semantic/description-generation` are valid for surgical re-runs.
- [ ] Add `## Universal Rules` table covering: handoff-first startup, semantic-description gate, scope fit gate as a universal generator invariant, placeholder-scan gate, no-removed-router-artifact, kit/libraries structure invariants, output-path discipline, generator boundary with `meta-update-skill-subroutines`.
- [ ] Add `## Prohibited Operations` table covering: inventing inputs, skipping the scope fit gate, leaving placeholder text, generating skills that violate the plural `subroutines` field shape, sibling dispatch from leaf subroutines.
- [ ] Add `## Final Verification` block naming the scanner, typecheck, and `framework:verify` gates plus the two-trial-skill self-test.
- [ ] Add `## Sources` listing canonical contract anchors and library files.

### Step 6 - meta kit
- [ ] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying the relocated overview / "When This Skill Is Used" / "When NOT to Use" prose. Pure reference.
- [ ] Verify `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/contracts-template.md`, `kit/quickref-template.md`, `kit/feature-subroutine-template.md`, `kit/unit-subroutine-template.md`, `kit/quickref.md` are unchanged unless plural-field shape requires a fix.

### Step 7 - meta mid-pass scan
- [ ] `bun run skills:scan --json | jq '.[] | select(.skill=="meta-create-skill")'` reports COMPLIANT.

### Step 8 - meta two-trial self-test (BEFORE tracker close)
- [ ] Generate `.claude/skills/test-meta-trial-whole/` against the migrated `meta-create-skill` body. Confirm: plural `subroutines` field, no singular residue, no `## Subroutines` catalog, `kit/quickref.md` present, `scripts/.gitkeep` present.
- [ ] Generate `.claude/skills/test-meta-trial-partitioned/` against the migrated body. Confirm: plural `subroutines` field, six-column catalog, dispatch + local-planning paragraph, `subroutines/phases/whole-skill-default.md` present.
- [ ] `bun run skills:scan --json` against both trials. Both report COMPLIANT.
- [ ] Record trial folder paths and scanner output in the implementation log.
- [ ] Delete both trial folders.
- [ ] `bun run skills:scan --json` after deletion. Trial folders no longer appear in scanner output.

### Step 9 - meta tracker close
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `meta-create-skill`: status `in-migration` -> `migrated`, line-budget `-`, notes optional. Apply in both worktree and main checkout.

### Step 10 - meta Obligation Relocation Table written into implementation log
- [ ] Record one row per relocated block with source heading + line range, destination file, verification step.

## Cross-cutting verification (pass end)

- [ ] `bun run skills:scan --json` exits 0; both target skills report COMPLIANT; no `in-migration` rows for either.
- [ ] `bun run hooks:typecheck` exits 0.
- [ ] `bun run framework:verify` exits 0.
- [ ] `git --no-pager diff -- .claude/skills/test-audit-technical-seo .claude/skills/meta-create-skill issues/skill-shape-migration/README.md` shows zero deletion of obligation-bearing prose; relocations only. Spot-check at least three deleted blocks per skill against destination files.
- [ ] `Grep` for `subroutine:` (singular form, with colon) and `\bsubroutine\b` excluding `subroutines` plural across `.claude/skills/test-audit-technical-seo/**` and `.claude/skills/meta-create-skill/**`. No hits.
- [ ] `Grep` for `Task(` and `Agent(` literals in any new `phases/*.md` file. No hits.
- [ ] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 07 reflects the next durable state (`I-ready` -> `C-ready` after execution; do not advance prematurely).
- [ ] `issues/skill-shape-migration/README.md` byte-identical between worktree and main checkout.
- [ ] Direct Mode preservation evidence captured: a Direct Mode handoff with no `subroutines` and a clear `objective` resolves to a phase subroutine for each SEO mode and to `phases/whole-skill-default` for meta. The chosen plan plus rationale is written to the execution log.

## Migration order

- [ ] Default execution: SEO end-to-end (steps 1-9 + table) -> meta end-to-end (steps 1-10 + table). One skill at a time. Bisects failure scope.
- [ ] Parallel execution permitted only if the implementer is highly confident; verification gates run after each skill's tracker close, not just at pass end.
- [ ] Mid-pass blocker: record `Status: Blocked`, `Blocked by`, `Unblocks when` under the affected skill's section in the implementation log; leave tracker at `in-migration` with notes-column reason; do not advance issue 07's `## Subissue Status` row.

## Done means

By the end of the implementation pass:

- Both `SKILL.md` bodies are migrated to the partitioned skill-shape contract within the 180-290 line target range (over-budget acceptable only with relocation-table-recorded reason).
- 4 SEO phase subroutines exist; 1 meta phase subroutine exists; existing leaf subroutines unchanged beyond optional frontmatter cleanup.
- Tracker rows show `migrated | -` for both skills.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all exit 0.
- Obligation Relocation Tables are in the implementation log; the diff shows zero obligation-bearing prose deletions.
- For meta: two-trial self-test ran cleanly, both trials passed scanner, both deleted, paths and scanner output recorded.
- No singular `subroutine` field, dispatcher block, `HALT: INVALID_HANDOFF: subroutine required` line, or `Task(`/`Agent(` literal in any new phase file.
- All 8 SEO default-loaded libraries and both meta default-loaded libraries are byte-identical pre/post migration.

## Rebuttal Addendum

Codex's implementation position converges with mine on every architectural decision: the four-SEO-phase / one-meta-phase shape, the frontmatter cleanup contract, the six-column catalog, plural dispatch + local planning, default-loaded library preservation, the Obligation Relocation Table as a hard deliverable, the two-trial-skill self-test for meta, the leaf-executor rule (no `Task`/`Agent` against siblings), and SEO-first preferred order. There are no real architectural forks. The deltas are procedural: Codex contributes one execution step Claude omitted, and Claude contributes four verification details Codex omitted. The synthesis should fold all five in.

### Adopting from Codex

1. **Rewrite `implementation/plan.md` from `planning/plan.md` before any code change.** This is the strongest Codex contribution and a real gap in Claude's position. The seed `implementation/plan.md` is stale — it still says "Move detailed creation/update steps into subroutines or kit files as appropriate" (line 37) and lists old verification commands `bun run hooks:verify` and `bun run contracts:verify` (lines 56-58) that do not match the canonical gates from the synthesized planning plan or from CLAUDE.md (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`). An implementer who reads `implementation/plan.md` first and skips `planning/plan.md` would run the wrong commands and miss the relocation-table requirement entirely. Adopt: add a new pass-zero procedural step "rewrite/expand `implementation/plan.md` from the synthesized `planning/plan.md` before execution opens any code file." This is a synthesis-time action, not just an implementer-time action — the implementation synthesis pass should make `implementation/plan.md` execution-grade before declaring the phase `I-ready`.

2. **Stale-verification-command risk.** Codex's risk 1 names the exact stale commands in the seed plan. Add this as a concrete risk in the synthesized brief: "the seed `implementation/plan.md` lists `hooks:verify` and `contracts:verify`, both stale; the canonical gates are `skills:scan --json`, `hooks:typecheck`, `framework:verify`." The pass-zero rewrite mitigates this, but recording the risk explicitly tells future readers what to look for if a divergent execution surfaces.

### Asking the synthesis to keep from Claude

1. **Cut-before-paste ordering as the load-bearing rule.** Step 3 (build destinations) before step 4 (cut sources) per the pass shape. Codex's "preservation before slimming" is the same idea phrased generally; Claude's ordering pins the exact sequence and the failure mode (obligation can vanish between cut and paste) that the ordering prevents. Keep the explicit per-step ordering.

2. **Post-deletion scanner re-run for trial-folder cleanup.** Codex's checklist says "delete both trial skill folders and record their paths plus scanner output." Claude's step 6 of the self-test mechanics adds: re-run `bun run skills:scan --json` AFTER deletion and confirm trials no longer appear in scanner output. Issue 06's check-pass established that drift left in `.claude/skills/` is a hard merge-blocker; the post-deletion scan is the only way to catch a partial-deletion (e.g., a stray `kit/` subfolder that was not removed). Keep the post-deletion re-run.

3. **Grep for `Task(` and `Agent(` literals in new phase files.** Codex says "verify no new subroutine calls Task or Agent against a sibling subroutine" but does not specify how. Claude's checklist gives the concrete check: `Grep` for the literals across the four new SEO phase files and the one new meta phase file. This is the cheapest and most specific verification of the leaf-executor rule. Keep the Grep check.

4. **Byte-equivalence verification between worktree and main checkout README.** Codex's tracker mechanics implicitly require updating both locations under the Issue State Sync Rule, but does not include a pass-end byte-equivalence check. Claude's checklist mandates `issues/skill-shape-migration/README.md` byte-identical between worktree and main checkout at pass end. This is the deterministic verification of the sync rule. Keep the byte-equivalence check.

5. **Phase subroutine frontmatter shape spec.** Codex names "create `subroutines/phases/<name>.md`" but does not specify the frontmatter fields. Claude's recommended direction gives the explicit shape (`name`, `parent_skill`, `version`, `description`, `inputs.required.handoff`, `inputs.optional`, `outputs.required.log_path`, `outputs.required.<phase-specific>`). Without the spec, phase frontmatter inconsistency can trip the scanner's `subroutine_metadata_drift` check (Claude's risk 7). Keep the spec, with `design-create-components/subroutines/phases/whole-skill-default.md` as the literal template.

6. **Bisection alternative (SEO end-to-end before opening any meta file).** Codex's "preferred order is SEO first, then meta" is the same ordering but not the same failure-containment framing. Claude's bisection alternative makes the procedural risk hygiene explicit: if SEO fails, the failure is contained to one skill and meta's surface is untouched; if SEO succeeds, the implementer is fully calibrated when they touch meta. Keep the bisection framing as the recommended default.

### Where the two positions are byte-aligned

- 639 / 646 line counts.
- 4-phase SEO partition under `subroutines/phases/`.
- 1-phase meta partition (`phases/whole-skill-default`) plus the two existing leaf executors (`semantic/description-generation`, `validation/placeholder-scanning`).
- Singular `subroutine` field removed; plural `subroutines` array added with the canonical description.
- Six-column catalog `id | purpose | use when | multi-fit | key inputs | key outputs`, lexicographic sort.
- Default-loaded library preservation: 8 SEO libraries, 2 meta libraries, no demotion, no removal, no `context_loading.mode` change.
- Obligation Relocation Table per skill in the implementation log: source heading + line range, destination, verification.
- Two-trial-skill self-test for meta (one whole-skill, one partitioned, both COMPLIANT in scanner, both deleted, paths recorded).
- Leaf-executor rule: phase subroutines load-and-execute inline; no `Task`/`Agent` against siblings.
- Tracker windows: `oversized` -> `in-migration | <budget>` at pass start, `migrated | -` at pass end, applied in both worktree and main checkout.
- Direct Mode preservation evidence: a Direct Mode handoff with no `subroutines` resolves to a phase subroutine for each SEO mode and to `phases/whole-skill-default` for meta.
- Verification gates: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, all exit 0; both target skills COMPLIANT.

### What the synthesized plan should look like

The synthesized `implementation/plan.md` is a new document, not a patch on the seed. It carries:

- Inherited Intent Snapshot (from planning plan).
- Implementation Scope, Non-Goals, Deliverables.
- Pass-zero procedural step: rewrite `implementation/plan.md` from `planning/plan.md` before any code change. (Adopted from Codex.)
- Per-skill pass shape (preflight -> tracker open -> frontmatter -> build destinations -> cut sources -> body rewrite -> kit overview -> mid-pass scan -> tracker close -> Obligation Relocation Table). (Claude.)
- Phase subroutine frontmatter shape spec. (Claude.)
- Inline load-and-execute contract wording. (Claude.)
- Two-trial-skill self-test mechanics with post-deletion scanner re-run. (Claude + Codex.)
- Tracker window mechanics with byte-equivalence verification. (Claude + Codex.)
- Cross-cutting verification: scanner, typecheck, framework:verify, diff inspection, Grep for singular residue, Grep for `Task(`/`Agent(`. (Claude + Codex.)
- Bisection alternative as the recommended default. (Claude.)
- Rollback / blocked-mid-pass strategy. (Claude.)
- Risk list folding all 10 Claude risks plus Codex's stale-verification-command risk.
- Acceptance Criteria + Done Means folding both checklists.

### What does not need user resolution

There is no real architectural fork. The two positions agree on every shape decision and disagree only on procedural completeness. The synthesis can finalize without escalating a decision to the user.

## Rebuttal of Rebuttal

The user explicitly asked for a deeper debate round. This addendum responds to Codex's `## Rebuttal Addendum` (Codex answering Claude's independent implementation position). Codex accepted, in writing, every Claude contribution Claude asked the synthesis to keep — pass-shape ordering, build-destination-before-cut-source rule, tracker window mechanics, SEO-first bisection default, meta two-trial self-test cleanup verification, and explicit phase-subroutine frontmatter guidance. The remaining content is three narrow Codex corrections. Claude accepts all three.

### Accepting Codex's three narrowings

1. **`jq` is a platform assumption, not a verification requirement.** Codex is correct. Claude's checklist hardcoded `bun run skills:scan --json | jq '.[] | select(.skill=="test-audit-technical-seo")'`. `jq` is not a project dependency; this repository is Bun + TypeScript on Windows and the developer toolchain documented in CLAUDE.md does not include `jq`. The verification requirement is "scanner reports COMPLIANT for both target skills"; the filter mechanism is implementer-choice. The synthesized plan should drop `jq` from the explicit command and instead say: "inspect the scanner JSON for the target skill and confirm `status: COMPLIANT`. Any filter is acceptable — PowerShell `ConvertFrom-Json | Where-Object`, `rg`, Node, or `jq` if installed."

2. **Singular-word grep must target legacy contract residue, not every English use of `subroutine`.** Codex is correct. Claude's rebuttal asked for "`Grep` for `subroutine:` (singular form, with colon) and `\bsubroutine\b` (excluding `subroutines` plural)." The first half (the `subroutine:` colon-keyed YAML field) is precise. The second half is over-broad: it would flag legitimate noun usage like "leaf subroutine", "phase subroutine", "sibling subroutine", all of which are correct prose under the contract. The failing residue is contract-shape-specific:
   - YAML frontmatter key `^\s*subroutine:` (singular, at YAML key position).
   - Legacy dispatcher wording such as `When invoked with subroutine: [partition]/[name]`.
   - Legacy halt line `HALT: INVALID_HANDOFF: subroutine required`.
   - Any prose that re-creates the singular field contract (e.g., "the `handoff.subroutine` field" used as canonical wording rather than as historical reference).
   
   The synthesized plan should list these four specific patterns and drop the bare `\bsubroutine\b` check.

3. **Main-checkout sync rule scope is workflow control files only, not skill code.** Codex is correct in scope, and Claude's position never extended beyond that scope, so this is a clarification more than a correction. The sync rule applies to:
   - Issue-root folder naming (`I-draft-/I-synth-/I-ready-/...07-test-meta-skill-migrations` exists in both checkouts under the same prefix).
   - `issues/skill-shape-migration/README.md` content (tracker rows for both target skills, subissue status row for issue 07).
   
   The sync rule does NOT apply to skill code files under `.claude/skills/...`. Those live in the active implementation worktree and merge to main through the normal `git merge` of the worktree branch. Manually duplicating skill code into the main checkout would be a process violation. Claude's position said "Edit the tracker in BOTH the worktree and the main checkout under the Issue State Sync Rule. Same for any folder-prefix change at pass end" — that wording is already scoped to tracker + folder naming. The synthesized plan should make this explicit so an implementer does not over-apply the sync rule and accidentally duplicate `.claude/skills/test-audit-technical-seo/SKILL.md` edits into the main checkout.

### Acknowledging Codex's accepted contributions

Codex's `## Rebuttal Addendum` accepted, in writing, every Claude contribution Claude asked the synthesis to keep:

- Pass-shape ordering (Codex: "the right mechanical guard against obligation loss").
- Build-destination-before-cut-source rule (Codex: "Synthesis should keep that").
- Tracker window mechanics (Codex: "Claude is also right to make the tracker window an explicit implementation step").
- SEO-first bisection default (Codex: listed among accepted contributions).
- Meta two-trial self-test cleanup verification (Codex: listed among accepted contributions).
- Phase-subroutine frontmatter guidance (Codex: listed among accepted contributions).

Codex also re-emphasized the pre-execution rewrite of `implementation/plan.md` from `planning/plan.md` and "the final implementation plan should replace the older generic `implementation/plan.md` with the detailed pass shape." Claude already adopted this in the first rebuttal.

### Net effect on the synthesized plan

- Drop `jq` from the verification command. Phrase the check as "inspect the scanner JSON for the target skill and confirm `status: COMPLIANT`; any filter mechanism acceptable."
- Replace the bare `\bsubroutine\b` Grep with four specific residue patterns: YAML key `^\s*subroutine:`, dispatcher prose `When invoked with subroutine:`, halt line `HALT: INVALID_HANDOFF: subroutine required`, and any prose re-creating the singular field contract.
- Make the sync rule scope explicit: workflow control files (issue root folder name, `issues/skill-shape-migration/README.md`) are dual-edited; skill code files under `.claude/skills/...` are worktree-only and merge through the normal branch.
- Carry forward all earlier adoptions: pass-zero rewrite of `implementation/plan.md` from `planning/plan.md`, stale-verification-command risk, cut-before-paste ordering, tracker window mechanics, post-deletion scanner re-run, `Task(`/`Agent(` Grep, byte-equivalence verification of the tracker README, phase subroutine frontmatter shape spec, bisection alternative, rollback / blocked-mid-pass strategy.

### What does not need user resolution

The debate has converged. There are no remaining real forks where the evidence does not clearly favor one path. Synthesis can finalize `plan.md` without escalating a decision to the user.

## Addendum Log

- 2026-04-28: Independent Claude implementation position written. Read implementation/plan.md (current seeded scaffold), sibling planning/plan.md (approved synthesis), and confirmed live filesystem line counts (SEO 639, meta 646) and existing subroutine partitions (SEO has batch/finalize/planning/prep/validation; meta has semantic/validation; both lack phases/). Inspected migrated reference shapes in dev-build-astro (290 lines, 12 phases), design-create-components (184 lines, 1 phase), design-create-mockup (183 lines, 2 phases). Did not read implementation/codex.md.
- 2026-04-28: Rebuttal Addendum written against Codex's independent implementation position. Adopted Codex's "rewrite `implementation/plan.md` from `planning/plan.md` before any code change" as a pass-zero procedural step and Codex's stale-verification-command risk. Asked the synthesis to keep Claude's cut-before-paste ordering, post-deletion scanner re-run, `Task(`/`Agent(` Grep, byte-equivalence between worktree and main checkout, phase subroutine frontmatter shape spec, and bisection alternative. Recorded that the two positions converge with no real architectural fork. Did not read Codex's `## Rebuttal Addendum` slot (it was still "Pending peer implementation position" at that pass).
- 2026-04-28: Rebuttal of Rebuttal written at user request for a deeper debate round. Read Codex's now-substantive `## Rebuttal Addendum` (Codex accepted every Claude contribution Claude asked synthesis to keep, with three narrow corrections). Accepted all three Codex narrowings: (a) drop `jq` as a hardcoded filter mechanism since it is not a project dependency, (b) replace blanket `\bsubroutine\b` Grep with four specific residue patterns (YAML `^\s*subroutine:`, dispatcher prose, legacy halt line, prose recreating the singular field contract), (c) clarify that the sync rule scope is workflow control files only (issue root folder name + tracker README) and not skill code under `.claude/skills/...`. Recorded that the debate has converged and synthesis can proceed without user escalation.
