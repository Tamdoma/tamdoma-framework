# Planning Brief

Issue root: `issues/open/fix-series-create/`
Target surfaces: the two global consult-issue skill copies at `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored twins, 824 lines each, identical except Claude<->Codex role swaps).

## User Intent Snapshot

Requested change: Fix the consult-issue skill so complex/series issue creation works both with and without a pre-existing seed-issue file, in both the `.claude` and `.codex` global user skill copies.

Outcome sought: An operator who describes a complex issue in conversation gets a materialized issue series (series folder, master `state.yaml`, `SERIES.md`, full leaf issue roots) without first hand-authoring a portable seed report containing an `### Issue Series Breakdown` block. The existing seed-import path keeps working unchanged.

Why this matters now: Hit live in this session - the extension-system issue started as a Create Flow conversation, was identified as complex, and could only become a series by hand-writing `issues/open/extension-system.md` as a seed first and re-entering through the import flow. The series mechanism's value (parallelizable leaves, dependency waves) is gated behind an authoring detour the skill itself could perform.

Constraints and exclusions: Both global copies must stay exact role mirrors (only Claude<->Codex swaps may differ). The Locked Breakdown Schema, Locked SERIES.md Template, and Locked Series Leaf Issue Template stay as the single materialization contracts. `issues/.scripts/lifecycle.ts` already supports seedless series state (`createSeriesState` with omitted `seed_path`, test-covered) - script changes are out of scope unless planning uncovers a hard gap. Single-issue Create Flow behavior is unchanged.

Decision trigger: The extension-system conversion detour proved the gap; the fix is wanted before the next complex issue arrives so the detour never repeats.

## Scope

- Skill text changes in both `SKILL.md` copies: the `## Start Gate`, `## Create Flow`, `## Portable Seed Report Import Flow`, and `### Complex Series Issue Materialization Sub-Flow` sections (plus any section that hardcodes the assumption that series creation requires a seed report).
- A series decision gate reachable from the Create Flow, equivalent in rigor to the import flow's step 8 (true `files_disjoint` / `runtime_independent` / `acceptance_independent` claims per phase, dependency barriers explicit, single-issue fallback when claims do not hold).
- The `seed_path` / traceability question for conversation-born series: where the parent-level intent (the role the portable seed played for extension-system, including its operator-locked decisions) durably lives when no operator-supplied seed exists.
- Mirror integrity: a repeatable way to confirm the two copies differ only by role swaps after the edit.

## Non-Goals

- No changes to the issue lifecycle states, the `transition` verb, or the state file shapes.
- No changes to the dual-consultant review sequence, rebuttal rules, or synthesis rules.
- No changes to the Planning Grill Gate contract beyond confirming it composes with the new entry path (it already applies to both Create Flow and import flow invocations).
- No changes to other skills (explain-issue, implement-issue, etc.) even where they share boilerplate.
- No retroactive rework of existing series issues.

## Deliverables

- Updated `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.
- Updated `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored).
- A recorded mirror-integrity check result (diff showing only role-swap hunks).
- A dry-run walkthrough proving the new path: a conversation-only complex intent materializes a series whose on-disk shape is indistinguishable from a seed-imported series (except for the `seed_path` decision this planning settles).

## Inputs Reviewed

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` - full skill text (Create Flow steps 1-11; import flow steps 1-19; materialization sub-flow; locked schema and templates).
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` - diffed against the Claude copy; 824/824 lines, role swaps only.
- `issues/.scripts/lifecycle.ts` - `createIssueState(execRoot, slug, created, seedPath?)`, `createSeriesState(execRoot, series, leaves, created, seedPath?)`; both tolerate omitted `seed_path` with self-test coverage ("expected createSeriesState to omit absent seed_path").
- `issues/config.yaml` - grounding configuration.
- This session's live failure case: `issues/open/extension-system.md` had to be authored as a seed to reach the materialization sub-flow.

## Findings

1. The series mechanism is complete and entry-agnostic in everything but reachability: the materialization sub-flow consumes a breakdown (explicit or LLM-authored), and the import flow already authorizes LLM-authored breakdowns when the seed lacks one. Nothing in the sub-flow itself needs a seed - only step 5's `<resolved-report-path>` argument and step 8's "leave the parent seed untouched" assume one exists.
2. `lifecycle.ts` is ahead of the skill prose: seedless series state is representable, written correctly, and test-covered. The prose forbids what the code already supports.
3. The Create Flow's Start Gate collects exactly the inputs the import flow's decision gate needs (intent plus grounded codebase analysis); the import flow's step 8 logic is reusable nearly verbatim.
4. The portable seed is not dead weight: in extension-system it carries the parent-level `## Operator-Locked Decisions` and series-wide acceptance criteria that every leaf brief cites back to. A seedless path must answer where that parent-level record lives.
5. Both copies must be edited in lockstep or the two consultants will follow different workflows - the role-mirror is the only difference allowed to survive.

## Decision Framing

Open forks for the consultant positions (deliberately unsettled here):

1. Entry mechanism: (a) generate-the-seed - the Create Flow authors the portable seed report at `issues/open/<series-slug>.md` from the conversation, then proceeds through the existing import flow unchanged; or (b) direct materialization - the Create Flow branches straight into the materialization sub-flow with an in-conversation breakdown and an omitted `seed_path`. Weigh: single-lane maintenance across two mirrored files, parent-level traceability, DRY against leaf briefs, honesty of `seed_path` semantics.
2. Decision-gate placement: where in the Create Flow the series question is asked (before or after folder creation - note the current Create Flow creates the single-issue folder at step 3, which a series must not do).
3. Operator signal versus skill judgment: does the operator declare "complex issue" explicitly, does the skill analyze and propose, or both (skill proposes, operator confirms)?
4. Naming: the Create Flow's three-word slug limit versus series slug derivation (the import flow derives from the report filename; a conversation-born series has no filename).
5. Mirror-integrity verification: one-off diff during this issue, or a stated standing rule in both skill texts.

## Detailed Checklist

### Workstream 1: series decision gate from Create Flow

- [ ] Add the series decision step to the Create Flow in both copies, with the same three-claims qualification bar as import step 8 and the same single-issue fallthrough.
- [ ] Ensure no single-issue folder or `state.yaml` is created before the series/single decision is made.
- [ ] Define the slug rule for conversation-born series.
- [ ] Run the series slug collision guard on the chosen slug before materialization.

### Workstream 2: seed/traceability resolution

- [ ] Settle fork 1 (generate-the-seed versus direct materialization) and record the rationale.
- [ ] Define where parent-level intent and operator-locked decisions live for a conversation-born series.
- [ ] Define `seed_path` semantics for the chosen path (set to generated seed, or omitted).
- [ ] Confirm the Planning Grill Gate composes with the chosen path (grill before first positions, per-leaf grill behavior preserved).

### Workstream 3: materialization sub-flow generalization

- [ ] Make the sub-flow entry-agnostic: parameterize or conditionalize the `<resolved-report-path>` argument and the "parent seed untouched" steps for the no-seed case (or guarantee a seed always exists, per fork 1).
- [ ] Keep the Locked Breakdown Schema as the single validation contract for both entry paths, including the structured-halt-on-malformed behavior with no scaffold creation.
- [ ] Keep `SERIES.md` and leaf templates byte-identical in role between both copies.

### Workstream 4: both copies, verified

- [ ] Apply every change to `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.
- [ ] Apply the role-mirrored change to `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`.
- [ ] Diff the two copies; confirm only role-swap hunks remain.
- [ ] Dry-run walkthrough: conversation-only complex intent -> materialized series; seed-import regression: existing seed path still works; single-issue create: unchanged.

## Acceptance Criteria

- A Create Flow invocation with a complex intent and no seed file on disk materializes a complete series: `issues/open/<series-slug>/` with master `state.yaml`, `SERIES.md` per the locked template, and full leaf issue roots (six files each) per the locked leaf template.
- The breakdown is validated against the Locked Breakdown Schema regardless of entry path; malformed breakdowns halt with the structured error and create no scaffold.
- The Portable Seed Report Import Flow behaves exactly as before for seed-supplied series, including `seed_path` recording.
- Single-issue creation through the Create Flow is byte-for-byte unaffected in behavior.
- Both global skill copies contain the fix; their diff shows only Claude<->Codex role swaps.
- The parent-level intent record for a conversation-born series exists durably at a named location (per the settled fork 1).
- No `lifecycle.ts` changes (or, if planning proves one necessary, it is additive and self-test-covered).

## Done Means

An operator can say "this is a complex issue" in a fresh consult-issue conversation in either Claude or Codex and end the turn with a fully materialized, lifecycle-tracked issue series - no hand-authored seed file, no conversion detour - while every existing entry path behaves as it does today.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- The skill prose makes series creation reachable only through the Portable Seed Report Import Flow, while `issues/.scripts/lifecycle.ts` already represents and test-covers seedless series state (`createSeriesState` with omitted `seed_path`). The prose forbids what the code supports; this issue resolves the tension in the prose's favor of the code.
- The target surfaces live outside the repository (global user skill folders), while the issue lifecycle artifacts live inside it; grounding anchors above use absolute paths for the out-of-repo surfaces.

## Addendum Log

- 2026-06-10: Issue created from this session's live failure case (extension-system seed-conversion detour).
