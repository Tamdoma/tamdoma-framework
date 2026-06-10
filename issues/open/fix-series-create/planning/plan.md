# Planning Brief

Issue root: `issues/open/fix-series-create/`
Target surfaces: the two global consult-issue skill copies at `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored twins, 824 lines each, identical except Claude<->Codex role swaps).

## User Intent Snapshot

Requested change: Fix the consult-issue skill so complex/series issue creation works both with and without a pre-existing seed-issue file, in both the `.claude` and `.codex` global user skill copies.

Outcome sought: An operator who describes a complex issue in conversation gets a materialized issue series (series folder, master `state.yaml`, `SERIES.md`, full leaf issue roots) without first hand-authoring a portable seed report containing an `### Issue Series Breakdown` block. The existing seed-import path keeps working unchanged.

Why this matters now: Hit live in this session - the extension-system issue started as a Create Flow conversation, was identified as complex, and could only become a series by hand-writing `issues/open/extension-system.md` as a seed first and re-entering through the import flow. The series mechanism's value (parallelizable leaves, dependency waves) is gated behind an authoring detour the skill itself could perform.

Constraints and exclusions: Both global copies must stay exact role mirrors (only Claude<->Codex swaps may differ). The Locked Breakdown Schema, Locked SERIES.md Template, and Locked Series Leaf Issue Template stay as the single materialization contracts. `issues/.scripts/lifecycle.ts` already supports seedless series state (`createSeriesState` with omitted `seed_path`, test-covered) - but the synthesized path uses the seeded shape and needs no script change. Single-issue Create Flow behavior is unchanged.

Decision trigger: The extension-system conversion detour proved the gap; the fix is wanted before the next complex issue arrives so the detour never repeats.

## Scope

- Skill text changes in both `SKILL.md` copies: the `## Start Gate`, `## Create Flow`, and one handoff acknowledgement; plus a single standing mirror-integrity sentence in both copies.
- A series decision gate reachable from the Create Flow, equivalent in rigor to the import flow's step 8 (true `files_disjoint` / `runtime_independent` / `acceptance_independent` claims per phase, dependency barriers explicit, single-issue fallback when claims do not hold).
- Generated-seed authoring for conversation-born series, with a settled single slug and two pre-write collision checks.
- Mirror integrity: a standing one-line rule in both files plus a role-normalized diff confirming the two copies differ only by role swaps after the edit.

## Non-Goals

- No changes to the issue lifecycle states, the `transition` verb, or the state file shapes.
- No changes to `issues/.scripts/lifecycle.ts` (the generated-seed path uses the already-test-covered seeded `createSeriesState` shape).
- No structural change to the `## Portable Seed Report Import Flow` or the `### Complex Series Issue Materialization Sub-Flow` - they stay seed-based with no no-seed branch.
- No changes to the dual-consultant review sequence, rebuttal rules, or synthesis rules.
- No changes to the Planning Grill Gate contract beyond confirming it composes with the new entry path.
- No changes to other skills (explain-issue, implement-issue, etc.) even where they share boilerplate.
- No retroactive rework of existing series issues.

## Deliverables

- Updated `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.
- Updated `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (role-mirrored).
- A recorded mirror-integrity check result (role-normalized diff showing only role-swap hunks).
- A dry-run walkthrough proving the new path: a conversation-only complex intent materializes a series whose on-disk shape is indistinguishable from a seed-imported series.

## Inputs Reviewed

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` - full skill text (Create Flow steps 1-11; import flow steps 1-19; materialization sub-flow; locked schema and templates).
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` - diffed against the Claude copy; 824/824 lines, role swaps only.
- `issues/.scripts/lifecycle.ts` - `createIssueState(execRoot, slug, created, seedPath?)`, `createSeriesState(execRoot, series, leaves, created, seedPath?)`; both tolerate omitted `seed_path` with self-test coverage (confirmed at lines 452-465, 845-850; refuses to overwrite existing series state at line 847).
- `issues/config.yaml` - grounding configuration.
- This session's live failure case: `issues/open/extension-system.md` had to be authored as a seed to reach the materialization sub-flow.

## Findings

1. The series mechanism is complete and entry-agnostic in everything but reachability: the materialization sub-flow consumes a breakdown (explicit or LLM-authored), and the import flow already authorizes LLM-authored breakdowns when the seed lacks one. Only the entry point assumes a seed exists.
2. `lifecycle.ts` is ahead of the skill prose: seedless series state is representable, written correctly, and test-covered. The synthesized path does not exercise the seedless shape, but its existence confirms no script change blocks the fix.
3. The Create Flow's Start Gate collects exactly the inputs the import flow's decision gate needs (intent plus grounded codebase analysis); the import flow's step 8 logic is reusable nearly verbatim.
4. The portable seed is not dead weight: it carries the parent-level intent and operator-locked decisions that every leaf brief cites back to. Generating it preserves that durable parent record.
5. Both copies must be edited in lockstep or the two consultants follow different workflows - the role-mirror is the only difference allowed to survive.
6. Both consultants independently chose generate-the-seed. The rebuttal rounds resolved every sub-fork on evidence; no hard fork remains for the user.

## Judge Synthesis

Both consultants reached the same headline - **generate-the-seed** - and the two rebuttal rounds (the second one operator-requested) converged the remaining sub-forks. Judged against the six planning lenses and host-codebase fit, the merged decision is:

- **Entry mechanism (generate-the-seed).** When the Create Flow elects a series, it authors a portable seed report at `issues/open/<series-slug>.md` from the conversation, then routes through the existing Portable Seed Report Import Flow. This keeps exactly one materialization lane across two mirrored files (DRY lens) and preserves the parent-level decision record the locked templates already model as the durable source (Intent lens). Direct materialization with an omitted `seed_path` was rejected: it forks the series lane in two and makes the sub-flow's `<resolved-report-path>` and "parent seed untouched" steps conditional in two mirrored files (Systems lens), for no offsetting gain.

- **Gate placement.** The series/single decision moves ahead of any folder or `state.yaml` write (before today's Create Flow step 3), because a series must not leave a stray single-issue root behind. The single-issue path is byte-for-byte unchanged.

- **Qualification bar.** The Create Flow gate reuses import step 8's bar verbatim: true `files_disjoint`, `runtime_independent`, `acceptance_independent` claims per phase, explicit dependency barriers, and single-issue fallthrough when the claims do not hold.

- **Operator confirmation (two cases, with a named failure branch).** If the operator explicitly asked for a series/complex issue, that request authorizes seed authoring once the three-claims validation passes - no extra confirmation round, because a mandatory round would rebuild the very detour this issue removes. If the operator asked for an ordinary issue and the skill independently proposes a series, the skill presents the proposed phase/leaf split and gets operator confirmation before writing the seed. On the explicit path, if the three-claims validation fails, the skill reports that to the operator (the same single-issue fallthrough import step 8 mandates, but surfaced, not silent) - it neither forces an unqualified split nor silently downgrades.

- **One settled slug, written into both sinks.** The Create Flow normalizes the operator's issue name into one `<series-slug>` (the existing three-word slug rule). That identical value is written into both the seed filename (`issues/open/<series-slug>.md`) and the breakdown's `series_slug` field, because two different existing derivation sites consume it: the import flow derives the issue slug from the seed filename (Portable Seed Report Import Flow step 4) and the materialization sub-flow derives the folder from the breakdown's `series_slug` field (Complex Series Issue Materialization Sub-Flow step 1). One slug into both sinks removes the drift surface; the "two slugs passed explicitly" framing was dropped as more state than needed.

- **Two pre-write collision checks.** The existing Series Slug Collision Guard protects the folder `issues/open/<series-slug>/`; the generated seed needs its own hard pre-write existence check on `issues/open/<series-slug>.md`, because it is a distinct file artifact the folder guard does not cover. Both run before any write.

- **Handoff ownership.** The Create Flow writes the seed, then routes into the import flow at its step 1, which re-reads the report and necessarily passes through step 8's validate-the-explicit-breakdown branch - the structured-halt-no-scaffold safety net that a machine-authored breakdown most needs. The one handoff sentence lives in Create Flow, not the import flow; the import flow grows no new "seed subtype" concept. Its precondition (a seed report exists at the resolved path) is genuinely met because Create Flow has written the file by then.

- **Materialization sub-flow and lifecycle script unchanged.** No no-seed branch; the seeded `createSeriesState` shape is used as-is.

- **Grill composability.** The grill signal carries through unchanged: the seed is written first, then the per-leaf grill runs after materialization exactly as the import flow already specifies.

- **Mirror integrity (both halves).** A single standing sentence in both copies states the role-mirror rule so future single-file edits are caught by the prose, and this change is verified by a recorded role-normalized diff showing only Claude<->Codex role-swap hunks. The standing sentence is itself trivially mirror-safe.

## Decision

Adopt generate-the-seed with the gate, slug, collision, confirmation, and handoff rules above. There is no remaining hard fork; the planning phase is ready for operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream 1: Create Flow series decision gate

- [ ] Add a series-intent step to the `## Start Gate` create branch: the operator may declare a series, or the skill proposes one from grounded analysis and the operator confirms.
- [ ] Insert the series decision in `## Create Flow` before today's step 3, so no single-issue folder or `state.yaml` is written before the series/single decision is made.
- [ ] Reuse import step 8's qualification bar verbatim: true `files_disjoint`, `runtime_independent`, `acceptance_independent` claims per phase, explicit dependency barriers, single-issue fallthrough when the claims do not hold.
- [ ] Keep the single-issue Create Flow path (steps 1-11) byte-for-byte unchanged in behavior.

### Workstream 2: Operator confirmation rule (two cases)

- [ ] Explicit series request: authorize seed authoring once the three-claims validation passes; no extra confirmation round.
- [ ] Skill-proposed series from an ordinary create: present the proposed phase/leaf split and require operator confirmation before writing the seed.
- [ ] Failure branch: on the explicit path, if validation fails, report to the operator; do not force an unqualified split and do not silently downgrade to a single issue.

### Workstream 3: Generated seed, slug, and collision discipline

- [ ] Normalize the operator's issue name into one `<series-slug>` using the existing three-word slug rule.
- [ ] Write that identical slug into both the seed filename `issues/open/<series-slug>.md` and the breakdown's `series_slug` field.
- [ ] Run the Series Slug Collision Guard on `issues/open/<series-slug>/` before materialization.
- [ ] Add a hard pre-write existence check on `issues/open/<series-slug>.md` before authoring the seed.
- [ ] Author the generated seed carrying: parent-level intent snapshot, observed gap, expected behavior, constraints, any operator-locked decisions known from the conversation, recommended direction, series-wide acceptance criteria, and a Locked-Breakdown-Schema-valid `### Issue Series Breakdown`.

### Workstream 4: Handoff and downstream reuse

- [ ] Place the single handoff sentence in Create Flow: after writing the seed, route into the Portable Seed Report Import Flow at step 1 with the generated path.
- [ ] Confirm the generated breakdown flows through import step 8's validate-explicit-breakdown branch (structured halt on malformed fields, no scaffold).
- [ ] Leave the Portable Seed Report Import Flow and the Complex Series Issue Materialization Sub-Flow text structurally unchanged (seed-based, no no-seed branch).
- [ ] Confirm no `lifecycle.ts` change is needed; the seeded `createSeriesState` shape is used as-is.
- [ ] Verify Planning Grill Gate composability: grill signal -> seed authored first -> per-leaf grill after materialization, exit without positions.

### Workstream 5: Both copies, mirror-verified

- [ ] Apply every change to `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`.
- [ ] Apply the role-mirrored change to `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`.
- [ ] Add the single standing mirror-integrity sentence to both copies.
- [ ] Run a role-normalized diff; confirm only Claude<->Codex role-swap hunks remain; record the result in implementation evidence.
- [ ] Dry-run proof: conversation-only complex intent -> seed -> series; seed-import regression unchanged; single-issue create unchanged.

## Acceptance Criteria

- A Create Flow invocation with a complex intent and no seed file on disk materializes a complete series: `issues/open/<series-slug>/` with master `state.yaml`, `SERIES.md` per the locked template, and full leaf issue roots (six files each) per the locked leaf template.
- The generated breakdown is validated against the Locked Breakdown Schema through the existing import step 8 path; malformed breakdowns halt with the structured error and create no scaffold.
- The single settled slug is written into both the seed filename and the breakdown `series_slug` field, so the import-step-4 and materialization-step-1 derivations agree.
- Both pre-write collision checks run: folder `issues/open/<series-slug>/` and seed file `issues/open/<series-slug>.md`.
- The two-case confirmation rule holds: explicit series request proceeds after validation; skill-proposed series asks first; failed validation on the explicit path is reported, not silently downgraded.
- The Portable Seed Report Import Flow behaves exactly as before for seed-supplied series, including `seed_path` recording.
- Single-issue creation through the Create Flow is byte-for-byte unaffected in behavior.
- Both global skill copies contain the fix and the standing mirror sentence; their role-normalized diff shows only Claude<->Codex role swaps.
- No `lifecycle.ts` change.

## Done Means

An operator can say "this is a complex issue" in a fresh consult-issue conversation in either Claude or Codex and end the turn with a fully materialized, lifecycle-tracked issue series - no hand-authored seed file, no conversion detour - while every existing entry path behaves as it does today.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- The skill prose makes series creation reachable only through the Portable Seed Report Import Flow, while `issues/.scripts/lifecycle.ts` already represents and test-covers seedless series state (`createSeriesState` with omitted `seed_path`, confirmed at lifecycle.ts lines 452-465 and 845-850). The prose forbids what the code supports; this issue resolves the tension by adding a generate-the-seed Create Flow entry (the synthesized path uses the seeded shape, so the seedless code remains available but unexercised).
- The target surfaces live outside the repository (global user skill folders), while the issue lifecycle artifacts live inside it; grounding anchors above use absolute paths for the out-of-repo surfaces.

## Addendum Log

- 2026-06-10: Issue created from this session's live failure case (extension-system seed-conversion detour).
- 2026-06-10: Both consultants wrote independent positions and rebuttal addendums; an operator-requested second rebuttal round converged the sub-forks (slug, import-flow edit, confirmation rule).
- 2026-06-10: Planning synthesis written; both sides chose generate-the-seed; every sub-fork resolved on evidence; no hard fork left for the user; phase awaiting approval to advance to implementation planning.
