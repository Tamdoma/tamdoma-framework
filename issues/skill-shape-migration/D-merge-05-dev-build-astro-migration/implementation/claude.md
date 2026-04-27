# Position

The synthesized planning brief is execution-grade, but the implementation `plan.md` on disk is a stub from before synthesis. The implementation phase needs to translate the planning decisions into a concrete, ordered, reversible-in-small-steps execution plan with named commits, named verification gates, and one explicit migration-window line-budget protocol. The risk profile here is **silent behavior loss during a long-lived branch**, not architectural ambiguity - the architectural calls are already locked by synthesis. So my implementation position optimizes for: small commits, each individually verifiable; a strict reconciliation-before-deletion sequencing that the diff makes obvious; one isolated frontmatter-rewrite commit so the YAML diff is auditable; one isolated cross-reference repair commit so the rename impact is auditable; and tracker advancement folded into the same commit that produces the corresponding state evidence.

The clearest implementation fork I see (and the one I want to call out so synthesis cannot lose it) is the shape of `subroutines/phases/whole-skill-default.md`. Planning called it "ordered-DAG metadata that lists targets, does not call them." That phrasing is correct in principle but easy to misread. In execution terms, this file is a **single leaf-static subroutine** whose `## Process` section contains the bundled orphan-phase procedures inline, sectioned by former phase boundaries. It does not Task or dispatch to siblings - it executes its own inline procedure. The DAG metadata at the top of the file is descriptive only (it tells a reader which phase ids the bundled body covers, useful for documentation and search); it is not an instruction to dispatch. This distinction matters because the scanner enforces leaf-static via static checks against `subroutines/**/*.md`, and a careless implementation that wrote a "DAG list" without a `## Process` body would fail catalog surjection or read as an orphaned spec.

The second implementation fork, smaller, is **how to track the migration-window line-budget**. The scanner enforces no-growth past the recorded budget on `oversized` and `in-migration` rows. Implementation will produce a series of commits that progressively shrink `SKILL.md`. The migration row should be updated to `in-migration <line-count-after-this-commit>` whenever a commit lowers the line count, and **never raised**, even temporarily. I recommend a specific protocol: implementation lowers the budget only at the end of each pass that net-removes from `SKILL.md`, in the same commit as the pass; never mid-pass. This keeps the budget monotonic-decreasing and makes the scanner happy across the branch's lifetime.

# Recommended Direction

Execute the synthesized plan in nine ordered passes, each producing one focused commit (or a small commit cluster) with explicit verification before moving to the next pass. The passes follow Workstreams A → D from the planning brief, but spread Workstream A across two passes (inventory artifact, then reconciliation enrichment) and isolate the frontmatter rewrite and cross-reference repair into their own passes so the diffs are auditable.

## Pass 1 - Inventory artifact (read-only output)

Produce `issues/skill-shape-migration/I-draft-05-dev-build-astro-migration/implementation/notes/skill-md-delta.md` with one row per current `SKILL.md` section. Columns: `current-section | start-line | end-line | expected-destination | reconciliation-action | verification-evidence`. Use the expected-destination matrix from the planning brief as the starting set; verify each row against the live tree before committing the artifact. This pass produces no skill edits. Commit message: `chore(05): produce skill-md-delta inventory for dev-build-astro migration`.

Verification before next pass:
- The artifact lists every numbered phase, the Pre-Page Assembly Checkpoint Gate, the `## Key Principles` block, the `## PROHIBITED Operations` block, the `## Validation Checklist`, the `## Quality Criteria`, and the `## Sources` section.
- Every row has either a confirmed on-disk subroutine path or an explicit "candidate orphan: apply decision rule" entry.
- For every `relocate-to-subroutine` row, a one-line "richer in SKILL / parity / richer in subroutine" annotation is recorded.

## Pass 2 - Reconciliation enrichment (subroutine-only edits)

For every row in the delta artifact annotated "richer in SKILL", merge the missing SKILL.md detail into the matching subroutine body. Concrete known-richer surfaces from the planning brief and live tree:
- Phase 4D media manifest table → merge into `subroutines/phases/media-asset-integration.md`.
- Pre-Page Assembly Checkpoint Gate → merge gate detail into `subroutines/phases/verification-gates.md`.
- Any per-phase nuance the inventory uncovered.

Each subroutine commit in this pass touches only files under `.claude/skills/dev-build-astro/subroutines/`. **No edits to SKILL.md in this pass**. Commit message pattern: `feat(05): enrich <subroutine-id> with missing SKILL.md detail before deletion`.

Verification before next pass:
- Per-subroutine diff: every formerly-richer SKILL.md detail is now present in the subroutine.
- `bun run hooks:typecheck`: clean.
- `bun run skills:scan --json`: row for `dev-build-astro` still resolves; no new violations introduced by the enrichment edits.

## Pass 3 - Orphan-phase decision rule application

Apply the synthesized decision rule (three clauses (a), (b), (c)) against the inventory. Record the per-phase outcome (split or bundled, plus the rule clause that fired) inside `implementation/plan.md` under a new `## Orphan Phase Decisions` section. Then create files:

- For each orphan phase the rule promotes to a standalone target, create `subroutines/phases/<name>.md` with the contract frontmatter (`name`, `parent_skill: dev-build-astro`, `version`, `description`, `inputs`, `outputs`) and a `## Process` body sourced from the corresponding SKILL.md walkthrough. **No edits to SKILL.md yet** - the source content is copied, not moved.
- For the bundled orphan phases, create `subroutines/phases/whole-skill-default.md` as a **single leaf-static subroutine** with:
  - Contract frontmatter (no `subroutines:` array, no Task/Agent declarations).
  - A descriptive `## Bundled Phase Order` block at the top listing the phase ids the body covers (documentation only, not a dispatch instruction).
  - A `## Process` body containing the bundled orphan-phase procedures inline, sectioned by former phase boundaries.

Commit pattern: one commit per new subroutine file, plus one final commit recording the `## Orphan Phase Decisions` table inside `implementation/plan.md`. Commit messages: `feat(05): split <phase> into subroutines/phases/<name>` and `feat(05): bundle remaining orphan phases under phases/whole-skill-default` and `docs(05): record orphan-phase decision outcomes`.

Verification before next pass:
- `bun run skills:scan --json`: every new subroutine file passes leaf-static and frontmatter checks; catalog surjection still pre-violates because the catalog has not been rebuilt yet (expected, addressed in Pass 4).
- `bun run hooks:typecheck`: clean.
- Each new subroutine has the contract frontmatter (no missing required keys).
- `whole-skill-default.md` does not declare a `subroutines:` array, does not call Task or Agent, and has a non-empty `## Process` body.

## Pass 4 - SKILL.md catalog reshape + local-planning block + dispatcher tighten (net-add to SKILL.md)

Replace the existing `## Subroutines` table in `dev-build-astro/SKILL.md` with the contract catalog schema (`id | purpose | use when | multi-fit | key inputs | key outputs`). Build the table by literally enumerating every file under `subroutines/<partition>/<name>.md` (no maintained generator required - implementation can use a one-shot script discarded after use, or build the table by hand from a `find` listing). Then:

- Add the local-planning instruction block per contract `#omitted-target-local-planning`, including the contract-exact dispatch phrasing from `#mode-independent-dispatch`. **The phrase "prefer useful advertised subroutines where they help" must not appear** - replace with the exact rule "when `handoff.subroutines` is non-empty, the skill executes the listed targets in array order with no substitution; when omitted or empty, the skill local-plans".
- Add the local-planning log schema and three case examples (single advertised, ordered set, whole-skill-default empty plan) verbatim from the planning brief.
- Tighten the existing dispatcher block (currently lines 208-218) to cite `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`; remove duplicated wording.

This pass is **net-add** plus the catalog table replacement; it does not delete any per-phase walkthroughs yet. Commit message: `feat(05): reshape SKILL.md catalog and add local-planning block`.

Verification before next pass:
- `bun run skills:scan --json`: catalog presence ✓, id surjection ✓, plural-field visibility ✓.
- The new local-planning block contains the contract-exact dispatch phrasing.
- The new log schema is present with all three case examples.
- The dispatcher block cites the two shared contract anchors.
- SKILL.md line count went **up** in this pass; record the new line count in the migration row as `in-migration <new-budget>` in the same commit.

## Pass 5 - Per-phase walkthrough deletion (large net-remove from SKILL.md)

Delete from `dev-build-astro/SKILL.md` the detailed walkthroughs for every phase whose subroutine is now reconciled and authoritative:
- Phase 1 Environment Check
- Phase 3 Mockup Analysis
- Phase 3B Component Library Analysis
- Phase 4 / 4C Content Extraction
- Phase 4D Media Asset Integration
- Phase 4E Team Data Integration
- Phase 7 / 7B Components / Fidelity
- Phase 10 Pages
- Phase 15 Build (only if Pass 3 split it; otherwise it lives in `whole-skill-default`)
- Phase 18 Post-Execution Verification
- Pre-Page Assembly Checkpoint Gate
- Every orphan phase that Pass 3 promoted to a standalone target or bundled under `whole-skill-default`.

Each deletion replaces the `### Phase N` block with **nothing** - the catalog table from Pass 4 already has the navigation. Commit pattern: one commit per coherent group of deletions (e.g., `feat(05): remove Phase 1 / 3 / 3B walkthroughs from SKILL.md` and `feat(05): remove Phase 4 family walkthroughs from SKILL.md`).

Verification at end of pass:
- For every deletion commit: `git diff` shows the deleted block is identical or strictly subset to the corresponding subroutine body, evidencing zero behavior loss.
- `bun run skills:scan --json`: no new violations; `dev-build-astro` row tracks the new line count.
- `bun run hooks:typecheck`: clean.
- After the pass, lower the migration-row budget to the new line count in the same commit cluster.

## Pass 6 - Universal-rule consolidation + library extraction

- Slim `## Key Principles` (current lines 220-432) to a tight enumeration of universal rules with one-sentence bodies plus pointers to the subroutine or library that owns the executable detail.
- Move the overflow rendering code block (current lines 316-432) and the `contentAreaClasses` declarations (current lines 1162-1300) to `libraries/content-separation-patterns.md` (or a new `libraries/overflow-rendering.md` if `content-separation-patterns.md` does not exist or already has clear scope). Also embed the patterns into `subroutines/phases/page-assembly.md` and `subroutines/phases/component-build.md` where they apply.
- Slim `## PROHIBITED Operations` (current lines 1845-2009) to a named-prohibition table with rationale + script pointer (`scripts/verify-astro-architecture.js`). Move full `grep` validation commands into `subroutines/phases/verification-gates.md` and the verification scripts' help text.

Commit pattern: one commit per logical move (e.g., `feat(05): extract overflow rendering patterns to libraries/overflow-rendering.md`, `feat(05): slim SKILL.md Key Principles to universal rules + pointers`, `feat(05): slim SKILL.md PROHIBITED Operations to table + pointers`).

Verification at end of pass:
- The library files exist and contain the moved content.
- `bun run skills:scan --json`: clean.
- SKILL.md line count is now substantially smaller; lower the migration-row budget in the final commit of the pass.

## Pass 7 - Frontmatter rewrite (single isolated commit)

In `dev-build-astro/SKILL.md` frontmatter:
- Replace optional input `subroutine: <string>` with `subroutines: <array>` (matching `handoff.subroutines`).
- Rewrite each `variants[].when.subroutine: "..."` clause to `variants[].when.subroutines: ["..."]` (an `includes` predicate against the plural array).
- **Preserve every other behavior-bearing field as a closed set:** `parallelizable`, `parallel_mode: internal`, `parallel_notes`, `libraries.required` (all 12 entries with `default_load: true`), `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`, plus the input manifest types/required/optional set apart from the singular dispatch surface.

This is a single isolated commit so the YAML diff is auditable. Commit message: `feat(05): rewrite SKILL.md frontmatter to plural subroutines + preserve closed set`.

Verification:
- `git diff` shows only the singular→plural transformations plus no other frontmatter changes.
- `bun run hooks:typecheck`: clean (this commit may exercise the runtime validation from issue 03).
- `bun run skills:scan --json`: clean.
- Manual check: the 12 `libraries.required` entries are still present with `default_load: true`; `parallel_mode: internal` is unchanged; `parallel_notes` block is unchanged.

## Pass 8 - Cross-reference repair (single isolated commit)

Search for cross-skill references to `dev-build-astro/SKILL.md` anchors across `.claude/skills/`, `.claude/workflow/`, and `issues/`. Update them to the new subroutine or library locations.

Search patterns:
- `dev-build-astro/SKILL.md#<anchor>` — anchor links into the old SKILL.md sections.
- `dev-build-astro/SKILL.md\b` — bare references that may need new pointer text.
- Any anchor IDs that came from deleted SKILL.md sections (e.g., `#phase-1-environment-check`, `#phase-3-mockup-analysis`, `#contentareaclasses`, `#prohibited-operations`).

Commit message: `chore(05): update cross-references after SKILL.md migration`.

Verification:
- `git grep 'dev-build-astro/SKILL.md#' -- '.claude/' 'issues/'` returns only references that point at sections still present in the new SKILL.md (frontmatter, dispatcher, catalog, local-planning block, slimmed Key Principles, slimmed PROHIBITED Operations, Validation Checklist, Quality Criteria, Sources).
- No reference points at a deleted anchor.

## Pass 9 - Verification + spot-check handoffs + tracker terminal advancement

Run the verification suite:
- `bun run skills:scan --json` — no `violations` for `dev-build-astro`; all `shape_checks` `ok`; row in tracker resolves correctly.
- `bun run hooks:typecheck` — clean.
- `bun run framework:verify` — exit 0.

Construct three spot-check handoffs and execute them through the orchestrator (or via a synthetic handoff JSON if the orchestrator harness supports it):

1. **Direct Mode no-targets**: handoff with `subroutines` omitted entirely, real `objective` like "Build a marketing landing page from this mockup". Expected: skill local-plans, log entry shows `chosen_plan: [...]` (e.g., a multi-phase ordered set ending in build-verify) and a non-empty `rationale`.
2. **Direct Mode empty-array**: handoff with `subroutines: []`, real `objective` like "Apply a one-shot CSS class swap". Expected: skill local-plans, log entry shows `chosen_plan: ["targeted/apply-change"]` and a `rationale` that mentions the targeted fast-path.
3. **Blueprint Mode non-empty**: handoff with `subroutines: ["phases/mockup-analysis"]`, real `objective`. Expected: skill executes `phases/mockup-analysis` exactly, no substitution, no preference; the log entry mirrors `chosen_plan: ["phases/mockup-analysis"]` with `rationale: "blueprint dispatch (controller-supplied)"` or equivalent.

Capture spot-check evidence (handoff input + log output) into `implementation/notes/spot-check-evidence.md` for the C-ready review.

Tracker terminal advancement happens **only after** the C-ready review is clean (this is the next phase's responsibility, not Pass 9's). Pass 9's tracker action is to advance the migration row to `migrated-pending-check <new-budget>` or to leave it at the `in-migration <new-budget>` value reached at end of Pass 6, whichever the tracker schema allows. Final advancement to `migrated -` happens at `D-merge`.

Commit pattern: `chore(05): record verification + spot-check evidence`.

## Tracker advancement protocol (applies across all passes)

Every prefix change must update `issues/skill-shape-migration/README.md` in the same commit:

- **`I-draft → I-synth`**: when both implementation consultants finish independent + rebuttal. Tracker row 05 reads `I-synth`. (Owned by consult-issue, not by this implementation pass.)
- **`I-synth → I-ready`**: when implementation synthesis is approved. Tracker row 05 reads `I-ready`.
- **`I-ready → C-ready`**: when implementation execution finishes Pass 9 and verification is clean. Tracker row 05 reads `C-ready`. Migration row reads `in-migration <final-budget>`.
- **`C-ready → C-fix`**: only if check-issue finds repair needed. Tracker row 05 reads `C-fix`.
- **`C-fix → C-ready`**: after repair. Tracker row 05 returns to `C-ready`.
- **`C-ready → D-merge`**: after a clean check-issue pass. Tracker row 05 reads `D-merge`. Migration row reads `migrated -`.

The migration-row line-budget is monotonic-decreasing across passes 4 → 9. Never raise it.

# Risks

- **Reconciliation gap is the single highest-risk failure mode.** If Pass 2 misses a "richer in SKILL" annotation in Pass 1's delta artifact, Pass 5 deletes the SKILL.md section and the subroutine no longer carries the deleted detail. Mitigation: Pass 1's delta artifact must be the implementation gate - Pass 5 cannot proceed for any phase whose row still has an outstanding "richer in SKILL" annotation.
- **Frontmatter rewrite risks losing parallel-mode metadata.** YAML frontmatter is order-preserving in some readers and order-irrelevant in others; the rewrite touches `inputs.optional` and `variants[].when.*` which sit alongside `parallelizable`, `parallel_mode`, `parallel_notes`, and `libraries.required`. A careless full-rewrite could lose or reorder these. Mitigation: Pass 7 is one isolated commit that touches only the dispatch-related surfaces, with explicit grep verification that the 12 `libraries.required` entries and the parallel-mode block are unchanged.
- **whole-skill-default.md misclassification as a metadata file vs leaf subroutine.** If implementation writes `whole-skill-default.md` as a thin DAG list with no `## Process` body, the scanner's catalog-surjection check will resolve it (file exists), but Direct Mode local-planning that picks `phases/whole-skill-default` would have nothing to execute. Mitigation: Pass 3 must produce `whole-skill-default.md` as a single leaf-static subroutine with both a descriptive bundled-phase-order block (documentation only) and a non-empty `## Process` body containing the inline bundled procedure.
- **Long-lived migration branch and library-loading drift.** The migration window may span days. During that window, other PRs may touch the 12 default-loaded libraries. If those libraries change shape, the regression checklist for `libraries.required` fails. Mitigation: rebase early and often; flag any library-loading-related diff as a re-verification trigger.
- **Cross-reference repair miss.** Pass 8's grep patterns may miss anchors with non-standard formatting (e.g., `[See Phase 4D](dev-build-astro/SKILL.md#phase-4d-media-asset)`). Mitigation: also grep for the deleted anchor IDs themselves (`#phase-1-`, `#phase-4d-`, `#contentareaclasses`, etc.) and inspect every match.
- **Migration-row line-budget regression on accidental commit.** If a developer pushes a commit that adds lines to SKILL.md (e.g., a docstring fix) without lowering the migration row, the scanner refuses the commit. Mitigation: document the migration-row protocol in the implementation plan; CI catches the regression early.
- **Spot-check fixture brittleness.** The three Pass 9 spot-checks depend on the orchestrator harness or synthetic-handoff tooling. If the harness has not been updated for plural `handoff.subroutines`, the spot-checks may fail for harness reasons rather than skill reasons. Mitigation: confirm before Pass 9 that issue 03 runtime validation has landed and the harness reads plural arrays.
- **Inventory artifact decay across passes.** The delta artifact written in Pass 1 may become stale if Pass 2's reconciliation enrichment uncovers new "richer in SKILL" rows the original inventory missed. Mitigation: the artifact is editable; update it at the end of Pass 2 with any newly-discovered rows before proceeding to Pass 3.

# Simpler Alternative

The simpler implementation alternative is to **collapse Passes 4-7 into one large commit**. Implementation writes one giant SKILL.md replacement file in a single commit, with the new catalog, the local-planning block, the slimmed Key Principles, the slimmed PROHIBITED Operations, and the rewritten frontmatter all at once. The deletions of per-phase walkthroughs are implicit in the new file shape.

The trade-off: the diff for that single commit is enormous and effectively unreviewable. A reviewer cannot verify reconciliation-before-deletion at the diff level - they have to trust the implementation note. The audit story for the frontmatter rewrite specifically (which is the highest-risk surface) gets lost in the noise.

I would land the simpler alternative only if implementation runs into a sequencing problem where the multi-pass approach leaves SKILL.md in an awkward intermediate state that fails some intermediate verification gate. Given the verification gates in the multi-pass plan are scoped to that pass (catalog after Pass 4, walkthrough deletions only after subroutines are authoritative, frontmatter only after structure is right), I do not expect this to happen.

# Checklist

- [ ] **Pass 1 - Inventory artifact**
  - [ ] Create `implementation/notes/skill-md-delta.md` with one row per current SKILL.md section.
  - [ ] Annotate every `relocate-to-subroutine` row with "richer in SKILL / parity / richer in subroutine".
  - [ ] List every orphan phase as "candidate orphan: apply decision rule".
  - [ ] Commit: `chore(05): produce skill-md-delta inventory for dev-build-astro migration`.

- [ ] **Pass 2 - Reconciliation enrichment (subroutines only)**
  - [ ] Merge Phase 4D media manifest table into `subroutines/phases/media-asset-integration.md`.
  - [ ] Merge Pre-Page Assembly Checkpoint Gate detail into `subroutines/phases/verification-gates.md`.
  - [ ] Merge any other "richer in SKILL" detail per delta artifact into the matching subroutine.
  - [ ] Per-subroutine commits: `feat(05): enrich <subroutine-id> with missing SKILL.md detail before deletion`.
  - [ ] `bun run hooks:typecheck` clean; `bun run skills:scan --json` no new violations.

- [ ] **Pass 3 - Orphan-phase decision rule application**
  - [ ] Apply the three-clause rule against the inventory.
  - [ ] Record per-phase outcome in a new `## Orphan Phase Decisions` section of `implementation/plan.md`.
  - [ ] Create `subroutines/phases/<name>.md` for each promoted standalone target with contract frontmatter and `## Process` body sourced from the SKILL.md walkthrough (copy, do not move).
  - [ ] Create `subroutines/phases/whole-skill-default.md` as a single leaf-static subroutine with a descriptive `## Bundled Phase Order` block and a non-empty `## Process` body containing the inline bundled procedure.
  - [ ] Per-file commits: `feat(05): split <phase> into subroutines/phases/<name>` and `feat(05): bundle remaining orphan phases under phases/whole-skill-default` and `docs(05): record orphan-phase decision outcomes`.
  - [ ] `bun run skills:scan --json`: every new subroutine passes leaf-static + frontmatter; surjection still pre-violates (expected).
  - [ ] `whole-skill-default.md` does NOT declare a `subroutines:` array, does NOT call Task / Agent.

- [ ] **Pass 4 - Catalog reshape + local-planning block + dispatcher tighten**
  - [ ] Replace `## Subroutines` table with the contract schema: `id | purpose | use when | multi-fit | key inputs | key outputs`.
  - [ ] Build catalog by enumerating `subroutines/<partition>/<name>.md` files (one-shot helper allowed; no maintained generator).
  - [ ] Add local-planning instruction block per `#omitted-target-local-planning`.
  - [ ] Use the contract-exact dispatch phrasing from `#mode-independent-dispatch`. The phrase "prefer useful advertised subroutines where they help" must NOT appear.
  - [ ] Ship the local-planning log schema (`chosen_plan: [...]; rationale: "..."`) plus the three case examples (single advertised, ordered set, whole-skill-default empty plan).
  - [ ] Tighten dispatcher block (currently lines 208-218) to cite `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`.
  - [ ] Commit: `feat(05): reshape SKILL.md catalog and add local-planning block`.
  - [ ] Update migration row to `in-migration <new-line-count>` in the same commit.
  - [ ] `bun run skills:scan --json`: catalog presence, id surjection, plural-field visibility all `ok`.

- [ ] **Pass 5 - Per-phase walkthrough deletion**
  - [ ] Delete `### Phase N` walkthroughs for every phase whose subroutine is reconciled and authoritative.
  - [ ] Group deletions into coherent commits (e.g., `feat(05): remove Phase 1 / 3 / 3B walkthroughs from SKILL.md`).
  - [ ] Per-deletion: `git diff` shows the deleted block is identical or subset to the corresponding subroutine body.
  - [ ] At end of pass, lower migration-row budget to new line count in the same commit cluster.
  - [ ] `bun run skills:scan --json`: no new violations.

- [ ] **Pass 6 - Universal-rule consolidation + library extraction**
  - [ ] Slim `## Key Principles` to one-sentence bodies + pointers.
  - [ ] Extract overflow rendering pseudocode (lines 316-432) and `contentAreaClasses` declarations (lines 1162-1300) to `libraries/content-separation-patterns.md` or a new `libraries/overflow-rendering.md`.
  - [ ] Embed the patterns into `subroutines/phases/page-assembly.md` and `subroutines/phases/component-build.md` where they apply.
  - [ ] Slim `## PROHIBITED Operations` to a named-prohibition table + script pointer.
  - [ ] Move full `grep` validation commands into `subroutines/phases/verification-gates.md` and the verification scripts' help text.
  - [ ] Per-logical-move commits: `feat(05): extract overflow rendering patterns to libraries/overflow-rendering.md`, `feat(05): slim SKILL.md Key Principles to universal rules + pointers`, `feat(05): slim SKILL.md PROHIBITED Operations to table + pointers`.
  - [ ] Lower migration-row budget in the final commit of the pass.

- [ ] **Pass 7 - Frontmatter rewrite (single isolated commit)**
  - [ ] Replace optional input `subroutine: <string>` with `subroutines: <array>`.
  - [ ] Rewrite `variants[].when.subroutine: "..."` to `variants[].when.subroutines: ["..."]`.
  - [ ] Preserve closed set: `parallelizable`, `parallel_mode: internal`, `parallel_notes`, all 12 `libraries.required` entries with `default_load: true`, `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`, plus input manifest types/required/optional apart from the dispatch surface.
  - [ ] Commit: `feat(05): rewrite SKILL.md frontmatter to plural subroutines + preserve closed set`.
  - [ ] `git diff` shows only the singular→plural transformations.
  - [ ] `bun run hooks:typecheck` clean (exercises issue 03 runtime validation).
  - [ ] `bun run skills:scan --json` clean.

- [ ] **Pass 8 - Cross-reference repair**
  - [ ] Grep `.claude/skills/`, `.claude/workflow/`, `issues/` for `dev-build-astro/SKILL.md#`, `dev-build-astro/SKILL.md\b`, and deleted anchor IDs (`#phase-1-`, `#phase-4d-`, `#contentareaclasses`, etc.).
  - [ ] Update each match to the new subroutine or library location.
  - [ ] Commit: `chore(05): update cross-references after SKILL.md migration`.
  - [ ] `git grep 'dev-build-astro/SKILL.md#'` returns only references that point at sections still present in the new SKILL.md.

- [ ] **Pass 9 - Verification + spot-check handoffs**
  - [ ] `bun run skills:scan --json`: no `violations` for `dev-build-astro`; all `shape_checks` `ok`.
  - [ ] `bun run hooks:typecheck`: clean.
  - [ ] `bun run framework:verify`: exit 0.
  - [ ] Spot-check Direct Mode no-targets (handoff with `subroutines` omitted, real `objective`); log entry shows `chosen_plan` + `rationale`.
  - [ ] Spot-check Direct Mode empty-array (`subroutines: []`, real `objective` for targeted change); log shows `chosen_plan: ["targeted/apply-change"]`.
  - [ ] Spot-check Blueprint Mode non-empty (`subroutines: ["phases/mockup-analysis"]`); skill executes exactly that subroutine, no substitution.
  - [ ] Capture handoff input + log output into `implementation/notes/spot-check-evidence.md`.
  - [ ] Commit: `chore(05): record verification + spot-check evidence`.

- [ ] **Tracker advancement (folded into the above passes)**
  - [ ] At `I-ready → C-ready`: tracker row 05 reads `C-ready`; migration row reads `in-migration <final-budget>`.
  - [ ] At `C-ready → D-merge`: tracker row 05 reads `D-merge`; migration row reads `migrated -`.

- [ ] **Regression sub-checklist (carry through every pass)**
  - [ ] `parallel_mode: internal` and `parallel_notes` block are unchanged.
  - [ ] All 12 `libraries.required` entries still load with `default_load: true`.
  - [ ] `targeted/apply-change` survives as a first-class advertised target.
  - [ ] Direct broad build can still invoke the whole skill.
  - [ ] Blueprint component/page assembly can target exact subroutines.
  - [ ] All previous required inputs remain enforced.
  - [ ] Logs use handoff output paths.
  - [ ] Build verification still runs.
  - [ ] No new file under `subroutines/**` calls Task / Agent or declares a `subroutines:` array.

## Acceptance Criteria

(Inherited from the synthesized planning brief; restated here for execution-grade clarity.)

- `dev-build-astro/SKILL.md` is contract-shaped: universal rules, startup, dispatcher, advertised catalog, local-planning block (with logging schema), final verification reference, frontmatter.
- The `## Subroutines` catalog matches the contract schema; every advertised id resolves to an on-disk file; every on-disk catalogued subroutine appears in the catalog; surjection is exact.
- Direct Mode handoffs without `subroutines` produce correct artifacts; the chosen plan plus rationale appears in the execution log per the documented schema.
- Blueprint Mode handoffs with non-empty `subroutines` dispatch to exactly the listed targets in array order with no substitution.
- Per-phase procedure formerly in SKILL.md now lives in the subroutine that owns the phase, with no behavioral drift; reconciliation evidence is captured in `implementation/notes/skill-md-delta.md`.
- Universal Key Principles and Prohibitions remain in SKILL.md as short rules + pointers; full executable detail lives in `libraries/` or the relevant subroutine.
- Frontmatter `subroutine: string` legacy input is replaced by plural `subroutines: array`; variant predicates use the plural form. Every other behavior-bearing frontmatter field is preserved as a closed set.
- `targeted/apply-change` survives as a first-class advertised target with no behavior change.
- Cross-references to `dev-build-astro/SKILL.md` anchors are updated everywhere.
- `bun run skills:scan` clean; `bun run hooks:typecheck` clean; `bun run framework:verify` exit 0.
- Tracker `## Subissue Status` and `## Migration Status` rows updated in the same commit as every prefix gate. The dev-build-astro migration-status row reaches `migrated -` at terminal `D-merge`.
- Three spot-check handoffs (Direct Mode no-targets, Direct Mode empty-array, Blueprint Mode non-empty) produce expected results captured in `spot-check-evidence.md`.

## Done Means

Passes 1 through 9 land as a sequence of focused commits on the issue branch. Pass 9 verification is clean. Tracker row 05 is at `C-ready` with migration row at `in-migration <final-budget>`. Spot-check evidence is captured. The branch is ready for `check-issue` and (assuming clean check) tracker terminal advancement to `D-merge` with migration row at `migrated -`.

## Rebuttal Addendum

Codex and I converge on the operational backbone — inventory-before-deletion as the gate, layered/progressive verification, closed-set frontmatter preservation, contract-exact dispatch phrasing, catalog surjection derived from disk, `targeted/apply-change` preserved, no new framework machinery, and tracker-at-every-prefix sync. Codex's "verification in layers" framing (catalog/frontmatter first, parity second, full hook/framework last) is a clean articulation of the same gate idea I had implicit across my nine passes — adopt it as written. The rebuttal below targets the places where Codex's brief is either missing the implementation-grade specificity that prevents silent behavior loss in a long-lived migration branch, or is reusing the planning brief's abstract phrasing where execution needs a sharper rule.

### 1. `whole-skill-default.md` must be a leaf-static subroutine with a `## Process` body, not "ordered-DAG metadata"

Codex's recommended-direction step 3 ("Add `subroutines/phases/whole-skill-default.md` as ordered-DAG metadata for bundled phases") and checklist line 110 ("Create `subroutines/phases/whole-skill-default.md` as ordered-DAG metadata for bundled phases") read, taken literally, as instructions to ship a thin DAG list with no executable body. If implementation does that, two things break:

- The scanner's catalog surjection check resolves (file exists), but Direct Mode local-planning that picks `phases/whole-skill-default` has nothing to run — the skill quietly produces no work.
- A future skill author looking at `whole-skill-default.md` cannot tell whether the bundled orphan phases live somewhere else or are simply lost.

The correct execution shape is a **single leaf-static subroutine** with: contract frontmatter (no `subroutines:` array, no Task/Agent), a descriptive `## Bundled Phase Order` block at the top listing the phase ids the body covers (documentation only, not a dispatch instruction), and a non-empty `## Process` body containing the bundled orphan-phase procedures inline, sectioned by former phase boundaries. The "DAG" framing is descriptive metadata at the top of the file — it is not the file's primary content.

**Requested change:** synthesized `plan.md` adopts the leaf-static-subroutine framing for `whole-skill-default.md`, explicitly requires a non-empty `## Process` body containing the inline bundled procedure, and treats the bundled-phase-order block as documentation only.

### 2. The plan needs a pass-by-pass commit structure with named commits, not a six-step abstract sequence

Codex's recommended sequence (steps 1-6) and checklist (37 items) are correct in content but not bound to commit boundaries. A multi-day migration without explicit per-commit boundaries tends to end as one mega-commit that reviewers cannot audit. The reconciliation-before-deletion guarantee is the single highest-value review surface in this issue, and it only works if a reviewer can look at the diff and see the subroutine enrichment commits **before** the SKILL.md deletion commits, not interleaved or batched together.

My 9-pass structure binds each conceptual step to a named commit (or small commit cluster):

| Pass | Commit pattern | What the diff proves |
|---|---|---|
| 1 | `chore(05): produce skill-md-delta inventory` | Inventory artifact only |
| 2 | `feat(05): enrich <subroutine-id> with missing SKILL.md detail before deletion` | Subroutine-only edits, no SKILL.md changes |
| 3 | `feat(05): split <phase> into subroutines/phases/<name>` and `feat(05): bundle remaining orphan phases under phases/whole-skill-default` and `docs(05): record orphan-phase decision outcomes` | New files + the rule outcome table |
| 4 | `feat(05): reshape SKILL.md catalog and add local-planning block` | Catalog + local-planning + dispatcher tighten (net-add) |
| 5 | `feat(05): remove Phase N walkthroughs from SKILL.md` (one per coherent group) | Deletions, each diffable against the corresponding subroutine for parity evidence |
| 6 | `feat(05): extract overflow rendering patterns to libraries/...`, `feat(05): slim SKILL.md Key Principles ...`, `feat(05): slim SKILL.md PROHIBITED Operations ...` | Library extraction + universal-rule consolidation |
| 7 | `feat(05): rewrite SKILL.md frontmatter to plural subroutines + preserve closed set` | Isolated YAML diff |
| 8 | `chore(05): update cross-references after SKILL.md migration` | Isolated cross-ref diff |
| 9 | `chore(05): record verification + spot-check evidence` | Verification + handoff evidence |

**Requested change:** synthesized `plan.md` adopts the 9-pass commit structure as the execution contract, with the named commit messages as authoritative.

### 3. Frontmatter rewrite must be its own isolated commit (highest-risk surface)

Codex's step 4 bundles "frontmatter rewrite + catalog reshape + local-planning + universal-rule consolidation" together. That diff is enormous. The frontmatter rewrite specifically is the highest-risk surface in the migration:

- Twelve `libraries.required` entries with `default_load: true` — easy to silently lose during a YAML refactor.
- `parallel_mode: internal` and the `parallel_notes` block — easy to silently reorder or drop.
- `inputs.optional.subroutine: <string>` → `subroutines: <array>` — the actual change.
- `variants[].when.subroutine: "..."` → `variants[].when.subroutines: ["..."]` — the actual change.
- `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation` — all behavior-bearing closed-set fields that must survive untouched.

Bundled into a 200+ line diff that also reshapes the catalog and rewrites Key Principles, a reviewer cannot reasonably verify the closed set survived. As an isolated commit, the diff shows only the singular→plural transformations and the reviewer can grep-verify.

**Requested change:** synthesized `plan.md` mandates that the frontmatter rewrite ships as its own isolated commit (Pass 7 in my structure), with explicit `git diff` verification that the only changes are the dispatch-related singular→plural transformations.

### 4. Cross-reference repair must be its own isolated commit (high-risk surface, second-highest)

Codex's step 5 mixes cross-reference repair with tracker state synchronization. Different concerns, different file sets. Cross-reference repair is high-risk because the grep patterns may miss anchors with non-standard formatting (e.g., bare references like `dev-build-astro/SKILL.md` without a fragment, or anchor IDs like `#contentareaclasses` that don't match the obvious `#phase-N` pattern). A missed pattern leaves dead links across `.claude/skills/`, `.claude/workflow/`, and `issues/`.

Bundled with tracker state, the diff is hard to audit. As an isolated commit, the diff shows only anchor updates and a reviewer can verify completeness with a final `git grep 'dev-build-astro/SKILL.md#'`.

**Requested change:** synthesized `plan.md` mandates that cross-reference repair ships as its own isolated commit (Pass 8 in my structure), with explicit verification commands documented.

### 5. Migration-window line-budget protocol must be explicit and monotonic-decreasing

Codex's brief does not address how the `## Migration Status` row line-budget gets updated as `SKILL.md` shrinks. The scanner enforces no-growth past the recorded budget on `oversized` and `in-migration` rows. The risk: a developer pushes a commit that adds lines to `SKILL.md` (e.g., a docstring fix on the slimmed Key Principles) without lowering the migration row, and the scanner refuses the commit; or worse, the migration row is left stale at `oversized 2136` while the actual file shrinks, leaving the scanner's no-growth check trivially satisfied but useless.

The protocol I want to lock down: implementation lowers the budget only at the end of each pass that net-removes from `SKILL.md`, in the same commit as the pass; never mid-pass; never raised, even temporarily. Concretely, Pass 4 raises (because catalog reshape + local-planning block adds lines), so Pass 4 records the post-Pass-4 line count as the new budget. Passes 5, 6, 7 all net-remove and lower the budget at end-of-pass. Pass 8 (cross-reference repair) does not touch SKILL.md so does not change the budget. Pass 9 records the final budget.

**Requested change:** synthesized `plan.md` adopts the monotonic-decreasing budget protocol with explicit per-pass updates, and forbids mid-pass budget changes.

### 6. Pass 2 (reconciliation enrichment) must explicitly forbid SKILL.md edits

Codex's step 3 says "Merge missing SKILL.md detail into existing subroutines first." That is correct in intent, but does not explicitly say "do not edit SKILL.md in the same commit." If the same commit touches both the subroutine (adding the merged detail) and SKILL.md (e.g., removing the now-duplicate paragraph), the reviewer cannot diff-verify the reconciliation step. The reconciliation-before-deletion guarantee depends on the subroutine commits being completely SKILL.md-free.

**Requested change:** synthesized `plan.md` explicitly requires Pass 2 commits to touch only files under `.claude/skills/dev-build-astro/subroutines/`, with no edits to `SKILL.md` in any Pass 2 commit.

### 7. Per-deletion parity verification (Pass 5) must be a named acceptance check

Codex's checklist has reconciliation lines ("Reconcile X before deleting Y detail") but does not specify the per-commit verification that proves zero behavior loss at the diff level. The verification I want to lock down: for every Pass 5 deletion commit, `git diff` must show the deleted block is identical or strictly subset to the corresponding subroutine body. This is the diff-level evidence the reviewer relies on. Without it, "reconciliation before deletion" is a process promise rather than an artifact.

**Requested change:** synthesized `plan.md` includes per-deletion parity verification as a named acceptance check on each Pass 5 commit.

### 8. Spot-check evidence file path and field shape should be named

Codex's checklist line 126 ("Record verification evidence in the issue before advancing beyond implementation planning") is correct in intent but does not name the artifact or specify the fields. Two implementations could satisfy this with logs that don't interoperate. The artifact I want to lock down: `implementation/notes/spot-check-evidence.md` with one section per spot-check (Direct Mode no-targets, Direct Mode empty-array, Blueprint Mode non-empty), each containing the handoff JSON input and the resulting log entry (`chosen_plan` + `rationale` for the local-planning cases, blueprint-dispatch evidence for the non-empty case).

**Requested change:** synthesized `plan.md` names `implementation/notes/spot-check-evidence.md` and the per-section field shape as the spot-check evidence artifact.

### 9. Two surfaces I want to call out as preservation lenses Codex correctly listed

Codex's checklist explicitly preserves `parallel_mode: internal`, `parallel_notes`, the 12 `libraries.required` entries with `default_load: true`, and `targeted/apply-change` as a first-class catalog target (lines 41, 95, 116). Adopt those as named regression-checklist items in synthesis verbatim — they are the highest-signal regression lenses and Codex named them correctly.

### Summary of asks for the synthesizer

| # | Severity | Requested change |
|---|---|---|
| 1 | High | `whole-skill-default.md` is a leaf-static subroutine with a `## Process` body; the DAG block is descriptive metadata only |
| 2 | High | Adopt the 9-pass commit structure with named commits as the execution contract |
| 3 | High | Frontmatter rewrite ships as its own isolated commit (Pass 7) |
| 4 | Medium | Cross-reference repair ships as its own isolated commit (Pass 8) |
| 5 | Medium | Migration-window line-budget protocol is monotonic-decreasing with explicit per-pass updates |
| 6 | Medium | Pass 2 commits touch only subroutine files, never SKILL.md |
| 7 | Low | Per-deletion parity verification is a named acceptance check on each Pass 5 commit |
| 8 | Low | `implementation/notes/spot-check-evidence.md` is the named artifact with specified field shape |
| 9 | Accept | Codex's named regression-checklist items (`parallel_mode: internal`, `parallel_notes`, 12 `libraries.required`, `targeted/apply-change`) ship verbatim |

Where Codex and I already agree — inventory-as-gate, layered verification, closed-set frontmatter preservation, contract-exact dispatch phrasing, catalog surjection from disk, no new framework machinery, tracker-at-every-prefix sync, the orphan-phase decision rule application during inventory — should ship as-written into the synthesized brief without re-litigation.

## Addendum Log

- 2026-04-27: Initial independent Claude implementation position. Translated the synthesized planning brief (Workstreams A-D, orphan-phase decision rule, contract-exact dispatch phrasing, log schema, plural frontmatter, closed-set preservation, tracker-at-every-prefix protocol) into a 9-pass execution plan with one focused commit per pass, isolated frontmatter rewrite (Pass 7), isolated cross-reference repair (Pass 8), and a strict reconciliation-before-deletion sequencing (Passes 1-2 before Pass 5). Called out two implementation forks the synthesis could lose: (a) `whole-skill-default.md` is a single leaf-static subroutine with a `## Process` body, not a thin DAG metadata file; (b) the migration-row line-budget is monotonic-decreasing across passes 4-9, never raised. Did not read `implementation/codex.md`.
- 2026-04-27: Wrote Claude's owned `## Rebuttal Addendum` after reading `implementation/codex.md`'s independent position only. Did not read or answer Codex's pending rebuttal addendum. Rebuttal targets nine specific commitments the synthesized `plan.md` should make: leaf-static framing for `whole-skill-default.md` with `## Process` body (high), 9-pass commit structure with named commits (high), isolated frontmatter rewrite commit (high), isolated cross-reference repair commit (medium), monotonic-decreasing migration-window line-budget protocol (medium), Pass 2 subroutine-only-edits constraint (medium), per-deletion parity verification as named acceptance check (low), named spot-check evidence artifact (low), accept Codex's regression-checklist items verbatim.
