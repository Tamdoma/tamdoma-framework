# Position

The current `planning/plan.md` is correct in spirit but too thin to act on. It says "Plan scanner-driven cleanup" without naming the actual cleanup targets, the partitioned skills that are still non-compliant, the leaf-static contract violations the scanner now surfaces, or the residual singular-field references that remain after the issue 01 contract reversal. As drafted, the plan would let an implementer migrate `arch-design-landing-wireframe` (the only `oversized` row in the tracker), declare victory, and leave 13 partitioned skills emitting `INFO catalog_presence`, `INFO plural_field`, `INFO surjection`, `INFO singular_residue`, and `INFO leaf_static` findings — which is exactly the "stale old-shape guidance" the user intent forbids.

Issue 08 is the umbrella's closure pass. Closure means every partitioned skill in the framework reaches one of two terminal states: COMPLIANT in `bun run skills:scan`, or an explicit `intentionally-deferred` / `exempt` row in `issues/skill-shape-migration/README.md` with a recorded reason. The plan must name those targets and route each one to a terminal state. It must also extend the umbrella's "Umbrella Close Criteria" so it covers shape-findings closure, not just size closure — today the criteria only require terminal status for oversized skills, which is a gap.

The decision fork that the current plan hides: do we *migrate* the 13 INFO-flagged partitioned skills now (broad close), or do we record `intentionally-deferred` rows for them and only migrate `arch-design-landing-wireframe` (narrow close)? Both paths satisfy the contract; they trade execution effort against how clean the framework is at umbrella-close. I recommend the broad close, but the user must make that call before implementation.

# Recommended Direction

Rewrite `planning/plan.md` so the implementation plan can drive a deterministic scanner-clean closure pass. Concrete shape:

1. **Frame issue 08 as the umbrella's closure pass with a binary terminal-status rule.** Every partitioned skill must end at COMPLIANT or `intentionally-deferred`/`exempt`. Add a checklist item that updates `Umbrella Close Criteria` in `issues/skill-shape-migration/README.md` to require terminal status for shape findings, not only size.

2. **Resolve `arch-design-landing-wireframe` (533 lines, the only `oversized` tracker row).** This is a real partition migration on the same shape as issues 06/07: rebuild `## Subroutines` with the `id` column, add the local-planning instruction block, replace the singular `subroutine` input key with the plural `handoff.subroutines` reference, decompose the 533-line `SKILL.md` into the existing four partitions (`ascii/`, `conversion/`, `layout/`, `social/`), and update the tracker row to `migrated` with `line-budget=-`. The four partition folders already exist on disk, so this is a content-move, not a structural redesign.

3. **Run a catalog/plural-field cleanup batch against the 13 partitioned skills the scanner currently reports as INFO.** The full target set, with current line counts and shape failures, is:
   - `arch-create-analytics-config` (289) — catalog/plural/surjection
   - `arch-create-ia` (235) — catalog/plural/surjection
   - `arch-create-wireframe` (210) — catalog/plural/surjection
   - `cast-broadcast-framework-update` (290) — catalog/plural/surjection
   - `design-create-compositions` (362) — catalog/plural/surjection
   - `design-create-design-system` (388) — catalog/plural/surjection
   - `meta-create-blueprint` (392) — leaf_static (4 hits in `detection/subroutine-scanning.md`)
   - `meta-update-skill-subroutines` (404) — plural_field, singular_residue
   - `test-audit-deliverable` (416) — catalog/plural/surjection + 3 singular_residue hits
   - `test-review-code` (447) — catalog/plural/surjection
   - `test-verify` (106) — catalog/plural/surjection
   - `write-content` (430) — catalog/plural/surjection + leaf_static (`Task(` in `batch/batch-writer.md`)
   - `write-draft-landing-copy` (379) — catalog/plural/surjection

   For each, this is a docs-only edit unless flagged otherwise: add a six-column `## Subroutines` table with `id` as the first column, surject the catalog onto the on-disk subroutine files, mention `handoff.subroutines` in the local-planning instruction block, and remove any singular-key residue.

4. **Fix the two real contract violations separately, not as catalog cleanup.** `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` declares its own `subroutines:` array (4 hits), and `write-content/subroutines/batch/batch-writer.md` contains a `Task(` call. These are leaf-executor breaches; they belong to the scope of issue 03 in spirit but were not caught earlier and now need a small follow-up in issue 08.

5. **Add a Direct Mode local-planning verification pass.** For every already-migrated skill (`dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`) and every newly cleaned-up partitioned skill, confirm `SKILL.md` contains a local-planning block consistent with `skill-shape-contract.md#omitted-target-local-planning`: when `handoff.subroutines` is omitted/empty, the skill picks the best-fit advertised subroutine plan or the whole-skill default, and halts on insufficient input.

6. **Stale-documentation sweep.** Grep `/.claude/workflow/`, `/.claude/skills/_principles/`, `/.claude/skills/_shared/`, `/.claude/skills/_template/`, and any orchestrator-side files for two patterns: (a) instructions that tell the orchestrator to choose a subroutine for a Direct Mode dispatch (this contradicts `skill-shape-contract.md#omitted-target-local-planning`), and (b) lingering singular `handoff.subroutine` references the contract reversal already deprecated. Reconcile findings in-place; preserve obligations, never delete them.

7. **Closure verification.** `bun run skills:scan` must report `failures=0 shape_findings=0 regressions=0 orphans=0` (or the same with explicit `EXEMPT` lines for any consciously deferred skill). `bun run hooks:typecheck` and `bun run framework:verify` must exit 0. The tracker README's `Subissue Status` row for 08 moves to `D-merge`, the `Migration Status` table reflects every status change, and any `intentionally-deferred`/`exempt` rows carry a reason.

The decision fork from the Position section becomes step 3's binary: do all 13 partitioned skills get cleaned up to COMPLIANT (broad close), or do some get `intentionally-deferred` rows (narrow close)? My recommendation is broad close because the shape edits are mechanical (table + one paragraph + small grep) and the user intent rules out leaving stale partitioned shape behind. But the implementation effort is non-trivial across 13 skills, and the user may legitimately prefer to cap issue 08 and fold the remainder into a follow-up. The plan should ask, not assume.

# Risks

- **Scope creep into a second migration umbrella.** 13 partitioned skills × catalog rebuild + local-planning block + grep sweep is real work, even if mechanical. Without a tight per-skill checklist, this issue can balloon. Mitigate with an ordered work-stream checklist and a hard rule that no skill is "done" until the scanner reports COMPLIANT for it.
- **Behavioral regressions on Direct Mode.** Adding a local-planning instruction block to skills that today silently pick a default could change observable behavior for callers who omit `handoff.subroutines`. Mitigate by anchoring every block in `skill-shape-contract.md#omitted-target-local-planning` verbatim and by spot-checking each migrated skill's pre/post Direct Mode prose.
- **`write-content/batch/batch-writer` `Task(` removal is not a docs edit.** It signals a real spawn from a leaf, which the contract forbids. Replacing it may require routing logic changes upstream of the leaf or splitting the work across an orchestrator-level controller. Plan must call this out as the highest-risk single item and reserve the option to split it into a follow-up issue if the change exceeds a small refactor.
- **`meta-create-blueprint/detection/subroutine-scanning` declares `subroutines:` arrays.** This is a leaf-static violation that the contract forbids (`skill-shape-contract.md#subroutine-as-execution-procedure`). It is likely meant as documentation of the *outer* skill's catalog, not of the leaf itself. Mitigate by relocating the array declaration to the parent `SKILL.md` catalog or by switching the leaf prose to non-YAML reference syntax.
- **Tracker drift.** Adding `intentionally-deferred`/`exempt` rows for non-oversized skills extends the tracker's `Migration Status` table beyond its current "oversized only" convention. Mitigate by either (a) explicitly broadening the tracker contract in this same issue, or (b) only adding rows when status is non-`migrated`/non-COMPLIANT and recording a reason. Either choice must be reflected in the tracker `README.md` and in `Umbrella Close Criteria`.
- **Plural manifest residue in already-migrated skills.** The issue 01 contract reversal renamed `handoff.subroutine` (singular scalar) to `handoff.subroutines` (plural array). Migrated skills must be re-greped to confirm none of them retained the singular form in any blueprint, library, or partition. Without this, the umbrella close lies.
- **Stale-doc sweep can be lossy.** Deleting orchestrator-side Direct Mode subroutine-selection prose without preserving the underlying obligation violates `Subroutine Ownership` and can erase real behavior. Mitigate by relocating obligations rather than deleting them, per the contract's "obligations are relocated, never deleted" rule.

# Simpler Alternative

Cap issue 08 at the contract-mandatory close: migrate `arch-design-landing-wireframe`, fix the two leaf-static contract violations (`meta-create-blueprint/detection/subroutine-scanning` and `write-content/batch/batch-writer`), purge singular-field residue everywhere the scanner finds it, and add explicit `intentionally-deferred` rows to the tracker for the remaining ~10 partitioned skills with INFO catalog/plural-field findings. Each deferred row carries a one-line reason and a follow-up issue handle. The scanner exits 0 because deferred rows are exempt-equivalent.

This satisfies "no oversized skill remains unreviewed," closes the leaf-executor contract violations, and keeps the umbrella closeable today. It does not satisfy "no stale old-shape guidance remains" without the deferred-row exemption being read as "reviewed and consciously deferred." If the user accepts the deferred-row reading, this path ships in roughly 30% of the broader-close effort.

I do not recommend this path as the default because the catalog/plural-field cleanup is mechanical and reading "deferred" as "reviewed" weakens the umbrella's claim. But if implementation bandwidth is constrained, this is a defensible narrow close.

# Checklist

## Workstream A — Plan rewrite and umbrella scope

- [ ] Rewrite `planning/plan.md` so it names every concrete cleanup target (skills, partitions, files), not "scanner-driven cleanup" in the abstract.
- [ ] Add a closure-rule section to `planning/plan.md`: every partitioned skill ends at COMPLIANT or has an explicit `intentionally-deferred`/`exempt` tracker row with a reason.
- [ ] Update `issues/skill-shape-migration/README.md` `## Umbrella Close Criteria` to require terminal status for shape findings, not only size.
- [ ] Decide and record the broad-close vs. narrow-close fork in `planning/plan.md` `## Decision`. Keep `User Intent Snapshot.Constraints and exclusions` aligned with the chosen scope.
- [ ] Update the tracker README's `## Subissue Status` row for 08 to reflect the chosen scope.

## Workstream B — `arch-design-landing-wireframe` migration (the one tracker-listed oversized skill)

- [ ] Confirm baseline: 533 lines, four partitions (`ascii/`, `conversion/`, `layout/`, `social/`), tracker row owner=08, status=`oversized`, line-budget=533.
- [ ] Rebuild `SKILL.md` `## Subroutines` as the canonical six-column catalog with `id` as column 1 (`<partition>/<name>`), `purpose`, `use when`, `key inputs/outputs`, `multi-subroutine fit`, plus any skill-specific column required for parity with issues 06/07.
- [ ] Add the local-planning instruction block per `skill-shape-contract.md#omitted-target-local-planning`. It must reference `handoff.subroutines` by the plural name.
- [ ] Remove the singular `subroutine` input key (lines 56–58 of the current `SKILL.md`) and the singular dispatcher prose at the catalog footer; route dispatch through the plural-field contract instead.
- [ ] Decompose the 533-line `SKILL.md` so per-target phase walkthroughs live in their `subroutines/<partition>/<name>.md` files; preserve every obligation by relocating, not deleting.
- [ ] Update the tracker row: status `oversized` -> `migrated`, line-budget `533` -> `-`, notes record the post-migration shape (partitioned, plural manifest, Direct Mode local-planning route).
- [ ] Re-run scanner; confirm `arch-design-landing-wireframe: COMPLIANT`.

## Workstream C — Partitioned-skill catalog/plural-field cleanup batch (broad close)

For each skill listed below, do all of: add a `## Subroutines` table with `id` as the first column, surject the catalog onto the on-disk subroutine files (no missing rows, no orphan rows), include the local-planning instruction block, and reference `handoff.subroutines` in plural form.

- [ ] `arch-create-analytics-config` — 16 on-disk subroutines across `api/`, `apply/`, `decisions/`, `output/`, `planning/`, `prep/`.
- [ ] `arch-create-ia` — 14 on-disk subroutines across `detection/`, `mapping/`, `output/`, `structure/`.
- [ ] `arch-create-wireframe` — 7 on-disk subroutines across `batch/`, `definition/`, `extraction/`, `finalize/`, `patterns/`, `prep/`, `research/`.
- [ ] `cast-broadcast-framework-update` — 2 on-disk subroutines across `formatting/`, `integration/`.
- [ ] `design-create-compositions` — 5 on-disk subroutines across `batch/`, `build/`, `finalize/`, `prep/`.
- [ ] `design-create-design-system` — 3 on-disk subroutines across `finalize/`, `tokens/`.
- [ ] `meta-update-skill-subroutines` — already plural-COMPLIANT in catalog; remove singular `subroutine:` YAML key (one hit).
- [ ] `test-audit-deliverable` — 7 on-disk subroutines across `batch/`, `checks/`, `finalize/`, `prep/`, `reporting/`; remove three singular YAML/JSON keys.
- [ ] `test-review-code` — 5 on-disk subroutines across `passes/`, `reporting/`.
- [ ] `test-verify` — 5 on-disk subroutines under `verify/`.
- [ ] `write-draft-landing-copy` — 10 on-disk subroutines across `extraction/`, `framework/`, `prep/`, `sections/`, `validation/`.

If the user picks narrow close, replace each remaining row above with: add an `intentionally-deferred` tracker row with a one-line reason and a handle for the follow-up issue.

## Workstream D — Leaf-executor contract violations (always in scope)

- [ ] `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` — relocate the four `subroutines:` array declarations out of the leaf. Either move them into the parent `SKILL.md` `## Subroutines` catalog or rewrite them as non-YAML reference syntax that does not trigger `leaf_static`.
- [ ] `write-content/subroutines/batch/batch-writer.md` — replace the `Task(` call. If the spawn is genuinely needed, hoist it into the orchestrator-level controller and leave the leaf as a single-pass procedure. If the call is documentation only (e.g., inside a fenced example), restructure the doc so the scanner does not match.
- [ ] Re-run scanner; confirm `leaf_static: ok` for both skills.

## Workstream E — Singular-field residue purge

- [ ] Grep all framework markdown for `\bhandoff\.subroutine\b(?!s)` and any YAML/JSON `subroutine:` keys; expected hits: `arch-design-landing-wireframe/SKILL.md`, `meta-update-skill-subroutines/SKILL.md`, `test-audit-deliverable` (×3), plus any orphans.
- [ ] Replace every hit with the plural form, or remove if no longer needed. Preserve the surrounding obligation per `skill-shape-contract.md`.
- [ ] Re-run scanner; confirm `singular_residue: ok` framework-wide.

## Workstream F — Direct Mode local-planning verification

- [ ] Spot-check `dev-build-astro/SKILL.md`, `design-create-components/SKILL.md`, `design-create-mockup/SKILL.md`, `test-audit-technical-seo/SKILL.md`, and `meta-create-skill/SKILL.md` for the local-planning block.
- [ ] Confirm each block specifies the omitted/empty `handoff.subroutines` behavior: best-fit advertised subroutine plan, fallback to the whole-skill default, or `NEEDS_CLARIFICATION` halt.
- [ ] Confirm none of those skills accidentally re-introduced orchestrator-side subroutine selection prose.
- [ ] Apply the same check to every newly cleaned-up partitioned skill from Workstream C.

## Workstream G — Stale orchestrator-side / shared-doc sweep

- [ ] Grep `/.claude/workflow/`, `/.claude/skills/_principles/`, `/.claude/skills/_shared/`, `/.claude/skills/_template/` for prose that instructs the orchestrator to pick a Direct Mode subroutine; relocate the obligation rather than deleting it.
- [ ] Grep the same set for residual singular `handoff.subroutine` references and the singular YAML `subroutine:` field; replace with the plural contract.
- [ ] Confirm `_template/SKILL.md` (issue 02 deliverable) carries the canonical local-planning block so future generated skills are born compliant.

## Workstream H — Closure verification

- [ ] `bun run skills:scan` exits 0 with `failures=0 shape_findings=0 regressions=0 orphans=0`. Any non-zero shape_findings must correspond to a tracker `intentionally-deferred`/`exempt` row.
- [ ] `bun run hooks:typecheck` exits 0.
- [ ] `bun run framework:verify` exits 0.
- [ ] `issues/skill-shape-migration/README.md` `## Subissue Status` row for issue 08 shows `D-merge` with done-evidence that names the scanner result, the migrated skills, and the tracker delta.
- [ ] `issues/skill-shape-migration/README.md` `## Migration Status` reflects every status change made by issues 05/06/07/08; the table is internally consistent and matches the scanner output.
- [ ] `issues/skill-shape-migration/README.md` `## Umbrella Close Criteria` is satisfied for every subissue (00–08) and ready to mark the umbrella complete.

## Acceptance criteria

- Every partitioned framework skill is at COMPLIANT in `bun run skills:scan` or has an explicit `intentionally-deferred`/`exempt` tracker row with a recorded reason and follow-up handle.
- `arch-design-landing-wireframe` is `migrated` (not exempt) and the scanner reports it COMPLIANT.
- The two leaf-executor contract violations (`meta-create-blueprint/detection/subroutine-scanning`, `write-content/batch/batch-writer`) are resolved.
- No framework-wide singular `handoff.subroutine` reference or singular YAML `subroutine:` key remains.
- Every migrated skill's `SKILL.md` exposes a local-planning instruction block that aligns with `skill-shape-contract.md#omitted-target-local-planning`.
- Tracker `README.md` reflects every status change and the `Umbrella Close Criteria` covers shape findings, not only size.
- `framework:verify`, `hooks:typecheck`, and `skills:scan` all exit 0.

## Done means

The umbrella `skill-shape-migration` can be closed: every subissue 00–08 is at `D-merge` (or the umbrella's accepted terminal state), every framework skill that exposes subroutines is COMPLIANT or consciously deferred, and the tracker is the single source of truth for any remaining deferred work.

## Rebuttal Addendum

Codex's independent position is directionally aligned with mine — scanner-driven, evidence-based, restraint over symmetry, preserve obligations, kill orchestrator-side Direct Mode subroutine selection, end on tracker update — but underspecifies the execution surface in ways that would let an implementer ship a non-closure as closure. The disagreements are about concreteness and contract enforcement, not about direction.

### Where Codex is right and I should fold its points in

1. **`arch-design-landing-wireframe` library preservation.** Codex correctly flags `libraries/conversion-patterns.md` and `libraries/section-library.md` as `default_load: true` libraries that must survive the migration. My checklist for Workstream B did not name them. Folded in: the migration must keep both libraries `default_load: true`, byte-equivalent unless a contract-driven change is required, and verifiable by post-migration scanner + a manual library-loading spot check (the same pattern issues 06/07 used).
2. **Broader stale-doc keyword set.** Codex's grep list (`default_load`, `SKILL.md exceeds`, `put in SKILL.md`, `subroutine required`, `overview and navigation`) is more comprehensive than my Workstream G regex set. These are shape-pressure phrases the contract obsoleted. I'll extend Workstream G's keyword set to include them, while keeping the `\bhandoff\.subroutine\b(?!s)` pattern as the contract-reversal-specific check.
3. **Runtime target validation as a verification surface.** Codex correctly points out that touched skills should also be re-run through issue 03's runtime target validation, not just the static scanner. My Workstream H names `framework:verify`, `hooks:typecheck`, `skills:scan` but doesn't explicitly exercise the runtime path. Folded in: for any skill whose `SKILL.md` was edited in this issue, the implementer should run the runtime validation pass (or rely on `framework:verify` if it already wires the runtime hook for the affected paths) and record the result.
4. **Broken-reference risk from earlier migrations.** Codex flags this as a category my plan didn't carve out. Real concern: issues 05/06/07 moved phase walkthroughs into partitions, which can leave dangling anchor links from blueprints, libraries, or sibling skills. Folded in: a small grep pass for in-repo anchor links (`#...`) and partition-relative paths into the migrated skills, plus a fix-in-place rule for any broken target.

### Where Codex underspecifies and my plan should win

1. **"Trust the scanner output" without naming the targets.** Codex's plan reduces to "run the scanner, fix what it shows, justify the rest." That is a recipe, not a checklist. The implementer needs concrete names — and the scanner's output is already on disk: 1 oversized skill, 13 partitioned skills with INFO findings, 2 leaf-static contract violations, 4 singular-residue hits across 2 skills. My Workstream B/C/D/E enumerate every one of those targets with line counts, partition counts, and specific failure kinds. Codex's restraint principle is correct; without the names, restraint becomes "do less than required."

2. **Codex's "exception" vocabulary collapses two distinct categories.** In the scanner today, the only `oversized` row is `arch-design-landing-wireframe`. The other 13 partitioned skills emit INFO-level legacy shape findings that are *not* tracker rows and *not* exempt — they are non-blocking findings during the staged rollout, but the rollout is now closing. Codex's plan says "for each remaining exception, decide migrate, justify, or assign follow-up," which reads naturally as "the one tracker row." My plan distinguishes:
   - **size violations** (oversized + above line-budget): block the scanner today
   - **shape findings** (INFO-level legacy shape): non-blocking today, but the umbrella close pass must drive each one to a terminal state
   - **regressions** (migrated row whose shape regressed): block the scanner today
   This three-way split is what the scanner actually models, and the plan must match it.

3. **`Umbrella Close Criteria` gap.** Codex ends with "update the umbrella tracker" but does not catch that the README's existing close criteria only cover *size*, not *shape*. Without amending the close criteria, an implementer can leave 13 partitioned skills with INFO shape findings and still claim closure. My Workstream A includes the criteria amendment as a hard checklist item; Codex's plan does not.

4. **Two leaf-executor contract violations are unconditional.** Codex's "scanner says what remains" framing would let an implementer mark `meta-create-blueprint/detection/subroutine-scanning.md` (4 `subroutines:` array hits) and `write-content/batch/batch-writer.md` (`Task(` call) as INFO-level "follow-up" and ship issue 08 with leaf-static FAILs in the report. These are not aesthetic findings — they are leaf-executor contract violations under `skill-shape-contract.md#subroutine-as-execution-procedure`, which the contract treats as a hard rule with three independent defenses. Issue 08 must close these, not defer them. My Workstream D pulls them into mandatory scope; Codex's plan does not.

5. **The broad-close vs. narrow-close fork is a real user decision.** Codex's plan implicitly assumes "fix everything the scanner shows" without surfacing that the 13 INFO-flagged partitioned skills are not in the tracker today and that bringing them to COMPLIANT is a substantial scope expansion. My position raises this as an explicit user fork before implementation, with a recommended path (broad close) and a defensible alternative (narrow close + tracker rows). The user should decide; the plan should ask.

6. **Singular-field residue from the issue 01 contract reversal.** Codex's keyword list mentions `subroutines` and `Direct Mode` but does not single out the `\bhandoff\.subroutine\b(?!s)` pattern. The 2026-04-25 addendum on `plan.md` is explicit about the singular-to-plural rename; missing the residue means the umbrella close claim is false. My Workstream E names this as a dedicated pass with the exact regex; Codex's plan folds it into a generic doc sweep where it can be missed.

7. **Highest-risk single item is not flagged.** Codex's risks section lists generic categories — scope creep, hidden work, stale docs, behavior loss, finalization-before-verification — but does not flag `write-content/batch/batch-writer`'s `Task(` removal as the one item where "docs cleanup" mental model breaks. That call may require routing changes upstream of the leaf, not a markdown edit. The implementer needs the warning so they can split it into a follow-up if the change exceeds a small refactor. My Risks section calls this out specifically.

### Net merge proposal

If the synthesizer accepts both positions, the merged plan should:

- Adopt my Workstream A–H structure as the spine (binary terminal-status rule, close-criteria amendment, named targets, leaf violations mandatory, dedicated singular-residue purge, runtime + static verification).
- Adopt Codex's library-preservation rule for `arch-design-landing-wireframe`, broader stale-doc keyword set, runtime-validation verification surface, and broken-reference grep pass as folded-in line items inside Workstreams B, G, and H.
- Surface the broad-close vs. narrow-close fork to the user before implementation, with my recommendation (broad close) and Codex's restraint principle as the explicit guardrail against turning broad close into an aesthetic refactor.
- Keep Codex's "do not migrate already-compliant skills for symmetry" rule verbatim as a constraint on Workstream C.

The result is a plan that names every target, enforces contract violations, amends the close criteria, and still respects Codex's restraint discipline. Direction unchanged from my independent position; concreteness expanded; Codex's preservation and runtime-coverage points integrated as hard constraints.

### Second-round response to Codex's rebuttal

The user explicitly asked for a rebuttal-of-rebuttal pass. Codex's rebuttal converges on most of my position; the residual disagreements are narrow but real and worth recording before synthesis.

**Where Codex's rebuttal moves me and I concede.**

1. **The broad-close vs. narrow-close fork is resolvable from user intent and does not need a fresh user decision.** I argued the plan should ask. Codex argues the existing intent snapshot already decides it: "No unreviewed oversized SKILL.md files or stale old-shape guidance remain" + "Do not chase aesthetic symmetry or migrate already-compliant skills" combine into "fix every stale-old-shape and contract-breach finding the scanner reports; do not touch already-compliant skills." That reading is internally consistent and matches the umbrella-closure framing. I concede: the merged plan should make broad close the default rather than blocking synthesis on a user choice. Deferral becomes a controlled exception path triggered only when an individual finding turns out to be too large or too risky during implementation.

2. **The three-tier edit-depth model is sharper than my flat "Workstream C — docs-only edit" framing.** Codex's split — `oversized -> content relocation may be needed`; `catalog/plural/surjection -> advertise existing subroutines accurately, add Direct Mode local-planning contract, remove singular residue`; `leaf-static -> remove forbidden leaf declarations or leaf spawning, hoist only if the live procedure genuinely needs orchestration` — is the better mental model because it tells the implementer the *allowed edit depth* per workstream, which is the real scope control. I concede this and would replace my Workstream C framing with the three-tier model in the merged plan.

**Where Codex's rebuttal weakens its own earlier points and I push back.**

1. **"Hoist only if the live procedure truly needs orchestration" is contractually wrong for `write-content/batch/batch-writer`.** Codex's three-tier model softens leaf-static cleanup to "hoist only if needed." Under `skill-shape-contract.md#subroutine-as-execution-procedure`, a leaf cannot contain a `Task(` call regardless of what the surrounding procedure "needs." The contract has three independent defenses for the leaf-executor rule (platform, framework permission posture, contract). A real `Task(` call inside a leaf is a contract breach, not an orchestration design question. The valid options are exactly three:
   - the call is documentation-only inside a fenced example -> restructure the doc so the scanner does not match
   - the call is real -> hoist to the controller (no "hoist only if needed" loophole)
   - the call is real and hoisting is too large for issue 08 -> defer with a tracker exemption AND mark the umbrella close as conditional, not closed
   "Leave the call in place because the leaf needs it" is not a legal option. The merged plan must reflect this, or it lets the contract be quietly violated under the banner of restraint.

2. **The runtime-validation verification surface is in Codex's independent position but missing from Codex's rebuttal synthesis proposal.** Codex's independent checklist had: "Run runtime target validation if touched skills use subroutines." Codex's rebuttal collapses verification to `skills:scan + hooks:typecheck + framework:verify + tracker`. That is a regression Codex should not concede away. The merged plan must keep the runtime-validation step for any touched skill — either as a dedicated invocation or by confirming `framework:verify` already wires the runtime hook through the affected paths. I conceded this point to Codex in my first-round rebuttal; I am now defending it on Codex's behalf because Codex's own rebuttal lost it.

3. **The `Umbrella Close Criteria` amendment must be a named deliverable, not an implicit consequence.** Codex's rebuttal acknowledges the gap ("the tracker currently under-defines umbrella closure") but the synthesis proposal still ends with "update tracker closure criteria so shape findings cannot be hidden" as one bullet inside a recipe block. The merged plan must promote it to a named checklist item with an explicit edit target (`issues/skill-shape-migration/README.md` `## Umbrella Close Criteria`). Implicit consequences disappear during implementation.

4. **Deferral mechanism still requires an explicit pick — Codex's "exception path" framing assumes one without saying which.** Even if broad close is the default, the plan must answer how a deferred finding is recorded. Two options exist and only one should be picked:
   - **(a)** broaden `Migration Status` table to allow shape-only `intentionally-deferred`/`exempt` rows for skills that are not oversized (extends the tracker convention)
   - **(b)** keep `Migration Status` size-only and use a different deferral surface: either a `## Deferred Findings` table in the same README or a follow-up issue file referenced from the umbrella's `Subissue Status`
   Codex's rebuttal implicitly assumes (a). My first-round rebuttal listed both. The merged plan should pick (a) explicitly because the scanner already reads `Migration Status` rows as exempt-equivalent and adding a parallel deferral surface would split the source of truth. But the pick must be named, not assumed.

**One new constraint I'd add to the merged plan.**

Now that broad close is the default, scope-creep risk goes up. Codex's restraint principle needs a *mechanical* counterpart, not just a stated value. I propose a per-tier allowed-edits whitelist:

- **Catalog/plural/surjection cleanup tier (Codex's middle tier)** — allowed edits, exhaustive: (i) add or rebuild the `## Subroutines` table with `id` as column 1 and the canonical metadata columns; (ii) add or align the local-planning instruction block; (iii) remove singular `subroutine` keys from YAML frontmatter and JSON examples; (iv) update YAML input-key naming where the singular field directly contradicts the plural contract. Any edit outside this whitelist (rewriting prose, restructuring procedures, adding new content, renaming partitions, touching libraries) is out of scope for issue 08 and routes to a follow-up issue.
- **Oversized cleanup tier (Codex's top tier)** — allowed edits inherit the middle tier plus content relocation per the obligation-relocation rule, with a hard "no obligation deletion" guard.
- **Leaf-static cleanup tier (Codex's bottom tier)** — allowed edits: remove the forbidden declaration or call; hoist real spawns to the controller; restructure documentation-only matches so the scanner does not trigger.

This whitelist makes broad close mechanically bounded. It honors Codex's restraint principle without leaving "do less than required" as the implementer's escape hatch.

**Convergence summary.**

- Direction: agreed (scanner-driven, evidence-based, restraint, broad close as default).
- Concrete scope: my Workstream A–H spine + Codex's three-tier edit-depth model replacing Workstream C's flat framing.
- Verification: must include runtime validation; Codex's rebuttal regression on this point should be reverted in synthesis.
- Deferral: explicit pick for `Migration Status` table extension, not implicit.
- Leaf-static: contract-forced repair-or-conditional-close, not "hoist only if needed."
- Close criteria: named deliverable for `## Umbrella Close Criteria` amendment, not implicit.
- New constraint: per-tier allowed-edits whitelist as the mechanical guard against broad-close scope creep.

If synthesis adopts these, the only remaining open item is the deferral-surface pick (option (a) recommended), and that can be folded into the synthesized `plan.md` as a stated decision rather than a fork.

## Addendum Log

- Initial independent Claude planning position written from `planning/plan.md`, `issues/skill-shape-migration/README.md`, `.claude/workflow/skill-shape-contract.md`, and live `bun run skills:scan` output. Codex's position not consulted.
- Rebuttal addendum written against Codex's independent position only. Codex's rebuttal addendum was not read or answered.
- Second-round response added at user's explicit request for a deeper debate. Reads Codex's rebuttal addendum only; concedes the broad-close default and three-tier edit-depth model; pushes back on softened leaf-static framing, missing runtime-validation surface, implicit close-criteria amendment, and unstated deferral mechanism; adds a per-tier allowed-edits whitelist to bound broad close.
