# Position

Codex recommends executing this migration as a controlled parity extraction, not as a prose cleanup. The implementation should treat the current `.claude/skills/dev-build-astro/SKILL.md` as a behavior-bearing source file until every obligation has a recorded destination and every destination has been verified.

The synthesized planning brief is strong enough to execute, but the implementation plan should tighten three operational points before work begins:

- The migration table is the gate. No SKILL.md section should be deleted until `implementation/notes/skill-md-delta.md` records the source section, destination, reconciliation action, and verification evidence.
- The orphan-phase rule should be applied during inventory, then written back into `implementation/plan.md` before content is moved. That keeps the split/bundle decision auditable instead of hidden in the final diff.
- Verification should happen in layers: catalog/frontmatter checks first, subroutine parity checks second, then full hook/framework verification. Waiting until the end to run the scanner makes this issue harder to debug.

This issue should not introduce new framework machinery. The work is already large: relocate existing obligations, preserve Direct Mode, preserve Blueprint exact-target behavior, preserve `parallel_mode: internal`, preserve all 12 default-loaded libraries, and prove `dev-build-astro` can reach `migrated -`.

# Recommended Direction

Use the implementation brief's Workstreams A through D, with one added execution discipline: produce and use the delta note before editing the large skill body.

Recommended sequence:

1. Inventory live surfaces.
   - Count and list `SKILL.md` headings with line ranges.
   - List every current subroutine id from disk.
   - List all default-loaded libraries from frontmatter.
   - Search for `dev-build-astro/SKILL.md` anchor references across `.claude/skills`, `.claude/workflow`, and `issues`.
   - Create `implementation/notes/skill-md-delta.md`.

2. Build the migration table.
   - Start from the expected destination matrix in `planning/plan.md`.
   - Record every current SKILL.md section as one of `keep-in-skill-md`, `relocate-to-subroutine:<id>`, `relocate-to-library:<path>`, or `delete-as-duplicate-of:<path>`.
   - For each existing subroutine destination, compare SKILL.md detail against the target subroutine before moving text.
   - For each orphan phase, apply the three-clause decision rule and record `split` or `bundled` plus the clause that fired.

3. Reconcile destinations before deletion.
   - Merge missing SKILL.md detail into existing subroutines first.
   - Create only the orphan subroutine files the inventory justifies.
   - Add `subroutines/phases/whole-skill-default.md` as ordered-DAG metadata for bundled phases.
   - Keep each subroutine leaf-static: no sibling dispatch and no controller behavior.

4. Slim `SKILL.md`.
   - Preserve frontmatter fields as a closed set except for the singular-to-plural dispatch surface.
   - Rewrite `subroutine` to `subroutines` in optional input and variant predicates.
   - Preserve `parallelizable`, `parallel_mode: internal`, `parallel_notes`, `libraries.required`, `kit`, `mcp_tools`, `allowed-tools`, and `disable-model-invocation`.
   - Replace the current two-column subroutine table with the contract catalog schema.
   - Add Direct Mode local-planning instructions and the required `chosen_plan` / `rationale` log shape.
   - Keep universal rules visible and move executable detail into subroutines or libraries.

5. Repair references and tracker state.
   - Update deleted SKILL.md anchor references to the new subroutine or library target.
   - Keep `issues/skill-shape-migration/README.md` synchronized whenever the issue prefix or migration status changes.
   - Do not advance to `I-synth` until both implementation consultant files have substantive positions and rebuttals.

6. Verify in progressive gates.
   - Run scanner early after catalog/frontmatter edits, then again at the end.
   - Run hook typecheck before full framework verification.
   - Spot-check Direct Mode omitted targets, Direct Mode empty-array targets, and Blueprint Mode exact non-empty target execution.

# Risks

1. Deleting before reconciliation would lose real behavior.

`SKILL.md` still contains rich procedure blocks, including content rendering patterns, media integration detail, and enforcement commands. The smallest safe fix is to make the subroutine or library authoritative first, then delete from SKILL.md.

2. The orphan-phase decision could become invisible.

If the implementer splits or bundles orphan phases only through final file layout, reviewers will have to reverse-engineer the architectural call. Record the rule outcome in `implementation/plan.md` and the section-level evidence in `implementation/notes/skill-md-delta.md`.

3. Frontmatter cleanup can pass the wrong checks.

The planning brief notes that the scanner does not inspect `---` frontmatter for singular residue. The implementation must manually verify the plural rewrite and closed-set preservation.

4. Catalog surjection can drift by typo.

The catalog must match disk ids exactly. Prefer deriving the list from `rg --files .claude/skills/dev-build-astro/subroutines` while editing, then verify with the scanner.

5. Direct Mode could become softer than the contract.

When `handoff.subroutines` is non-empty, execution is exact and ordered. The local-planning block only applies when the field is omitted or empty.

6. Tracker state can lag behind filesystem state.

This issue already depends on synchronized prefix and tracker rows. Any durable state transition must update both the issue root and `issues/skill-shape-migration/README.md` in the same change.

# Simpler Alternative

The simpler safe alternative is to migrate only the sections that already have clear matching subroutines, leave orphan phases documented in `whole-skill-default.md`, and keep the final standalone-orphan split for a follow-up. Codex does not recommend that as the default because the synthesized planning brief already provides an inventory-backed rule for deciding standalone targets now.

However, the simpler alternative is acceptable only if the inventory proves the orphan phases do not meet the split criteria and the final scanner/tracker state still reaches `migrated -`. It should not be used as a convenience shortcut.

# Checklist

- [ ] Confirm the active issue root is `I-draft-05-dev-build-astro-migration` in both the active worktree and main checkout before any future prefix transition.
- [ ] Confirm `issues/skill-shape-migration/README.md` row 05 points at the current issue root and remains `I-draft`.
- [ ] Create `implementation/notes/skill-md-delta.md`.
- [ ] Record every `SKILL.md` heading, line range, destination, reconciliation action, and verification evidence in the delta note.
- [ ] Inventory all current subroutine ids from `.claude/skills/dev-build-astro/subroutines/**`.
- [ ] Inventory all current `libraries.required` entries and preserve the 12 `default_load: true` semantics.
- [ ] Inventory cross-references to `dev-build-astro/SKILL.md` anchors across `.claude/skills`, `.claude/workflow`, and `issues`.
- [ ] Reconcile `phases/environment-check` before deleting Phase 1 detail.
- [ ] Reconcile `phases/mockup-analysis` before deleting Phase 3 detail.
- [ ] Reconcile `phases/component-library-analysis` before deleting Phase 3B detail.
- [ ] Reconcile `phases/content-extraction`, `batch/content-extraction-batch`, `finalize/content-extraction-finalize`, and `prep/compute-content-batch-assignments` before deleting content extraction detail.
- [ ] Reconcile `phases/media-asset-integration` before deleting Phase 4D detail.
- [ ] Reconcile `phases/team-data-integration` before deleting Phase 4E detail.
- [ ] Reconcile `phases/component-build` before deleting component and fidelity detail.
- [ ] Reconcile `phases/page-assembly`, `batch/page-assembly-batch`, and `prep/compute-batch-assignments` before deleting page assembly detail.
- [ ] Reconcile `phases/build-verify` and decide whether post-execution verification needs a distinct target.
- [ ] Reconcile `phases/verification-gates` before deleting checkpoint and prohibition validation commands.
- [ ] Apply the orphan-phase decision rule to Setup, Tailwind Setup, Content Collections, Layouts, Islands, Middleware, SEO, Optimize, Testing, Build, Verify Mockup, Document, and any other inventory-discovered orphan.
- [ ] Record each orphan rule outcome in `implementation/plan.md`.
- [ ] Create only justified new orphan subroutine files.
- [ ] Create `subroutines/phases/whole-skill-default.md` as ordered-DAG metadata for bundled phases.
- [ ] Replace the SKILL.md catalog with exact `id | purpose | use when | multi-fit | key inputs | key outputs` rows.
- [ ] Add Direct Mode local-planning text for omitted or empty `handoff.subroutines`.
- [ ] Add execution log examples with `chosen_plan` and `rationale`.
- [ ] State that non-empty `handoff.subroutines` executes exactly in array order with no substitution.
- [ ] Rewrite frontmatter `subroutine` surfaces to plural `subroutines`.
- [ ] Preserve `targeted/apply-change` as a first-class catalog target.
- [ ] Move universal-rule executable detail into the owning subroutine or library.
- [ ] Slim prohibitions to named rules plus pointers and move command detail into verification surfaces.
- [ ] Update cross-references away from deleted SKILL.md anchors.
- [ ] Run `bun run skills:scan --json` after catalog/frontmatter edits.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Spot-check Direct Mode with `subroutines` omitted.
- [ ] Spot-check Direct Mode with `subroutines: []`.
- [ ] Spot-check Blueprint Mode with a non-empty exact target array.
- [ ] Record verification evidence in the issue before advancing beyond implementation planning.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and usefully sharper than my first pass. I would carry forward most of it into synthesis, especially:

- splitting the work into auditable passes;
- making the inventory artifact a hard gate before deletion;
- isolating the frontmatter rewrite into one small diff;
- isolating cross-reference repair;
- treating `whole-skill-default.md` as an executable leaf-static subroutine when it is advertised as a target;
- requiring spot-check evidence for Direct Mode omitted targets, Direct Mode empty-array targets, and Blueprint exact non-empty targets.

The strongest correction Claude makes is on `subroutines/phases/whole-skill-default.md`. My position described it as ordered-DAG metadata because that is how planning framed it, but Claude is right that an advertised target cannot be only a navigation list. If Direct Mode can choose `phases/whole-skill-default`, the file must have a real `## Process` body containing the bundled orphan procedures inline. The "DAG" portion should be descriptive ordering only, not controller behavior, and the file must remain leaf-static: no Task calls, no Agent calls, no sibling dispatch, and no own `subroutines:` array.

I would not, however, make named commit boundaries part of the implementation contract. The useful invariant is reviewable staging and verification evidence, not the exact commit topology. Some implementers may need to combine commits, split them differently, or work in a dirty issue worktree. The synthesized plan should say "stage these pass boundaries and verify before crossing them," not require exact commit messages or one commit per subroutine. That keeps the contract durable without turning local git hygiene into a source of false failures.

I also disagree with Claude's proposed migration-row state of `migrated-pending-check`. The umbrella tracker explicitly allows only `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, and `exempt`. Synthesis should keep the migration row at `in-migration <final-line-count>` through `C-ready`, then move it to `migrated -` only at terminal `D-merge` after clean check/merge readiness. No extra status should be introduced in this issue.

Claude's line-budget protocol needs one correction. The budget should be monotonic non-increasing after it enters `in-migration`; it should not be raised above the original `oversized 2136` line budget just because Pass 4 is net-add. If catalog/local-planning text would temporarily push `SKILL.md` over 2136, the implementation sequence should reorder a safe deletion or consolidation first, or split Pass 4 so additions and deletions land together under the current budget. The tracker must not normalize temporary growth.

For synthesis, I would merge the two positions this way:

- Use Claude's nine-pass structure as the execution skeleton.
- Keep Codex's delta-note gate as the non-negotiable deletion guard.
- Adopt Claude's executable `whole-skill-default.md` clarification.
- Adopt isolated frontmatter and cross-reference passes.
- Replace exact commit-message requirements with pass-boundary verification requirements.
- Keep the tracker status vocabulary unchanged.
- Require migration line budgets to be monotonic non-increasing; do not allow a temporary line-count raise.
- Keep final migration status as `in-migration <final-budget>` at `C-ready`, then `migrated -` at `D-merge`.

## Addendum Log

- 2026-04-27: Rewrote Codex's independent implementation position from the synthesized implementation and planning briefs, using live `dev-build-astro` inventory context and resetting the rebuttal addendum to pending.
- 2026-04-27: Added Codex's implementation rebuttal. Accepted Claude's pass-based execution structure and executable `whole-skill-default.md` correction, while rejecting exact commit topology as contract and preserving the umbrella tracker status vocabulary plus monotonic line-budget discipline.
