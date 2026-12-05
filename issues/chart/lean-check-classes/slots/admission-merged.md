# Admission merged notes (A, B, C, D), 2026-12-04

Sources: admission-A.md, -B.md, -C.md, -D.md.

## Q1 handoff-schema

- One ledger code `handoff-schema-invalid` carries every inner error, and context-build failures (`cross-owner-write`, "effective phases unavailable") join it (B F1, D). Fleet sample 29: 21 right, 8 wrong (B, C, D). Wrong by cause: removed fields 3, `verified_inputs` 2 (already deleted from source, B F4, C), ownership bookkeeping 1, contained `..` 1, phase drift 1 (B F3, C, D).
- Per-id tables: B, C, D (in their notes). Agreed: business-path, amend-decision, edit-evidence ids and `path-security.ts` are protection (N3, not cut); envelope, skill match, required, typed and enum inputs, route ids are objective inputs kept; selection, blueprint-mismatch, phase and skipped-phase ids are walk, moved with their part to lean-walk-control (B, C, D).
- Class differences: `INV_*` protection (B), walk (C), protection or walk (D); `output-parity-mismatch` and `subroutine-output-placeholder-unresolved` objective (B, D), walk (C); batch worker ids objective (B, D), walk (C). Boundary test settles each in the leaf.
- Form nominees for the classes 2a table: `delta.generated_at` form, `delta.selection_reason`, `user_confirmation.confirmed_at` (B); `HANDOFF_ID_MAX_LENGTH`, `validateObjective`, `validateNoFillInputValue`, runtime `validateManifestStructure` (C). D: a "same type check" needs a parse that runs before it at each entry.
- Removed-field ids (the one named choice, A, B, C, D):
  - Three inert ids (`libraries`, `ownership`, `deliverable_path`): cut under classes 2a (B, C, D). The skill contract, route `outputs_written` and the required `deliverable_dir` decide instead (B, C, D). Five shipped skills still tell workers to read `handoff.outputs.deliverable_path`; that line is deleted with the cut (B F5).
  - Subroutine pair (`handoff-subroutines-removed`, `inputs-subroutines-removed`, 3 of 3 wrong): (a, rec B) keep: a subroutine list is an instruction the framework will not follow, and ignoring it can run the whole default route when one targeted subroutine was asked for. (b, rec C) cut: the route ids catch a missing route. D: remove only after proving the field has no effect, because `context-build.ts` passes the raw handoff text to the model, so an ignored field can still read as an instruction; a branch where the stale value changes the task fails the 2a rule and needs a named decision.
  - "Unknown field" refusal (A's notes): dropped; it is a new refusal (B withdrew it, C, D).
- A after merge: A moves to (a) for the subroutine pair (B, with D's condition met: the outcome changes, so it fails 2a), cut for the three inert ids.
- Active workspace readers in this file for the parallel-workspace list (B R4, C, D): `handoff-blueprint-mismatch`, `INV_*`, output parity, `validateWorkspaceArtifactRoot`, path security.
- Pitfalls: `validate-handoff-fixtures.ts` treats this validator as canonical; the leaf runs that test (B R2). A cut that opens a window: a stale `ownership` value must not widen the write window (D). Ledger detail: the scoreboard reads the first inner id so later cuts are measured (B R1).
- Proof: spawned `pretool/pretool-skill.ts`, a valid handoff with and without each cut key gives the same admitted skill, route and window (D); a handoff missing a required input, one with `subroutines`, and one claiming another owner's target still refuse (B, C, D).

## Q2 context-embed

- It cannot fire today (B F7-F9, C): it runs only for a `units/` route or task prompt; `normalize.ts` sets `taskPrompt: null`; only `write-content` declares `embed_as`, and its routes have no `units/` entry; unit writing runs through `write-batch`, which declares no `embed_as`. 0 stops (B, C, D).
- Options: (a, rec A, B, C) delete the rule, its test, its engine priority slot, its `rule-pipeline-order.test.ts` entry, the docs bullet and the `embed_as` lines (signposts 8a: no live caller, a guard goes with its part). (b, D) retire only after showing the writer path catches missing voice sources; `batch-lane.ts` `writerSourcePaths` defaults missing voice to empty sources (D).
- A: D's gap exists today with the rule in place, since the rule never reaches `write-batch`; deleting it changes nothing at runtime. Decided by signposts 8a; D's finding is recorded for lean-batch-context (chart 9), which redesigns batch context (C).

## Q3 undeclared-agent

- 8 of 8 right, two incidents (B, C, D). Objective fact: the calling skill declares Agent or not (B, D). Keep (A, B, C, D).
- Lookup of the calling skill reads running dispatches, so the lookup, `ambiguous-running-skill` and `agent-lookup-failed` belong to lean-walk-control; this chart changes none (B R7, C, D).
- N3 listing: yes (C, D: authority and resource use; a reviewer once launched 22 agents, `issues/closed/review-cost-groundwork/undeclared-agent-refusal/brief.md`); no, keep as an objective fact (A, B). This is an N3 row for the operator, not a fork question.
- Parallel workspaces: `ambiguous-running-skill` can fire when two blueprints run at once; recorded for lean-walk-control and the future chart (C).

## Q4 three conformance scans

- They run in verify only, imported only by their test files; 0 recorded catches (B F18, F19, C, D).
- `producer-consumer-bindings` and `write-lane-reachability`: keep (A, B, C, D); both objective; no lean-tests owner today (B, C). Leaves that edit `validate-spec-path.ts` or the handoff validator run these test files (B R9, C).
- `validate-handoff-fixtures`: keep, owned by the held `hook-guard-test-audit` (B, D); delete here as duplicate of `verify-connector-fixtures.ts` plus one warn-only fixture (C). A: owned by lean-tests (classes 4a hands that audit this chart's list); the audit decides.
- Decision status: no operator question (A, B, D); C asks one confirmation. Owners for the two unowned test files are named in fork `split`.

## Research added

- D: Simon Bauer (SonarSource), anthropics/claude-code #104295 (2026-10-22): a fixed Agent input enum rejected a model another path accepted. wudstrand, #113626 (2026-12-02): host schema handling turned omitted optional fields into explicit nulls. Test the delivered input at both entries.
- C: strict schemas cost no false stops under constrained decoding but do in a post-hoc validator over model-written JSON (Anthropic and OpenAI strict modes). Not verified by A.
- B: no first-hand measurement of unknown-field rejection; REALM 2026 paper pointer (aclanthology.org/2026.realm-1.89) not opened.

## After rebuttals (A, 2026-12-04)

- No operator question remains in this fork. Every cut falls under a taken answer and every keep is the status quo; the door's reading is shown with the next round for correction.
- Subroutine pair kept (A, B, C; D: defensible). Reason recorded as conflict risk: a stale list can contradict the resolved route and `context-build.ts` passes raw handoff text to the worker; no paired run showed a different task (D R2). Cost: 3 wrong stops in seven weeks.
- Three inert ids cut under classes 2a, with every live instruction to read `outputs.deliverable_path` deleted in the same change: 8 `SKILL.md` files plus `whole-skill-default.md` in `design-create-components` and `dev-build-astro`, `design-create-mockup/kit/orchestration.md`, and the "blocked" line in `design-create-mockup/subroutines/prep/variant-planner.md` (C, D R1; B's five undercounted). Proof adds: a handoff with `deliverable_path` and no `deliverable_dir` still refuses (B D10, C); a stale path or ownership value cannot redirect the worker (D R1).
- Phase ids (`phase-not-in-blueprint`, `skill-not-allowed-in-phase`, `phase-scope-mismatch`) compare the handoff with the blueprint's phase list and read no walk record: objective, kept here, listed for lean-walk-control as readers of its phase resolver (B D1; C, D had walk). Selection, blueprint-mismatch, skipped-phase ids and `outputs.log_path` move with their part (B D8).
- Batch worker ids, `subroutine-output-placeholder-unresolved`, `output-parity-mismatch`, `validateNoFillInputValue`, `validateObjective`: objective, kept (B D3, D4). `HANDOFF_ID_MAX_LENGTH` is nominated with "reader: log path" for the trace (B D5).
- N3 proposal gains `INV_*` (protection using walk state, implemented by lean-walk-control, B D2, D R2) and `undeclared-agent`, worded "adds resource use to the N3 kinds" (B D11, C, D).
- The three `handoff-warning` branches (empty objective, missing `business_data_path`, missing output parent directory) join the classes 1a warn-only table (B D9).
- Carries: contained `..` (resolve then require inside the repo) waits for N3 (B D6); the `cross-owner-write` message that does not name the missing field goes to lean-batch-context, which owns `context-build.ts` (B D7); the `writerSourcePaths` empty-voice default goes to lean-batch-context, and the live `inputs.voice` contract stays (D R4).
- context-embed deleted under signposts 8a (A, B, C; D withdrew the prerequisite, R4). Not counted as fewer stops.
- Scoreboard: no per-id savings promised; per-id counts match each id once per diagnostic and mark overlaps (D R3).
- Active-workspace readers for the parallel-workspace list add `validateOutputPaths` (C).
- Conformance scans: no keep or cut verdict here. `validate-handoff-fixtures.ts` goes or stays with its test in the same change (signposts 8a, closes C's orphan trap); partner and Lens fixtures both can block, so no duplicate claim (D R5). Owners for `producer-consumer-bindings` and `write-lane-reachability` tests are named in fork `split`; each live scan stays until its owner shows a pre-ship catcher or records the loss (D R5). B's search covered merge-attempts only (B D12).
