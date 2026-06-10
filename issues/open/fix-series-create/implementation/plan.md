# Implementation Brief

Issue root: `issues/open/fix-series-create/`
Target surfaces: the two global consult-issue skill copies at `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored twins, identical except Claude<->Codex role swaps).

## Inherited Intent Snapshot

Requested change: Update both global consult-issue skill copies so conversation-born complex issues can materialize as issue series without a hand-authored seed detour, while the existing seed-import path stays intact.

Execution outcome sought: A minimal, mirrored text edit that makes Create Flow generate a portable seed for qualified series requests, then route that seed through the existing Portable Seed Report Import Flow at step 1.

Why this implementation matters now: The planning phase resolved every design fork; the remaining work is precise prose surgery in two out-of-repo skill files that future issue creation will execute directly.

Constraints and exclusions: Do not change `issues/.scripts/lifecycle.ts`, lifecycle states, locked templates, locked breakdown schema, single-issue Create Flow behavior, or any other skills. Keep the `.claude` and `.codex` skill copies role mirrors.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation synthesis is complete; on operator approval the issue advances to `I-ready` and `implement-issue` executes this contract.

## Implementation Scope

- Edit `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` as the canonical copy, then mechanically role-swap into the `.codex` copy.
- Add the Create Flow series decision step before standalone issue-root creation.
- Add a `### Generated Seed Series Branch` sub-section that authors the seed and routes to Portable Seed Report Import Flow step 1.
- Add the seed-file collision check and keep the existing series-folder collision guard.
- Add one standing role-mirror integrity sentence to both copies.
- Update the Planning Grill Gate cross-reference that names a Create Flow step number, broken by the Create Flow renumber.
- Record verification evidence (role-normalized diff result plus four manual flow traces) in this brief, since the targets are out-of-repo.

## Non-Goals

- No script or TypeScript changes.
- No direct no-seed materialization branch; no call from Create Flow straight into the Complex Series Issue Materialization Sub-Flow.
- No new seed subtype in the import flow; the import flow stays blind to seed provenance.
- No structural change to the Portable Seed Report Import Flow or the Complex Series Issue Materialization Sub-Flow.
- No broad copyediting of the skill.
- No edits to unrelated issue folders or unrelated dirty worktree files.

## Target Surfaces

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` (canonical edit copy).
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored copy).
- `issues/.scripts/lifecycle.ts` for verification reasoning only; no planned edit.
- `issues/config.yaml` for grounding configuration only; no planned edit.

Concrete heading anchors in the canonical copy (confirmed against the live `.claude` SKILL.md): `## Canonical File Model`, `## Series Slug Collision Guard`, `## Planning Grill Gate` (Exit clause naming "step 9 of `## Create Flow`"), `## Start Gate` (create branch step 2), `## Create Flow` (step 2 slug derivation, step 3 folder + `createIssueState` write, step 9 grill step), `## Portable Seed Report Import Flow` (step 1 entry, step 8 decision/validate-explicit-breakdown, malformed-halt clause, `seed_path` recording), `### Complex Series Issue Materialization Sub-Flow` (step 1 folder derivation from `series_slug`, `createSeriesState` call, per-leaf grill).

## Execution Approach

Implement the fix as skill-prose changes, not lifecycle code changes. The target is natural-language instruction prose with no compiler, typechecker, or test harness; `bun run hooks:typecheck` and `hooks:verify` cover only the in-repo TypeScript hooks, not these out-of-repo skill copies. Correctness is therefore enforced by structural mimicry of the existing import->sub-flow shape and by two manual gates: a role-normalized diff of the two copies and four manual flow traces. There is no automated gate for this change, and the brief must not pretend otherwise.

Edit the `.claude` copy first as the single canonical source, then derive the `.codex` copy by a deliberate role-swap of the same hunks (confirm the two are role mirrors first, apply equivalent hunks, then gate on the role-normalized diff). A blind global token swap over-applies to symmetric sentences that intentionally name both `.claude` and `.codex`; the mirror invariant is proven by the diff, not by the swap method.

The Create Flow decides "single issue or series" before creating `issues/open/<slug>/`. When it elects a series, control passes to a named `### Generated Seed Series Branch` that writes `issues/open/<series-slug>.md` as a portable seed carrying a Locked-Breakdown-Schema-valid `### Issue Series Breakdown`, then re-enters the existing Portable Seed Report Import Flow at step 1. One settled slug is written into both the seed filename and the breakdown `series_slug`. Both `issues/open/<series-slug>.md` and `issues/open/<series-slug>/` are checked before any write. Explicit complex/series requests proceed after the three-claims validation passes; ordinary requests upgraded by the skill require confirmation before the seed write; a failed validation on the explicit path is reported, never silently downgraded.

## Resolved Execution Decisions (synthesis)

These resolve the two implementation positions where they differed; everything else was already converged.

- **Generated-seed authoring lives in a named sub-section, not inline (merged: Claude's structure + Codex's guardrails).** Both consultants agreed the series *decision* belongs inline in Create Flow (the import flow's step 8 authors its breakdown inline, so the host precedent is an inline decision handing off to a named heavy-work sub-flow). The residual fork was whether the multi-field seed-authoring detail gets a named anchor (Claude: scannability) or stays inline (Codex: fewer headings, smaller diff). Decision: use a named `### Generated Seed Series Branch` sub-section, because by Codex's own deciding test - whichever wording makes "generated seed -> import step 1 -> import step 8 -> materialization" impossible to miss should win - an explicit sub-section with a literal "route to import step 1; do not call the materialization sub-flow directly" line makes that chain *more* visible than a compressed inline bullet. The sub-section adopts Codex's three guardrails so it cannot read as a second lane: it is explicitly non-materializing, it explicitly returns after calling the import flow, and it carries no duplicate breakdown validation beyond a reference to import step 8's qualification bar.

- **The Create Flow renumber must move the Planning Grill Gate cross-reference (concrete correctness fix).** Inserting the series decision step after Create Flow step 2 and before today's step 3 renumbers the existing steps 3-11 to 4-12, which shifts the grill step from step 9 to step 10. The Planning Grill Gate's Exit clause hard-codes "the grill replaces step 9 of `## Create Flow`"; left unchanged it points at the wrong step. The same edit that inserts the decision step must update that cross-reference to step 10, update the grill step's own in-list wording, and grep the whole file for any other `step N` reference into Create Flow. Import flow step 16 is unaffected (the import flow is not renumbered).

- **The lifecycle self-test is an optional sanity run, not the regression gate (verification honesty).** Because this change touches no `.ts`, `bun issues/.scripts/lifecycle.ts --self-test` exercises an untouched script and cannot confirm or regress anything about the edit; its CLI flag form is also unverified. It may be run as a harmless zero-cost confirmation that unchanged lifecycle law still holds, but the real gates are the role-normalized diff and the four manual flow traces. The brief lists it as optional and labels the real gates explicitly.

## Ordered Execution Steps

Execute against the `.claude` copy first (Steps 1-5), then mirror (Step 6), then verify (Step 7).

1. **Standing mirror sentence.** Add one role-symmetric sentence under `## Canonical File Model` stating the skill exists as two mirrored copies and any edit to one must be applied to the other so they differ only by Claude<->Codex role swaps. It names both `.claude` and `.codex` symmetrically, so it is byte-identical in both copies (introduces no new subheading).

2. **Start Gate series-intent capture.** In the `## Start Gate` create branch (step 2), add one sub-bullet: the operator may declare the issue complex / a series, or the skill may propose a series from grounded analysis with operator confirmation. Preserve the three-word issue-name rule and the existing create/import/attach triage. This is the only Start Gate change.

3. **Create Flow series decision step.** Insert a new decision step in `## Create Flow` after step 2 (slug derivation) and before today's step 3 (folder + `createIssueState` write); renumber existing steps 3-11 to 4-12. The new step: settle one `<series-slug>` (existing three-word rule), decide single vs. series using import step 8's qualification bar *by reference* (true `files_disjoint`, `runtime_independent`, `acceptance_independent` per phase, explicit dependency barriers, single-issue fallthrough when the claims do not hold); on a single outcome continue to the renumbered folder-write step unchanged; on a series outcome hand off to the `### Generated Seed Series Branch` and return. Use a flat integer step (renumber), not a lettered "step 2b" - every numbered flow in this file uses flat sequential integers.

4. **Grill-gate cross-reference + stale step-number sweep.** In the same edit: update the Planning Grill Gate Exit clause "step 9 of `## Create Flow`" to "step 10", update the grill step's own wording in the renumbered Create Flow list, and grep the whole file for any other `step N` / "Create Flow step" reference; update each that the renumber shifted. Re-read the grill gate Exit clause after the renumber to confirm it points at the grill step.

5. **`### Generated Seed Series Branch` sub-section.** Add it immediately after the Create Flow numbered list (before `## Portable Seed Report Import Flow`), as a structural sibling to `### Complex Series Issue Materialization Sub-Flow`, explicitly non-materializing. Ordered body:
   1. Reuse the `<series-slug>` settled in Create Flow step 3 (no re-derivation).
   2. Run two pre-write collision checks before any write: the `## Series Slug Collision Guard` on `issues/open/<series-slug>/`, and a hard existence check on the seed file `issues/open/<series-slug>.md` (a distinct artifact the folder guard does not cover).
   3. Operator confirmation, two cases with a named failure branch: an explicit series request authorizes seed authoring once the three-claims validation passes, with no extra round; a skill-proposed series from an ordinary create presents the phase/leaf split and requires confirmation first; on the explicit path a failed three-claims validation is reported to the operator, never silently downgraded.
   4. Author the portable seed at `issues/open/<series-slug>.md` carrying parent intent snapshot, observed gap, expected behavior, constraints, any operator-locked decisions known from the conversation, recommended direction, series-wide acceptance criteria, and a Locked-Breakdown-Schema-valid `### Issue Series Breakdown` whose `series_slug` field is the identical `<series-slug>` value (one slug into both derivation sinks).
   5. Route into the Portable Seed Report Import Flow at step 1 with the generated path; state explicitly that it does not call the materialization sub-flow directly, so the authored breakdown is re-validated by import step 8's parse-and-halt branch (structured halt, no scaffold, on malformed fields). Carry no duplicate validation beyond the import-step-8 reference.

6. **Mirror into `.codex`.** Confirm the two copies are role mirrors, then apply equivalent hunks for Steps 1-5 into `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` with only role names and role file names swapped. The standing mirror sentence (Step 1) must appear as an unchanged hunk, not a swapped one.

7. **Verify.** Run the role-normalized diff and the four manual flow traces (see Verification Steps). Record the diff result and all four traces in this brief.

## Regression Checklist

- [x] Existing seed file with valid breakdown still materializes a series.
- [x] Existing seed file with malformed breakdown still halts with the structured no-scaffold error.
- [x] Conversation-born qualified series writes a seed before any materialization.
- [x] Conversation-born qualified series does not create a standalone `issues/open/<slug>/` issue root first.
- [x] Seed filename slug and breakdown `series_slug` are the identical settled value.
- [x] Seed-file collision (`issues/open/<series-slug>.md`) halts before writing.
- [x] Series-folder collision (`issues/open/<series-slug>/`) halts before writing.
- [x] Explicit complex request with failed three-claims validation reports failure; no forced split, no silent downgrade.
- [x] Skill-proposed upgrade from an ordinary issue asks before the seed write.
- [x] Planning grill signal still runs per leaf after materialization, exiting without positions.
- [x] Single-issue Create Flow path is byte-for-byte unchanged in behavior.
- [x] Planning Grill Gate Exit clause points at the renumbered grill step (step 10), and no other Create Flow step-number cross-reference is stale.
- [x] Import flow text remains blind to seed provenance (no user-referenced-vs-skill-authored distinction added there).
- [x] `issues/.scripts/lifecycle.ts` is unchanged; `createSeriesState(execRoot, series, leaves, created, <resolved-report-path>)` remains the seeded materialization call shape.
- [x] `.claude` and `.codex` skill copies remain role mirrors.

## Verification Steps

Real gates (mandatory):

- [x] **Role-normalized diff.** Normalize both copies (lowercase, swap `claude`<->`codex`) and compare; confirm only role-swap hunks remain and the standing mirror sentence appears as an unchanged hunk. Record the result here as evidence (out-of-repo files are not captured by git).
- [x] **Trace 1 (new path).** A conversation-only complex intent with no seed on disk reaches the materialization sub-flow via generated seed -> import step 1 -> import step 8 -> materialization, and yields `issues/open/<series-slug>/` with master `state.yaml`, `SERIES.md`, and full leaf roots - shape indistinguishable from a seed-import.
- [x] **Trace 2 (regression).** Single-issue Create Flow is behaviorally byte-for-byte unchanged after the new gate falls through.
- [x] **Trace 3 (regression).** Seed-supplied import series behaves exactly as before, including `seed_path` recording, with no new branch.
- [x] **Trace 4 (composability).** Grill signal -> seed authored first -> per-leaf grill after materialization, exit without positions.

Optional sanity (not the regression gate):

- [x] `bun issues/.scripts/lifecycle.ts --self-test` may be run to confirm unchanged lifecycle law still holds; it proves nothing about the prose routing and must not be presented as the verification gate.

## Verification Evidence

- Full-file role-normalized mirror check: after normalizing line endings and collapsing Claude/Codex role terms, the two global skill copies compare clean. The standing mirror sentence is byte-identical in both copies.
- Stale reference sweep: the old Create Flow step 9 patterns returned no matches across both global skill copies. The Planning Grill Gate now points to Create Flow step 10.
- Trace 1: Create Flow step 3 elects a series before `issues/open/<slug>/` is created, hands to `### Generated Seed Series Branch`, writes `issues/open/<series-slug>.md`, routes to Portable Seed Report Import Flow step 1, and import step 8 then validates and hands to the materialization sub-flow.
- Trace 2: When Create Flow step 3 falls through as a single issue, the next step remains the original `issues/open/<slug>/` plus `createIssueState(execRoot, slug, created)` write, followed by the same six files, plan seeding, consultant scaffolds, planning read, grill-or-position step, state hold, and active-worktree rule.
- Trace 3: Portable Seed Report Import Flow text was not structurally changed; existing seed-supplied breakdowns still enter import step 8, malformed breakdowns still halt without scaffold, and valid series imports still call `createSeriesState(execRoot, series, leaves, created, <resolved-report-path>)` through the materialization sub-flow.
- Trace 4: A grill signal on a generated series occurs after the generated seed re-enters import flow and the materialization sub-flow creates leaves; the per-leaf grill remains the materializer's step 7 and exits without writing consultant positions.
- Optional lifecycle sanity: `bun issues/.scripts/lifecycle.ts --self-test` returned `issues lifecycle: self-test ok`.

## Review Addendum

Synthesis resolved the two implementation forks: (1) the generated-seed authoring is a named `### Generated Seed Series Branch` sub-section carrying Codex's non-materializing / returns-after-import / no-duplicate-validation guardrails - chosen because it makes the handoff chain the most visible, which is Codex's own deciding test; (2) the Create Flow renumber must update the Planning Grill Gate's "step 9 of `## Create Flow`" cross-reference to step 10 in the same edit, with a stale step-number sweep. The lifecycle self-test is demoted to optional sanity; the real gates are the role-normalized diff and the four manual traces. No hard fork remains for the operator.

### Review - Claude

- Last review date: 2026-06-10
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review of both global skill copies against the execution brief. Every contract item is present, the Create Flow renumber and grill-gate cross-reference are correct, `lifecycle.ts` is untouched, and the two copies are role mirrors with the standing mirror sentence byte-identical. No required fixes; one pre-existing, out-of-scope cross-reference nit recorded as residual risk.

#### Fix Checklist
- [x] Standing mirror sentence present under `## Canonical File Model` (line 67) and byte-identical in both copies (unchanged hunk, not role-swapped).
- [x] Start Gate series-intent sub-bullet present (line 233), three-word rule and create/import/attach triage preserved.
- [x] Create Flow series decision inserted as step 3 before the folder/`createIssueState` write; old steps 3-11 renumbered 4-12 (folder write now step 4, grill now step 10).
- [x] Grill gate Exit clause and the step-10/step-16 cross-reference updated to "step 10" (lines 205, 221); stale `step 9` sweep clean; remaining `Create Flow step 3` references (lines 304, 306, 311) intentionally name the new decision step.
- [x] `### Generated Seed Series Branch` present (lines 302-315): slug reuse, two pre-write collision checks (folder guard + seed-file existence), two-case authorization with named failure branch, seed authoring with identical `series_slug` into both sinks, route to import step 1, explicit non-materialization.
- [x] `.codex` copy carries equivalent hunks with roles swapped (Standard Review Sequence order, Create Flow step 10, materialization step 7, Attach Flow, Output Standard, Synthesis Rule); grep of both copies returns identical step-number results.
- [x] `issues/.scripts/lifecycle.ts` unchanged (clean `git status`/`git diff HEAD` in the worktree).
- Residual risk (no fix required this issue): the grill gate names "step 16 of `## Portable Seed Report Import Flow`", but the import flow's grill/write step is step 17 (step 16 is the `Read the new planning/plan.md first` step). The import flow was not renumbered by this change, so this off-by-one is pre-existing and outside this issue's declared Create-Flow-scoped sweep; flagged for a future cleanup, not blocking.

### Review - Codex

- Last review date: 2026-06-10
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Check-issue review found the implementation matches the brief. The generated-seed path, role mirror, step renumber, seed-import preservation, and unchanged lifecycle surface all verified cleanly.

#### Fix Checklist
- [x] No required fixes from check-issue review.
  - [x] Full-file role-normalized diff passes after line-ending normalization and Claude/Codex role-term normalization.
  - [x] Old Create Flow step 9 reference sweep returns no matches across both global skill copies.
  - [x] `issues/.scripts/lifecycle.ts` has no diff and lifecycle self-test passes.
  - [x] Main checkout and active worktree each have exactly one live `issues/open/fix-series-create` root.

## Rollout Notes

The edited skill files are global user-level surfaces, not repo-local source files. Verification must inspect the absolute paths directly and must not assume git tracks those files. The diff result and the four trace outcomes recorded in this brief are the only durable in-repo evidence of the change.

## Acceptance Criteria

- Both global skill copies contain the generated-seed Create Flow path via the `### Generated Seed Series Branch` sub-section.
- The generated-seed path enters Portable Seed Report Import Flow at step 1 and relies on import step 8 validation; it never calls the materialization sub-flow directly.
- The implementation preserves the existing seed-import and single-issue paths byte-for-byte in behavior.
- The implementation adds seed-file collision checking alongside the existing series-folder collision guard.
- One settled slug is written into both the seed filename and the breakdown `series_slug`.
- The Planning Grill Gate cross-reference and any other Create Flow step-number reference are correct after the renumber.
- `issues/.scripts/lifecycle.ts` is unchanged.
- The two skill copies pass role-normalized mirror verification.

## Done Means

An operator can say "this is a complex issue" in a fresh consult-issue conversation in either Claude or Codex and end the turn with a fully materialized, lifecycle-tracked issue series - no hand-authored seed file, no conversion detour - while every existing entry path behaves as it does today, the two skill copies remain role mirrors, and the diff result plus four flow traces are recorded in this brief.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

## Doc/Code Tensions

- The current skill prose still makes series creation reachable only through the Portable Seed Report Import Flow, while `issues/.scripts/lifecycle.ts` can represent series state with or without `seed_path`. The implementation keeps the synthesized seeded path, so no code change is required; the seedless code remains available but unexercised.
- The implementation target files live outside this repository, while lifecycle state and issue artifacts live inside it. Verification must read the absolute skill paths directly, and the recorded diff plus traces are the only in-repo evidence.

## Addendum Log

- 2026-06-10: Placeholder file created during issue creation.
- 2026-06-10: Implementation brief seeded from synthesized planning decision after lifecycle advanced to `I-draft`.
- 2026-06-10: Implementation synthesis written. Both consultants converged on prose-only mirrored edits, no lifecycle.ts change, gate-before-folder-write, import-step-1 handoff, one slug into both sinks, two collision checks, and the standing mirror sentence. Synthesis resolved the named-sub-section-vs-inline fork in favor of a guarded `### Generated Seed Series Branch`, locked the Planning Grill Gate step-number cross-reference fix into the renumber, and demoted the lifecycle self-test to optional sanity. No hard fork left for the operator.
- 2026-06-10: Codex QA review found the touched implementation prose contract-compliant, but not merge-ready because mandatory verification evidence is missing and the full-file role-normalized mirror gate fails outside the touched region.
- 2026-06-10: Codex resolved QA findings by recording verification evidence and making the full-file role-normalized mirror check pass after line-ending and role-term normalization.
- 2026-06-10: Codex check-issue review found no required fixes; issue remains `C-ready` and is merge-ready awaiting explicit operator approval.
- 2026-06-10: Claude independent contract review (check-issue). Verified both global skill copies contain every contract item, the Create Flow renumber and grill-gate cross-reference are correct, the stale `step 9` sweep is clean, `lifecycle.ts` is unchanged, and the two copies are role mirrors with the standing mirror sentence byte-identical. No required fixes; noted one pre-existing, out-of-scope import-flow cross-reference nit (grill gate "step 16" vs actual step 17) as residual risk. Both reviewer subsections clean; issue holds at `C-ready`, merge-ready awaiting operator approval. Checker LLM: Claude Opus 4.8.
