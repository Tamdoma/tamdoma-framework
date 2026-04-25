# 00 Skill Shape Tracker

## Inherited Intent Snapshot

**Requested change:** Create the umbrella control issue for a multi-issue migration from oversized skill files to universal-rule `SKILL.md` files plus targeted subroutines.

**Execution outcome sought:** A durable tracker that records sequence, dependencies, status, migration exceptions, and the final acceptance bar across all subissues, delivered as three new sections on `issues/skill-shape-migration/README.md` plus an addendum entry on `01-skill-shape-contract/planning/plan.md`.

**Why this implementation matters now:** The migration touches every major framework surface. Without a tracker, later issues can drift, duplicate work, or migrate skills before the contract and meta-skill generators are ready.

**Constraints and exclusions:** This tracker must not implement runtime behavior. No `.ts`, hook, schema, scanner, or skill source file is touched. No new files are created beyond the README extension and the 01 addendum entry.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Two file edits, no new files, no parallel artifacts. Reuse, reshape, or remove existing content when safe instead of layering parallel paths.

**Execution trigger:** Start before any other implementation subissue is executed.

## Implementation Scope

- Extend `issues/skill-shape-migration/README.md` with three new sections: `## Subissue Status`, `## Migration Status`, `## Umbrella Close Criteria`.
- Reshape the existing `## Global Guardrails` block in place so each bullet is a one-line navigational pointer to its owning subissue rather than a free-standing rule.
- Append one entry to `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md`'s `## Addendum Log` carrying the external Claude Code documentation reference about `SKILL.md` length recommendations.

## Non-Goals

- Do not edit any `.ts`, hook, schema, scanner, or skill source file.
- Do not create `status.md` or any other tracker artifact beside the README.
- Do not migrate any individual skill.
- Do not measure or adjudicate skill sizes — issue 04 owns scanner output.
- Do not duplicate contract clauses, runtime validation rules, or scanner thresholds inside the tracker.

## Deliverables

- Two file edits:
  - `issues/skill-shape-migration/README.md` — three new sections plus in-place reshape of `## Global Guardrails`.
  - `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md` — one new entry under `## Addendum Log`.
- A grep-based verification proving the old declarative guardrail bullets are gone from the README.
- A `git --no-pager diff` against both edited files confirming tracker-only and addendum-only changes.

## Target Surfaces

- `issues/skill-shape-migration/README.md` (primary deliverable surface).
- `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md` (single addendum entry).
- All nine numbered subissue folders under `issues/skill-shape-migration/` (read-only, for state-prefix sourcing).

## State-Prefix Source Rule

The umbrella mixes two folder-naming conventions: a numeric ordering prefix (`00-` through `08-`) for cross-issue ordering, and an optional `consult-issue` state prefix (`P-draft-`, `I-ready-`, etc.) prepended once a subissue's durable state has advanced. Issue 00 currently lives at `D-merge-00-skill-shape-tracker/`; the other subissues remain at numeric-only names (`01-skill-shape-contract/`, `02-meta-skill-enforcement/`, ...) until their own durable states advance.

The sourcing rule:

- Populate each row's `state-prefix` from the active durable phase state recorded in that subissue's `planning/plan.md` and `implementation/plan.md` addendum logs. The folder name is a useful corroborating signal when present, but the brief is the source of truth.
- Use only the verbatim `consult-issue` lifecycle vocabulary: `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`.
- Default expectation at first commit: issue 00 is `I-ready` (planning and implementation synthesis both approved, execution next); issues 01–08 are `P-draft` (planning consultant files are placeholders awaiting independent positions).
- Any non-default state must have evidence in that subissue's briefs or addendum log. Do not invent state.
- Final review handoff supersedes the initial expectation for issue 00: the live state is `D-merge`.
- When a subissue's folder has been prefixed (like `D-merge-00-skill-shape-tracker/`), the `folder` column in the status table records the full prefixed name; the `state-prefix` column still records the lifecycle token derived from the brief.

## Risks

- **Append-instead-of-replace on guardrails.** If the implementer adds new pointer bullets without removing the existing declarative bullets, the README ships with two parallel guardrail lists. The structural rule from the planning synthesis forbids two declarative versions of the same rule. Mitigation: action is "replace in place"; verification greps for representative old phrases ("Do not increase the user mental model", "Do not force subroutine selection in Direct Mode", "Do not slim `SKILL.md`") and confirms zero matches.

- **Dropping the 01 addendum entry.** The planning synthesis specifically moved the external Claude Code documentation citation out of the tracker and into `01-skill-shape-contract`. If only the README is edited, that planning decision is dropped on the floor. Mitigation: the addendum entry is a deliverable, not optional follow-up; verified with `git --no-pager diff` against the 01 planning brief.

- **State-prefix source confusion.** The umbrella mixes numeric-only folder names (`01-` through `08-`) with one prefixed name (`D-merge-00-skill-shape-tracker`). Verifying "table state-prefix matches folder prefix" only works for the prefixed folder; for the rest, the source of truth is each subissue's brief. Mitigation: explicit `## State-Prefix Source Rule` section above; verification reads from each subissue's briefs first, with the folder name as a corroborating signal when present.

- **Linear-chain prose.** The dependency graph is fan-in. Encode `01 ← 00`, `02 ← 01`, `03 ← 01`, `04 ← 01`, `05 ← {01, 02, 03, 04}`, `06 ← 05`, `07 ← 05`, `08 ← {05, 06, 07}` as table edges. Do not write `00 → 01 → 02 → ... → 08` anywhere in the tracker text.

- **Markdown-table cell length drift.** Mixing one-line cells with wrapped multi-line cells in the same table renders inconsistently across viewers. Mitigation: keep each cell to one short clause; link out to fuller prose in the owning subissue brief if more detail is needed.

- **Pre-scanner line counts re-emerging in the README.** Pre-scanner counts live only in `D-merge-00-skill-shape-tracker/planning/plan.md`'s addendum log. Mitigation: leave the README's `notes` column empty in the initial commit.

- **Out-of-scope edits.** Mitigation: `git --no-pager diff` confirms only the two named files changed.

## Ordered Execution Plan

### Step 1 — Confirm subissue folder integrity

Confirm `issues/skill-shape-migration/` contains exactly nine subfolders covering the numeric range `00-` through `08-`: `D-merge-00-skill-shape-tracker`, `01-skill-shape-contract`, `02-meta-skill-enforcement`, `03-runtime-validation`, `04-skill-size-scanner`, `05-dev-build-astro-migration`, `06-design-skill-migrations`, `07-test-meta-skill-migrations`, `08-remaining-skill-cleanup`. Confirm each has `planning/plan.md`, `planning/claude.md`, `planning/codex.md`, `implementation/plan.md`, `implementation/claude.md`, `implementation/codex.md`. If any file is missing, stop and reconcile before editing the tracker.

### Step 2 — Read on-disk phase state for each subissue

For each subissue, read its `planning/plan.md` and `implementation/plan.md` addendum logs. Record the active durable phase state for each row using the verbatim `consult-issue` lifecycle vocabulary. Default expectation at review handoff: 00 = `D-merge`; 01–08 = `P-draft`. Override only when a subissue's own briefs record a later state.

### Step 3 — Reshape `## Global Guardrails` in place

Locate the existing `## Global Guardrails` block in `issues/skill-shape-migration/README.md`. Replace its contents (do not append) with one-line navigational pointers:

- Direct Mode preservation — canonical text in `01-skill-shape-contract/planning/plan.md`.
- Optional, exact subroutine targeting — canonical text in `01-skill-shape-contract/planning/plan.md`.
- `SKILL.md` scope (universal rules, startup, dispatcher, navigation; obligations relocated, never deleted) — canonical text in `01-skill-shape-contract/planning/plan.md`.
- Subroutines as execution procedures, not miniature blueprints — canonical text in `01-skill-shape-contract/planning/plan.md`.
- Blueprints, phases, and handoffs as external controllers — canonical text in `01-skill-shape-contract/planning/plan.md`.
- Existing hook validation preserved — canonical enforcement in `03-runtime-validation/planning/plan.md`.
- Migrations gated by enforceable shape — order in this tracker, enforcement in `03-runtime-validation` and `04-skill-size-scanner`.
- Line count is a pressure signal, not the migration's objective. The objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without growing the user mental model.

### Step 4 — Append `## Subissue Status`

Append a markdown table with columns `# | folder | purpose | depends-on | blocks | state-prefix | done-evidence`. Nine rows, one per subissue. Encode dependency edges:

- 00 ← (none); blocks 01–08
- 01 ← {00}; blocks {02, 03, 04, 05}
- 02 ← {01}; blocks {05}
- 03 ← {01}; blocks {05}
- 04 ← {01}; blocks {05, 08}
- 05 ← {01, 02, 03, 04}; blocks {06, 07, 08}
- 06 ← {05}; blocks {08}
- 07 ← {05}; blocks {08}
- 08 ← {05, 06, 07}; blocks (none)

`state-prefix` values come from Step 2. `done-evidence` is one short clause per row.

### Step 5 — Append `## Migration Status`

Append a markdown table with columns `skill | owning subissue | status | notes`. Six rows for the six known oversized skills, all initial `status: oversized`, all `notes` empty:

- `dev-build-astro` (owner: 05)
- `design-create-components` (owner: 06)
- `design-create-mockup` (owner: 06)
- `test-audit-technical-seo` (owner: 07)
- `meta-create-skill` (owner: 07)
- `arch-design-landing-wireframe` (owner: 08)

Add a one-line framing sentence below listing the five permissible status values: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`.

### Step 6 — Append `## Umbrella Close Criteria`

Append the three close-criteria clauses as bulleted lines:

- Every subissue at `D-merge` or with a recorded `intentionally-deferred` / `exempt` reason.
- Every oversized skill at terminal status (`migrated`, `intentionally-deferred`, or `exempt` with reason).
- Direct Mode preservation verified and recorded by the owning subissue (03 or 05).

### Step 7 — Append the non-goal note

Append a one-line note: tracker holds index, dependency graph, and closure criteria — never runtime behavior, never contract text. Update only on three triggers: subissue folder-prefix change, migration-status change, guardrail change.

### Step 8 — Edit `01-skill-shape-contract/planning/plan.md`

Append one entry under `## Addendum Log` referencing the external Claude Code documentation about `SKILL.md` as the required overview/navigation entrypoint with a recommendation to keep it under 500 lines, framed as motivation for the framework's stricter contract.

### Step 9 — Verify

- Grep `issues/skill-shape-migration/README.md` for representative phrases from the old declarative guardrail block ("Do not increase the user mental model", "Do not force subroutine selection in Direct Mode", "Do not slim `SKILL.md`"). Confirm zero matches.
- Run `git --no-pager diff -- issues/skill-shape-migration/README.md`. Confirm the diff is tracker-only.
- Run `git --no-pager diff -- issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md`. Confirm the diff is addendum-only.
- Confirm relative links in the status table resolve (each `./<folder>/planning/plan.md` path exists; for issue 00 the folder is `D-merge-00-skill-shape-tracker`, for the rest it is the numeric-only name).
- Confirm no `.ts`, hook, schema, scanner, or skill source file is touched (`git --no-pager diff` over the whole worktree shows only the two intended files plus the already-staged folder rename).

## Review Addendum

- Last review date: 2026-04-25
- Checked by agent: Codex
- Checker LLM: Codex
- Addendum authored by: Codex
- Issue state: D-merge-00-skill-shape-tracker
- Summary: Claude's blocking tracker-row drift finding is repaired, the tracker-update imperative is present across issue plans and Codex positions, and no required fixes remain. The issue is ready for merge.

### Fix Checklist
- [x] Reconcile README issue-00 row with the final `D-merge-00-skill-shape-tracker` folder, link, and `state-prefix`.
- [x] Verify README issue-00 row link resolves.
- [x] Acknowledge Claude's rollback and the repaired state-flow violation in the addendum log.
- [x] Re-check after the repair and advance from `C-fix` to `D-merge` with the tracker row updated in the same change.
## Regression Checklist

- [x] Existing intro paragraph and `SKILL.md` / `subroutines/` / controllers diagram unchanged.
- [x] Existing numbered subissue list 1–9 unchanged.
- [x] No declarative guardrail bullets remain in the README (grep verified).
- [x] No pre-scanner line counts appear in the README body.
- [x] No new files created beyond the two intended edits (the active issue folder advances to `D-merge-00-skill-shape-tracker` as review-state workflow).
- [x] No `.ts`, hook, schema, scanner, or skill source file modified.
- [x] Direct Mode invocation flow not modified (this issue does not touch runtime).
- [x] All nine subissue folders are present and complete.

## Rollout Notes

- This issue ships docs only. No deployment risk.
- The tracker becomes operational the moment the README diff lands; no migration window or rollback required.
- Future updates to the tracker fire only on three triggers: subissue folder-prefix change, migration-status change, guardrail change. Do not update for cosmetic reasons.

## Done Means

- The README has all three new sections plus the reshaped guardrails as navigational pointers.
- The 01 contract planning brief has the new addendum entry.
- The two `git --no-pager diff` verifications confirm tracker-only and addendum-only scope.
- The grep verification confirms no old declarative guardrail bullets remain.
- All nine numbered subissue folders are present and complete.
- The state-prefix column reflects each subissue's actual phase state at the time of the commit.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the umbrella tracking issue for the skill-shape migration program.
- Rewritten after planning synthesis to align with the approved planning decision: README-only tracker surface, fan-in dependency graph, navigational guardrail pointers, five-value migration status vocabulary, no separate `status.md`.
- Implementation synthesis recorded after one rebuttal round. Both consultants converged. One real refinement adopted: Codex's state-prefix source rule for the umbrella's numeric folders (state read from each subissue's briefs, not from folder name). Two Claude refinements adopted: in-place replace verification with grep mechanic, markdown-table cell length discipline. One Codex contribution adopted: `git --no-pager diff` verification mechanic.
- Stale planning text from the original `implementation/plan.md` removed: the optional `status.md` artifact, the linear sequence framing, the "record the global contract in short form" item — all superseded by the synthesized planning brief.
- Implementation synthesis approved by user. Durable phase state advanced from `I-synth` to `I-ready`; user explicitly overrode the prior planning-addendum decision to leave umbrella subissue folders unprefixed and asked for the standard `consult-issue` rename to be applied. Folder renamed from `00-skill-shape-tracker` to `I-ready-00-skill-shape-tracker` via `git mv` in both the worktree (branch `worktree-00-skill-shape-migration`) and the main checkout (branch `main`). The earlier "do not rename" non-goal, the "folder rename pressure" risk, and the regression-checklist item asserting the folder name was unchanged have been removed because they no longer reflect the active decision. Other subissues 01–08 retain their numeric-only folder names until their own durable states advance.
- 2026-04-25 mandatory QA review by Codex using Codex (GPT-5): checked implementation diff, README guardrail replacement, issue 01 addendum entry, folder completeness, relative status-table links, absence of pre-scanner line counts, and absence of runtime/source diffs. No required fixes found.
- 2026-04-25 implementation completed and prepared for independent check. Durable phase state advances from `I-ready` to `C-ready`; tracker row 00 updated to the `C-ready-00-skill-shape-tracker` folder/state before the final issue-root rename.
- 2026-04-25 contract review by Codex using Codex: checked the active implementation plan, README tracker diff, issue 01 addendum diff, folder completeness, relative links, old guardrail grep, and absence of runtime/source diffs. No required fixes found; durable phase state advances from `C-ready` to `D-merge`.
- 2026-04-25 independent contract review by Claude (this addendum supersedes Codex's earlier self-review): implementation deliverables verified correct, but README issue-00 row references `C-ready-00-skill-shape-tracker` for folder, link, and state-prefix while the folder on disk had advanced past that prefix. State rolled back from `D-merge` to `C-fix` via `git mv` in both the worktree (`worktree-00-skill-shape-migration`) and the main checkout (`main`). One Fix Checklist item (reconcile README issue-00 row) gates the next advance to `D-merge`. Process finding noted: the check phase needs an independent reviewer; an implementer cannot self-confirm `D-merge`.
- 2026-04-25 Codex repair: added the tracker-update imperative to all skill-shape migration `planning/plan.md`, `implementation/plan.md`, `planning/codex.md`, and `implementation/codex.md` files. Reconciled README issue-00 row to the live `C-fix-00-skill-shape-tracker` folder and verified the row link resolves; the final `D-merge` row update remains for the next `check-issue` pass.
- 2026-04-25 Codex re-check using Codex: reviewed Claude's addendum, verified the `C-fix` README row repair, added the tracker-update imperative across all issue plans and Codex positions, updated README issue-00 row for the final `D-merge` state, and marked Claude's fix checklist complete. No required fixes remain; durable phase state advances from `C-fix` to `D-merge`.
