# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/05s-pr-angle-checkpoint/`

## User Intent Snapshot

Requested change: Plan the ideation and operator checkpoint phase that presents the top three ChatGPT ideas based on virality potential score and waits for operator approval.

Outcome sought: The operator can approve a subject, request a different/non-crowded angle, or ask for more ideas before research begins.

Why this matters now: In the live run, the operator chose option C but had to add a manual constraint: use a different, non-crowded angle.

Constraints and exclusions: Do not move on without operator approval. Do not let ChatGPT start final drafting from the ideation response. Do not require every idea to be an index.

Decision trigger: The plan is ready when implementation can create the angle-options and selected-angle artifacts and enforce the checkpoint.

## Scope

- Define how the upstream `04s` submission is segmented so the first consumed ChatGPT response is a scored ideation shortlist, not a finished campaign.
- Wait for response completion with read-only polling, without pressing the ChatGPT stop control.
- Extract the top three ideas, scores, rationale, source/data requirements, and crowding risks into `angle-options.md`.
- Present the top three to the operator through the framework post-phase checkpoint.
- Support operator choices: approve, approve-with-constraint, or ask for more ideas.
- Write `selected-angle.md` only after a clean approval, as the controlling input to research.

## Non-Goals

- Do not perform full research in this phase.
- Do not calculate final findings.
- Do not produce press release or article copy.
- Do not recompute the virality score locally; consume the master prompt's Phase 7 weighted score.
- Do not invent a bespoke approval file, flag, or completion daemon parallel to existing framework primitives.

## Deliverables

- `angle-options.md`
- `selected-angle.md`
- Operator approval record (logged through the framework checkpoint gate to `/.spec/orchestrator/checkpoints.md`).
- A handoff requirement back to `04s-pr-prompt-intake` for the ideation-stop overlay.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md` (the continuous 24-phase master prompt)
- `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/04s-pr-prompt-intake/planning/plan.md` (the upstream submission/overlay decision)
- Browser run notes from the Good Gene workflow summarized in the parent seed.
- `.claude/docs/browser-packs.md`
- `.claude/docs/framework-overview.md`
- `.claude/browser-core/SKILL.md`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md`

## Findings

- The first checkpoint is editorial, not technical: the operator must decide whether the story angle is worth pursuing. The virality score is useful, but the operator also cares about crowding and freshness, and a high-virality idea that needs unavailable data should not automatically win.
- The master prompt is a single continuous instrument ("Run the research, data collection, calculation, validation and drafting in one continuous workflow") and `04s` submits its body unchanged. Taken literally, the "first ChatGPT response" is a *finished campaign* (Phases 16/17/24), not an ideation shortlist. This leaf therefore cannot simply consume the first response; it must define how the run is segmented so the first consumed response halts after the scored shortlist. That segmentation is a cross-leaf handoff requirement on `04s`, not a local one — it is the highest-leverage thing this phase specifies.
- Operator approval is already a hook-enforced primitive. The blueprint maps `05s` to `pr-angle-review`, which is `skill: manual, checkpoint: true, actor: user`; a `checkpoint: true` phase sets a `checkpoint_gate` that the PreTool hook enforces against any later-phase skill until the operator types "A"/"Approve", and resume instructions cannot override it. That gate *is* the "research cannot begin until `selected-angle.md` exists" acceptance criterion, enforced structurally. The leaf maps onto it rather than inventing an approval mechanism.
- The angle-review → research-build boundary additionally carries a blocking handoff-schema hook contract (`data-led-pr-campaign-angle-review-research-build-handoff`, failure code `PCC-DLPR-003`). Research-build is therefore gated by two complementary layers: the operator checkpoint gate and the handoff-schema contract.
- Browser completion-safety is read-only polling. browser-core exposes `snapshot`/`eval`/`html` reads and has no wait-for-completion primitive; its `stop` op stops a per-tab daemon and is unrelated to the ChatGPT UI button. The no-stop invariant means "never `click` the ChatGPT stop control during generation"; on a stall, `type` a resume nudge.
- The artifact shapes are not blank. The live data-led PR campaign runtime pack already ships schema-versioned templates for `angle-options.md` and `selected-angle.md` plus a worked example. The synthesis baseline is those live templates — but they are skeletal (a single `<FILL>` per option; no home for virality score, crowding note, angle-type, difficulty, journalist category, the operator's exact anti-crowding wording, or a checkpoint pointer). The richer field set this phase needs is a net-new addition layered on the skeleton, and those additions are owned by `02p-pr-artifact-contracts` (confirmed by the example's `produced_by_phase` frontmatter and the blueprint Gap Analysis/Constraint 2).
- The selected angle becomes a controlling input to research; downstream phases should not reopen the subject unless research QA blocks it.

## Judge Synthesis

Both consultants converged. After the operator-invoked rebuttal-of-rebuttal round, every fork is closed and no disagreement remains to adjudicate; the synthesis records a merged decision, not a contested one.

- Claude's position is the spine because it names the three things Codex's plan assumed without saying: the continuous-run segmentation (an ideation-stop overlay carried by `04s`), the existing hook-enforced checkpoint gate as the blocking primitive, and the annotation-vs-re-angle branch that the live-run failure requires. Codex's rebuttal conceded all three plus the stop-button precision.
- Codex's contribution folds in: a richer `angle-options.md` field set (notably *estimated difficulty* and *likely journalist category*, both mapping to the master prompt's Phase 6 per-idea output), "more ideas" provenance (record *why* the operator asked when given), and the editorial point that a high-virality idea needing unavailable data should not auto-win — kept as an operator-facing annotation, never a code-side re-score.
- The single point that survived debate was artifact provisionality, and the deeper round resolved it against the live surfaces: the baseline is the existing runtime-pack templates and worked example (not invented-from-scratch shapes), with the richer field set and an artifact-placement choice carried as additions to reconcile against `02p-pr-artifact-contracts`. The contract owner is confirmed as `02p`; only the baseline framing was corrected.
- The simpler path (no completion state machine, no modeled re-ideation loop; submit-with-overlay, poll read-only for settle, extract top three, gate, write on approval) is the default, with the annotation-vs-re-angle split added as a cheap checklist branch because that specific split is the documented live-run failure.

## Decision

Plan accepted; planning is synthesis-complete and awaits operator approval to advance to implementation planning. No user choice is outstanding.

1. **Segment the run with a non-mutating ideation-stop instruction carried by the `04s` overlay.** Define the handoff requirement back to `04s`: the submitted prompt carries an appended, clearly delimited instruction (the overlay channel `04s` already owns — never a master-prompt-body edit) telling ChatGPT to run through Phase 7 (authority map → timely hooks → originality check → concept generation → scored ranking), present the scored shortlist, and HALT before Phase 8 "Choose one winning campaign" and any drafting. Verify the instruction is present in the submitted prompt before the run; treat its absence as a blocking precondition. This keeps the master prompt verbatim while making the first response a shortlist instead of a finished campaign.

2. **Poll for completion with read-only ops; never click the ChatGPT stop control.** Use a read-only `eval`/`snapshot` poll loop that detects generation-complete by DOM state (streaming/"stop generating" control absent, send control restored). Never `click` the ChatGPT stop control during active generation; document that browser-core's `stop` op (per-tab daemon stop) is a different surface. On a stall, `type` a resume nudge and resubmit; do not stop. Record the conversation URL (`eval` of `location.href`) and final response state as browser-run evidence for leaf `11p-pr-browser-core-recording`. Keep the recipe at dry-run stage; defer pack promotion to leaves 11/12.

3. **Extract the shortlist into `angle-options.md` — consume the Phase 7 score, do not recompute it.** `angle-options.md` is a filtered extraction of the top three by the prompt's Phase 7 weighted virality score. Carry per-option: working headline / one-sentence concept, virality potential score, crowding-risk / "why this is not generic" note, expected data sources + calculation/proxy needs, client-fit + media-hook rationale, angle-type label (ranking, contrast, risk, trend, forecast, access gap, seasonal), estimated difficulty, and likely journalist category. Record rejected directions. Require at least three options and support non-index, data-led angles. Never recompute the score locally — that would fork from the immutable Phase 7 weights `04s` protected.

4. **Gate on the framework post-phase checkpoint with three operator paths.** Drive approval through the `checkpoint: true` post-phase gate (and respect the parallel `PCC-DLPR-003` handoff-schema contract), not a custom artifact. Map the operator intents onto the gate's A/B/C/D semantics:
   - *Approve* (A) clears the gate and writes `selected-angle.md`.
   - *Approve with constraint* splits into two sub-cases: an **annotation** constraint (a downstream-research note that does not change the subject) is written through into `selected-angle.md` on approval (A); a **re-angle** constraint (the operator rejects the framing and wants a fresher one) is a Request-changes (C) loop that re-prompts for a revised angle before any approval is recorded.
   - *More ideas* (C, request-changes) re-prompts for additional concepts in the same conversation, appending to — never discarding — the existing browser evidence and `angle-options.md`, and records *why* the operator asked when a reason is given.

5. **Write `selected-angle.md` only after a clean approval, as the blocking controlling input.** On approval, write the approved subject/headline, angle type, the operator's exact anti-crowding constraints, the controlling research inputs `06s-pr-research-build` needs, and a pointer to the approval record in `/.spec/orchestrator/checkpoints.md`. The artifact records the decision; the checkpoint gate (and the handoff-schema contract) enforce that no research phase runs before it exists. Do not duplicate the approval into a second bespoke record.

6. **Base the artifact shapes on the live runtime-pack templates; flag additions for `02p`.** Use `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md` and `.../selected-angle.md` (and the worked example) as the synthesis baseline, not invented shapes. The richer per-option field set (Decision 3) and the `selected-angle.md` additions (operator constraint wording, checkpoint pointer) are net-new against the skeletal templates and must reconcile with `02p-pr-artifact-contracts` once that leaf is materialized. Resolve the placement tension at the same time: raw ChatGPT output lands in the browser-run folder (`.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, consistent with `04s`), but the durable `angle-options.md`/`selected-angle.md` artifacts likely belong in the campaign-run pack (`.spec/workspaces/seo/data-led-pr-campaign/<client>/<run>/`) implied by the template frontmatter and the worked example — confirm against `02p`.

## Dependencies

- **`04s-pr-prompt-intake` (blocking handoff):** must carry the ideation-stop overlay in the submitted prompt. Without it, the no-premature-draft constraint is unenforceable.
- **`02p-pr-artifact-contracts` (reconciliation, currently unmaterialized):** owns the canonical shape of `angle-options.md`/`selected-angle.md`. This leaf's richer field set and durable-artifact placement are provisional additions pending that owner. The 02-phase dependency barrier requires the contract accepted upstream first.
- **`06s-pr-research-build` (downstream consumer):** reads `selected-angle.md` as its controlling input; gated by the checkpoint gate and `PCC-DLPR-003`.
- **`11p-pr-browser-core-recording` (downstream consumer):** receives the conversation URL and response-state browser evidence.

## Detailed Checklist

### Ideation segmentation and submission handoff
- [ ] Define the handoff requirement back to `04s`: the submitted prompt carries an appended, non-mutating ideation-stop instruction (run through Phase 7 scored shortlist, HALT before Phase 8 and all drafting) via the existing `04s` overlay channel, never a master-prompt-body edit.
- [ ] Verify the stop instruction is present in the submitted prompt before the run; treat its absence as a blocking precondition.
- [ ] Confirm the first consumed response is a scored shortlist, not a Phase 16/17/24 draft.

### Completion polling and browser safety
- [ ] Specify a read-only `eval`/`snapshot` poll loop that detects generation-complete by DOM state (streaming/"stop generating" control absent, send control restored).
- [ ] Forbid `click` on the ChatGPT stop control during active generation; document that browser-core's `stop` op (daemon stop) is a different thing.
- [ ] On a stall, `type` a resume nudge and resubmit; never stop.
- [ ] Record the conversation URL (`eval` of `location.href`) and final response state as browser-run evidence for leaf `11p-pr-browser-core-recording`.
- [ ] Keep the recipe at dry-run stage; defer pack promotion to leaves 11/12.

### angle-options.md extraction
- [ ] Extract the top three ideas by the prompt's Phase 7 weighted virality score; do not recompute the score locally.
- [ ] Carry per-option fields: working headline / one-sentence concept, virality score, crowding-risk / "why not generic" note, expected data sources + calculation/proxy needs, client-fit + media-hook rationale, angle-type label, estimated difficulty, likely journalist category.
- [ ] Record rejected directions alongside the shortlist.
- [ ] Require at least three options; support non-index, data-led angles (do not require every option to be an index).
- [ ] Base the file on the live runtime-pack `angle-options.md` template; record the added fields as net-new against the skeleton for `02p` reconciliation.

### Operator checkpoint
- [ ] Drive approval through the framework `checkpoint: true` post-phase gate, not a bespoke approval artifact; respect the parallel `PCC-DLPR-003` handoff-schema contract.
- [ ] Define the three operator paths: approve, approve-with-constraint, more-ideas.
- [ ] Split approve-with-constraint into annotation (write-through on A) vs re-angle (re-prompt loop through C).
- [ ] Handle more-ideas by appending concepts to existing browser evidence and `angle-options.md`, never restarting the run; record the operator's stated reason when given.

### selected-angle.md and enforcement
- [ ] Write `selected-angle.md` only after a clean approval.
- [ ] Include approved subject/headline, angle type, exact anti-crowding constraints, controlling research inputs for `06s`, and a pointer to the approval record in `/.spec/orchestrator/checkpoints.md`.
- [ ] Base the file on the live runtime-pack `selected-angle.md` template; flag the constraint-wording and checkpoint-pointer as additions for `02p`.
- [ ] Rely on the checkpoint gate plus `PCC-DLPR-003` to enforce "no research phase before `selected-angle.md` exists"; do not duplicate the approval record.

### Placement and artifact-contract reconciliation
- [ ] Home raw ChatGPT output in `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, consistent with `04s`.
- [ ] Treat the durable `angle-options.md`/`selected-angle.md` as campaign-run-pack artifacts per the template frontmatter; reconcile the two placement homes against `02p`.
- [ ] Mark the richer field set and the durable-artifact placement provisional and record reconciliation against `01-blueprint-contract/02p-pr-artifact-contracts` once materialized.

## Acceptance Criteria

- Research cannot begin until `selected-angle.md` exists, enforced by the checkpoint gate and the `PCC-DLPR-003` handoff-schema contract, not by prose.
- The first consumed ChatGPT response is a scored ideation shortlist, not a draft, because `04s` carries the ideation-stop overlay.
- `angle-options.md` records the top three by the Phase 7 score with the merged per-option field set, derived (not recomputed) from the prompt output, and the file is based on the live runtime-pack template.
- The selected-angle artifact includes operator approval and any constraints, distinguishing annotation (write-through) from re-angle (re-prompt loop).
- The phase supports non-index data-led ideas.
- The phase preserves the no-stop invariant during ChatGPT generation (never click the ChatGPT stop control; browser-core's daemon `stop` op is unaffected).
- Artifact additions and durable-artifact placement are flagged provisional for `02p-pr-artifact-contracts` reconciliation.

## Done Means

- Planning defines run segmentation, completion polling, angle-option fields, checkpoint behavior, the two artifacts, and artifact-contract reconciliation, grounded in the live framework surfaces.
- Both consultants have written independent positions and rebuttal addendums; the operator-invoked deeper round closed every fork.
- `plan.md` is synthesized into one coherent decision brief and awaits operator approval to advance to implementation planning.

## Framework Anchors

### Skills

- `.claude/browser-core/SKILL.md` — canonical browser op surface; read-only `snapshot`/`eval`/`html`; `stop` op stops a per-tab daemon (not the ChatGPT button).

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index.
- `.claude/docs/framework-overview.md`
- `.claude/docs/browser-packs.md` — dry-run vs promoted pack stages.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — live blueprint; `pr-angle-review` maps `05s`; `checkpoint: true`; artifact contracts owned by `02p`; angle-review→research-build handoff `PCC-DLPR-003`.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md` — runtime-pack template (skeletal baseline).
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md` — runtime-pack template (skeletal baseline).
- `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md` — worked example; `produced_by_phase: 02p-pr-artifact-contracts`.

### Workflow

- `.claude/workflow/orchestrator/interaction-checkpoints.md` — post-phase `checkpoint_gate` (hook-enforced; A/B/C/D; logged to `/.spec/orchestrator/checkpoints.md`).
- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md` — the continuous 24-phase master prompt (issue work product; referenced as the controlling input).

## Doc/Code Tensions

- Virality score vs checkpoint: the prompt can score virality, but operator approval is the actual framework checkpoint. Resolved: virality score is advisory evidence; `selected-angle.md` is the blocking artifact and the `checkpoint_gate` is the enforcement.
- browser-core path: both consultant files cited installed global copies (`~/.claude/skills/browser-core/SKILL.md`, `~/.codex/skills/browser-core/SKILL.md`); the in-repo authored surface is `.claude/browser-core/SKILL.md`. All three ship the same `SKILL.md`. Confirmed at the live surface: read-only op set and the daemon-scope `stop` op. Resolved: cite `.claude/browser-core/SKILL.md` as the canonical grounding path.
- Artifact baseline: the live runtime-pack templates and worked example exist and are schema-versioned, but skeletal (single `<FILL>` per option; no home for virality score, crowding note, angle-type, difficulty, journalist category, operator constraint wording, or checkpoint pointer). Resolved: baseline = live templates; the richer field set is a net-new addition to reconcile against `02p-pr-artifact-contracts`, the confirmed owner (example `produced_by_phase` frontmatter + blueprint Gap Analysis/Constraint 2).
- Artifact placement: template frontmatter (`client_slug`, `run_id`, `source_inputs`) and the worked example resolve under a campaign-run home (`.spec/workspaces/seo/data-led-pr-campaign/<client>/<run>/`), differing from the `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` browser-run home `04s` uses. Resolved: raw output lands in the browser-run folder; durable artifacts likely belong in the campaign-run pack — reconcile against `02p`.
- Enforcement layering: the `pr-angle-review` → `pr-research-build` boundary carries both the post-phase `checkpoint_gate` (operator approval) and a blocking handoff-schema hook contract (`PCC-DLPR-003`). No conflict — two complementary layers; recorded so implementation honors both.

## Addendum Log

- 2026-05-27: Materialized angle-checkpoint leaf.
- 2026-06-04: Synthesized planning `plan.md` from both consultant positions plus both rebuttal addendums and the operator-invoked rebuttal-of-rebuttal round. Adopted Claude's spine (continuous-run segmentation via the `04s` ideation-stop overlay, the hook-enforced `checkpoint: true` gate, the annotation-vs-re-angle branch, read-only completion polling, consume-don't-recompute the Phase 7 score) and folded in Codex's richer field set (estimated difficulty, journalist category) and "more ideas" provenance. Corrected the artifact baseline to the live runtime-pack templates and worked example, with the richer field set and a newly surfaced artifact-placement tension carried as additions to reconcile against `02p-pr-artifact-contracts`. Confirmed the checkpoint-gate and browser-core contracts and the `PCC-DLPR-003` handoff against live surfaces. No decision fork remains; phase awaits operator approval to advance to implementation planning. State stays `P-synth` pending that approval.
