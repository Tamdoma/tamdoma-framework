# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the ideation and operator angle checkpoint for `pr-angle-review` (`05s`).

Execution outcome sought: ChatGPT returns a scored ideation shortlist, the operator approves a subject through the existing checkpoint gate, and the selected angle is recorded before research starts.

Why this implementation matters now: Without this gate, final research can chase a generic or crowded angle — the documented Good Gene live-run failure (operator chose an option but had to add a "use a different, non-crowded angle" constraint by hand).

Constraints and exclusions: Do not advance without operator approval. Do not click the ChatGPT stop control during generation. Do not recompute the Phase 7 virality score locally. Do not author a new skill, hook, approval mechanism, or browser pack. Do not edit the master-prompt body.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. This phase is `skill: manual` with blueprint Gap Type **None** — the execution posture is reuse-and-content (runbook + stage-1 dry run + provisional working-copies + registered handoff requirements), not new executable surfaces. The only genuinely new artifact is a stage-1 browser dry-run recipe and one regression fixture.

Execution trigger: Start after planning synthesis is approved (it is) and after the `04s` ideation-stop precondition is verified.

## Implementation Scope

`05s` binds the approved planning decision to live framework primitives. It produces, in dependency order:

1. A verified `04s → 05s` ideation-stop precondition (verify, do not author).
2. A stage-1 exploratory browser completion-poll recipe (read-only).
3. Provisional `angle-options.md` / `selected-angle.md` working-copies layered on the live runtime-pack templates, plus a captured enriched-field diff proposed for `02p`.
4. An operator-checkpoint runbook mapping the three operator paths onto the existing `checkpoint_gate`.
5. A `pr-angle-review → pr-research-build` handoff regression fixture in `.claude/hooks/tests/test-workspace-state-scoping.ts`.

No new skill, hook, approval daemon, completion daemon, or browser pack is created.

## Non-Goals

- No full research, calculation, validation, or drafting in this phase.
- No press release or article copy.
- No local re-scoring of virality (consume the master prompt's Phase 7 weighted score).
- No bespoke approval file, flag, or completion daemon parallel to existing primitives.
- No unilateral edit of the master-prompt body or `04s`-owned submission channel.
- No browser-pack promotion (deferred to `11p`/`12s`).
- No unilateral commit into the `02p`-owned runtime-pack umbrella (see Decision 6).

## Decision

The merged execution path is **reuse-and-content under the existing manual checkpoint, made checkable by one regression fixture**. Both consultants converged on this; the single residual fork (who commits the enriched-artifact umbrella write) is resolved below as Merged on evidence.

**1. Verify the `04s` ideation-stop precondition first (blocking; verify, do not author).**
`04s-pr-prompt-intake` is at `D-merge`, yet this phase's premise depends on `04s` carrying a non-mutating ideation-stop overlay so the first consumed ChatGPT response is a Phase 7 scored shortlist, not a finished campaign. The first execution action reads the merged `04s` implementation and confirms its overlay channel can carry an appended, clearly delimited instruction telling ChatGPT to run through master-prompt Phase 7 (authority map → timely hooks → originality check → concept generation → scored ranking) and HALT before Phase 8 "Choose one winning campaign" and all drafting. If the overlay cannot carry it, raise a cross-leaf gap to reopen `04s`; never mutate the master-prompt body or invent a local overlay channel here.

**2. Build completion polling as a stage-1 exploratory dry run, never a pack.**
A poll-until-settled loop is inherently looping-and-conditional, and browser packs forbid `loop:`/`wait:`/`retry:`/`if:`/`assert:` keys ("if a recipe needs branching, it stays as skill-local logic" — `.claude/docs/browser-packs.md`). The recipe is homed at confidence-ladder stage 1 under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`. Completion is detected by read-only `eval`/`snapshot` of DOM state (streaming/"stop generating" control absent, send control restored) — `eval`/`snapshot` only; do not depend on `screenshot` (`.claude/browser-core/SKILL.md`). On a stall, `type` a resume nudge and resubmit; never `click` the ChatGPT stop control, and note browser-core's `stop` op stops a per-tab daemon (a different surface). Capture the conversation URL (`eval` of `location.href`) and final response state as evidence for `11p-pr-browser-core-recording`. Pack promotion is `12s`'s job.

**3. Extract `angle-options.md` as a filtered view of the Phase 7 score; never recompute.**
Take the top three by the master prompt's Phase 7 weighted virality score and carry the merged per-option fields: working headline / one-sentence concept, virality score, crowding-risk / "why not generic" note, expected data sources + calculation/proxy needs, client-fit + media-hook rationale, angle-type label (ranking, contrast, risk, trend, forecast, access gap, seasonal), estimated difficulty, likely journalist category — plus rejected directions. Require at least three options; allow non-index, data-led angles. Base the working-copy on the live runtime-pack template `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`. Recomputing the score locally would fork from the immutable Phase 7 weights `04s` protects.

**4. Drive approval through the existing `checkpoint_gate`, not a custom artifact.**
`pr-angle-review` is `checkpoint: true`; the PreTool hook blocks any later-phase skill until the operator approves, and resume instructions cannot override it (`.claude/workflow/orchestrator/interaction-checkpoints.md`). The runbook (not code — there is no skill here) encodes the three operator paths:
- *Approve* (A) → write `selected-angle.md`.
- *Approve-with-constraint* splits into **annotation** (a downstream-research note that does not change the subject — written verbatim into `selected-angle.md` on A) vs **re-angle** (operator rejects the framing — a request-changes (C) loop that re-prompts before any approval is recorded). This split is the documented Good Gene failure and stays an explicit runbook branch.
- *More-ideas* (C) appends concepts to the existing browser evidence and `angle-options.md` (never restart the run) and records the operator's stated reason when given.

**5. Write `selected-angle.md` only on clean approval; let existing layers enforce the gate.**
Record approved subject/headline, angle type, the operator's exact anti-crowding constraints, the controlling research inputs `06s-pr-research-build` needs, and a pointer to the approval record in `/.spec/orchestrator/checkpoints.md`. Base it on `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`. Do not author a second bespoke approval record: "no research before `selected-angle.md` exists" is enforced jointly by the `checkpoint_gate` and the `PCC-DLPR-003` handoff-schema contract (`.claude/hooks/validation/validate-handoff-schema.ts`).

**6. Author the enriched-field diff here; gate the `02p`-owned umbrella commit (resolved fork).**
Both consultants agreed the enriched fields must be a concrete diff, not prose. They split on who commits the write into the `02p`-owned runtime-pack umbrella. Resolved Merged: **author the concrete enriched-template diff in this leaf as a provisional working-copy** (the real field additions to `angle-options.md`/`selected-angle.md`), but **do not unilaterally commit that write into the `02p`-owned umbrella files**. The umbrella commit gates on either (a) `02p-pr-artifact-contracts` materialization accepting the additions, or (b) explicit operator sanction mirroring how `04s` was authorized — and the operator-sanction path is itself conditional on first verifying the `04s` umbrella-patch precedent Codex cited. Default is gate-on-`02p`. Evidence: the blueprint assigns artifact-shape ownership to `02p`, which sits upstream in `01-blueprint-contract` behind a dependency barrier, and planning already locked "additions reconcile against `02p`"; committing the umbrella write from `05s` would create the parallel contract owner planning explicitly warned against. The regression fixture (Decision 7) does not require the umbrella to be enriched, so verification depth is preserved under the gate.

**7. Make the manual checkpoint checkable with one handoff regression fixture (merged verification contract).**
Add a `pr-angle-review → pr-research-build` fixture to `.claude/hooks/tests/test-workspace-state-scoping.ts`, as a sibling of the existing `data-led PR prompt-intake angle-review handoff validates...` test (confirmed present at that file). The fixture proves the angle-review→research-build handoff carrying `angle-options.md`, `selected-angle.md`, the checkpoint/approval reference, the operator constraints, and browser-run evidence validates through the live `validateHandoffSchema`, with campaign runtime paths checked by `validateSpecPath` (which already carries the `data-led-pr-campaign/<client>/<run>/` and `browser-automation/runs/` patterns — confirmed). This turns "the gate enforces it" from prose into a regression test and gives `PCC-DLPR-003` a concrete, hook-accepted downstream surface.

## Ordered Execution Structure

1. **Verify `04s` precondition.** Read the merged `04s-pr-prompt-intake` implementation; confirm the overlay channel can carry the non-mutating ideation-stop instruction. On failure, open a cross-leaf gap and stop — do not work around it locally.
2. **Author the stage-1 browser recipe** under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`: read-only `eval`/`snapshot` completion detection, stall → `type` resume nudge, capture conversation URL + final state. No `pack.yaml`.
3. **Author `angle-options.md` working-copy** from the live runtime-pack template; extract top three by Phase 7 score; carry the merged per-option fields + rejected directions; mark every field beyond the skeletal `<FILL>` as net-new for `02p`.
4. **Author the operator-checkpoint runbook**: the three `checkpoint_gate` paths (A / annotation-vs-re-angle / more-ideas), with verbatim anti-crowding capture on the annotation path.
5. **Author `selected-angle.md` working-copy** from the live template; include approved subject/headline, angle type, exact constraints, `06s` controlling inputs, and the `/.spec/orchestrator/checkpoints.md` pointer.
6. **Capture the enriched-field diff as provisional** (Decision 6); record the `02p` reconciliation item and the gate condition; do not commit the umbrella write.
7. **Add the `pr-angle-review → pr-research-build` regression fixture** to `test-workspace-state-scoping.ts`; assert the handoff validates and the campaign runtime paths pass `validateSpecPath`.
8. **Rewrite-free verification pass**: run the hook test suite and contracts/typecheck gates (see Verification).

## Risks

- **(High) `04s` shipped at `D-merge` without a usable ideation-stop overlay.** If the merged overlay cannot carry the stop instruction, the first consumed response is a finished campaign and the phase premise collapses. Smallest safe fix: make `04s` verification the first execution step; on failure open a cross-leaf gap to reopen `04s` rather than mutating the prompt body. Verify by reading the merged `04s` artifact and confirming the overlay is appended and non-mutating.
- **(High) Implementation drifts into building a skill/hook/approval that already exists.** The `checkpoint_gate` and `PCC-DLPR-003` are live; re-implementing them violates the Gap-Type-None finding. Smallest safe fix: keep this leaf to runbook + dry-run + provisional working-copies + one fixture; assert no new file under `.claude/skills/` or `.claude/hooks/` in Done Means. Verify by grepping that no such file lands for this leaf.
- **(Medium) Encoding the poll loop as a pack.** Packs forbid loop/branch keys; a poll-as-pack would fail the pack schema. Smallest safe fix: keep the loop at stage 1; only flat capture ops are ever pack-eligible, and that promotion is `12s`'s. Verify no `pack.yaml` is added and the recipe stays under `browser-automation/runs/`.
- **(Medium) Committing the `02p`-owned umbrella write unilaterally collides with the upstream contract owner.** Smallest safe fix: author the diff provisionally, gate the commit on `02p` or explicit operator sanction (Decision 6). Verify the proposed shape against `02p` once materialized.
- **(Low) Operator constraint wording lost to chat memory.** If approval-with-annotation is not written verbatim into `selected-angle.md`, downstream research drifts to a generic angle. Smallest safe fix: the runbook requires verbatim capture on the annotation path. Verify `selected-angle.md` contains the operator's exact wording after an annotation approval.

## Regression Checklist

- [x] No final drafting, research, or calculation happens in this phase.
- [ ] Operator constraints are preserved verbatim where useful (annotation path).
- [x] The ChatGPT stop control is never clicked during generation; browser-core's daemon `stop` op is untouched.
- [x] Browser-run evidence includes the conversation URL.
- [x] No new file under `.claude/skills/` or `.claude/hooks/` for this leaf (the regression fixture extends an existing test file; it is not a new hook).
- [x] No `pack.yaml` authored; the recipe stays under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- [x] The master-prompt body and the `04s` submission channel are unedited.
- [x] The `02p`-owned runtime-pack umbrella files are not committed-to from this leaf (enriched fields stay provisional/gated).

## Verification

- [x] `04s` overlay precondition confirmed by reading the merged `04s` implementation artifact (or a cross-leaf gap is opened).
- [x] The new `pr-angle-review → pr-research-build` fixture passes inside `.claude/hooks/tests/test-workspace-state-scoping.ts`.
- [x] Campaign runtime paths for `angle-options.md` / `selected-angle.md` (`.spec/workspaces/seo/data-led-pr-campaign/<client>/<run>/...`) pass `validateSpecPath`.
- [x] The handoff fixture passes `validateHandoffSchema` (`$schema: handoff-v1`, required outputs/inputs/`verified_inputs`/`user_confirmation`).
- [x] `bun run hooks:typecheck` is clean.
- [x] `bun run hooks:verify` (selftest including this test) passes.
- [x] `bun run contracts:verify` is clean.

## Rollout Notes

This phase remains checkpointed in every blueprint run; the operator gate is the rollout safety. The browser recipe stays at dry-run stage so DOM drift on `chatgpt.com` cannot break a promoted global pack. The enriched-field additions ship behind the `02p` gate, so a later `02p` contract cannot be silently contradicted by this leaf.

## Dependencies

- **`04s-pr-prompt-intake` (blocking precondition, at `D-merge`):** must carry the ideation-stop overlay in the submitted prompt. Verified first; failure opens a cross-leaf gap.
- **`02p-pr-artifact-contracts` (reconciliation, currently unmaterialized, upstream `01-blueprint-contract`):** owns the canonical shape of `angle-options.md`/`selected-angle.md`. This leaf's enriched fields and durable-artifact placement are provisional; the umbrella commit gates on `02p` or operator sanction.
- **`06s-pr-research-build` (downstream consumer):** reads `selected-angle.md`; gated by the `checkpoint_gate` and `PCC-DLPR-003`.
- **`11p-pr-browser-core-recording` (downstream consumer):** receives the conversation URL and response-state evidence.
- **`12s-pr-pack-promotion` (downstream):** owns any pack promotion of the completion-poll capture ops.

## Detailed Checklist

### Upstream handoff verification (do first)
- [x] Read the merged `04s-pr-prompt-intake` implementation; confirm its overlay channel can carry an appended, non-mutating ideation-stop instruction (run to Phase 7 scored shortlist, HALT before Phase 8 and all drafting).
- [ ] On failure, open a cross-leaf gap to reopen `04s`; do not mutate the master-prompt body in this leaf.
- [x] Record the verified handoff requirement so the submitted prompt is checkable before each run.

### Stage-1 browser completion poll (exploratory dry run)
- [x] Home the recipe under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`; author no `pack.yaml`.
- [x] Detect completion with read-only `eval`/`snapshot` only; do not depend on `screenshot`.
- [x] Forbid `click` on the ChatGPT stop control during generation; document that browser-core's `stop` op (daemon stop) is unrelated.
- [ ] On a stall, `type` a resume nudge and resubmit; never stop generation.
- [x] Capture conversation URL (`eval` of `location.href`) and final response state as evidence for `11p`.
- [x] Leave pack promotion to `12s`.

### angle-options.md (provisional working-copy)
- [x] Base on `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`.
- [ ] Extract top three by the Phase 7 weighted virality score; never recompute locally.
- [x] Carry the merged per-option fields (headline/concept, virality score, crowding-risk note, data sources + calc/proxy needs, client-fit + media-hook rationale, angle-type label, estimated difficulty, likely journalist category) and rejected directions.
- [x] Require at least three options; allow non-index, data-led angles.
- [x] Mark every field beyond the skeletal `<FILL>` as net-new for `02p` reconciliation.

### Operator checkpoint runbook
- [x] Document that approval is driven by the existing post-phase `checkpoint_gate` (A/B/C/D), not a custom artifact.
- [x] Encode the three paths: approve (A); approve-with-constraint split into annotation (write-through on A) vs re-angle (request-changes C loop); more-ideas (C, append-not-restart, record stated reason).
- [x] Require verbatim capture of the operator's anti-crowding wording on the annotation path.

### selected-angle.md and enforcement
- [ ] Write only after a clean approval; base on the runtime-pack `selected-angle.md` template.
- [ ] Include approved subject/headline, angle type, exact anti-crowding constraints, controlling research inputs for `06s`, and a pointer to the approval record in `/.spec/orchestrator/checkpoints.md`.
- [x] Do not duplicate the approval; rely on `checkpoint_gate` + `PCC-DLPR-003` (`.claude/hooks/validation/validate-handoff-schema.ts`).

### Provisional reconciliation against 02p
- [x] Author the concrete enriched-template diff (field additions to both artifacts) as a provisional working-copy in this leaf.
- [x] Do not commit the write into the `02p`-owned runtime-pack umbrella; gate it on `02p` materialization or explicit operator sanction.
- [x] Record the `PCC-DLPR-003` payload proposal (`source_artifact = selected-angle.md`) as an `02p` reconciliation item, not a blueprint edit here.
- [x] Flag the durable-artifact placement (browser-run home vs campaign-run pack home) as provisional pending `02p`.

### Regression and verification
- [x] Add the `pr-angle-review → pr-research-build` handoff fixture to `.claude/hooks/tests/test-workspace-state-scoping.ts`, sibling to the existing prompt-intake→angle-review test.
- [x] Assert the handoff validates through `validateHandoffSchema` and the campaign runtime paths pass `validateSpecPath`.
- [x] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run contracts:verify`.

## Framework Anchors

### Skills

- `.claude/browser-core/SKILL.md` — read-only `snapshot`/`eval`/`html`; `stop` op stops a per-tab daemon (not the ChatGPT button).

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index.
- `.claude/docs/framework-overview.md`
- `.claude/docs/browser-packs.md` — confidence ladder; packs forbid `loop:`/`wait:`/`retry:`/`if:`/`assert:`; stage-1 dry runs home under `browser-automation/runs/`.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — `pr-angle-review` maps `05s`; `skill: manual`, `checkpoint: true`, Gap Type None; artifact contracts owned by `02p`; `PCC-DLPR-003` angle-review→research-build handoff.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md` — skeletal baseline template.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md` — skeletal baseline template.

### Workflow

- `.claude/workflow/orchestrator/interaction-checkpoints.md` — post-phase `checkpoint_gate` (hook-enforced; A/B/C/D; logged to `/.spec/orchestrator/checkpoints.md`).
- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — lifecycle transition surface for this series leaf.

## Doc/Code Tensions

- **Verification harness (confirmed this synthesis pass).** Codex's proposed `pr-angle-review → pr-research-build` regression fixture is a true sibling of the existing `data-led PR prompt-intake angle-review handoff validates with filled prompt and evidence references` test in `.claude/hooks/tests/test-workspace-state-scoping.ts` (and the adjacent prompt-intake runtime-pack spec-path test). `validateSpecPath` (`.claude/hooks/validation/validate-spec-path.ts`) already carries the `data-led-pr-campaign/<client>/<run>/` runtime-pack pattern and the `browser-automation/runs/` pattern; `validateHandoffSchema` (`.claude/hooks/validation/validate-handoff-schema.ts`) is the live `handoff-v1` validator. Confirmed — no divergence; adopted as the merged verification contract.
- **Artifact baseline vs owner.** The runtime-pack templates exist and are schema-versioned but skeletal (single `<FILL>` per option; no home for virality score, crowding note, angle-type, difficulty, journalist category, operator constraint wording, or checkpoint pointer). Resolved: baseline = live templates; the enriched field set is net-new and owned by `02p-pr-artifact-contracts`. The enriched diff is authored here as provisional; the umbrella commit gates on `02p` or operator sanction (Decision 6).
- **Artifact placement.** Template frontmatter implies a campaign-run home (`.spec/workspaces/seo/data-led-pr-campaign/<client>/<run>/`); raw ChatGPT output lands in the browser-run home (`.spec/workspaces/seo/browser-automation/runs/<run-id>/`). Both validate under `validateSpecPath`. Resolved provisionally; reconcile durable placement against `02p`.
- **Stop-control distinction.** browser-core's `stop` op stops a per-tab daemon; the no-stop invariant means "never `click` the ChatGPT stop control during generation." Recorded so the runbook and recipe do not conflate them.
- **Enforcement layering.** The `pr-angle-review → pr-research-build` boundary carries both the post-phase `checkpoint_gate` and the blocking `PCC-DLPR-003` handoff-schema contract — two complementary layers, no conflict.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-04
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of the C-fix repair pass — all three of my prior findings verified resolved. The five `02p` umbrella files and `blueprints/data-led-pr-campaign.md` are restored to baseline (absent from the diff vs `main`); the enriched field set is now an issue-owned provisional set under `implementation/artifacts/` (04s precondition record, operator runbook, provisional `angle-options.md`/`selected-angle.md`, and a gated `enriched-field-diff.md`), not an in-place umbrella edit; the stage-1 recipe polls read-only and submits the resume nudge with canonical `press_key` Enter; the `PCC-DLPR-003` fixture validates the documented `/.spec/orchestrator/checkpoints.md` approval record; the worktree merge-carrier snapshot is reconciled to this addendum. Verification green: targeted suite 15/15, `hooks:typecheck` clean, `contracts:verify` ok (pre-existing backlink warnings only). Merge-ready, awaiting operator approval; holding at C-ready (no transition — a normal review never advances to D-merge).

#### Fix Checklist
- [x] Extend Codex fix 1 to the blueprint: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` was also edited (Angle-Review -> Research-Build phase-contract prose, new constraint 7, and a User Checkpoints line). Codex's restore list named the README/example/two templates but not the blueprint; it is upstream campaign-manifest surface and is not a deliverable in the synthesized Ordered Execution Structure.
  - [x] Revert or gate the blueprint hunks on the same operator-sanction/`02p` condition as the umbrella files.
- [x] Sharpen Codex fix 1: "uncommitted" does not make the umbrella edits compliant. Plan steps 3/6 require a provisional issue-owned working-copy; these are in-place edits to the live `02p` files, so merging this worktree would commit the gated write. The structure is wrong independent of commit state.
- [x] Widen Codex fix 3: the worktree drift is broader than a stale `plan.md` edit. The worktree's `implementation/plan.md` is the pre-synthesis thin brief and its `implementation/CLAUDE.md` is still a "Pending independent Claude implementation position" placeholder, so the worktree issue-folder snapshot never synced the control-root synthesis. Reconcile the whole snapshot, or keep control-root as the issue-artifact authority and merge only `.claude/**`.

### Review - Codex

- Last review date: 2026-06-04
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no remaining contract findings. The implementation stays scoped to the existing checkpoint, stage-1 browser-run evidence, issue-owned provisional artifacts, and the `PCC-DLPR-003` handoff regression.

#### Fix Checklist
- [x] Remove committed `02p`-owned runtime-pack umbrella edits from this leaf or move them to a provisional issue-owned artifact.
  - [x] Restore `.claude/workspaces/seo/data-led-pr-campaign/README.md`, `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md`, `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`, and `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md` to the live `02p` baseline unless explicit operator sanction or `02p` acceptance is recorded.
  - [x] Preserve the enriched field proposal as a provisional diff/runbook artifact tied to this issue, with the `02p` gate condition recorded.
- [x] Add the missing execution artifacts required by the synthesized plan.
  - [x] Verify and record the merged `04s-pr-prompt-intake` ideation-stop precondition.
  - [x] Author the stage-1 browser completion-poll recipe under `.spec/workspaces/seo/browser-automation/runs/<run-id>/` with read-only `eval`/`snapshot`, resume-on-stall behavior, conversation URL capture, and no `pack.yaml`.
  - [x] Author the operator-checkpoint runbook for approve, approve-with-constraint annotation vs re-angle, and more-ideas paths through the existing `checkpoint_gate`.
  - [x] Author provisional `angle-options.md` and `selected-angle.md` working-copies without committing the `02p` umbrella files.
- [x] Reconcile the implementation worktree issue-plan snapshot before merge.
  - [x] Remove the stale working-tree edit to `issues/open/pr-blueprint-phasing/02-chatgpt-prompt-flow/05s-pr-angle-checkpoint/implementation/plan.md`, or replace it with the control-root synthesized plan plus this review addendum so a future merge cannot carry the brief-only snapshot forward.
- [x] Re-run verification after repairs.
  - [x] `bun .claude/hooks/tests/test-workspace-state-scoping.ts`
  - [x] `bun run hooks:typecheck`
  - [x] `bun run contracts:verify`
- [x] Complete the stage-1 stall branch so the recipe can actually resume ChatGPT after typing the nudge.
  - [x] Add the canonical submit action after the resume nudge in `.spec/workspaces/seo/browser-automation/runs/pr-angle-checkpoint-stage1/manifest.json`, or document the exact browser-core operation used to submit it.
- [x] Align the checkpoint approval reference used by PCC-DLPR-003 with the runbook and provisional artifacts.
  - [x] Update `.claude/hooks/tests/test-workspace-state-scoping.ts` to validate the documented `/.spec/orchestrator/checkpoints.md` approval record, or update the runbook/provisional artifacts if a different live checkpoint record is confirmed as canonical.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-04: Synthesized `implementation/plan.md` from both implementation consultant independent positions plus both rebuttal addendums. Both converged on reuse-and-content (no new skill/hook/approval/pack): verify the `04s` ideation-stop precondition first; stage-1 browser dry-run for completion polling (read-only `eval`/`snapshot`, never click the ChatGPT stop control); consume-don't-recompute the Phase 7 score; drive approval through the existing `checkpoint_gate` with the annotation-vs-re-angle split; write `selected-angle.md` only on clean approval; base artifacts on the live runtime-pack templates. Adopted Codex's verification surface — a `pr-angle-review → pr-research-build` regression fixture in `test-workspace-state-scoping.ts` validated through `validateHandoffSchema`/`validateSpecPath`, plus `hooks:typecheck`/`hooks:verify`/`contracts:verify` — as the merged verification contract; confirmed all three surfaces live this pass (the test file already carries the sibling prompt-intake→angle-review fixtures; the validators already carry the campaign runtime-pack and browser-run path patterns). Resolved the one residual fork Merged: author the enriched-template diff here as provisional, but gate the `02p`-owned umbrella commit on `02p` materialization or explicit operator sanction (default gate-on-`02p`), because committing it from `05s` would invert the dependency order and create the parallel contract owner planning warned against. No decision fork remains for the operator to adjudicate. State advances `I-draft → I-synth`; awaits operator approval to advance to `I-ready` (execution).
- 2026-06-04: Review - Codex (GPT-5 Codex): found the implementation not merge-ready. Required fixes are captured under `### Review - Codex`; state routes to `C-fix`.
- 2026-06-04: Review - Claude (Claude Opus 4.8): independent re-review confirms the not-merge-ready verdict; code is green (15/15 targeted suite, `hooks:typecheck` clean, `contracts:verify` ok) so the gap is contract/scope, not correctness. Added findings under `### Review - Claude`: the blueprint edit was missing from Codex's restore list; uncommitted umbrella edits still fail the provisional-working-copy requirement; the worktree snapshot never synced the synthesis (thin brief + placeholder `CLAUDE.md`). State holds at `C-fix` (no transition; `C-fix -> C-fix` is a self-loop no-write hold).
- 2026-06-04: C-fix repair pass: restored the blueprint/runtime-pack umbrella edits to baseline, moved the enriched angle artifact shape into issue-owned provisional artifacts, added the stage-1 browser dry-run evidence under `.spec/workspaces/seo/browser-automation/runs/pr-angle-checkpoint-stage1/`, recorded the `04s` ideation-stop precondition and operator checkpoint runbook, synced the worktree issue snapshot to the synthesized plan/consultant positions, and reran focused hooks, hook typecheck, full hooks verify, run-manifest validation, and contracts verification. Client-run-only extraction/approval steps remain encoded as runbook/template requirements, not exercised against a live client run.
- 2026-06-04: Review - Codex (GPT-5 Codex): QA repair pass verified the prior `02p` umbrella/blueprint overreach is gone, issue-owned provisional artifacts now exist, the worktree issue snapshot is reconciled, and verification passes (`test-workspace-state-scoping.ts` 15/15, `hooks:typecheck`, `contracts:verify` with pre-existing backlink warnings, and `hooks:verify`). State remains `C-fix` because two required fixes remain under `### Review - Codex`: the stage-1 recipe types the stall-resume nudge without a submit operation, and PCC-DLPR-003's regression fixture validates a workspace manual log path while the runbook/provisional artifacts name `/.spec/orchestrator/checkpoints.md` as the approval record.
- 2026-06-04: C-fix QA follow-up: resolved both QA findings by adding canonical `press_key` Enter after the stall-resume nudge in the stage-1 run manifest and aligning the PCC-DLPR-003 regression fixture to the documented `/.spec/orchestrator/checkpoints.md` approval record. Re-verified run-manifest validation, `test-workspace-state-scoping.ts` 15/15, `hooks:typecheck`, `contracts:verify` (same pre-existing backlink warnings), and full `hooks:verify`.
- 2026-06-04: Review - Codex (GPT-5 Codex): clean contract re-check. Confirmed no live `02p` umbrella or blueprint edits remain, issue-owned provisional artifacts and stage-1 browser evidence are present, all required reviewer fix items are checked, authoritative state is already `C-ready`, and verification passes (`test-workspace-state-scoping.ts` 15/15, run-manifest validation, `hooks:typecheck`, `contracts:verify` with pre-existing backlink warnings, `hooks:verify`, and diff checks). State holds at `C-ready`; merge-ready, awaiting operator approval.
- 2026-06-04: Review - Claude (Claude Opus 4.8): re-check of the C-fix repair pass. Independently verified every fix on disk — the five `02p` umbrella files and `blueprints/data-led-pr-campaign.md` restored to baseline (absent from the diff vs `main`); the enriched fields re-homed as issue-owned provisional artifacts under `implementation/artifacts/` (04s precondition record, operator runbook, provisional `angle-options.md`/`selected-angle.md`, gated `enriched-field-diff.md`); the stage-1 recipe submits the resume nudge via canonical `press_key` Enter; the PCC-DLPR-003 fixture aligned to `/.spec/orchestrator/checkpoints.md`; the worktree merge-carrier snapshot reconciled to the control-root addendum. Verification green (suite 15/15, `hooks:typecheck` clean, `contracts:verify` ok with pre-existing backlink warnings). All three of my prior findings resolved; `### Review - Claude` flipped to merge-ready, awaiting operator approval. State holds at C-ready (no transition; a normal review never advances to D-merge).
