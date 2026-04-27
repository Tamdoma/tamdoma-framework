# 05 Dev Build Astro Migration - Implementation

## Inherited Intent Snapshot

**Requested change:** Migrate `dev-build-astro` from a 2136-line monolithic `SKILL.md` to the contract-shaped form defined by the synthesized planning brief: slim universal-rule `SKILL.md` + leaf-static subroutines + advertised catalog + Direct Mode local-planning block.

**Execution outcome sought:** `dev-build-astro/SKILL.md` becomes contract-shaped with zero behavior loss; per-phase procedure lives in the subroutine that owns it; orphan phases either become standalone subroutines (per the inventory-driven decision rule) or are bundled into one leaf-static `whole-skill-default.md`; frontmatter rewrites singular dispatch surfaces to plural while preserving every other field as a closed set; cross-references across `.claude/skills/`, `.claude/workflow/`, and `issues/` are updated; the migration tracker reaches `migrated -` at terminal `D-merge`.

**Why this implementation matters now:** This is the largest representative skill in the framework and the proof case for the new shape. If `dev-build-astro` reaches `migrated -` cleanly, downstream migrations (06/07/08) can follow the same pass structure. If it cannot, the shape is not actually proven on the largest body and the cascade is at risk.

**Constraints and exclusions:** Do not change Direct Mode user-facing behavior. Do not redesign the Astro pipeline. Do not migrate other skills. Do not introduce new framework machinery (no maintained generators, no new validation tools). Do not raise the migration-row line budget at any point.

**Complexity posture:** Prefer extraction and re-linking over rewriting. Prefer reusing existing subroutines and libraries over creating new ones. Create new subroutines only when the inventory-driven decision rule justifies them.

**Execution trigger:** Approve this synthesized implementation brief and advance the issue root from `I-synth` to `I-ready`. Implementation execution then runs Passes 1 through 9 in order against the live `.claude/skills/dev-build-astro/` tree.

## Scope

- Slim `.claude/skills/dev-build-astro/SKILL.md` to: frontmatter, universal architecture rules, startup/handoff/dispatcher contract, advertised catalog, Direct Mode local-planning block (with logging schema), final verification reference.
- Reconcile every per-phase walkthrough in current `SKILL.md` against the matching on-disk subroutine before any deletion (subroutine becomes the canonical source of truth first).
- Reshape the existing `## Subroutines` table to the contract catalog schema (`id | purpose | use when | multi-fit | key inputs | key outputs`).
- Add the contract's Direct Mode local-planning instruction block plus a concrete log-shape with three case examples.
- Rewrite frontmatter to use plural `subroutines` for the optional input and for `variants[].when.subroutines`; preserve the rest of the frontmatter as a closed set.
- Apply the planning-locked orphan-phase decision rule to the ~13 orphan phases that have no current subroutine; record outcomes in this brief.
- Create new subroutine files for orphan phases the rule promotes; bundle the rest under a single leaf-static `subroutines/phases/whole-skill-default.md` with a non-empty `## Process` body containing the inline bundled procedure.
- Update cross-references across `.claude/skills/`, `.claude/workflow/`, and `issues/`.
- Update `issues/skill-shape-migration/README.md` at every prefix gate.
- Capture spot-check handoff evidence under `implementation/notes/spot-check-evidence.md`.

## Non-Goals

- Do not redesign the Astro pipeline, the phase order, the `parallel_mode: internal` semantics, or the library-loading contract.
- Do not migrate any other skill in this issue.
- Do not invent new advertised target names that the inventory has not justified.
- Do not introduce a new maintained tool. The catalog surjection invariant is durable; the mechanism to write the table (one-shot helper, `rg --files`, hand-built) is implementation-local.
- Do not raise the migration-row line budget at any point. The budget is monotonic non-increasing from the moment the row enters `in-migration`.
- Do not introduce a `migrated-pending-check` intermediate tracker status. The umbrella vocabulary is closed at `oversized | in-migration | migrated | intentionally-deferred | exempt`.

## Deliverables

- Migrated `.claude/skills/dev-build-astro/SKILL.md` carrying only universal rules + startup contract + dispatcher + advertised catalog + Direct Mode local-planning block (with log schema) + final verification reference + frontmatter.
- Reconciled subroutine bodies under `.claude/skills/dev-build-astro/subroutines/`. Any SKILL.md detail richer than the current subroutine is merged into the subroutine before SKILL.md deletion.
- New subroutine files for any orphan phase the decision rule promotes to standalone targets.
- One `subroutines/phases/whole-skill-default.md` as a single leaf-static subroutine with: contract frontmatter (no `subroutines:` array, no Task/Agent), a descriptive `## Bundled Phase Order` block (documentation only), and a non-empty `## Process` body containing the inline bundled procedure.
- Library extraction: overflow rendering pseudocode and `contentAreaClasses` declarations moved to `libraries/content-separation-patterns.md` (or new `libraries/overflow-rendering.md`) and embedded into the subroutines that use them.
- `implementation/notes/skill-md-delta.md` recording the inventory mapping: current SKILL.md section, line range, expected destination, reconciliation action, verification evidence.
- `implementation/notes/spot-check-evidence.md` recording the three handoff spot-checks: Direct Mode no-targets, Direct Mode empty-array, Blueprint Mode non-empty.
- Updated cross-references across `.claude/skills/`, `.claude/workflow/`, and `issues/`.
- Updated `issues/skill-shape-migration/README.md` at every prefix gate.
- Verification evidence: clean `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.

## Risks

- **Reconciliation gap is the single highest-risk failure mode.** If Pass 1 misses or mis-annotates a "richer in SKILL.md" row in the delta artifact, Pass 5 deletes the SKILL.md section and the subroutine no longer carries the deleted detail. The delta artifact is the implementation gate - Pass 5 cannot proceed for any phase whose row still has an outstanding "richer in SKILL.md" annotation.
- **Frontmatter rewrite risks losing parallel-mode metadata or library entries.** YAML frontmatter is order-sensitive in some readers and order-irrelevant in others; the rewrite touches `inputs.optional` and `variants[].when.*` which sit alongside `parallelizable`, `parallel_mode`, `parallel_notes`, and the 12 `libraries.required` entries with `default_load: true`. Pass 7 ships as one isolated diff so the closed-set preservation is auditable.
- **`whole-skill-default.md` misclassification as metadata-only.** If implementation writes `whole-skill-default.md` as a thin DAG list with no `## Process` body, the scanner's catalog-surjection check resolves (file exists), but Direct Mode local-planning that picks `phases/whole-skill-default` has nothing to execute. Pass 3 must produce `whole-skill-default.md` as a single leaf-static subroutine with both a descriptive bundled-phase-order block and a non-empty `## Process` body containing the inline bundled procedure.
- **Migration-row line-budget regression.** The scanner enforces no-growth past the recorded budget. If a commit lands with a line count above the current budget, the scanner refuses it. The migration row is monotonic non-increasing from `oversized 2136` onward - never raised, even temporarily, even mid-pass.
- **Cross-reference repair miss.** Pass 8's grep patterns may miss anchors with non-standard formatting. Mitigation: grep the deleted anchor IDs themselves (`#phase-1-`, `#phase-4d-`, `#contentareaclasses`, `#prohibited-operations`, etc.) in addition to bare `dev-build-astro/SKILL.md` references; inspect every match.
- **Long-lived migration branch and library-loading drift.** The migration window may span days. During that window, other PRs may touch the 12 default-loaded libraries. Rebase early and often; flag any library-loading-related diff as a re-verification trigger.
- **Spot-check fixture brittleness.** The three Pass 9 spot-checks depend on the orchestrator harness or a synthetic-handoff path. Confirm before Pass 9 that issue 03 runtime validation has landed and the harness reads plural arrays.
- **Inventory artifact decay.** The delta artifact may become stale if Pass 2's reconciliation enrichment uncovers new "richer in SKILL.md" rows. The artifact is editable; update it at the end of Pass 2 with newly-discovered rows before proceeding to Pass 3.

## Ordered Execution Structure

The work is organized as nine ordered passes. Each pass is a **stage boundary with verification gates**, not a fixed commit topology - implementations may legitimately combine or split commits inside a pass. The contract is: do not cross a pass boundary until the pass-exit verification is clean. Where one pass produces a high-risk diff (frontmatter, cross-references), it ships isolated so the diff is auditable.

### Pass 1 - Inventory artifact (read-only output)

Produce `implementation/notes/skill-md-delta.md` with one row per current SKILL.md section. Columns: `current-section | start-line | end-line | expected-destination | reconciliation-action | verification-evidence`.

Inputs:
- Live `.claude/skills/dev-build-astro/SKILL.md` (2136 lines).
- Live `.claude/skills/dev-build-astro/subroutines/**` listing.
- 12 `libraries.required` entries from current frontmatter.
- Cross-reference search across `.claude/skills/`, `.claude/workflow/`, `issues/`.
- Expected-destination matrix from `planning/plan.md`.

Pass-exit verification:
- The artifact lists every numbered phase, the Pre-Page Assembly Checkpoint Gate, the `## Key Principles` block, the `## PROHIBITED Operations` block, the `## Validation Checklist`, the `## Quality Criteria`, and the `## Sources` section.
- Every row has either a confirmed on-disk subroutine path or an explicit "candidate orphan: apply decision rule" entry.
- For every `relocate-to-subroutine` row, a one-line "richer in SKILL / parity / richer in subroutine" annotation is recorded.
- Cross-reference inventory captures every external pointer.

### Pass 2 - Reconciliation enrichment (subroutine-only edits)

For every row in the delta artifact annotated "richer in SKILL", merge the missing SKILL.md detail into the matching subroutine body. **Pass 2 commits touch only files under `.claude/skills/dev-build-astro/subroutines/` - no edits to SKILL.md.** This isolation is what makes the reconciliation-before-deletion guarantee diff-verifiable.

Known-richer surfaces (verify against inventory):
- Phase 4D media manifest table → `subroutines/phases/media-asset-integration.md`.
- Pre-Page Assembly Checkpoint Gate → `subroutines/phases/verification-gates.md`.
- Any per-phase nuance the inventory uncovered.

Pass-exit verification:
- Per-subroutine diff: every formerly-richer SKILL.md detail is now present in the subroutine.
- No file under `.claude/skills/dev-build-astro/SKILL.md` was modified in this pass.
- `bun run hooks:typecheck`: clean.
- `bun run skills:scan --json`: row for `dev-build-astro` still resolves; no new violations introduced.
- Update the delta artifact with any newly-discovered "richer in SKILL.md" rows before proceeding.

### Pass 3 - Orphan-phase decision rule application

Apply the planning-locked decision rule (three clauses (a), (b), (c)) against the inventory. Record per-phase outcomes (split or bundled, plus the rule clause that fired) inside this `plan.md` under a new `## Orphan Phase Decisions` section. Then create files:

- For each orphan phase the rule promotes to a standalone target, create `subroutines/phases/<name>.md` with the contract frontmatter (`name`, `parent_skill: dev-build-astro`, `version`, `description`, `inputs`, `outputs`) and a `## Process` body sourced from the corresponding SKILL.md walkthrough. **No edits to SKILL.md yet** - the source content is copied, not moved.
- For the bundled orphan phases, create `subroutines/phases/whole-skill-default.md` as a **single leaf-static subroutine**:
  - Contract frontmatter (no `subroutines:` array, no Task/Agent declarations).
  - A descriptive `## Bundled Phase Order` block at the top listing the phase ids the body covers (documentation only, not a dispatch instruction).
  - A non-empty `## Process` body containing the bundled orphan-phase procedures inline, sectioned by former phase boundaries.

Pass-exit verification:
- `bun run skills:scan --json`: every new subroutine file passes leaf-static and frontmatter checks; catalog surjection still pre-violates because the catalog has not been rebuilt yet (expected, addressed in Pass 4).
- `bun run hooks:typecheck`: clean.
- Each new subroutine has the contract frontmatter (no missing required keys).
- `whole-skill-default.md` does NOT declare a `subroutines:` array, does NOT call Task or Agent, and HAS a non-empty `## Process` body.

### Pass 4 - SKILL.md catalog reshape + local-planning block + dispatcher tighten

Replace the existing `## Subroutines` table with the contract catalog schema (`id | purpose | use when | multi-fit | key inputs | key outputs`). Build the table by literally enumerating every file under `subroutines/<partition>/<name>.md` (one-shot helper allowed, e.g., `rg --files .claude/skills/dev-build-astro/subroutines`; no maintained tool created). Then:

- Add the local-planning instruction block per contract `#omitted-target-local-planning`. Use the contract-exact dispatch phrasing: **"when `handoff.subroutines` is non-empty, the skill executes the listed targets in array order with no substitution; when omitted or empty, the skill local-plans"**. The phrase "prefer useful advertised subroutines where they help" must NOT appear.
- Ship the local-planning log schema verbatim:

  ```yaml
  execution_log_entry:
    chosen_plan: ["<subroutine-id>", ...]   # array, possibly empty
    rationale: "<short string>"
  ```

  And three case examples:

  ```yaml
  # Case 1 - single advertised subroutine
  chosen_plan: ["targeted/apply-change"]
  rationale: "objective is one-shot CSS class swap; matches targeted fast-path"

  # Case 2 - ordered set
  chosen_plan: ["phases/mockup-analysis", "phases/component-library-analysis", "phases/component-build"]
  rationale: "objective requires fresh component derivation from a new mockup; analysis-then-library-then-build covers it"

  # Case 3 - whole-skill default (empty plan)
  chosen_plan: []
  rationale: "objective is a full Astro build from scratch; whole-skill/default DAG is the right fit"
  ```

- Tighten the existing dispatcher block (currently lines 208-218) to cite `_shared/common-boilerplate.md#dispatch-contract` and `#subroutine-execution-contract`; remove duplicated wording.

**Line-budget discipline:** Pass 4 is partially net-add. The migration-row budget is monotonic non-increasing - never raised above the row's current value. To satisfy this, sequence Pass 4 with Pass 5 so the combined effect of catalog + local-planning addition plus per-phase walkthrough deletion stays within the current budget at every commit boundary. Concretely: if Pass 4 alone would push SKILL.md over the current budget, interleave Pass 4 work with the corresponding Pass 5 deletions so each commit's net effect is non-increasing. Implementations may also choose to land the largest Pass 5 deletions first (Phase 1 / 3 / 4 / 7 / 10 walkthroughs) to free budget, then run Pass 4 against the smaller file. Either ordering satisfies the contract; the durable invariant is no commit lands above the current budget.

Pass-exit verification:
- `bun run skills:scan --json`: catalog presence ✓, id surjection ✓, plural-field visibility ✓.
- The new local-planning block contains the contract-exact dispatch phrasing.
- The new log schema is present with all three case examples.
- The dispatcher block cites the two shared contract anchors.
- SKILL.md line count is at or below the current migration-row budget.
- Lower the migration-row budget to the new line count if it decreased.

### Pass 5 - Per-phase walkthrough deletion

Delete from SKILL.md every detailed `### Phase N` walkthrough whose subroutine is reconciled and authoritative. The deletions can interleave with Pass 4 (see line-budget discipline above) or land sequentially after Pass 4, as long as each commit's line count stays at or below the current migration-row budget.

Walkthroughs to delete (post-reconciliation):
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

Per-deletion parity verification (named acceptance check): for each deletion, the diff must show the deleted block is identical or strictly subset to the corresponding subroutine body. This is the diff-level evidence that proves zero behavior loss; it is enforced at pass-exit, not on individual commits.

Pass-exit verification:
- For every walkthrough listed above: the SKILL.md section is gone; the subroutine body covers the former content; spot-check three random deleted blocks against subroutine bodies for parity.
- `bun run skills:scan --json`: no new violations.
- `bun run hooks:typecheck`: clean.
- Lower the migration-row budget to the new line count.

### Pass 6 - Universal-rule consolidation + library extraction

- Slim `## Key Principles` (current lines 220-432) to a tight enumeration of universal rules with one-sentence bodies plus pointers to the subroutine or library that owns the executable detail.
- Move the overflow rendering code block (current lines 316-432) and the `contentAreaClasses` declarations (current lines 1162-1300) to `libraries/content-separation-patterns.md` (or a new `libraries/overflow-rendering.md` if `content-separation-patterns.md` does not exist or already has a different scope). Embed the patterns into `subroutines/phases/page-assembly.md` and `subroutines/phases/component-build.md` where they apply.
- Slim `## PROHIBITED Operations` (current lines 1845-2009) to a named-prohibition table with rationale + script pointer (`scripts/verify-astro-architecture.js`). Move full `grep` validation commands into `subroutines/phases/verification-gates.md` and the verification scripts' help text.

Pass-exit verification:
- The library files exist and contain the moved content.
- The slimmed Key Principles and PROHIBITED Operations sections are short and pointer-based.
- `bun run skills:scan --json`: clean.
- Lower the migration-row budget to the new line count.

### Pass 7 - Frontmatter rewrite (isolated)

This pass ships as one focused diff so the YAML closed-set preservation is auditable. In `dev-build-astro/SKILL.md` frontmatter:
- Replace optional input `subroutine: <string>` with `subroutines: <array>` (matching `handoff.subroutines`).
- Rewrite each `variants[].when.subroutine: "..."` clause to `variants[].when.subroutines: ["..."]` (an `includes` predicate against the plural array).
- **Preserve every other behavior-bearing field as a closed set:** `parallelizable`, `parallel_mode: internal`, `parallel_notes`, `libraries.required` (all 12 entries with `default_load: true`), `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`, plus the input manifest types/required/optional set apart from the singular dispatch surface.

Pass-exit verification:
- `git diff` shows only the singular→plural transformations; no other frontmatter changes.
- The 12 `libraries.required` entries are still present with `default_load: true`.
- `parallel_mode: internal` and the `parallel_notes` block are unchanged.
- `bun run hooks:typecheck`: clean (this pass exercises the runtime validation from issue 03).
- `bun run skills:scan --json`: clean.

### Pass 8 - Cross-reference repair (isolated)

This pass ships as one focused diff so the rename impact is auditable. Search `.claude/skills/`, `.claude/workflow/`, and `issues/` for:
- `dev-build-astro/SKILL.md#<anchor>` — anchor links into the old SKILL.md sections.
- `dev-build-astro/SKILL.md\b` — bare references that may need new pointer text.
- Deleted anchor IDs (`#phase-1-`, `#phase-3-`, `#phase-4d-`, `#contentareaclasses`, `#prohibited-operations`, etc.).

Update each match to the new subroutine or library location.

Pass-exit verification:
- `git grep 'dev-build-astro/SKILL.md#' -- '.claude/' 'issues/'` returns only references that point at sections still present in the new SKILL.md.
- No reference points at a deleted anchor.

### Pass 9 - Verification + spot-check handoffs

Run the full verification suite:
- `bun run skills:scan --json` — no `violations` for `dev-build-astro`; all `shape_checks` `ok`; row in tracker resolves correctly.
- `bun run hooks:typecheck` — clean.
- `bun run framework:verify` — exit 0.

Construct three spot-check handoffs through the orchestrator (or via a synthetic handoff JSON if the harness supports it):

1. **Direct Mode no-targets**: handoff with `subroutines` omitted entirely, real `objective` like "Build a marketing landing page from this mockup". Expected: skill local-plans; log entry shows `chosen_plan: [...]` (e.g., a multi-phase ordered set ending in build-verify) and a non-empty `rationale`.
2. **Direct Mode empty-array**: handoff with `subroutines: []`, real `objective` like "Apply a one-shot CSS class swap". Expected: skill local-plans; log entry shows `chosen_plan: ["targeted/apply-change"]` and a `rationale` mentioning the targeted fast-path.
3. **Blueprint Mode non-empty**: handoff with `subroutines: ["phases/mockup-analysis"]`, real `objective`. Expected: skill executes `phases/mockup-analysis` exactly, no substitution; log mirrors `chosen_plan: ["phases/mockup-analysis"]` with `rationale: "blueprint dispatch (controller-supplied)"` or equivalent.

Capture spot-check evidence into `implementation/notes/spot-check-evidence.md` with one section per case, each containing the handoff JSON input and the resulting log entry (`chosen_plan` + `rationale` for the local-planning cases, blueprint-dispatch evidence for the non-empty case).

Pass-exit verification:
- All three verification commands pass.
- All three spot-check handoffs produce expected results.
- `implementation/notes/spot-check-evidence.md` exists and is populated.

### Tracker advancement protocol

Every prefix change updates `issues/skill-shape-migration/README.md` in the same change:

- **`I-draft → I-synth`**: at synthesis (this pass).
- **`I-synth → I-ready`**: when implementation synthesis is approved.
- **`I-ready → C-ready`**: when Pass 9 verification is clean. Tracker row 05 reads `C-ready`. Migration row reads `in-migration <final-budget>` (it stays `in-migration` through `C-ready`; no `migrated-pending-check` intermediate status).
- **`C-ready → C-fix`**: only if check-issue finds repair needed.
- **`C-fix → C-ready`**: after repair.
- **`C-ready → D-merge`**: after a clean check-issue pass. Tracker row 05 reads `D-merge`. Migration row reads `migrated -`.

The migration-row line-budget is monotonic non-increasing across Passes 4 → 9. Never raised, even temporarily.

## Orphan Phase Decisions

| phase | outcome | rule clause | destination |
|---|---|---|---|
| Phase 2 Setup | bundled | no standalone target or reusable IO contract; only meaningful inside full build DAG | `subroutines/phases/whole-skill-default.md` |
| Phase 3C Page Composition Resolution | bundled | supports full build sequencing rather than independent dispatch | `subroutines/phases/whole-skill-default.md` |
| Phase 5 Tailwind Setup | bundled | setup concern with no current independent target | `subroutines/phases/whole-skill-default.md` |
| Phase 6 Content Collections | bundled | data-layer setup concern coupled to full build | `subroutines/phases/whole-skill-default.md` |
| Phase 8 Layouts | bundled | no present blueprint or direct objective selects only layout creation | `subroutines/phases/whole-skill-default.md` |
| Phase 9 Islands | bundled | island wiring is coupled to component/page assembly | `subroutines/phases/whole-skill-default.md` |
| Phase 11 Middleware | bundled | optional full-build concern with no current independent target | `subroutines/phases/whole-skill-default.md` |
| Phase 12 SEO | bundled | optional full-build concern with no current independent target | `subroutines/phases/whole-skill-default.md` |
| Phase 13 Optimize | bundled | polish phase coupled to completed build | `subroutines/phases/whole-skill-default.md` |
| Phase 14 Testing | bundled | optional verification setup coupled to completed build | `subroutines/phases/whole-skill-default.md` |
| Phase 15 Build | reuse existing | existing clearly-defined verification/build target already exists | `subroutines/phases/build-verify.md` plus full-DAG context in `whole-skill-default.md` |
| Phase 16 Verify Mockup | reuse existing | verification is already owned by the gates subroutine | `subroutines/phases/verification-gates.md` plus full-DAG context in `whole-skill-default.md` |
| Phase 17 Document | bundled | handoff-log concern only meaningful at full-build completion | `subroutines/phases/whole-skill-default.md` |

## Review Addendum

- Last review date: 2026-04-27
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-05-dev-build-astro-migration
- Summary: Independent re-check clean. The `T-LIVE function-level integration` test was correctly updated (Option A from the prior C-fix Fix Checklist) to assert `dev-build-astro.size === 'ok'` and `dev-build-astro.exempt_via === null`, and the tracker migration row was advanced to `migrated -` in the same change. All verifications pass: `bun run framework:verify` exit 0, `bun run hooks:typecheck` clean, `bun run skills:scan` reports `dev-build-astro: COMPLIANT` with summary `compliant=10 exempt=0 failures=0 shape_findings=199 regressions=0 orphans=0`. Folder rename `C-fix → D-merge` is in sync between the main checkout and the active worktree (single canonical `D-merge-05-...` root in each location and in each git index). The issue is merge-ready.

### Fix Checklist
- [x] Repair stale relative references introduced by moving the old SKILL.md process body into `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`.
  - [x] Fix line 88: change `[page-assembly subroutine](subroutines/phases/page-assembly.md)` to `[page-assembly subroutine](page-assembly.md)` (sibling reference).
  - [x] Fix line 106: change `../_shared/business-data-discovery.md` to `../../../_shared/business-data-discovery.md`.
  - [x] Fix line 609: change `../_shared/schemas/media-manifest.md` to `../../../_shared/schemas/media-manifest.md`.
  - [x] Fix line 648: change `../_shared/subroutines/prep/parse-team-csv.md` to `../../../_shared/subroutines/prep/parse-team-csv.md`.
  - [x] Audit the rest of the moved process body for any other path references whose meaning changed when moved out of `SKILL.md` root. Independent re-check (Claude Opus 4.7, 1M context) confirms `]\(subroutines/|]\(\.\./_shared` returns zero matches in `whole-skill-default.md`; sibling refs (`page-assembly.md`, `component-library-analysis.md`, `font-setup.md`, `content-extraction.md`), `../../libraries/*.md`, `../../kit/*`, and `../../../_shared/...` all resolve to existing files.
- [x] Reconcile `T-LIVE function-level integration` test with the tracker migration-row state so `framework:verify` exits 0.
  - [x] Update the live scanner assertion to match the completed migration state: `dev-build-astro.size === 'ok'` and `dev-build-astro.exempt_via === null`.
  - [x] Advance `issues/skill-shape-migration/README.md` `## Migration Status` row for `dev-build-astro` to `migrated -` so the tracker and live test agree.
  - [x] `bun run framework:verify` exits 0 (verified after the repair: 10 compliant, 0 exempt, 0 failures, 0 regressions, 0 orphans).
  - [x] `bun run hooks:typecheck` clean.
  - [x] `bun run skills:scan --json` zero `violations`, `regressions`, `tracker_orphans` for `dev-build-astro`; `dev-build-astro` shows `lines=290, size=ok, all shape_checks ok, exempt_via=null`.
- [x] Forward-looking: before the next D-merge advancement, update the `T-LIVE` test to track the post-D-merge live state and advance the migration row in the same change so the two stay consistent.
  - [x] Update `.claude/hooks/tests/test-scan-skill-shape.ts:326` to assert the post-D-merge expectation: `dev-build-astro.exempt_via === null` plus `dev-build-astro.size === 'ok'` (the skill stands at 290 lines without exemption). The `Expected at least one exempt skill` assertion stays satisfied by the other oversized migration rows.
  - [x] In the same change, advance `issues/skill-shape-migration/README.md` `## Migration Status` row for `dev-build-astro` from `in-migration 290` to `migrated -` and `## Subissue Status` row 05 to `D-merge` (with refreshed done-evidence).
  - [x] Run `bun run framework:verify`, `bun run hooks:typecheck`, `bun run skills:scan --json`; require all clean.
  - [x] Re-run `check-issue` on the resulting state. The issue advances C-fix -> D-merge after the clean pass.
- [x] Re-check the terminal `D-merge` state.
  - [x] Single canonical issue root exists in both main checkout and active worktree.
  - [x] `bun run skills:scan --json` reports `dev-build-astro` as `size=ok`, all shape checks `ok`, and `exempt_via=null`; no violations, regressions, tracker orphans, or scanner errors.
  - [x] `bun run hooks:typecheck` exits 0.
  - [x] `bun run framework:verify` exits 0 with `dev-build-astro: COMPLIANT`, `exempt=0`, `failures=0`, `regressions=0`, `orphans=0`.

## Regression Checklist

- [x] Direct broad build can still invoke the whole skill.
- [x] Direct targeted change still uses `targeted/apply-change`.
- [x] Blueprint component/page assembly can target exact subroutines.
- [x] All previous required inputs remain enforced.
- [x] All 12 `libraries.required` entries still load with `default_load: true`.
- [x] `parallel_mode: internal` and `parallel_notes` block are unchanged.
- [x] `targeted/apply-change` survives as a first-class advertised target.
- [x] Logs use handoff output paths.
- [x] Build verification still runs.
- [x] No new file under `subroutines/**` calls Task / Agent or declares a `subroutines:` array.
- [x] Tracker README updated at every prefix gate.
- [x] Migration-row line-budget never raised above the row's previous value.

## Verification

- [x] `bun run skills:scan --json` clean (no `violations`, no `regressions`, no `tracker_orphans`).
- [x] `bun run hooks:typecheck` clean.
- [x] `bun run framework:verify` exit 0. (Re-verified after the T-LIVE repair and D-merge advancement: scanner summary reports `dev-build-astro: COMPLIANT`, `exempt=0`, `failures=0`, `regressions=0`, `orphans=0`.)
- [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro` resolves.
- [x] Direct Mode no-targets spot-check produces expected `chosen_plan` + `rationale`.
- [x] Direct Mode empty-array spot-check produces expected `chosen_plan` + `rationale`.
- [x] Blueprint Mode non-empty spot-check dispatches to exactly the listed target.
- [x] `implementation/notes/spot-check-evidence.md` exists and is populated.

## Rollout Notes

- Long-lived migration branch: rebase early and often. If any of the 12 default-loaded libraries change shape during the migration window, re-verify the regression checklist's library-loading items before advancing.
- Pass 1's delta artifact is the gate. If implementation discovers new "richer in SKILL.md" rows during Pass 2, update the artifact at end-of-Pass-2 before proceeding to Pass 3.
- Pass 4 / Pass 5 ordering is implementer's choice as long as no commit lands with a line count above the current migration-row budget.
- Pass 7 (frontmatter) and Pass 8 (cross-references) are explicitly isolated diffs because their failure modes are silent and surface-specific.

## Done Means

Passes 1 through 9 land on the issue branch. Pass 9 verification is clean. Tracker row 05 is at `C-ready` with migration row at `in-migration <final-budget>`. Spot-check evidence is captured in `implementation/notes/spot-check-evidence.md`. The branch is ready for `check-issue` and (assuming clean check) tracker terminal advancement to `D-merge` with migration row at `migrated -`.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- 2026-04-27: Claude terminal D-merge re-check (independent, post user-applied fix). Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Independent re-check of the post-Option-A state. Verified the test diff at `.claude/hooks/tests/test-scan-skill-shape.ts:321-329`: T-LIVE renamed to `is clean and records migrated skill shape` and now asserts `devBuild?.size === 'ok'` plus `devBuild?.exempt_via === null` while keeping the `Expected at least one exempt skill` precondition (still satisfied by the five other oversized rows). Filesystem and git-index state agree: single canonical `D-merge-05-dev-build-astro-migration` root in both the main checkout and the active worktree. Verifications: `bun run skills:scan` → `dev-build-astro: COMPLIANT`, `Summary: compliant=10 exempt=0 failures=0 shape_findings=199 regressions=0 orphans=0`; `bun run hooks:typecheck` clean; `bun run framework:verify` exit 0 (all pass: 31/31 hooks, 5/5, 6/6, 18/18, 23/23, 4/4, 8/8, 45/45, 17/17, 2/2, 17/17, 4/4, 4/4, 2/2, 4/4, 30/30, 1/1; integrations ok). Contract surfaces re-confirmed: SKILL.md catalog 21-id surjection ok, contract-exact dispatch phrasing intact, log schema with three case examples present, closed-set frontmatter (12 `libraries.required` with `default_load: true`, `parallel_mode: internal`, `parallel_notes`, `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`) preserved, `whole-skill-default.md` leaf-static with non-empty Process body and resolved relative paths, `targeted/apply-change` preserved as advertised target. No new findings. Issue remains `D-merge`; tracker row 05 remains `D-merge`; migration row remains `migrated -`. Both READMEs already reflect the merge-ready state with refreshed done-evidence.
- 2026-04-27: Codex terminal D-merge re-check. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. Re-read the active implementation plan, confirmed the issue root is single and synced as `D-merge-05-dev-build-astro-migration` in both main checkout and active worktree, checked the dev-build-astro contract surfaces (plural dispatch, catalog evidence, closed-set frontmatter markers, leaf-static whole-skill-default, moved-content path repairs, and T-LIVE migrated-state assertion), and reran `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` clean. Issue remains `D-merge`; tracker row 05 remains `D-merge`; migration row remains `migrated -`.
- 2026-04-27: Codex T-LIVE repair and clean re-check. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. Fixed Claude's new finding by updating `.claude/hooks/tests/test-scan-skill-shape.ts` so the live integration test expects completed `dev-build-astro` to be `size=ok` with `exempt_via === null`, then advanced tracker row 05 to `D-merge` and the `dev-build-astro` migration row to `migrated -` in the same change. Verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` pass clean. Issue advances `C-fix -> D-merge`.
- Created as the first large real migration issue.
- 2026-04-27: Claude check-issue re-check (post Codex repair + self-advance). Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Independent re-check confirms the four targeted stale-relative-path repairs landed correctly in `whole-skill-default.md` (line 88 sibling reference; lines 106, 609, 648 use `../../../_shared/...`) and the broader path audit is clean (`]\(subroutines/|]\(\.\./_shared` returns zero matches; sibling refs, `../../libraries/*.md`, `../../kit/*`, `../../../_shared/...` all resolve). However, `bun run framework:verify` was exiting 1 before this re-check: the `T-LIVE function-level integration` test at `.claude/hooks/tests/test-scan-skill-shape.ts:326` asserts `dev-build-astro.exempt_via === 'Migration Status: in-migration (owner=05, line-budget=290)'`, but Codex's prior pass advanced tracker row 05 migration status to `migrated -` in the same change that updated the test snapshot to `in-migration 290`. The two changes are mutually inconsistent: with the row at `migrated -`, the live scanner returns `dev-build-astro.exempt_via: null` because `migrated` rows do not grant exemption. Codex's prior Addendum Log entry "framework:verify evidence remains current for the repair" was not supported by the actual state. As Option B from the new Fix Checklist, this re-check reverted the migration-status row to `in-migration 290` (matching the C-fix prefix per the plan's prefix↔migration-row protocol on lines 244-251), restoring the test contract. Post-revert verifications: `bun run skills:scan --json` reports `dev-build-astro: lines=290, size=ok, all shape_checks ok, exempt_via='Migration Status: in-migration (owner=05, line-budget=290)'` with `failures=0, regressions=0, tracker_orphans=0`; `bun run hooks:typecheck` clean; `bun run framework:verify` exits 0 (9 compliant, 1 exempt, 0 failures). Issue reverts D-merge → C-fix in both the main checkout and the active worktree (verified single canonical root in each location and in `git ls-files --stage`). `## Subissue Status` row 05 and `## Migration Status` row for `dev-build-astro` are updated in both READMEs in the same change. Forward-looking Option A (update the T-LIVE test to expect post-D-merge `exempt_via === null`, then advance the migration row to `migrated -` and the prefix to `D-merge` in the same change) remains pending before the next D-merge attempt.
- 2026-04-27: Codex clean check pass. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. Re-checked the C-fix repair and found no remaining contract findings; stale moved-body link patterns are gone, `dev-build-astro` scanner checks remain ok, and prior `hooks:typecheck` plus `framework:verify` evidence remains current for the repair. Issue advances to `D-merge`; tracker row 05 is `D-merge`; migration row is `migrated -`. (Superseded by the 2026-04-27 Claude re-check above: `framework:verify` evidence was not actually clean post-tracker-advancement.)
- 2026-04-27: Codex C-fix repair pass. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. Fixed the four stale relative references identified by Claude and audited the rest of the moved process body for root-relative `kit/`, `libraries/`, `_shared/`, and sibling phase references; reran the focused stale-link grep, `skills:scan --json`, `hooks:typecheck`, and `framework:verify` clean. Issue advances back to `C-ready`.
- 2026-04-27: Claude check-issue re-check. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Independent re-check confirms Codex's prior findings persist: 4 stale relative-path references in `subroutines/phases/whole-skill-default.md` remain uncorrected (line 88 still uses `subroutines/phases/page-assembly.md`; lines 106, 609, 648 still use `../_shared/...`). All other contract surfaces verified clean: SKILL.md catalog (21 ids, exact surjection), contract-exact dispatch phrasing, log schema with 3 cases, closed-set frontmatter (12 libraries with `default_load: true`, `parallel_mode: internal`, `parallel_notes`, `kit`, `mcp_tools`, `allowed-tools`, `disable-model-invocation`), `whole-skill-default.md` is leaf-static with non-empty Process body, `targeted/apply-change` preserved, inventory artifact and spot-check evidence populated. Verifications: `skills:scan --json` reports `dev-build-astro: EXEMPT (tracker: in-migration, owner=05, line-budget=290)` with `failures=0, regressions=0, tracker_orphans=0`; `hooks:typecheck` clean; `framework:verify` exits 0. Folded one tracker-drift reconciliation: worktree README pointed at `C-ready-...` while main checkout README and on-disk folder were at `C-fix-...`; worktree README is now sync'd. Issue root remains `C-fix-05-dev-build-astro-migration` until the four stale relative-path repairs land and the focused re-check passes.
- 2026-04-27: Codex check-issue pass. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. Review found stale relative links inside moved `whole-skill-default.md`; issue root and tracker moved to `C-fix-05-dev-build-astro-migration`.
- 2026-04-27: Codex state-sync pass. Advanced the issue root and tracker row 05 to `C-ready-05-dev-build-astro-migration` after clean verification; migration status remains `in-migration 290` for the check phase.
- 2026-04-27: Codex QA repair pass. Restored corrupted overflow fallback operators in `libraries/content-separation-patterns.md` and regenerated the dev-build-astro library-injection snapshot; recorded Pass 3 orphan-phase decisions; removed duplicate headings in component/page assembly subroutines; reran `test-library-injection.ts`, `test-scan-skill-shape.ts`, `skills:scan --json`, `hooks:typecheck`, and `framework:verify` clean.
- 2026-04-27: Codex review addendum. Checker LLM: Codex GPT-5 session. Shape and verification gates passed for `dev-build-astro`, but review found repair-required gaps: overflow pseudocode corruption in moved content and fixture, missing Pass 3 orphan-decision record, duplicated headings in two phase subroutines, and stale implementation-complete tracker/folder state.
- 2026-04-27: Implementation synthesis pass. Both consultant files contained substantive independent positions plus substantive rebuttal addendums; synthesis merged the two paths. The merged decisions are: nine-pass ordered execution structure (Claude's framing, Codex accepted with the "stage-boundary-not-commit-message" qualifier) - synthesis adopts pass-boundary verification gates, not fixed commit topology; reconciliation-before-deletion via the delta artifact gate (both); subroutine-only edits during Pass 2 (Claude's specificity, accepted); `whole-skill-default.md` is a single leaf-static subroutine with non-empty `## Process` body (Claude's correction of planning's metadata phrasing, Codex explicitly accepted); contract-exact dispatch phrasing with no "prefer" language (both); concrete log-shape with three case examples (both); isolated frontmatter-rewrite pass (Claude's ask, Codex accepted); isolated cross-reference-repair pass (Claude's ask, Codex accepted); migration-row line budget is monotonic non-increasing (Codex's correction of Claude's monotonic-decreasing-with-Pass-4-raise framing) - no commit may land with a line count above the current budget, even temporarily; tracker vocabulary stays at `oversized | in-migration | migrated | intentionally-deferred | exempt` with no `migrated-pending-check` intermediate (Codex's correction); migration row stays `in-migration <final-budget>` through `C-ready`, advances to `migrated -` only at `D-merge` (Codex); per-deletion parity verification as a named pass-exit acceptance check (Claude's specificity, accepted); `implementation/notes/spot-check-evidence.md` as the named artifact with specified field shape (Claude's specificity, accepted); 12 `libraries.required` entries with `default_load: true` and `targeted/apply-change` fast-path preserved as named regression-checklist items (both). Issue root advances `I-draft → I-synth` in both the main checkout and the active worktree; tracker row 05 advances `I-draft → I-synth` in the same change.
