# 07 Test Meta Skill Migrations Implementation

## Inherited Intent Snapshot

**Requested change:** Migrate the two oversized test/meta skills to the agreed skill-shape contract: `test-audit-technical-seo` (currently 639 lines) and `meta-create-skill` (currently 646 lines).

**Execution outcome sought:** Both `SKILL.md` bodies sit within the proven 180-290 line range carrying universal rules + startup + catalog + dispatch + universal-rules + prohibited-operations + final-verification + sources; per-target procedure relocates verbatim to `subroutines/phases/<name>.md`; the singular `subroutine` field is removed in favor of plural `handoff.subroutines`; tracker rows close at `migrated | -`; the scanner reports both skills COMPLIANT; the meta two-trial self-test passes; no obligation is deleted.

**Why this implementation matters now:** `test-audit-technical-seo` enforces audit quality on every site; `meta-create-skill` is the generator that produces every future skill. Both are blast-radius surfaces. Issues 01-06 are merged, the proof case (`dev-build-astro` 290 lines) and the design migrations (`design-create-components` 184 lines, `design-create-mockup` 183 lines) have settled the migration shape, so issue 07 can finally land both targets.

**Constraints and exclusions:** Do not migrate unrelated skills. Preserve all default-loaded library behavior (8 SEO libraries, 2 meta libraries) and `context_loading.mode`. Preserve issue 02's generator contract for `meta-create-skill` (`_schema_version: "3.0.0"`, plural-aware generation guidance). Do not change context-loading mode. Do not delete obligations - relocate them.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Preserve behavior first; slim only by relocating detailed procedures.

**Execution trigger:** Synthesis is complete and approved.

## Implementation Scope

- `.claude/skills/test-audit-technical-seo/SKILL.md` (cleaned frontmatter + relocated body).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-{setup,crawl,planning,validation}.md` (4 new phase subroutines).
- `.claude/skills/test-audit-technical-seo/kit/orchestration.md` or extended `kit/quickref.md` (overview prose).
- `.claude/skills/meta-create-skill/SKILL.md` (cleaned frontmatter + relocated body).
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (1 new phase subroutine).
- `.claude/skills/meta-create-skill/kit/orchestration.md` or extended `kit/quickref.md` (overview prose).
- `issues/skill-shape-migration/README.md` (`## Migration Status` rows for both skills, `## Subissue Status` row for issue 07) - dual-edited in worktree and main checkout.

## Non-Goals

- No new `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines for `meta-create-skill` unless implementation discovers a real external caller. Default is one `phases/whole-skill-default` plus the two existing leaves.
- No changes to `default_load: true` libraries, `libraries.required` lists, or `context_loading.mode` on either skill.
- No changes to other skills, hooks, scanner thresholds, generator templates, runtime validation, or the canonical contract. Those are owned by issues 02-04 (already merged).
- No tracker amendments that move `meta-create-skill` to issue 08. Deferring meta is acceptable only as a true `Status: Blocked` path.
- No manual duplication of skill code under `.claude/skills/...` into the main checkout. Skill code lives in this worktree and merges through the normal branch.

## Deliverables

- Migrated SEO `SKILL.md` plus 4 new `subroutines/phases/*.md` files plus `kit/orchestration.md` (or extended `kit/quickref.md`).
- Migrated meta `SKILL.md` plus 1 new `subroutines/phases/whole-skill-default.md` plus `kit/orchestration.md` (or extended `kit/quickref.md`).
- Per-skill **Obligation Relocation Table** in the implementation log:
  ```markdown
  | Obligation | Source section + line range (pre-migration) | New location | Verification |
  |---|---|---|---|
  | <obligation name> | `## <heading>` lines <a>-<b> | `subroutines/phases/<name>.md` (Step <X>) or `kit/orchestration.md` | <how the obligation is verified post-migration> |
  ```
- Per-skill **Direct Mode preservation evidence**: a Direct Mode handoff with no `subroutines` plus a clear `objective` resolves to the correct phase subroutine and writes the chosen plan to the execution log.
- For meta: **two-trial-skill self-test evidence** - one whole-skill trial + one partitioned trial, both passing the scanner, both deleted before merge with paths and pre/post-deletion scanner output recorded.
- Updated `issues/skill-shape-migration/README.md` in both worktree and main checkout, byte-equivalent at pass end.

## Inputs Reviewed

- This phase brief (the post-synthesis `plan.md`).
- `claude.md` (Position, Recommended Direction, Risks, Simpler Alternative, Checklist, Rebuttal Addendum, Rebuttal of Rebuttal).
- `codex.md` (Position, Recommended Direction, Risks, Simpler Alternative, Checklist, Rebuttal Addendum).
- Sibling `planning/plan.md` (approved synthesis).
- Canonical contract: `/.claude/workflow/skill-shape-contract.md` and the cited anchors (`#skill-md-allowed-content`, `#mode-independent-dispatch`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#plural-subroutines-field`).
- Shared dispatch/contract docs: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract` and `#dispatch-contract`.
- Umbrella tracker: `issues/skill-shape-migration/README.md`.
- Pre-migration SKILL.md bodies for both targets (639 and 646 lines, confirmed via `wc -l`).
- Migrated reference shapes: `dev-build-astro/SKILL.md` (290 lines, 12 phases), `design-create-components/SKILL.md` (184 lines, 1 phase), `design-create-mockup/SKILL.md` (183 lines, 2 phases).
- Scanner contract: `.claude/hooks/scripts/scan-skill-shape.ts`.

## Findings

The two implementation positions converged on every architectural decision. The deltas were procedural and were resolved within one full debate round (independent positions + rebuttals + rebuttal-of-rebuttal addenda). The final agreed shape:

1. **Pass-zero rewrite of `implementation/plan.md` from `planning/plan.md`** before any code change. (Codex contribution adopted by Claude in rebuttal; this synthesis IS that rewrite.)
2. **Per-skill ordered pass shape**: preflight -> tracker open -> frontmatter cleanup -> build phase destinations -> cut SKILL body sources -> body rewrite -> kit overview -> mid-pass scan -> tracker close -> Obligation Relocation Table. (Claude position; Codex accepted in rebuttal as "the right mechanical guard against obligation loss.")
3. **Cut-before-paste ordering** is load-bearing: phase destination files exist with full obligation prose before any SKILL body byte is removed. (Claude.)
4. **Tracker window mechanics**: `oversized -> in-migration | <current-line-count>` opens before any SKILL.md change; `in-migration -> migrated | -` closes after body cut and verification. Dual-edit applies to workflow control files only (issue root folder name + tracker README); skill code under `.claude/skills/...` is worktree-only. (Both consultants agreed; Codex narrowed scope in rebuttal.)
5. **Phase subroutine frontmatter shape spec** mirrors the migrated design and dev-build-astro phase files. (Claude.)
6. **Inline load-and-execute contract** for phase subroutines: `Read` sibling leaf files inline; never `Task`/`Agent` against siblings. (Claude.)
7. **Two-trial self-test** for meta with post-deletion scanner re-run. (Claude.)
8. **Cross-cutting verification**: scanner exit 0 + both COMPLIANT, `hooks:typecheck` exit 0, `framework:verify` exit 0, diff inspection for zero obligation deletions, scoped Grep for legacy singular residue, Grep for `Task(`/`Agent(` literals in new phase files, byte-equivalence between worktree and main checkout tracker README. (Both.)
9. **Bisection alternative** as the recommended default: SEO end-to-end before opening any meta file. (Claude.)
10. **Verification command portability**: do not hardcode `jq`. Inspect scanner JSON for the target skill and confirm `status: COMPLIANT` using any available filter (PowerShell, `rg`, Node, `jq` if installed). (Codex narrowing accepted by Claude.)
11. **Singular-residue Grep is scoped to legacy contract patterns**, not every English use of "subroutine". The four failing patterns are: YAML key `^\s*subroutine:`, dispatcher prose `When invoked with subroutine:`, halt line `HALT: INVALID_HANDOFF: subroutine required`, prose recreating the singular field contract. (Codex narrowing accepted by Claude.)
12. **Stale-verification-command risk** in the seed plan: `hooks:verify` and `contracts:verify` are stale; the canonical gates are `skills:scan --json`, `hooks:typecheck`, `framework:verify`. (Codex contribution adopted by Claude in rebuttal.)
13. **Rollback / blocked-mid-pass strategy**: record `Status: Blocked / Blocked by / Unblocks when` under the affected skill's section; leave tracker at `in-migration` with notes-column reason; do not advance issue 07's subissue status row prematurely. (Claude.)

## Judge Synthesis

Claude framed the implementation around concrete pass mechanics: ordering, frontmatter shapes, verification literals, and a bisection failure-containment alternative. Codex framed the implementation around procedural completeness: rewrite the seed plan from the planning synthesis first, name verification commands precisely, scope sync rules carefully. The two framings are complementary, not competing. Codex accepted every Claude verification detail in writing; Claude accepted every Codex narrowing in writing. The merged execution brief carries Claude's pass shape, frontmatter spec, and bisection alternative; Codex's pass-zero rewrite step (this synthesis), stale-verification-command risk, narrowed singular-residue Grep, narrowed sync rule scope, and `jq`-free verification phrasing. No real fork remains; synthesis closes without user escalation.

## Decision

Proceed with the partitioned migration of both skills under issue 07. SEO gets four phase subroutines under `subroutines/phases/`; meta gets one. Frontmatter is cleaned of singular `subroutine` residue and gets the plural `subroutines` input. Each `SKILL.md` body is reduced to the universal-rules-only shape mirroring the proven design migrations. The implementation runs as one ordered pass per skill with cut-before-paste ordering, dual-checkout tracker window, mid-pass + pass-end scanner gates, and (for meta) the two-trial self-test before tracker close. SEO-first bisection is the recommended default execution order.

## Risks

1. **Cut-before-paste obligation loss.** If steps 3 and 4 of the pass shape reverse (cut source before destination exists), an obligation can vanish between cut and paste. Mitigation: explicit ordering in the pass shape; check-pass spot-checks at least three relocated blocks per skill via diff.

2. **Tracker window inversion.** Opening `in-migration` after body cut creates a moment where the scanner sees the old budget against a partially shortened body. Mitigation: tracker open is step 1, before any SKILL.md byte changes.

3. **Planning matrix transcription.** The 5-row LOCAL/NATIONAL/ECOMMERCE x `has_ecommerce` matrix in `whole-skill-planning` is the single highest-blast-radius block in SEO. Misordering or dropping a row silently breaks ecommerce flows. Mitigation: copy the matrix as a contiguous block; run a Direct Mode handoff with `scope=planning` and `has_ecommerce=true` post-migration; verify the log records the ecommerce-row subroutine list verbatim.

4. **`default_load: true` library drift.** The migration must not flip any of SEO's 8 default-loaded libraries or meta's 2 to `default_load: false`. Mitigation: pass-end diff inspection on `libraries:` block.

5. **Singular `subroutine` residue in kit prose.** Frontmatter cleanup is easy; the trap is residue in `kit/quickref.md`, `kit/skill-template.md`, or kit overview prose. Mitigation: scoped Grep for the four failing patterns (YAML `^\s*subroutine:`, dispatcher prose, legacy halt line, singular-field-contract prose).

6. **Meta self-test trial drift.** Trial folders left in `.claude/skills/` are merge-blockers. Mitigation: post-deletion scanner re-run as step 6 of the self-test mechanics; record both pre/post-deletion scanner output.

7. **Phase frontmatter inconsistency.** Phase files must mirror the migrated reference shape. Mitigation: read `design-create-components/subroutines/phases/whole-skill-default.md` as the literal template before writing any new phase file.

8. **Pre-issue-02 meta body.** If `meta-create-skill/SKILL.md` still has pre-issue-02 generator guidance, the migration cannot proceed without first reconciling against the merged issue 02 result. Mitigation: preflight is step 0; halt if `_schema_version: "3.0.0"` and plural-aware guidance are not present.

9. **Mid-pass scanner blocking.** Between step 4 (body cut) and step 7 (mid-pass scan), the SKILL.md body is at its smallest while the tracker still says `in-migration | <full-budget>`. The scanner should pass. If it fails, something else is wrong (kit file changed unexpectedly, unrecognized partition, etc.). Mitigation: mid-pass scan is the early failure signal.

10. **Sync drift between worktree and main checkout (workflow control files).** Tracker README updates in only one location violate the Issue State Sync Rule. Mitigation: every tracker write applies to both paths in the same edit batch; pass-end byte-equivalence check.

11. **Stale verification commands.** The pre-synthesis `implementation/plan.md` listed `hooks:verify` and `contracts:verify`, both stale. The canonical gates are `skills:scan --json`, `hooks:typecheck`, `framework:verify`. Mitigation: this synthesis replaces the seed plan with the canonical commands; an implementer who follows this brief never sees the stale ones.

## Per-Skill Pass Shape

```text
0. preflight check        (read-only)
1. tracker -> in-migration | <current-line-count>     (workflow control file; dual-edit)
2. SKILL.md frontmatter cleanup (singular -> plural; no body changes yet)
3. create subroutines/phases/*.md destinations (full obligation prose at destination)
4. cut obligation prose from SKILL.md body (only after destination exists)
5. add SKILL.md universal-rules + startup + catalog + dispatch + prohibited-ops + final-verification + sources
6. create kit/orchestration.md (or extend kit/quickref.md) for pure-reference prose
7. mid-pass scan: scanner reports COMPLIANT for the target skill
8. tracker -> migrated | -                            (workflow control file; dual-edit)
9. write Obligation Relocation Table to implementation log
```

Step 3 before step 4 is load-bearing. Atomic file state at pass end is the durable requirement; commit shape is the implementer's choice.

## Phase Subroutine Frontmatter Shape

Mirror the migrated design and dev-build-astro phase files:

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

Use `design-create-components/subroutines/phases/whole-skill-default.md` as the literal template.

## Inline Load-and-Execute Contract for Phase Subroutines

Every phase subroutine that references a sibling leaf must use load-and-execute wording, not Task spawning:

```markdown
### Step <X>: <step name>

Read each selected leaf subroutine inline and execute its procedure within this phase:
- `Read` `subroutines/<partition>/<name>.md`
- Run its steps in order
- Write its outputs to the same `handoff.outputs.log_path`
Do not spawn `Task`/`Agent` against any sibling subroutine. Phase subroutines own their own execution scope.
```

## SKILL.md Target Body Structure (both skills)

```markdown
# <skill-name>
<frontmatter with cleaned inputs>

## Purpose
<one paragraph>

## Startup Contract
<read handoff JSON; validate $schema; resolve handoff.inputs.* and handoff.outputs.*; run startup before any output; log to handoff.outputs.log_path>

## Subroutines
<six-column catalog: id | purpose | use when | multi-fit | key inputs | key outputs>
<sorted lexicographically>

## Dispatch and Local Planning
<non-empty handoff.subroutines: run verbatim in array order>
<empty/omitted: route by skill-specific rule>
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

Target line range: 180-290. Over 290 acceptable only when an obligation cannot be relocated without loss and the Obligation Relocation Table records why.

## Frontmatter Cleanup Contract (both skills)

```yaml
inputs:
  optional:
    # REMOVE singular:
    # subroutine:
    #   description: ...
    # ADD plural:
    subroutines:
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
```

Everything else byte-identical: `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `parallelizable` and family for SEO, `inputs.variants` for SEO. Pass-end diff inspects the `libraries:` block for zero changes to any `default_load:` value or `libraries.required` membership.

## Tracker Window Mechanics

`scan-skill-shape.ts` enforces line-budget no-growth past the recorded number for `oversized` and `in-migration` rows.

- Open the window in step 1 (tracker row write) before any SKILL.md byte changes.
- Use the current count as the line-budget (SEO -> 639, meta -> 646).
- Close the window in step 8 with `migrated | -` once body cut + verification are complete.

**Sync rule scope (workflow control files only):**
- Issue-root folder naming (e.g. `I-synth-/I-ready-/...07-test-meta-skill-migrations`) - dual-edit between worktree and main checkout.
- `issues/skill-shape-migration/README.md` content (tracker rows + subissue status row) - dual-edit, byte-equivalent at pass end.

**The sync rule does NOT apply to skill code** under `.claude/skills/...`. Those files live in the active implementation worktree and merge to main through the normal `git merge` of the worktree branch.

## Two-Trial Self-Test Mechanics for Meta

After meta SKILL.md is migrated and BEFORE the meta tracker row closes:

1. Generate `.claude/skills/test-meta-trial-whole/` against the migrated body. Inputs designed for whole-skill output (single process step, single validation check). Confirm: plural `subroutines` field, no singular residue, no `## Subroutines` catalog (whole-skill shape), `kit/quickref.md` present, `scripts/.gitkeep` present.
2. Generate `.claude/skills/test-meta-trial-partitioned/` against the migrated body. Inputs designed for partitioned output (multiple process steps, validation checks). Confirm: plural `subroutines` field, six-column catalog, dispatch + local-planning paragraph, `subroutines/phases/whole-skill-default.md` present.
3. Run `bun run skills:scan --json` and inspect output for both trials. Both must report `status: COMPLIANT`. Filter mechanism is implementer-choice (PowerShell `ConvertFrom-Json | Where-Object`, `rg`, Node, `jq` if installed).
4. Record the trial folder paths and the pre-deletion scanner output snippet in the implementation log.
5. Delete both trial folders.
6. Run `bun run skills:scan --json` again. Trial folders no longer appear in scanner output. Record post-deletion output.

## Verification Gate Sequence at Pass End

After both skills are migrated and tracker rows show `migrated | -`:

```bash
bun run skills:scan --json    # exit 0; both target skills COMPLIANT; no in-migration rows
bun run hooks:typecheck       # exit 0
bun run framework:verify      # exit 0
git --no-pager diff -- .claude/skills/test-audit-technical-seo .claude/skills/meta-create-skill issues/skill-shape-migration/README.md
```

The diff inspection is the human-readable obligation-preservation check. Spot-check at least three relocated blocks per skill against destination files.

## Rollback / Blocked-Mid-Pass Strategy

If the post-issue-02 preflight fails for meta, or the meta self-test cannot run, or any verification gate fails:

- Do not silently revert the tracker row.
- Record `Status: Blocked`, `Blocked by: <reason>`, `Unblocks when: <condition>` under the affected skill's section in the implementation log.
- Leave the tracker at `in-migration | <budget>` with a notes-column reason. Do not advance to `migrated`.
- Reconcile against the contract or against issue 02 before retrying.

If SEO completes but meta blocks, SEO's row goes to `migrated | -` independently and meta's stays at `in-migration | 646` with a blocker note. Issue 07's `## Subissue Status` row stays at the current durable prefix (`I-ready` after execution start, not advancing to `C-ready`) until both skills are at `migrated`.

## Detailed Checklist

### Pre-pass setup

- [x] Read this `plan.md`, sibling `planning/plan.md`, the umbrella tracker, the canonical contract, and `_shared/common-boilerplate.md` end-to-end.
- [x] Read `dev-build-astro/SKILL.md`, `design-create-components/SKILL.md`, `design-create-mockup/SKILL.md`, and `design-create-components/subroutines/phases/whole-skill-default.md` to internalize the target shape.
- [x] Confirm `wc -l .claude/skills/test-audit-technical-seo/SKILL.md` reports 639 and `.claude/skills/meta-create-skill/SKILL.md` reports 646.
- [x] Confirm `bun run skills:scan --json` is currently exit 0 with both target skills present as `oversized`.
- [x] Confirm `bun run hooks:typecheck` and `bun run framework:verify` exit 0 before any change.

### Preflight (per skill, step 0)

- [x] Capture in working notes: singular `subroutine` input lines, `## Subroutines` two-column table line range, `Subroutine Dispatcher` block line range, `HALT: INVALID_HANDOFF: subroutine required` line, per-mode procedural prose line ranges (S1-S4, C1-C2, P0-P6, V1-V10 for SEO; the 13-step `## Process` for meta).
- [x] For meta: confirm `_schema_version: "3.0.0"`, plural-`subroutines`-aware generation guidance present. Halt and reconcile against issue 02 if missing.
- [x] Confirm no default-loaded library will be touched.

### SEO migration (steps 1-9)

#### Step 1 - tracker open
- [x] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `test-audit-technical-seo`: `oversized` -> `in-migration`, line-budget `639`. Apply in worktree and main checkout.

#### Step 2 - SEO frontmatter
- [x] Remove `inputs.optional.subroutine` (singular).
- [x] Add `inputs.optional.subroutines` (plural array) with the canonical description.
- [x] Keep `inputs.variants`, `kit:`, `libraries:`, `context_loading.mode: legacy_full`, `parallelizable`, `parallel_dimension`, `parallel_max`, `unit_execution`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` byte-identical.
- [x] Remove `# PE2: Parallel Execution Flags` comment if dead weight.

#### Step 3 - SEO phase subroutine creation
- [x] Create `subroutines/phases/whole-skill-setup.md` with S1-S4 verbatim. Frontmatter mirrors the literal template.
- [x] Create `subroutines/phases/whole-skill-crawl.md` with C1-C2 verbatim.
- [x] Create `subroutines/phases/whole-skill-planning.md` with P0-P6 verbatim, including the full LOCAL/NATIONAL/ECOMMERCE x has_ecommerce dispatch matrix (5 rows). Inline load-and-execute wording for selected `subroutines/planning/<name>.md` files.
- [x] Create `subroutines/phases/whole-skill-validation.md` with V1-V10 verbatim, including environment detection, library reads, implementation verification, findings report generation, log write, return format. Inline load-and-execute wording for library reads.

#### Step 4 - SEO body cut
- [x] Remove all per-mode procedural prose: S1-S4, C1-C2, P0-P6, V1-V10, Final Step Write Execution Log, Return Format, Output, Validation Checklist, Quality Criteria, Handoff Requirements. Every removed block has a row in the Obligation Relocation Table.
- [x] Confirm no leaf subroutine in `planning/`, `validation/`, `prep/`, `batch/`, `finalize/` is modified beyond optional frontmatter cleanup.

#### Step 5 - SEO body rewrite
- [x] Replace legacy two-column `## Subroutines` table with the six-column catalog `id | purpose | use when | multi-fit | key inputs | key outputs`, sorted lexicographically, including all 17 existing subroutines plus the 4 new `phases/` rows.
- [x] Add `## Startup Contract`.
- [x] Add `## Dispatch and Local Planning`: non-empty `handoff.subroutines` runs verbatim; omitted/empty resolves by `scope` (`setup` -> `phases/whole-skill-setup`; `crawl` -> `phases/whole-skill-crawl`; `planning` -> `phases/whole-skill-planning`; `validation`/`full`/`crawl-only`/`architecture-only`/`security-only` -> `phases/whole-skill-validation`); halt with `NEEDS_CLARIFICATION` when no safe route.
- [x] Add `## Universal Rules` table.
- [x] Add `## Prohibited Operations` table.
- [x] Add `## Final Verification` block.
- [x] Add `## Sources`.

#### Step 6 - SEO kit
- [x] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying mode-detection and orchestration-flow prose.
- [x] Verify other kit files unchanged unless plural-field shape requires fix.

#### Step 7 - SEO mid-pass scan
- [x] Inspect `bun run skills:scan --json` output for `test-audit-technical-seo`: `status: COMPLIANT`. Any filter mechanism acceptable.

#### Step 8 - SEO tracker close
- [x] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `test-audit-technical-seo`: `in-migration` -> `migrated`, line-budget `-`. Apply in worktree and main checkout.

#### Step 9 - SEO Obligation Relocation Table
- [x] Record one row per relocated block in the implementation log: source heading + line range, destination file, verification step.

### Meta migration (steps 1-9 + self-test)

#### Step 1 - tracker open
- [x] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `meta-create-skill`: `oversized` -> `in-migration`, line-budget `646`. Apply in worktree and main checkout.

#### Step 2 - meta frontmatter
- [x] Remove `inputs.optional.subroutine` (singular).
- [x] Add `inputs.optional.subroutines` (plural array) with the canonical description.
- [x] Keep `kit:`, `libraries:`, `context_loading.mode`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint` byte-identical.

#### Step 3 - meta phase subroutine creation
- [x] Create `subroutines/phases/whole-skill-default.md` carrying the full 13-step pipeline verbatim (Step 0 handoff load through Final Step return format).
- [x] Default to NOT creating additional `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines.
- [x] Confirm `subroutines/semantic/description-generation.md` and `subroutines/validation/placeholder-scanning.md` remain leaf executors (frontmatter cleanup only).

#### Step 4 - meta body cut
- [x] Remove the entire 13-step `## Process` block, `## Validation Checklist`, `## Quality Criteria`, `## Handoff Requirements`, `## Output` body prose, `## Subroutine Execution Contract`, `## Folder Structure`. Every removed block has a row in the Obligation Relocation Table.

#### Step 5 - meta body rewrite
- [x] Replace legacy two-column `## Subroutines` table with the six-column catalog. Three rows: `phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`. Sort lexicographically.
- [x] Add `## Startup Contract`.
- [x] Add `## Dispatch and Local Planning`: omitted/empty `handoff.subroutines` resolves to `phases/whole-skill-default` when required inputs (name, description, output-type, process-steps, validation-checks) are present; targeted runs of `validation/placeholder-scanning` or `semantic/description-generation` valid for surgical re-runs.
- [x] Add `## Universal Rules` table.
- [x] Add `## Prohibited Operations` table.
- [x] Add `## Final Verification` block (including the two-trial self-test).
- [x] Add `## Sources`.

#### Step 6 - meta kit
- [x] Create `kit/orchestration.md` (or extend `kit/quickref.md`) carrying overview / "When This Skill Is Used" / "When NOT to Use" prose.
- [x] Verify kit templates unchanged unless plural-field shape requires fix.

#### Step 7 - meta mid-pass scan
- [x] Inspect `bun run skills:scan --json` output for `meta-create-skill`: `status: COMPLIANT`.

#### Step 8 - meta two-trial self-test (BEFORE tracker close)
- [x] Generate `test-meta-trial-whole/`. Confirm whole-skill shape with plural `subroutines` field.
- [x] Generate `test-meta-trial-partitioned/`. Confirm partitioned shape with six-column catalog and `phases/whole-skill-default.md`.
- [x] Inspect scanner output for both trials: `status: COMPLIANT`. Record paths and pre-deletion scanner output in the implementation log.
- [x] Delete both trial folders.
- [x] Re-run scanner. Trial folders absent from output. Record post-deletion scanner output.

#### Step 9 - meta tracker close
- [x] Edit `issues/skill-shape-migration/README.md` `## Migration Status` row for `meta-create-skill`: `in-migration` -> `migrated`, line-budget `-`. Apply in worktree and main checkout.

#### Step 10 - meta Obligation Relocation Table
- [x] Record one row per relocated block in the implementation log.

### Cross-cutting verification (pass end)

- [x] `bun run skills:scan --json` exits 0; both target skills `status: COMPLIANT`; no `in-migration` rows.
- [x] `bun run hooks:typecheck` exits 0.
- [x] `bun run framework:verify` exits 0.
- [x] `git --no-pager diff -- .claude/skills/test-audit-technical-seo .claude/skills/meta-create-skill issues/skill-shape-migration/README.md` shows zero deletion of obligation-bearing prose; relocations only. Spot-check at least three deleted blocks per skill.
- [x] Scoped Grep for legacy singular residue (any hit fails the pass):
  - YAML key `^\s*subroutine:` across `.claude/skills/test-audit-technical-seo/**` and `.claude/skills/meta-create-skill/**`.
  - Dispatcher prose `When invoked with subroutine:` across the same paths.
  - Halt line `HALT: INVALID_HANDOFF: subroutine required` across the same paths.
  - Prose recreating the singular field contract (manual review of any kit prose that uses `handoff.subroutine` as canonical wording rather than as historical reference).
- [x] Grep for `Task(` and `Agent(` literals in any new `phases/*.md` file. No hits.
- [x] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 07 reflects the correct durable state. Do not advance prematurely.
- [x] `issues/skill-shape-migration/README.md` byte-identical between worktree and main checkout.
- [x] Direct Mode preservation evidence captured: a Direct Mode handoff with no `subroutines` and a clear `objective` resolves to a phase subroutine for each SEO mode and to `phases/whole-skill-default` for meta. Chosen plan + rationale written to execution log.

### Migration order

- [x] Default execution: SEO end-to-end (steps 1-9 + table) -> meta end-to-end (steps 1-10 + table). One skill at a time. Bisects failure scope.
- [ ] Parallel execution permitted only if the implementer is highly confident; verification gates run after each skill's tracker close, not just at pass end.
- [ ] Mid-pass blocker: record `Status: Blocked / Blocked by / Unblocks when`; leave tracker at `in-migration` with notes-column reason; do not advance issue 07's `## Subissue Status` row.

## Acceptance Criteria

- Both `SKILL.md` bodies follow the partitioned skill-shape contract: universal rules + startup + catalog + dispatch + universal rules + prohibited operations + final verification + sources in `SKILL.md`; per-target procedure in `subroutines/phases/<name>.md`.
- Both bodies within 180-290 line target range. Over-budget acceptable only when the Obligation Relocation Table records why.
- Existing test/meta workflows intact: SEO audit categories, severity classification, evidence requirements, report format, unit execution behavior, planning mode dispatch matrix; meta scope fit gate, semantic-description rules, naming/frontmatter expectations, generated folder structure, two-trial self-test passes scanner.
- Direct Mode preservation verified per skill.
- All 8 SEO default-loaded libraries and both meta default-loaded libraries `default_load: true`, in `libraries.required`, with `context_loading.mode: legacy_full` (SEO).
- No singular `subroutine` field, dispatcher block, `HALT: INVALID_HANDOFF: subroutine required` line, or `Task(`/`Agent(` literal in any new phase file.
- Scanner reports both skills `COMPLIANT`; `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all exit 0.
- Obligation Relocation Table per skill in the implementation log; diff shows zero obligation-bearing prose deletions.
- For meta: two-trial-skill self-test ran, both trials passed scanner, both deleted before merge, paths and pre/post-deletion scanner output recorded.
- `issues/skill-shape-migration/README.md` updated atomically in worktree and main checkout, byte-equivalent at pass end.

## Done Means

By the end of the implementation pass:

- Both `SKILL.md` bodies migrated to the partitioned skill-shape contract within the 180-290 line target range.
- 4 SEO phase subroutines exist; 1 meta phase subroutine exists; existing leaf subroutines unchanged beyond optional frontmatter cleanup.
- Tracker rows show `migrated | -` for both skills.
- All three verification gates exit 0; both skills COMPLIANT.
- Obligation Relocation Tables present in the implementation log; diff shows zero obligation-bearing deletions.
- Meta two-trial self-test ran cleanly; both trials passed scanner; both deleted; paths and pre/post-deletion scanner output recorded.
- All 8 SEO default-loaded libraries and both meta default-loaded libraries byte-identical pre/post migration.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Review Addendum

- Last review date: 2026-04-28
- Checked by agent: Claude (independent re-check after Codex implementation + Codex C-ready check)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-07-test-meta-skill-migrations
- Summary: Independent re-check of the Codex implementation against the synthesized execution brief is clean. Both migrated target skills are scanner-COMPLIANT with `exempt_via: null` (`test-audit-technical-seo` 272 lines, `meta-create-skill` 140 lines, all five shape_checks ok). The 8 SEO and 2 meta `default_load: true` libraries are byte-identical pre/post; `context_loading.mode: legacy_full` preserved on both. SEO frontmatter retains `inputs.variants`, `parallelizable`, `parallel_dimension`, `parallel_max`, `unit_execution`, `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`. Singular `subroutine` field replaced with plural `subroutines` array on both. Six-column catalog (`id | purpose | use when | multi-fit | key inputs | key outputs`) sorted lexicographically with all 21 SEO rows (17 leaves + 4 phases) and 3 meta rows (1 phase + 2 leaves). All four legacy singular-residue patterns absent under both skill trees. No `Task(`/`Agent(` literals in any new phase file. Phase frontmatter mirrors the migrated design template (`name`, `parent_skill`, `version`, `description`, `inputs.required.handoff`, `outputs.log_path`). Each phase file carries the Inline Leaf Execution Contract block. SEO planning phase carries the LOCAL/NATIONAL/ECOMMERCE × `has_ecommerce` 5-row dispatch matrix verbatim. Meta default phase carries the 13-step pipeline plus relocated Validation Checklist, Quality Criteria, and Handoff Requirements. No `test-meta-trial-*` folders remain in `.claude/skills/`. Tracker README in worktree and main checkout compare byte-equivalent. `bun run skills:scan --json` exit 0 with 0 violations, 0 regressions, 0 scanner_errors and 14 compliant skills (none exempt). `bun run hooks:typecheck` and `bun run framework:verify` exit 0. The issue is ready to merge.

### Fix Checklist
- [x] No required fixes from this review.

## Addendum Log

- Created as the testing/meta migration issue.
- 2026-04-28: Implementation synthesis pass folded both consultant files (independent positions, rebuttal addendums, rebuttal-of-rebuttal addendums) into one execution-grade brief, replacing the seeded scaffold. Adopted: pass-zero rewrite of `implementation/plan.md` from `planning/plan.md` (this synthesis IS that rewrite), per-skill ordered pass shape with cut-before-paste rule, phase subroutine frontmatter shape spec, inline load-and-execute contract, two-trial-skill self-test with post-deletion scanner re-run, tracker window mechanics scoped to workflow control files only, cross-cutting verification with narrowed singular-residue Grep (four specific patterns) and `jq`-free scanner inspection phrasing, bisection alternative as recommended default, rollback / blocked-mid-pass strategy. Replaced stale verification commands (`hooks:verify`, `contracts:verify`) with the canonical gates (`skills:scan --json`, `hooks:typecheck`, `framework:verify`). No real fork remained; synthesis closed without user escalation.
- 2026-04-28: Codex QA review (Checker LLM: GPT-5 Codex) verified the target line counts, phase/kit file presence, target scanner compliance, trial-folder deletion, and recorded implementation evidence. QA found legacy singular dispatcher residue in `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` and stale issue 07 subissue-status evidence in `issues/skill-shape-migration/README.md`; Codex removed the residue, reran scoped grep and target scanner cleanly, and prepared the `C-ready` tracker transition.
- 2026-04-28: Codex check-issue review (Checker LLM: GPT-5 Codex) found no blocking contract issues. Verified target scanner compliance with no exemptions, absence of trial folders, synced tracker/plan control files, required phase/kit files, and clean review-state duplicate checks. Marked the issue `D-merge`.
- 2026-04-28: Independent Claude check-issue re-review (Checker LLM: Claude Opus 4.7 1M context) confirmed Codex's clean check. Independently verified scanner exit 0 with both targets COMPLIANT and `exempt_via: null` (SEO 272 lines, meta 140 lines, all five shape_checks ok); SEO/meta libraries blocks byte-identical pre/post with all `default_load: true` flags preserved; `context_loading.mode: legacy_full` preserved; SEO `inputs.variants`/`parallelizable`/`unit_execution` preserved; six-column catalogs sorted lexicographically with full leaf+phase membership; phase frontmatter mirrors the design template; Inline Leaf Execution Contract block present in every new phase file; SEO planning phase carries the 5-row LOCAL/NATIONAL/ECOMMERCE × `has_ecommerce` dispatch matrix verbatim; meta phase carries the full 13-step pipeline plus relocated Validation Checklist/Quality Criteria/Handoff Requirements; all four singular-residue patterns clean; no `Task(`/`Agent(` literals in any phase file; trial folders absent; tracker README byte-equivalent across worktree and main checkout; `hooks:typecheck` and `framework:verify` exit 0. D-merge state confirmed.

## Implementation Log

### Summary

Implemented the issue 07 migration for `.claude/skills/test-audit-technical-seo/` and `.claude/skills/meta-create-skill/`. SEO now has four phase subroutines under `subroutines/phases/`; meta now has one default phase subroutine. Both `SKILL.md` entrypoints use plural `subroutines`, six-column catalogs, dispatch/local-planning text, universal rules, prohibited operations, final verification, and sources. Migration tracker rows are closed as `migrated | -` in the active worktree and main checkout tracker README.

### SEO Obligation Relocation Table

| Obligation | Source section + line range (pre-migration) | New location | Verification |
|---|---|---|---|
| Legacy catalog and dispatcher replacement | `## Subroutines` lines 165-193 | `SKILL.md` six-column catalog + `## Dispatch and Local Planning` | Scanner catalog, surjection, plural-field, singular-residue checks all `ok` |
| Overview, usage, input, and handoff startup | `## Overview` through `## Subroutine Execution Contract` lines 195-274 | `SKILL.md` Purpose/Startup/Dispatch + `kit/orchestration.md` | Direct Mode route table recorded below; residue grep clean |
| Handoff load, input validation, and mode detection | `## Process` lines 276-319 | `SKILL.md` Startup Contract + all four `subroutines/phases/whole-skill-*.md` files | Phase files contain startup-owned process context; scanner leaf-static `ok` |
| SEO Spider setup procedure | `## Setup Process` lines 322-346 | `subroutines/phases/whole-skill-setup.md` | Destination file exists; Direct Mode `scope=setup` resolves to this phase |
| SEO Spider crawl procedure | `## Crawl Process` lines 351-365 | `subroutines/phases/whole-skill-crawl.md` | Destination file exists; Direct Mode `scope=crawl` resolves to this phase |
| SEO planning procedure and LOCAL/NATIONAL/ECOMMERCE matrix | `## Planning Mode Process` lines 368-414 | `subroutines/phases/whole-skill-planning.md` | Destination file contains planning scope, hybrid ecommerce rule, and dispatch matrix |
| Technical SEO validation procedure, output, validation checklist, quality criteria, handoff requirements | `## Validation Mode Process` through `## Handoff Requirements` lines 417-637 | `subroutines/phases/whole-skill-validation.md` + `kit/orchestration.md` | Destination file contains validation environment detection, library reads, report/log/return format |

### Meta Obligation Relocation Table

| Obligation | Source section + line range (pre-migration) | New location | Verification |
|---|---|---|---|
| Legacy catalog and dispatcher replacement | `## Subroutines` lines 59-70 | `SKILL.md` six-column catalog + `## Dispatch and Local Planning` | Scanner catalog, surjection, plural-field, singular-residue checks all `ok` |
| Overview, use/not-use, input, output, folder structure, and template guidance | `## Overview` through `## Subroutine Execution Contract` lines 72-212 | `subroutines/phases/whole-skill-default.md` + `kit/orchestration.md` | Destination file preserves generator guidance; residue grep clean |
| Full skill creation pipeline | `## Process` lines 214-561 | `subroutines/phases/whole-skill-default.md` | Destination file owns the full generation pipeline |
| Validation checklist, quality criteria, and handoff requirements | `## Validation Checklist` through `## Handoff Requirements` lines 564-646 | `subroutines/phases/whole-skill-default.md` + `SKILL.md` Final Verification | Destination file preserves checklist/quality obligations; scanner clean |

### Direct Mode Preservation Evidence

| Skill | Direct Mode handoff shape | Chosen local plan | Rationale |
|---|---|---|---|
| `test-audit-technical-seo` | omitted `handoff.subroutines`, `scope=setup` | `["phases/whole-skill-setup"]` | Setup objective maps to SEO Spider doctor-first preflight |
| `test-audit-technical-seo` | omitted `handoff.subroutines`, `scope=crawl`, `target_url` present | `["phases/whole-skill-crawl"]` | Crawl objective maps to remote crawl and artifact verification |
| `test-audit-technical-seo` | omitted `handoff.subroutines`, `scope=planning`, `ia_path` present | `["phases/whole-skill-planning"]` | Planning objective maps to IA-driven metadata/schema planning |
| `test-audit-technical-seo` | omitted `handoff.subroutines`, `scope=validation` or validation sub-scope | `["phases/whole-skill-validation"]` | Validation objective maps to technical SEO audit procedure |
| `meta-create-skill` | omitted `handoff.subroutines`, required creation inputs present | `["phases/whole-skill-default"]` | Full skill creation objective maps to the default generator phase |

### Meta Two-Trial Self-Test Evidence

| Trial | Path | Scanner result before deletion | Deletion check |
|---|---|---|---|
| Whole-skill trial | `.claude/skills/test-meta-trial-whole/` | `status=ok`, `lines=43`, catalog/surjection/plural-field skipped, singular residue ok | Deleted; post-deletion scanner output contained no `test-meta-trial-whole` entry |
| Partitioned trial | `.claude/skills/test-meta-trial-partitioned/` | `status=ok`, `lines=48`, catalog/surjection/plural-field/singular-residue/leaf-static all ok | Deleted; post-deletion scanner output contained no `test-meta-trial-partitioned` entry |

### Verification Evidence

| Check | Result |
|---|---|
| `bun run skills:scan --json` | Exit 0; `test-audit-technical-seo` COMPLIANT at 272 lines with no exemption; `meta-create-skill` COMPLIANT at 140 lines with no exemption |
| `bun run hooks:typecheck` | Exit 0 |
| `bun run framework:verify` | Exit 0 |
| Scoped residue grep | No hits for `handoff.subroutine`, legacy dispatcher prose, legacy halt line, or YAML `subroutine:` key in both migrated skill folders |
| Phase leaf grep | No `Task(` or `Agent(` hits in new phase files |
| Tracker sync | Worktree and main checkout `issues/skill-shape-migration/README.md` compare byte-equivalent |
