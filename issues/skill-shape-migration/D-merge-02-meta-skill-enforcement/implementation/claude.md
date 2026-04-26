# Position

The planning synthesis at `planning/plan.md` is the inherited decision context. It fixes eight deliverables, seven workstreams, ten acceptance criteria, and the runtime-context rationale that makes the shared anchors mandatory rather than preferred. The implementation phase brief at `implementation/plan.md` (89 lines, originally seeded before issue 01's contract reversal) has a thinner 11-step ordered execution plan that is no longer the source of truth. The merged execution contract is: take the planning synthesis's seven workstreams, turn them into a strict ordered commit sequence against named files, and gate each commit on `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run contracts:verify`.

The live-surface inventory is concrete and bounded:

- `/.claude/skills/_shared/common-boilerplate.md` (244 lines, existing anchor pattern with `{#anchor-id}` markers — `#input-validation`, `#no-fill-in-contract`, `#subroutine-execution-contract`, `#size-check`, `#log-requirements`, `#validation-checklist`, `#halt-protocol`, `#acceptance-criteria`, `#delta-acceptance`). The two new anchors `#dispatch-contract` and `#subroutines-catalog` are additive — they do not replace `#subroutine-execution-contract`, which carries the orthogonal "how to execute when invoked" rules.
- `/.claude/skills/_template/SKILL.md` (376 lines) currently has a legacy `## Subroutines (Optional)` block at line 136 with a `BLOCKING PREREQUISITE` snippet at line 152 and a `Subroutine Dispatcher:` snippet at line 155 that uses the singular field name (`When invoked with subroutine: [partition]/[name]`). The frontmatter examples at lines 57 and 86 also still show the singular form. All of those need to migrate to plural-array form and to the new `## Dispatch` section that defers to `#dispatch-contract`.
- `/.claude/skills/meta-create-skill/SKILL.md` (612 lines — oversized, owned by issue 07 for migration). Edits in this issue must be surgical: the two-question decision tree, Step 6.5 (catalog populate), Step 6.6 (local-planning block insert), Step 10 placeholder-check extension, the line-count item softening, and the anti-pattern list addition. Do not restructure or refactor — that is issue 07's mandate.
- `/.claude/skills/meta-create-skill/kit/`: `skill-template.md`, `partitioned-skill-template.md`, `quickref-template.md`, `contracts-template.md`, `unit-subroutine-template.md`, `feature-subroutine-template.md`, `quickref.md`. Of these, `skill-template.md` and `partitioned-skill-template.md` get the deepest rewrite; `quickref-template.md` and `contracts-template.md` get one bullet each pointing at the new anchors.
- `/.claude/skills/meta-update-skill-subroutines/SKILL.md` (382 lines, has `context_loading.mode: conditional` with `context_targets` enforcement that must not regress).
- `/.claude/skills/meta-update-skill-subroutines/kit/`: `feature-subroutine-template.md`, `quickref.md`, `subroutine-spec-template.yaml`. The `feature-subroutine-template.md` row format and `subroutine-spec-template.yaml` required-field list are the primary edits; `subroutines/updater/skill-table.md` enforces the new column rules.
- `/.claude/skills/meta-create-blueprint/SKILL.md` (385 lines), `subroutines/detection/subroutine-scanning.md`, and `libraries/blueprint-quickref.md`.
- `/.claude/workspaces/global/blueprints/_template.md`.
- `issues/skill-shape-migration/README.md` (in both worktree and main checkout — synced by every durable-state advance).

The size envelope on these surfaces is the practical execution constraint. `_template/SKILL.md` is already 376 lines; the new dispatch and catalog material flows through shared-anchor citations precisely so the template does not grow. `meta-create-skill/SKILL.md` is 612 lines and the planning synthesis explicitly says we add Step 6.5/6.6/decision-tree material without slimming for size — the line-count item is softened to non-blocking guideline; size cleanup belongs to issue 07.

# Recommended Direction

Execute the seven workstreams from the planning synthesis as eight ordered atomic commits. Every commit must leave the worktree in a typecheck-passing, hooks-verifying, contracts-verifying state. Stop at any commit where hook verification fails and root-cause it before proceeding. The order is dictated by dependency: shared anchors must exist before templates cite them, templates must exist before the meta-create-skill steps populate them, and the global blueprint template must come after `meta-create-blueprint` settles the frontmatter contract.

**Commit 1 — Shared anchors (`workstream 1`).**

Add `#dispatch-contract` and `#subroutines-catalog` to `/.claude/skills/_shared/common-boilerplate.md`. Place them after the existing `#subroutine-execution-contract` anchor (around line 80, before `#size-check`) so the runtime contract anchors are grouped. Each new block follows the existing anchor convention exactly:

```markdown
## Dispatch Contract {#dispatch-contract}

Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch

[three-branch procedural restatement]

## Subroutines Catalog {#subroutines-catalog}

Canonical: /.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding
Canonical: /.claude/workflow/skill-shape-contract.md#plural-subroutines-field

[four required columns + two optional columns + ordering rule]
```

The `#dispatch-contract` body must encode the three branches deterministically: (a) non-empty array → read each `subroutines/<partition>/<name>.md` in array order and execute inline, do not substitute, reorder, skip, or fall back, record the executed plan in the log; (b) omitted-or-empty → read `handoff.objective` plus resolved `handoff.inputs.*`, plan one subroutine or an ordered set from the advertised `## Subroutines` catalog, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION` when no safe plan exists, record the chosen plan and rationale in the execution log including an empty plan when whole-skill is chosen; (c) `handoff.mode` does not gate dispatch — it governs workspace, log path, deliverable path, checkpoint policy. Add the explicit note: `subroutines: []` is treated identically to omission, but generators emit omission for clarity.

The `#subroutines-catalog` body lists the four required columns (`id` exact `<partition>/<name>`, `purpose` one line, `use when` concrete trigger, `multi-fit` yes/no/ordered-only), the two optional columns (`key inputs`, `key outputs`), the lexicographic ordering rule, and the explicit prohibition that whole-skill skills (no `subroutines/` folder) MUST NOT carry the catalog.

After this commit, run a side-by-side diff between the new anchors and `/.claude/workflow/skill-shape-contract.md` to confirm semantic equivalence with the canonical contract anchors. Record this verification step in the implementation log.

**Commit 2 — `_template/SKILL.md` (`workstream 2`).**

Rewrite the `## Subroutines (Optional)` block at line 136. Replace the legacy table-with-DELETE-comment, the `BLOCKING PREREQUISITE` snippet at line 152, and the `Subroutine Dispatcher` snippet at lines 155-159 with two clean sections:

- `## Subroutines` — partitioned shape (catalog table using the new four-column format) followed by a one-paragraph local-planning instruction block plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`. For the whole-skill shape, the entire section reduces to the single sentence `This skill has no subroutines; it always executes the whole-skill path documented below.`
- `## Dispatch` — one paragraph naming the three branches without restating their procedure, ending with `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`.

Replace every singular-`subroutine` example in the frontmatter examples at lines 57 and 86 with plural-`subroutines:` ordered-array form. Keep the legacy `## Subroutine Execution Contract` reference at line 161 — it points at `_shared/common-boilerplate.md#subroutine-execution-contract`, which is the orthogonal "how to execute when invoked" anchor and stays valid.

Remove only the legacy comment scaffolds whose content moved to `_shared` or to the new sections. Do not slim for size; do not touch the rest of the template.

**Commit 3 — `meta-create-skill/kit/` templates (`workstream 2 continued`).**

Rewrite `kit/skill-template.md` (single-deliverable shape) to drop the partitioned subroutines block entirely. The single-deliverable template should never carry a `## Subroutines` section. Add a one-line `## Dispatch` section that defers to `#dispatch-contract` and notes the whole-skill behavior.

Rewrite `kit/partitioned-skill-template.md` to use the new four-column catalog plus the `## Dispatch` section. Include a worked example inside the template comments showing whole-skill is a legitimate Direct-Mode choice for a partitioned skill — that example prevents the local-planning block from being read as "must always pick a subroutine."

Update `kit/quickref-template.md` and `kit/contracts-template.md` with one bullet each pointing at `#dispatch-contract` and `#subroutines-catalog`. These two are convenience surfaces; the bullet only needs to record the canonical anchor location, not restate the contract.

Replace every generated template-snippet that referenced singular `subroutine: [partition]/[name]` with plural `subroutines: ["[partition]/[name]"]`. Leave the meta-skill's own optional input field unchanged — that rename is owned by issue 03.

**Commit 4 — `meta-create-skill/SKILL.md` process steps (`workstream 3`).**

Surgical edits only — `meta-create-skill/SKILL.md` is 612 lines and owned by issue 07 for migration:

- Insert the two-question decision tree at the top of the process (before today's Step 1, or as a numbered Step 0): "Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?" — with whole-skill preserved as a first-class branch when neither question's positive trigger fires.
- Insert Step 6.5 (partitioned branch only): populate the `## Subroutines` catalog from input metadata (`id`, `purpose`, `use-when`, `multi-fit`, plus optional `key inputs` / `key outputs` when the spec provides them).
- Insert Step 6.6 (partitioned branch only): insert the canonical Direct Mode local-planning instruction block (one paragraph naming the three branches: pick best-fit advertised subroutine, run an ordered set, run whole-skill, HALT with `NEEDS_CLARIFICATION`) plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`. Skip on the whole-skill branch and assert the catalog/dispatch sections were stripped by the template.
- Extend Step 10 placeholder check: when `## Subroutines` exists, fail when any of the four required columns is missing. Gate the column-presence check on the new catalog's header signature (presence of `multi-fit` column) so legacy two-column generated skills authored before issue 02 do not fail when re-validated; legacy skills are owned by issues 05-08 for migration.
- Soften the existing `Skill is 80-150 lines` validation item to: `Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here).`
- Add the partitioned-template anti-pattern list adopted from Codex's planning position into the partitioned-template authoring guidance: no long reference manuals; no every-target-specific step; no duplicated template prose; no branch-specific instructions in the body.

**Commit 5 — `meta-update-skill-subroutines` (`workstream 4`).**

Rewrite `kit/feature-subroutine-template.md` row format to match the four-column catalog (`id`, `purpose`, `use when`, `multi-fit`), with the optional `key inputs` / `key outputs` columns when the spec includes them.

Update `subroutines/updater/skill-table.md` to enforce the four required columns, lexicographic ordering by `id`, and rejection of specs missing `use_when` or `multi_fit`. Verify by inspection — and by direct grep — that the existing `context_targets` validation for `context_loading.mode: conditional` target skills is not regressed by the new column enforcement. The two checks are orthogonal but both belong in the writer step.

Update `kit/subroutine-spec-template.yaml` to require: `subroutine_id`, target skill path/name, purpose, required inputs, outputs written, HALT conditions, verification, whether Direct Mode or whole-skill behavior changes, required SKILL.md table updates, `use_when`, `multi_fit`, and `context_targets` binding when the target skill has `context_loading.mode: conditional`.

**Commit 6 — `meta-create-blueprint` (`workstream 5`).**

Tighten the Frontmatter Phase Contract in `meta-create-blueprint/SKILL.md`: a phase that pre-pins targets MUST emit a non-empty ordered `subroutines:` array; a phase that delegates MUST omit the `subroutines:` key entirely. Document explicitly that `subroutines: []` is contract-identical to omission but generators emit omission for clarity.

Update `subroutines/detection/subroutine-scanning.md` to parse the new four-column catalog format. Surface `multi-fit` when known. Refuse to emit empty arrays — return omission instead. Continue to handle legacy two-column partitioned-skill catalogs during the migration window (until issues 05-08 land); a hard rejection of legacy format would prevent generating blueprints against not-yet-migrated skills.

Add Step 4.5 to `meta-create-blueprint/SKILL.md` that emits per-phase prose stating "this phase delegates" (no `subroutines:` key) or "this phase hard-pins" (non-empty `subroutines:`) so blueprint readers see the contract behavior the orchestrator will honor.

Explicitly retract any residual "Blueprint Mode must stay explicit / must not rely on Direct Mode local planning" framing from generator prose in `meta-create-blueprint/SKILL.md` and in `libraries/blueprint-quickref.md`. Generated blueprint prose must say: Blueprint Mode and Direct Mode use the same dispatch rule.

**Commit 7 — Global blueprint template (`workstream 6`).**

Rewrite `/.claude/workspaces/global/blueprints/_template.md` to show two phases: one delegated (no `subroutines:` key) and one pre-selected (non-empty ordered `subroutines:` array), each annotated with the dispatch behavior the orchestrator will honor. Keep the existing template structure for everything else.

**Commit 8 — Tracker freshness pass (`workstream 7`).**

Read `issues/skill-shape-migration/README.md` in both the worktree and the main checkout. Verify issue 02's row in `## Subissue Status` is current: folder link `I-draft-02-meta-skill-enforcement` (or whatever the durable-state prefix is at the moment of the commit), `state-prefix` matching the durable state, dependencies and blocks intact, done-evidence updated to reflect the implementation milestone. Verify by inspection that no row in `## Migration Status` was changed by any commit in this issue — issue 02 does not migrate any existing skill.

After implementation synthesis is approved by the user, advance the issue root prefix `I-synth → I-ready` in both checkouts, applying the rename as a `git mv` from the worktree (where the source root is tracked) and the equivalent in the main checkout. Run the duplicate-state guard before each rename: filesystem and `git ls-files --stage -- issues` must agree on a single canonical root for the slug.

**Verification gate at the end of every commit:**

- `bun run hooks:typecheck` — passes.
- `bun run hooks:verify` — passes.
- `bun run contracts:verify` — passes.
- `rg -nE 'subroutine: ' .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` — surfaces only meta-skill input-field references (which issue 03 owns), never generated template-snippet examples.
- `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` — empty.

# Risks

- **Anchor language drift from the workflow contract.** A shared anchor that restates the contract slightly differently from `/.claude/workflow/skill-shape-contract.md` becomes a parallel canonical source. The planning synthesis already addressed this by binding each anchor to citation rather than to authority (`Canonical:` line at the top of each anchor). The implementation must preserve that contract: any change to the anchor language must be paired with a corresponding change to the workflow contract anchor it cites. Mitigation: side-by-side diff at Commit 1 sign-off and at implementation synthesis sign-off; record both diffs in the implementation log.

- **`_shared/common-boilerplate.md` is included by every skill at runtime.** A malformed anchor or a broken reference at the top of the file ripples through every skill execution. Mitigation: stage the two new anchors as additive blocks (no edits to surrounding anchors), run `bun run hooks:verify` after Commit 1 and before any template starts citing the anchors. Ship Commit 1 alone if anything looks off; never bundle anchor additions with template rewrites in the same atomic commit.

- **`meta-create-skill/SKILL.md` surgical-edit drift.** The file is 612 lines and owned by issue 07 for migration. The temptation in implementation review will be to "while I'm here" clean up adjacent prose. That cleanup is out of scope and risks bloating the diff into something issue 07 then has to undo. Mitigation: the implementation diff for Commit 4 should be minimal — decision tree insertion, three step inserts (6.5, 6.6, Step 10 extension), one validation-item rewrite, one anti-pattern list addition. Anything more is an out-of-scope creep flag.

- **Step 10 placeholder check over-firing.** Extending Step 10 to fail on missing catalog columns will trigger on legacy two-column generated skills that have not yet been migrated by issues 05-08. Mitigation: gate the column-presence check on the new catalog's header signature (e.g., presence of the `multi-fit` column header) so legacy two-column tables do not match the new check. This is the same gate `subroutine-scanning.md` uses for backward compatibility during the migration window.

- **`subroutine-scanning.md` legacy-format compatibility.** Issues 05-08 migrate existing skills' `## Subroutines` catalogs to the new four-column format. Until those land, the blueprint generator must still produce sensible output for skills with the old format. Mitigation: the parser update in Commit 6 must accept both formats during the migration window. After issue 08 closes, a follow-up could tighten the parser to four-column-only, but that is not issue 02's concern.

- **`context_targets` regression in `meta-update-skill-subroutines`.** The existing writer enforces `context_targets` for target skills with `context_loading.mode: conditional`. Adding column enforcement on top must be additive. Mitigation: verify with a direct grep against the writer source that the `context_targets` block is untouched after Commit 5; verify with `bun run contracts:verify` against a known-conditional target skill (e.g., `dev-build-astro` if it carries `context_loading.mode: conditional`) that the writer still rejects specs missing `context_targets`.

- **Tracker drift between worktree and main checkout.** Every durable-state prefix change must apply in both checkouts in the same operation. The Duplicate-State Guard from `consult-issue` is the canonical reconciliation procedure. Mitigation: the rename to `I-synth` (after implementation rebuttals close) and to `I-ready` (after implementation synthesis is approved) must each verify both filesystems and `git ls-files --stage -- issues` agree on a single canonical root before the rename, and verify after the rename that no duplicate-prefix root remains.

- **Bun typecheck blind spots for markdown changes.** The implementation work is heavily markdown — templates, SKILL.md bodies, common-boilerplate anchors. `bun run hooks:typecheck` only catches TypeScript errors. `contracts:verify` is the markdown-aware gate. Mitigation: run all three (`hooks:typecheck`, `hooks:verify`, `contracts:verify`) at every commit boundary, not only at PR-ready time.

- **Legacy `subroutine: [partition]/[name]` examples scattered across surfaces.** The grep in the implementation phase brief is intentionally broad and surfaces the meta-skill input-field references along with generated template-snippet examples. Operators reviewing the diff need a clean signal. Mitigation: tighten the verification grep to focus on generated template-snippet contexts (look for the singular form inside fenced code blocks under `## Subroutines` or under `## Process` example outputs); meta-skill input-field references stay alone in this issue.

- **Implementation synthesis fork from the position-and-rebuttal round.** The planning synthesis closed every fork. The implementation phase should converge similarly. The realistic risk is that Codex's implementation position re-introduces the singular-`subroutine` framing or the "Blueprint Mode must stay explicit" framing because `implementation/codex.md` was authored before the planning synthesis (its addendum log entry on `planning/plan.md:99` flags this directly). Mitigation: the rebuttal round will catch any such drift; if Codex's implementation position lands clean against the synthesis, the rebuttal can converge fast.

# Simpler Alternative

Ship Commits 1-6 (shared anchors, `_template/SKILL.md`, `meta-create-skill/kit/*`, `meta-create-skill/SKILL.md` steps, `meta-update-skill-subroutines`, `meta-create-blueprint`) as one PR. Defer Commit 7 (global blueprint template) and Commit 8's mid-implementation tracker freshness checkpoints to a follow-up batch.

This still satisfies the planning synthesis's core enforcement guarantees — every meta-skill emits the new shape, every dispatch surface uses the plural array, the omit-vs-non-empty blueprint contract is enforced at generation time, the catalog format is mandated, and the local-planning block is canonical — but trades two surfaces of operator-facing convenience:

1. The global blueprint template (`/.claude/workspaces/global/blueprints/_template.md`) keeps showing the older single-phase example. Authors who copy from the template still produce contract-compliant output (because `meta-create-blueprint` generates correctly), but they will not see the omit-vs-non-empty distinction documented inline in the template they manually edit.
2. Tracker freshness for issue 02 is verified only at planning sign-off, implementation synthesis sign-off, and `D-merge`, instead of at every implementation commit boundary.

I do not recommend this alternative. The global blueprint template is a small file rewrite (one diff, no logic). The tracker freshness checkpoint is mostly procedural and adds no diff weight. The full eight-commit sequence is the right execution shape, and the simpler alternative is captured here only as a real fallback if mid-implementation review surfaces an unexpected scope blocker on a downstream surface.

If a fallback is genuinely needed, the cleanest cut is Commit 7 (global blueprint template) — that surface has no runtime effect on the meta-skills' output and can be deferred to a follow-up issue without breaking the contract.

# Checklist

### Workstream 1 — Shared anchors

- [ ] Add `## Dispatch Contract {#dispatch-contract}` section to `/.claude/skills/_shared/common-boilerplate.md` after the existing `#subroutine-execution-contract` anchor block. Open with `Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`. Body encodes three branches deterministically with the procedural rules from the planning synthesis.
- [ ] Add `## Subroutines Catalog {#subroutines-catalog}` section to `/.claude/skills/_shared/common-boilerplate.md` immediately after `#dispatch-contract`. Open with two `Canonical:` lines pointing at `#blueprint-phase-target-encoding` and `#plural-subroutines-field`. Body lists four required columns, two optional columns, lexicographic ordering rule, and the prohibition that whole-skill skills MUST NOT carry the catalog.
- [ ] Diff the new anchors against `/.claude/workflow/skill-shape-contract.md` for semantic equivalence. Record the diff in the implementation log.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`. All pass.
- [ ] Commit with message naming the anchor additions explicitly (e.g., `02 meta-skill-enforcement: add #dispatch-contract and #subroutines-catalog to _shared/common-boilerplate.md`).

### Workstream 2 — `_template/SKILL.md`

- [ ] Replace the `## Subroutines (Optional)` block at line 136 (current numbering) with the partitioned-shape `## Subroutines` block (catalog table + local-planning paragraph + `See:` reference) for partitioned skills, or with the single-sentence whole-skill statement for whole-skill skills.
- [ ] Remove the `BLOCKING PREREQUISITE` snippet at line 152 (current numbering) — its content is now carried by `## Dispatch`.
- [ ] Replace the `Subroutine Dispatcher:` snippet at lines 155-159 (current numbering) with a `## Dispatch` section whose body is one paragraph naming the three branches plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`.
- [ ] Migrate frontmatter examples at lines 57 and 86 (current numbering) from singular `subroutine: ...` to plural `subroutines: [...]` ordered-array form.
- [ ] Keep the `## Subroutine Execution Contract` reference at line 161 (current numbering) — that points at the orthogonal `#subroutine-execution-contract` anchor and stays valid.
- [ ] Remove only legacy comment scaffolds whose content moved to `_shared` or to the new sections. No size-driven slimming.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`. All pass.
- [ ] Commit.

### Workstream 3a — `meta-create-skill/kit/` templates

- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/skill-template.md` (single-deliverable shape): drop the partitioned subroutines block entirely; add a one-line `## Dispatch` section that defers to `#dispatch-contract` and notes the whole-skill behavior.
- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`: full four-column catalog, `## Dispatch` section, worked example showing whole-skill is a legitimate Direct-Mode choice for a partitioned skill.
- [ ] Update `/.claude/skills/meta-create-skill/kit/quickref-template.md` with one bullet pointing at `#dispatch-contract` and one bullet pointing at `#subroutines-catalog`.
- [ ] Update `/.claude/skills/meta-create-skill/kit/contracts-template.md` with one bullet pointing at `#dispatch-contract` and one bullet pointing at `#subroutines-catalog`.
- [ ] Replace every singular `subroutine: [partition]/[name]` example inside generated template-snippet contexts with plural `subroutines: ["[partition]/[name]"]`. Leave the meta-skill's own optional input-field references unchanged — that rename is owned by issue 03.
- [ ] Run all three verification commands. Commit.

### Workstream 3b — `meta-create-skill/SKILL.md` process steps

- [ ] Insert the two-question decision tree at the top of the process: "Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?". Whole-skill remains a first-class branch when neither question's positive trigger fires.
- [ ] Insert Step 6.5 (partitioned branch only): populate the `## Subroutines` catalog from input metadata — `id`, `purpose`, `use-when`, `multi-fit`, plus optional `key inputs` / `key outputs` when the spec provides them.
- [ ] Insert Step 6.6 (partitioned branch only): insert the canonical Direct Mode local-planning block (one paragraph naming the three branches: pick best-fit advertised subroutine, run an ordered set, run whole-skill, HALT with NEEDS_CLARIFICATION) plus `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`. Skip on the whole-skill branch and assert the catalog/dispatch sections were stripped by the template.
- [ ] Extend Step 10 placeholder check: when `## Subroutines` is present and uses the new four-column header signature (presence of `multi-fit` column), fail when any of the four required columns is missing. Legacy two-column tables do not match the gate and are owned by issues 05-08 for migration.
- [ ] Soften the existing `Skill is 80-150 lines` validation item to: `Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here).`
- [ ] Add the partitioned-template anti-pattern list to the partitioned-template authoring guidance: no long reference manuals; no every-target-specific step; no duplicated template prose; no branch-specific instructions in the body.
- [ ] No other edits to `meta-create-skill/SKILL.md` — surgical only; size cleanup is owned by issue 07.
- [ ] Run all three verification commands. Commit.

### Workstream 4 — `meta-update-skill-subroutines`

- [ ] Rewrite `/.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` row format to match the four-column catalog.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` to enforce four required columns, lexicographic ordering by `id`, and rejection of specs missing `use_when` or `multi_fit`.
- [ ] Verify by direct grep against the writer source that the existing `context_targets` validation block is untouched. The two checks are orthogonal and both belong in the writer step.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` to require: `subroutine_id`, target skill path/name, purpose, required inputs, outputs written, HALT conditions, verification, whether Direct Mode or whole-skill behavior changes, required SKILL.md table updates, `use_when`, `multi_fit`, and `context_targets` binding when the target skill has `context_loading.mode: conditional`.
- [ ] Run all three verification commands plus a regression check against a known-conditional target skill that the writer still rejects specs missing `context_targets`. Commit.

### Workstream 5 — `meta-create-blueprint`

- [ ] Tighten `/.claude/skills/meta-create-blueprint/SKILL.md` Frontmatter Phase Contract: a phase that pre-pins targets MUST emit a non-empty ordered `subroutines:` array; a phase that delegates MUST omit the `subroutines:` key entirely. Document that `subroutines: []` is contract-identical to omission but generators emit omission for clarity.
- [ ] Update `/.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md` to parse the new four-column catalog format, surface `multi-fit` when known, and refuse to emit empty arrays (return omission instead). Continue to handle legacy two-column partitioned-skill catalogs during the migration window so the generator still works against not-yet-migrated skills.
- [ ] Add Step 4.5 to `/.claude/skills/meta-create-blueprint/SKILL.md` that emits per-phase prose stating "this phase delegates" (no `subroutines:` key) or "this phase hard-pins" (non-empty `subroutines:`).
- [ ] Explicitly retract any residual "Blueprint Mode must stay explicit / must not rely on Direct Mode local planning" framing from generator prose in `meta-create-blueprint/SKILL.md` and in `libraries/blueprint-quickref.md`. Generated blueprint prose must say: Blueprint Mode and Direct Mode use the same dispatch rule.
- [ ] Run all three verification commands. Commit.

### Workstream 6 — Global blueprint template

- [ ] Rewrite `/.claude/workspaces/global/blueprints/_template.md` to show one delegated phase (no `subroutines:` key) and one pre-selected phase (non-empty ordered `subroutines:` array), each annotated with the dispatch behavior the orchestrator will honor. Keep the existing template structure for everything else.
- [ ] Run all three verification commands. Commit.

### Workstream 7 — Tracker freshness and durable-state advance

- [ ] Read `issues/skill-shape-migration/README.md` in both the worktree and the main checkout. Verify issue 02's `## Subissue Status` row carries the current folder link, `state-prefix`, dependencies, blocks, and done-evidence.
- [ ] Verify by inspection that no row in `## Migration Status` was changed by any commit — issue 02 does not migrate any existing skill.
- [ ] After implementation synthesis is approved by the user, advance the issue root prefix `I-synth → I-ready` in both checkouts. Apply the rename via `git mv` from the worktree (where the source root is tracked) and the equivalent operation in the main checkout. Run the Duplicate-State Guard before each rename.
- [ ] Update tracker README rows in both checkouts to reflect the `I-ready` advance.
- [ ] Final pass: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify` all pass against the worktree HEAD.

### Cross-cutting verification at every commit boundary

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun run contracts:verify` passes.
- [ ] `rg -nE "subroutine: " .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-update-skill-subroutines/kit .claude/workspaces/global/blueprints/_template.md` surfaces only meta-skill input-field references.
- [ ] `rg -nE "subroutines: \[\]" .claude/skills .claude/workspaces` returns empty.

## Rebuttal Addendum

Codex's independent implementation position lands on the same destination as mine. Both positions adopt the planning synthesis as the inherited execution contract, accept the eight-deliverable scope, name the same target surfaces (with one exception flagged below), require the shared anchors as deliverables (not preferred-with-fallback), preserve whole-skill generation as a first-class branch, mandate the plural-array contract on every dispatch surface, enforce omit-vs-non-empty for blueprint phases, preserve `context_targets` validation in `meta-update-skill-subroutines`, and explicitly retract the residual "Blueprint Mode must stay explicit" framing. Convergent areas need no debate. The remaining points are real implementation-quality differences worth resolving in synthesis.

**Where Codex's independent position is silent and synthesis must add discipline.**

The biggest implementation-quality gap is commit structure and verification cadence. Codex lists seven workstreams with target files but does not bind them to atomic commits or a strict per-commit verification gate. My position structures the work as eight ordered atomic commits, each gated on `bun run hooks:typecheck` + `bun run hooks:verify` + `bun run contracts:verify` at the commit boundary, with rollback isolation guarantees if any later commit reveals a regression. The `_shared/common-boilerplate.md` change in particular has runtime blast radius — every skill includes those anchors at runtime — so the anchor commit must ship and verify alone before any template starts citing it. A monolithic PR that adds the anchors and rewrites three meta-skills in one diff would still pass type-check at the end but cannot be bisected if a runtime regression emerges three weeks later. Synthesis should adopt the eight-commit ordered structure with per-commit verification, with Commit 1 (anchors) explicitly fenced from Commits 2-8.

The second silence is the Step 10 placeholder-check gating. Codex's checklist line 140 says `meta-create-skill` should add "catalog validation" without specifying that the column-presence check must be gated on the new catalog's header signature (presence of `multi-fit`). This matters because issues 05-08 have not yet migrated existing partitioned skills' two-column `## Subroutines` tables to the four-column format. If `meta-create-skill`'s Step 10 check fires unconditionally against every `## Subroutines` block, legacy two-column tables — which are still valid until issues 05-08 land — will fail validation any time those skills are touched. The validator needs to gate on header signature so legacy tables fall through and four-column tables get the strict required-column check. Synthesis should adopt that gating discipline explicitly.

The third silence is legacy-format compatibility in `subroutine-scanning.md`. Codex's checklist line 146 says the scanner should "parse the new catalog format, surface `multi-fit`, and refuse empty arrays" but does not say it should continue to handle legacy two-column catalogs during the migration window (until issues 05-08 close). If the scanner hard-rejects legacy format, the blueprint generator cannot scan against any not-yet-migrated partitioned skill, which transitively blocks anyone trying to author a blueprint that touches those skills. The scanner needs both formats during the migration window. Synthesis should add this compatibility note.

The fourth silence is the `subroutines: []` regression check. Without an explicit `rg -nE 'subroutines: \[\]' .claude/skills .claude/workspaces` returning empty, the omit-vs-non-empty rule has no automated guardrail and drift can re-enter any time a future generated template is authored. My position lists this grep as a per-commit check; Codex's position omits it. Synthesis should adopt the explicit grep.

The fifth silence is implementation-log discipline. Two verification steps in this issue produce evidence that should be persisted: (a) the side-by-side diff between the two new shared anchors and `/.claude/workflow/skill-shape-contract.md` confirming semantic equivalence at Commit 1 sign-off, and (b) the `context_targets` regression check in Commit 5 confirming the writer still rejects specs missing `context_targets` for `context_loading.mode: conditional` target skills. Codex does not call out where these results land. The natural location is the implementation phase brief's `## Addendum Log` entry at sign-off, with a one-line summary plus diff/grep output reference. Synthesis should bind both verifications to that location.

**Where Codex's independent position adds scope I would push back on.**

Codex's checklist line 139 says: `Update meta-create-skill/kit/unit-subroutine-template.md with exact procedure, inputs, outputs, HALT, and verification expectations.` That template is not in the planning synthesis's deliverables. The synthesis's Deliverable 3 (`planning/plan.md` lines 30-33) names exactly four kit templates: `skill-template.md`, `partitioned-skill-template.md`, `quickref-template.md`, `contracts-template.md`. The unit-subroutine-template.md is in the kit folder but is not a synthesis deliverable, and the substantive rewrite Codex calls for ("exact procedure, inputs, outputs, HALT, and verification expectations") is the same surface that `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` owns under Workstream 4. Doing both means two surfaces are now expressing the same contract, which is the drift risk Codex's own Risk #1 (line 102) warns against.

The narrow defensible edit to `unit-subroutine-template.md` is the plural-sweep — replace any singular `subroutine: [partition]/[name]` template-snippet examples with plural `subroutines: ["[partition]/[name]"]`, same as my checklist's Workstream 3a final item. That is in scope as part of the plural-correctness sweep across all `meta-create-skill/kit/*` files. The substantive rewrite of "exact procedure, inputs, outputs, HALT, and verification expectations" is out of scope and belongs in the spec template under Workstream 4. Synthesis should narrow Codex's checklist line 139 to the plural sweep only and leave the substantive structure to the spec template.

**Where Codex's independent position is sharper than mine and should be adopted into synthesis.**

Codex's mental-model sketch at lines 7-18 is a useful first-principles diagram that mine lacks. It frames the three generated artifact types — generated skill, generated blueprint phase, generated subroutine spec — each with their dispatch shape constraints, in a single visual block. Synthesis should keep that sketch (or fold its three branches into the synthesis walkthrough's mental-model diagram) because it is the first-thing-a-reviewer-sees rendering of the issue's contract.

Codex's negative constraint at line 82 is sharper than mine: `The detection subroutine should ... return either omitted subroutines or a non-empty ordered list. It must not produce a separate hidden execution order.` That phrasing closes a real failure mode my checklist does not name — that the parser could legitimately read the catalog and emit an array but accidentally derive an order from catalog row order rather than from the spec input. Synthesis should adopt that negative constraint explicitly: the scanner's output ordering must come from the user-declared spec ordering, never from the catalog's lexicographic ordering. The catalog ordering exists for human reading; the phase `subroutines:` array ordering is the orchestrator's execution order and is selected by the spec author.

Codex's Risk #2 framing (line 106-108) — including the explicit length-1 array example `subroutines: ["partition/name"]` — is a concrete callout my checklist's plural-sweep step does not foreground. The length-1 case is the highest-risk drift surface because authors who think in plain English will write singular when they have only one target. Synthesis should adopt Codex's explicit length-1-array note in the partitioned-template authoring guidance — alongside the anti-pattern list — so generated artifacts and template-snippet examples both make the length-1-plural shape obvious.

Codex's Risk #4 framing (line 114-116) — `The new generation path must not make every skill carry subroutines. Whole-skill-only output is still correct for simple skills.` — reinforces the two-question decision tree's first-class whole-skill branch. My position has the same constraint embedded in the decision tree language but does not stand it out as a standalone risk. The risk is real because the new partitioned-template carries more apparatus (catalog, dispatch section, local-planning block) and reviewers will be tempted to trigger the partitioned path even for small single-purpose skills "to be safe". Synthesis should adopt Codex's risk verbatim.

**Where Codex's independent position raises a legitimate concern about my recommended direction.**

Codex's Simpler Alternative at line 128 — `keep the implementation strictly textual and template-focused: update the shared anchors, templates, and meta-skill instructions without adding new scripts or validators` — is a stronger boundary than mine. My Simpler Alternative deferred Commit 7 (global blueprint template) and Commit 8's tracker checkpoints. Codex's narrower constraint says: do not add any new TypeScript validators, hooks, or scripts in this issue, even if implementation review thinks one would be useful. That boundary is correct. Issue 03 owns runtime hooks; issue 04 owns the line-count scanner; this issue is generation-time text only. If an implementation reviewer surfaces "the column-presence check should be enforced by a hook," the answer is "issue 03's job, not this one." Synthesis should adopt Codex's narrower simpler-alternative boundary as the actual scope discipline rule, replacing my deferral framing with Codex's no-new-scripts framing.

**Synthesis path I will recommend.**

Adopt my eight-commit ordered structure with per-commit `bun run hooks:typecheck` + `bun run hooks:verify` + `bun run contracts:verify` gating. Adopt my Step 10 header-signature gating for legacy-format compatibility. Adopt my legacy-format compatibility note for `subroutine-scanning.md` during the migration window. Adopt my `subroutines: []` regression grep as a permanent verification check. Adopt my implementation-log discipline for the anchor-equivalence diff and the `context_targets` regression check. Narrow Codex's `unit-subroutine-template.md` checklist item to the plural-sweep only. Adopt Codex's mental-model sketch for the synthesis walkthrough. Adopt Codex's hidden-execution-order negative constraint for `subroutine-scanning.md`. Adopt Codex's explicit length-1-plural-array callout in the partitioned-template authoring guidance. Adopt Codex's whole-skill-still-correct risk as a standalone item. Adopt Codex's no-new-scripts rule as the actual simpler-alternative boundary, replacing my Commit 7/8 deferral framing.

No real fork remains for the synthesizer to escalate to the user after this rebuttal. Every divergence is an implementation-quality detail with one defensibly-correct answer that one side stated and the other side did not. Synthesis can write one execution-grade `plan.md` directly from these inputs.

### Response to Codex's Rebuttal Addendum

The user explicitly asked for the deeper-debate round, so this section answers Codex's `## Rebuttal Addendum` directly. Codex's rebuttal converges on most of my recommended direction — it accepts the live-surface inventory, the shared-anchors-first dependency ordering, the surgical-edit constraint on `meta-create-skill/SKILL.md`, the orthogonality of `#subroutine-execution-contract` versus the new `#dispatch-contract`, the plural-array contract, the omit-vs-non-empty discipline, the tracker freshness rule, and my tighter verification greps. Two points are still worth answering, one is worth fully adopting, and three pieces of operational discipline that Codex was silent on must not be lost as silence-as-agreement is encoded into synthesis.

**Where Codex's narrowing on commit count is correct, and where the substance behind the "eight commits" framing must still survive into synthesis.**

Codex argues that "the implementation plan should require ordered workstreams and verification gates; it should not require a specific commit count unless the user asks for that workflow." That is correct. The number eight is the implementation of the underlying property, not the property itself. Synthesis should drop the "must be exactly eight commits" framing and write the rule as "ordered workstreams plus per-boundary verification, where each coherent boundary is verified before moving on."

What must not be lost is the rollback-isolation reasoning that the eight-commit structure was enforcing. `/.claude/skills/_shared/common-boilerplate.md` is included by every skill at runtime. If a runtime regression surfaces three weeks after this issue ships and the anchors and the template citations rode in the same commit, bisect cannot distinguish "the anchor language is wrong" from "the template citation pattern is wrong." That distinction is implementation-quality oxygen for downstream issues 05-08 (skill migrations) and issue 03 (runtime hooks), both of which will be reading the anchors as canonical and citing them in their own diffs. The rollback-isolation property is what synthesis should encode: ship anchors as their own unit, ship template citations as their own unit, ship meta-skill process edits as their own unit, ship blueprint generator edits as their own unit. The implementer can collapse units when they share blast radius and dependency, but the anchors-versus-citations boundary specifically should remain intact. Synthesis should write this as a recommendation grounded in blast radius, not as a commit-count mandate.

**Where Codex's narrowing on per-commit verification is also correct, with the same property-vs-implementation refinement.**

Codex says synthesis "should phrase it as boundary verification rather than a hard commit-by-commit rule." Same shape of argument: the rule is verify at every coherent boundary, the implementation could be one commit or eight depending on repository state. Synthesis should adopt Codex's framing verbatim. The required gates remain `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, plus the two targeted greps. Whether they run eight times or once depends on how the implementer structures the diff, but the one-time-at-the-end case is acceptable only when the implementer has chosen to ship as one patch and is willing to lose rollback-isolation in exchange for a smaller commit graph. Synthesis should record both the boundary-verification rule and the rollback-isolation property; reasonable implementers will sometimes trade one for the other, and the plan should make that trade visible rather than hidden.

**Where Codex's narrowing on legacy-format compatibility is correct in principle but loses the operational rule, and synthesis must restore it.**

Codex's rebuttal narrows my legacy two-column catalog compatibility recommendation: "do not make generated artifacts emit legacy shapes, do not break existing context-target validation, and if the existing scanner already supports older catalogs, avoid removing that support accidentally. But adding a new dual-format parser or special legacy bypass should be justified by live code evidence during implementation, not mandated in the plan up front." Codex is right that the plan should not mandate new fallback code without live-code evidence — that would be over-building. But the operational rule the implementer needs at Commit 4 and Commit 6 entry is sharper than "preserve if it exists, do not add if not."

The honest operational rule is: at Commit 4 entry, read today's `meta-create-skill/SKILL.md` Step 10 placeholder check. If extending it to enforce the four required columns would cause it to fail against legacy two-column `## Subroutines` tables in not-yet-migrated existing skills, gate the column-presence check on the new four-column header signature (presence of `multi-fit`). If today's check is already structured so that legacy two-column tables fall through, the gate is unnecessary and synthesis should not add scaffolding that does nothing. At Commit 6 entry, the same rule applies to `subroutine-scanning.md`'s parser: read what it does today against partitioned skills with two-column catalogs; if it already handles them, preserve that handling and surface the new `multi-fit` column when present; if it would reject them after the four-column-format edit, that rejection blocks blueprint generation against any not-yet-migrated partitioned skill, and the implementer must either add format-detection or escalate to the user before proceeding. The escalation is the right answer if format-detection turns out to require a substantive parser rewrite — that surface area is owned by issues 05-08's migration work, not by issue 02.

That operational rule preserves Codex's narrowing — no fallback parsing is mandated up front, no broad backward-compatibility behavior is silently authorized — while giving the implementer a clear decision procedure at the two commits where the question actually arises. Synthesis should encode this as an entry-condition check, not as a deliverable. The deliverable surface remains "Step 10 enforces required columns" and "scanner parses the new format and refuses empty arrays"; the entry-condition check is "verify legacy compatibility before extending; gate only if needed; escalate if format-detection would require a substantive parser rewrite."

**Where Codex's rebuttal is silent and synthesis must encode that silence as agreement.**

Codex's rebuttal does not address three points I raised in my owned addendum. By the rebuttal-of-rebuttal convention I read silence here as agreement, but synthesis should make the agreement explicit so future readers do not have to re-derive it.

First, the `unit-subroutine-template.md` scope-creep flag. Codex's rebuttal does not push back on my narrowing of Codex's checklist line 139 to the plural-sweep only. Synthesis should keep the narrowing — substantive structure (procedure, inputs, outputs, HALT, verification) belongs to the spec template under Workstream 4, not to the kit's unit-subroutine-template.md.

Second, the `subroutines: []` regression grep. Codex accepts the targeted-grep framing in general but does not call out the empty-array grep specifically. Synthesis should encode it explicitly because it is the only mechanical guardrail against omit-vs-non-empty drift, and it returns empty by design — a non-empty result is a regression signal, not noise.

Third, the implementation-log discipline. Codex does not address where the anchor-equivalence diff or the `context_targets` regression check evidence lands. Synthesis should bind both to the implementation phase brief's `## Addendum Log` so the evidence is durable and discoverable from the canonical phase document at sign-off and at check.

**Convergence assessment.**

After this rebuttal-of-rebuttal, no real fork remains for the synthesizer to escalate to the user. The substantive disagreements collapse to three property-vs-implementation refinements (commit count → blast-radius isolation rule, per-commit verification → boundary verification, legacy-format mandate → entry-condition check) plus three silences-as-agreement. Synthesis can write one execution-grade `plan.md` directly from these inputs by keeping my eight-workstream structure with Codex's framing — ordered workstreams, blast-radius-grounded boundary recommendations, per-boundary verification, entry-condition checks at Commits 4 and 6, the targeted verification greps, the implementation-log discipline, and the surgical-edit constraint — and merging Codex's eight-bullet synthesis-recommendation list as the scope-control rules.

The decisions left open at synthesis are implementation-time judgment calls about whether to ship as one commit or several, and what the entry-condition checks at Commit 4 and Commit 6 actually produce when the implementer reads the live parsers — not policy disagreements.

## Addendum Log

- 2026-04-26: Initial Claude implementation position written from `implementation/plan.md`, the inherited planning synthesis at `planning/plan.md`, and live target-surface inspection (`_shared/common-boilerplate.md` anchor structure, `_template/SKILL.md` legacy snippets at lines 136/152/155, kit folders for `meta-create-skill` and `meta-update-skill-subroutines`, `meta-create-blueprint` folder structure, global blueprint template existence). Eight ordered atomic commits proposed, mapped 1:1 against the planning synthesis's seven workstreams plus a final tracker-freshness pass. Verification gate is `bun run hooks:typecheck` + `hooks:verify` + `contracts:verify` at every commit boundary plus targeted greps for residual singular-`subroutine` examples and `subroutines: []` literals. Risk inventory tightened against the surgical-edit constraint on `meta-create-skill/SKILL.md` (612 lines, owned by issue 07), the legacy-format compatibility window for `subroutine-scanning.md`, and `_shared/common-boilerplate.md` blast radius. Simpler-alternative captured Commits 1-6 only as a fallback; not recommended. Rebuttal addendum stays pending until Codex's independent implementation position lands.
- 2026-04-26: Rebuttal addendum written against Codex's independent implementation position (which was rewritten the same day from the planning synthesis and converges on every major decision). Main forks: (a) eight-commit ordered structure with per-commit `bun run hooks:typecheck` + `hooks:verify` + `contracts:verify` gating versus Codex's seven workstreams without commit-boundary verification, with the `_shared/common-boilerplate.md` blast radius as the deciding evidence; (b) Step 10 placeholder-check must be gated on the new four-column header signature so legacy two-column tables in not-yet-migrated existing skills do not fail validation; (c) `subroutine-scanning.md` must continue to handle legacy two-column catalogs during the migration window so blueprint generation does not block on issues 05-08 closing; (d) `rg -nE 'subroutines: \[\]'` regression grep as a permanent verification check; (e) implementation-log discipline for the anchor-equivalence diff and the `context_targets` regression check. Codex's `unit-subroutine-template.md` checklist item flagged as scope creep against the planning synthesis's deliverables list — narrowed to the plural-sweep only. Adopted from Codex into the recommended synthesis path: the three-branch generated-artifact mental-model sketch, the hidden-execution-order negative constraint for `subroutine-scanning.md`, the explicit length-1 plural-array callout, the whole-skill-still-correct standalone risk, and the no-new-scripts simpler-alternative boundary. No real fork remains for the synthesizer to escalate to the user.
- 2026-04-26: Deeper-debate response to Codex's rebuttal addendum, at user's explicit request. Three property-vs-implementation refinements accepted from Codex's narrowing: (a) drop the "must be exactly eight commits" framing in favor of "ordered workstreams plus per-boundary verification" while preserving the rollback-isolation property as a recommendation grounded in `_shared/common-boilerplate.md` blast radius, with the anchors-versus-citations boundary specifically retained; (b) accept "boundary verification rather than a hard commit-by-commit rule" framing, with the trade-off recorded so an implementer who collapses to one patch knows they are giving up rollback-isolation; (c) replace the legacy-format compatibility mandate with an entry-condition check at Commit 4 entry (read today's Step 10 placeholder check, gate only if column-enforcement extension would break legacy tables) and Commit 6 entry (read today's `subroutine-scanning.md` parser, preserve handling if it exists, escalate if format-detection would require a substantive parser rewrite). Three silences in Codex's rebuttal encoded as agreement and explicitly preserved into synthesis: the `unit-subroutine-template.md` plural-sweep narrowing, the `subroutines: []` regression grep, and the implementation-log discipline for anchor-equivalence diff and `context_targets` regression check evidence. The issue root advanced from `I-draft` to `I-synth` between rebuttal-addendum writes (both consultant files now contain substantive independent positions plus substantive rebuttal addendums); deeper-debate round was applied at the new path. No real fork remains for the synthesizer to escalate to the user.
