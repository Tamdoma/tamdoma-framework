# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved browser-run recording contract for the SEO data-led PR ChatGPT workflow.

Execution outcome sought: A PR browser run records schema-valid evidence under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`, ties the recorded outputs to durable `seo/deliverables/pr/` files, and preserves the no-stop safety rule while ChatGPT is generating.

Why this implementation matters now: The planning synthesis approved a thin bind-and-specialize contract. Implementation should update the existing blueprint and evidence obligations, not create a second browser runtime or a manifest writer.

Constraints and exclusions: Drive browser work through `connectors/browser-automation` to the `browser-core` engine. Do not automate ChatGPT login. Do not interrupt active ChatGPT generation. Do not store credentials, secrets, full private transcripts, or embedded prompt text. Do not create a global browser pack, project recipe, run-manifest writer, or mandatory `INV-N.md` invariant in this leaf.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation synthesis is complete and both consultant rebuttals are in. Execute repository changes only after the operator approves execution and the leaf transitions `I-synth -> I-ready`.

## Implementation Scope

- Refresh the `pr-browser-core-recording` contract in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` so it names the approved run evidence, privacy rules, no-stop invariant, and final-review linkage. The single edited file is this blueprint.
- Preserve the existing phase list, skill assignment, handoff rows, and `PCC-DLPR-009` / `PCC-DLPR-013` enforcement model.
- Add the canonical no-stop invariant text as a new `## Constraints` item scoped to the ChatGPT-driving phases.
- Rewrite Constraint 3's lane sentence to the lane-vs-engine framing, preserving its `no alternate browser MCP lane` payload verbatim (synthesis Fork 2).
- Keep `manifest.json` bound to `.claude/schemas/browser-run-manifest.schema.yaml` and express only the PR-specific `inputs` and `outputs` object floors.
- Add one illustrative, clearly-labeled-synthetic worked example inside the blueprint's recording-evidence prose, showing the PR `inputs`/`outputs` floor and the `log.md` no-stop attestation skeleton (synthesis Fork 1). Do not author standalone `.spec/workspaces/seo/browser-automation/runs/<sample-run-id>/` files and do not execute a live ChatGPT run in this leaf.
- Keep run-evidence residency named as `.spec/workspaces/seo/browser-automation/runs/<run-id>/` in blueprint prose, with durable output references pointing to `seo/deliverables/pr/`.
- Treat the existing `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/` run as the shape source to normalize into the inline example, not as a required payload shape and not as a file to copy.

## Non-Goals

- Do not change `.claude/schemas/browser-run-manifest.schema.yaml` unless implementation discovers the approved planning contract cannot be represented by its existing open `inputs` and `outputs` fields.
- Do not add a new browser operation vocabulary.
- Do not add a new browser pack, candidate pack, project recipe, or recipe invocation lane.
- Do not add a new deterministic verifier for run evidence in this leaf.
- Do not re-author the `12s-pr-pack-promotion` ladder or the `13s-pr-blueprint-integration` final-review flow.

## Deliverables

- Blueprint contract updates for the `pr-browser-core-recording` phase and its handoff to `pr-final-review`.
- A rewritten Constraint 3 carrying the lane-vs-engine framing while preserving the `no alternate browser MCP lane` payload verbatim.
- Runtime handoff requirements in blueprint prose for the recording -> final-review handoff (`PCC-DLPR-009`) so the concrete run's `manifest.json` and `log.md` paths are declared and the `PCC-DLPR-013` deterministic verifier resolves them.
- A manifest field contract naming top-level schema fields plus the PR-specific `inputs` and `outputs` floors.
- One inline, clearly-labeled-synthetic worked example in the blueprint demonstrating the PR `inputs`/`outputs` floor and the `log.md` no-stop attestation skeleton. No standalone `.spec/` run files are authored in this leaf.
- A run log contract requiring operator constraints, action checkpoints, completion, verification, and no-stop attestation.
- Canonical no-stop invariant text in the blueprint/phase contract, with `INV-N.md` called out only as optional hardening.
- Verification evidence showing the blueprint still passes contract verification and the run-manifest schema tests still pass.

## Inputs Reviewed

- `planning/plan.md` for the approved bind-and-specialize decision.
- `implementation/codex.md`, substantive independent implementation position plus rebuttal addendum.
- `implementation/claude.md`, substantive independent implementation position plus rebuttal addendum.
- `issues/open/pr-blueprint-phasing/state.yaml` for the lifecycle state at synthesis time.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` for the live phase, constraints, handoffs, and phase-contract rows.
- `.claude/workflow/scripts/contracts-verify.ts` and `.claude/workflow/orchestrator/verification.md` for the static-table vs runtime-deliverable enforcement split.
- `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/{manifest.json,log.md}` as the historical dry-run example.

## Findings

- Planning is synthesized and approved; both implementation consultant positions and both rebuttals are complete, so this synthesis merges them and the leaf advances `I-draft -> I-synth`.
- The framework browser lane is `connectors/browser-automation`; `browser-core` is the engine below that lane. The implementation plan must use that vocabulary consistently.
- The run evidence home is already defined by the workspace overlay contract: `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/` with `manifest.json`, `log.md`, and `artifacts/`.
- The SEO blueprint is named-scope and pins `workspace_package: seo`, so this leaf should use `.spec/workspaces/seo/` for runtime evidence and `seo/deliverables/pr/` for hard outputs.
- The run-manifest schema already requires `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`, and `ended_at`; it leaves `inputs` and `outputs` open for this PR-specific specialization.
- The manifest validator already rejects missing required fields, malformed timestamps, simultaneous `pack_id` and `recipe_id`, forbidden DSL keys in `ops`, and reserved interception ops while the allowlist is empty.
- The phase-contract verifier requires `source_artifact` and `consumer_artifact` to stay paired as `-` or to resolve to concrete repo paths. Do not write unresolved `<run-id>` placeholders into the contract table; keep dynamic run-path obligations in blueprint prose and handoff evidence.
- The historical Good Gene run used `.spec/workspaces/website/` and `.temp/` outputs because it was off-blueprint. This implementation must adapt its shape to the approved `seo` workspace and durable `seo/deliverables/pr/` output paths.
- Both consultants converged on the spine: blueprint-only contract patch, no global schema change, the PR floor inside the open `inputs`/`outputs` objects, no mandatory `INV-N.md`, and pack promotion deferred to `12s`.
- The enforcement layers are distinct and complementary. `PCC-DLPR-009` is a `handoff-schema` row (`-`/`-` cells, evidence `validate-handoff-schema.ts`); `PCC-DLPR-013` is the `deterministic-deliverable-verification` barrier (evidence `.claude/workflow/orchestrator/verification.md`). `contracts-verify.ts` rejects a dynamic `runs/<run-id>/...` path in any table cell, so the load-bearing edit is blueprint prose requiring the runtime handoff to declare the concrete `manifest.json` and `log.md` paths the deterministic verifier reads.
- Synthesis Fork 1 (worked example) resolves to an inline blueprint example, not a standalone `.spec/` fixture and not a live run: it is durable past issue-folder cleanup yet cannot be mistaken for a real client run or pollute mutable `.spec/` state.
- Synthesis Fork 2 (Constraint 3) resolves to the rewrite: the durable blueprint should not keep a sentence that contradicts the framework lane-vs-engine vocabulary, and annotating only a to-be-deleted issue file would lose the correction on merge.

## Risks

- `PCC-DLPR-013` only becomes meaningful for manifest/log evidence when the recording -> final-review runtime handoff declares the concrete run paths the deterministic verifier checks. If the blueprint omits that clause, the barrier passes on an empty run and the no-stop attestation is never verified. This handoff clause is load-bearing, not optional polish.
- A blueprint table cell containing a literal `.spec/workspaces/seo/browser-automation/runs/<run-id>/...` template would not resolve as a repo path during contract verification. Keep dynamic run-path obligations in blueprint prose and the runtime handoff, never in the Phase Contracts table cells.
- The inline worked example must stay clearly labeled synthetic and reference prompt/response material by provenance path only, so it cannot be read as a real client run or leak private content.
- Rewriting Constraint 3 risks accidentally narrowing the no-MCP rule. The rewrite must preserve the `no alternate browser MCP lane` payload verbatim.

## Ordered Execution Structure

### 1. Refresh the blueprint phase contract

- [x] Open `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- [x] Keep frontmatter phase `pr-browser-core-recording` unchanged: `skill: browser-core`, `checkpoint: false`, `scope: recording`.
- [x] In `## Phase Intent`, expand the `pr-browser-core-recording` row so it names schema-valid run evidence, the no-stop attestation, and durable PR output references.
- [x] In `## Handoffs`, update `Journalist Pitch -> Browser Core Recording` to require stable final PR outputs before recording.
- [x] In `## Handoffs`, update `Browser Core Recording -> Final Review` to require references to `manifest.json`, `log.md`, `artifacts/`, and all durable `seo/deliverables/pr/` materialized files.
- [x] In `## Constraints`, add the approved no-stop invariant language as a new numbered item scoped to the ChatGPT-driving phases, without changing the browser-pack promotion boundary (Constraint 4) or the deliverable/evidence residency rule (Constraint 6).
- [x] Rewrite Constraint 3 from "`browser-core` is the only browser automation lane; no alternate browser MCP lane is used." to route framework browser work through the Tier-1 `connectors/browser-automation` lane to the `browser-core` engine, preserving the `no alternate browser MCP lane is used` clause verbatim.
- [x] Keep `PCC-DLPR-009` and `PCC-DLPR-013` row ids and canonical verifier evidence in the existing blocking contract table; do not add a new contract id for the same final-review evidence gate.
- [x] Add blueprint prose requiring the runtime `PCC-DLPR-009` handoff to carry the concrete resolved `manifest.json` and `log.md` paths for the run that just completed.
- [x] State explicitly that the blueprint names the evidence kinds and residency template, while the runtime handoff supplies concrete `runs/<run-id>/` paths for the verifier.

### 2. Specify the manifest contract in the blueprint

- [x] State residency as `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json`.
- [x] Bind validation to `.claude/schemas/browser-run-manifest.schema.yaml`.
- [x] Require top-level `workspace: "seo"`.
- [x] Require `phase` to identify the live blueprint phase, e.g. `data-led-pr-campaign:pr-browser-core-recording`.
- [x] Require `pack_id: null` and `recipe_id: null` for the exploratory dry run.
- [x] Specify `inputs.chatgpt_target`, `inputs.model_selection`, `inputs.prompt_source`, client or campaign reference fields, and optional `inputs.workspace_selection_note` only when no active sentinel resolves the workspace.
- [x] Specify the required `outputs` floor: `status`, `conversation_url` when available, `materialized_files`, `quality_check`, and `notes`.
- [x] Specify conditional `outputs.selected_campaign` and `outputs.shortlist[]` only when the run includes angle-selection evidence.
- [x] Require `outputs.materialized_files[]` to point at durable `seo/deliverables/pr/` paths, not `.temp/` files.
- [x] Require `ops[]` entries to record canonical operation names, target identifiers, selectors or operation purpose, and no forbidden control-flow keys.
- [x] Add one inline, clearly-labeled-synthetic worked example in the blueprint's recording-evidence prose that shows the PR `inputs`/`outputs` floor (and references the schema for the rest); reference prompt/response content by provenance path only, never embedded text.
- [x] Hand-check the inline example against the required and forbidden fields of `.claude/schemas/browser-run-manifest.schema.yaml`; do not author it as a standalone `.spec/` file.

### 3. Specify the run log contract

- [x] State residency as `.spec/workspaces/seo/browser-automation/runs/<run-id>/log.md`.
- [x] Require sections for operator constraints, actions recorded, checkpoint or selection state, completion, materialized files, verification notes, and no-stop attestation.
- [x] Require the no-stop attestation to state whether generation was interrupted and, if interrupted, how the run recovered.
- [x] Require the log to reference prompt and response provenance paths instead of embedding full private prompt or transcript content.
- [x] Require `artifacts/` to contain only purposeful evidence such as model/state confirmation, completion state, extraction proof, or materialization proof.

### 4. Add the canonical no-stop invariant text

- [x] Add this text to the blueprint/phase contract for ChatGPT-driving phases:

```text
While a ChatGPT response is generating, never interrupt the stream: do not click ChatGPT's Stop-generating control, press Escape in the compose box, navigate/reload/close the tab, or submit a new message that cancels the in-flight response. Observe generation state with wait_for_selector, snapshot, html, or eval polling only. Do not run the browser-core stop operation on the watched tab's daemon until the run is complete; stop ends observation and recording even though it does not halt ChatGPT. If the response stalls, type a resume instruction only after active generation has ceased, and keep watching.
```

- [x] Keep `INV-N.md` out of the mandatory path; mention it only as optional hardening for a later integration pass.
- [x] Use `wait_for_selector` as the preferred non-destructive completion primitive when available through `connectors/browser-automation`.

### 5. Check the inline worked example against the contract

- [x] Confirm the inline example demonstrates the residency template `.spec/workspaces/seo/browser-automation/runs/<run-id>/` in prose without authoring standalone files there.
- [x] Confirm the example's manifest fields satisfy every required top-level field of `.claude/schemas/browser-run-manifest.schema.yaml` and carry `pack_id`/`recipe_id` = `null`.
- [x] Confirm the example `ops[]` use connector-supported browser-core operations and contain no `if`, `when`, `loop`, `retry`, `wait`, or `assert` keys.
- [x] Confirm the example `outputs.materialized_files[]` reference durable `seo/deliverables/pr/` paths, not `.temp/`.
- [x] Confirm the example log section shows a no-stop attestation and contains no credentials, secrets, full transcript text, or embedded prompt bodies.

### 6. Run repository verification

- [x] Run `bun .claude/hooks/tests/test-browser-run-manifest-schema.ts`.
- [x] Run `bun run contracts:verify`.
- [x] Run `bun run framework:verify` if the implementation changes any framework contract beyond the SEO blueprint. Not required: QA verified the scope stayed to the SEO blueprint.
- [x] Run `git --no-pager diff --check`.

## Regression Checklist

- [x] `connectors/browser-automation` remains the lane and `browser-core` remains the engine.
- [x] No raw browser-core lane, Claude-in-Chrome MCP lane, or parallel browser launcher is introduced.
- [x] The blueprint remains named-scope `seo`; no runtime workspace fallback replaces the pinned workspace.
- [x] `PCC-DLPR-009` and `PCC-DLPR-013` remain the handoff and final-review enforcement handles, kept as distinct rows.
- [x] Constraint 3's rewrite preserves the `no alternate browser MCP lane` payload; the no-MCP rule is not narrowed.
- [x] No standalone `.spec/` run files are authored and no live ChatGPT run is executed; the worked example is inline in the blueprint.
- [x] The implementation does not require a pack, recipe, writer, or new invariant file.
- [x] Dynamic run paths are not placed in phase-contract table artifact cells as unresolved placeholders.
- [x] Prompt source and response content are referenced by provenance path, not copied into manifest or log.
- [x] The manifest remains schema-valid and privacy-safe.

## Rollout Notes

This leaf should leave the system ready for an exploratory SEO PR run and final-review evidence gating. Promotion to a project recipe or global pack remains owned by `12s-pr-pack-promotion`; final-review integration remains owned by `13s-pr-blueprint-integration`.

## Done Means

The SEO data-led PR blueprint names exactly how a ChatGPT browser run is recorded, where `manifest.json` and `log.md` live, which PR-specific fields must exist, how the no-stop rule is attested, and how final review finds the evidence, without adding a new browser runtime, writer, pack, or mandatory invariant file.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/browser-default.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/architecture.md`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/schemas/operator-invariant.schema.yaml`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/hooks/tests/test-browser-run-manifest-schema.ts`
- `.claude/hooks/validation/validate-spec-path.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `package.json`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/manifest.json`
- `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/log.md`

## Doc/Code Tensions

- **Implementation seed vs approved lane (resolved).** The seed said "Browser-core remains the automation lane." The approved planning decision and live browser policy distinguish the lane from the engine: `connectors/browser-automation` is the lane, and `browser-core` is the engine.
- **Dynamic run paths vs phase-contract table validation (resolved).** The desired evidence path contains `<run-id>`, but `contracts-verify.ts` requires phase-contract artifact cells to be `-` or resolving repo paths unless they are specific logical `test-verify` tokens. Keep dynamic run-path obligations in blueprint prose and handoff evidence, not unresolved table cells.
- **Historical `website` run vs named `seo` blueprint (resolved).** The Good Gene example recorded under `.spec/workspaces/website/` and `.temp/` because it was off-blueprint. The implementation target is the named `seo` blueprint, so evidence belongs under `.spec/workspaces/seo/` and hard outputs under `seo/deliverables/pr/`.
- **Constraint 3 lane-vs-engine wording (resolved at synthesis).** The live blueprint says "`browser-core` is the only browser automation lane", which contradicts the framework default where `connectors/browser-automation` is the lane and `browser-core` the engine. Synthesis resolves this by rewriting the sentence in the durable blueprint while preserving the `no alternate browser MCP lane` clause verbatim, rather than recording the fix only in a to-be-deleted issue artifact.
- **Worked-example placement (resolved at synthesis).** A `.spec/` exemplar is durable but risks being read as a real client run and pollutes mutable runtime state; blueprint-only prose loses the worked example on issue-folder cleanup if the example lives in the issue. Synthesis places one illustrative, clearly-synthetic example inline in the durable blueprint, capturing durability without a standalone `.spec/` fixture or a live run.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-13: Rewrote the seed implementation brief from the approved planning synthesis into an `I-draft` execution contract. Kept lifecycle state unchanged and incorporated Claude's newly written implementation position as current phase context.
- 2026-06-13: Implementation synthesis. Both consultant independent positions plus both rebuttals merged into one execution brief. Adopted the converged spine (blueprint-only patch, no schema change, PR floor in open inputs/outputs, distinct `PCC-DLPR-009`/`PCC-DLPR-013` rows with the runtime-handoff output-path clause as the load-bearing enforcement edit, INV-N.md optional, pack promotion deferred to `12s`). Resolved Fork 1 (worked example) to an inline blueprint example over a standalone `.spec/` fixture or live run, and Fork 2 (Constraint 3) to the lane-vs-engine rewrite preserving the no-MCP clause. No fork escalated; transitioned `I-draft -> I-synth`, awaiting operator approval to execute.
