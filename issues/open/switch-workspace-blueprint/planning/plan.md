# Planning Decision — switch-workspace-blueprint (blueprint call/return)

## User Intent Snapshot

- **Requested change:** Let a website-building blueprint, after deployment, run the **Technical SEO Audit** (a blueprint in the separate **SEO** workspace) and then continue in the website workspace to consume the audit's results. Decide whether the framework grows a *general* "a blueprint phase invokes another blueprint and returns" mechanism — same- or cross-workspace — with the Technical SEO Audit flow as its first application.
- **Outcome sought:** A grounded go/no-go on the general blueprint-call/return mechanism, plus (if go) an implementation-ready design. Either way, the three website builders gain an opt-in post-deploy flow that runs `seo/technical-seo-audit` and then `website/technical-seo-fix` and returns.
- **Why this matters now:** The full Technical SEO Audit (remote Screaming Frog crawl → triage → remediation pack) is a heavier standalone SEO-workspace blueprint; today nothing connects the end of a website build to it except manual operator re-activation — `technical-seo-fix` literally documents "the operator switches back to the SEO workspace manually."
- **Constraints and exclusions:** Lowest net complexity. Must not degrade the mental model (workspace → blueprint → phase → skill). Audit stays an SEO-workspace blueprint; reuse `technical-seo-fix`; distinct from `extension-system`. Compose existing primitives with additive state only — no new phase-kind, no new execution model for existing phases, no rewritten walk semantics (the go/kill bar, canonical wording in `## Decision`).
- **Decision trigger:** Resolved. Both consultants independently reached **go**, exchanged one rebuttal round plus an operator-requested second round, and converged on a single design. This brief records the merged decision; it awaits operator approval to advance to implementation planning.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Scope

A **phase-driven blueprint call/return** capability and its first application:

- **Mechanism:** a blueprint phase can invoke another blueprint (same or different workspace) and resume the caller afterward. The orchestrator writes a return frame, activates/selects the callee, walks it to completion under all existing rules, then restores the caller and resumes at its next phase. Built from `admin-activate-workspace` + `admin-select-blueprint` + the normal blueprint walk + two additive surfaces (one optional blueprint frontmatter field, one nullable root-sentinel field) + one new runbook. One level of call/return; multiple sequential calls; no nesting.
- **First application:** an opt-in post-deploy SEO tail appended to `national-brand-website`, `local-business-website`, and `ecommerce-website` after `analytics-apply-execute` — opt-in checkpoint → call `seo/technical-seo-audit` (cross-workspace) → call `website/technical-seo-fix` (same-workspace, its checkpoint doubling as the return gate).

Surfaces in scope: `blueprint.schema.yaml`, `state-root.schema.yaml` (1.0.0 → 1.1.0), new runbook `.claude/workflow/orchestrator/blueprint-call.md` + Runbook Trigger Map row, one startup consistency rule, `framework:verify` coverage, and the three builder blueprints. The two called blueprints are **referenced, not modified**.

## Non-Goals

- No relocation or duplication of the Technical SEO Audit; no change to how the audit works internally.
- No duplication of fix-application logic — reuse `technical-seo-fix`.
- No nesting / call stack and no divergent-branch forking in v1 (one level, sequential calls; deeper nesting is a documented seam).
- No merge with `extension-system`; extensions stay intra-workspace phase bundles.
- No changes to `shared-promotion.ts` or the called blueprints' own checkpoints.
- Not forcing the audit on every build (opt-in).
- `advertising-landing-page` and `technical-seo-fix` are out of the builder set.
- **No changes to `hook-state.ts` advancement paths or any hook enforcement code** (pinned constraint from the consult rounds).
- **No `workflow_state` enum extension and no reuse of `awaiting_operator_resume`** for the excursion (frame-only posture).
- **No `state-workspace.schema.yaml` change** — the return frame does not live in workspace runtime state.
- No new skill; no structured `invokes_blueprint` object shape in v1 (string only; see Decision §2).

## Deliverables

This planning decision delivers (all recorded below):

1. **Go**, with the feasibility argument grounded in the orchestrator runbooks, schemas, validator, and hooks.
2. The implementation-ready design: additive `invokes_blueprint:` phase field, root-sentinel `blueprint_call:` frame, the 8-step runbook drive rule, the startup consistency rule, checkpoint placement, input threading, skip/abort paths, and `framework:verify` coverage.
3. The fallback design, recorded and rejected (status quo plus one instructional checkpoint; cannot provide mid-walk return).
4. The identical 3-phase tail mapped onto all three builders.

## Inputs Reviewed

- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`, `orchestrator/state-and-modes.md`, `orchestrator/startup.md`, `orchestrator/compact-boundary-resume.md`, `orchestrator/mini-blueprint-plan.md`
- `.claude/skills/admin-activate-workspace/SKILL.md`, `admin-select-blueprint/SKILL.md`, `admin-create-resume-state/SKILL.md`
- `.claude/workspaces/{website,seo}/manifest.yaml`; `seo/blueprints/technical-seo-audit.md`; `website/blueprints/{technical-seo-fix,national-brand-website,local-business-website,ecommerce-website}.md`
- `.claude/schemas/{blueprint,state-root,state-workspace,resume-state}.schema.yaml`
- `.claude/hooks/infrastructure/{hook-state.ts,phase-actor.ts,shared-promotion.ts}`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml`; sibling `issues/open/extension-system.md`
- Both consultant positions, both rebuttal addendums, and both operator-requested second-round addendums (`planning/claude.md`, `planning/codex.md`)

## Findings

1. **The state layers are real and already separated.** Root sentinel `/.spec/orchestrator/state.md` carries activation (`workspace:`) only — `state-root.schema.yaml` 1.0.0 declares exactly that; per-workspace runtime (blueprint, phase, index, `workflow_state`) lives in `/.spec/workspaces/<name>/orchestrator/state.md`. Switching the activation pointer does not destroy the caller's progress.
2. **Deterministic phase advancement is hook-owned.** `advancePhase()` in `hook-state.ts` rewrites `phase`/`current_phase_index`, called from `resolveCheckpointGate('approve')` for checkpoint phases and from posttool for non-checkpoint skill phases; it is idempotent (no-op unless state matches the indexed phase). **Manual-shaped phases have no hook advancement path** — their completion is orchestrator-written. This is the seam the design rides.
3. **Callee completion fires real completion machinery.** `resolveCheckpointGate('approve')` enqueues a git **merge signal** when the approved phase is the blueprint's last (`hook-state.ts:1257`) before calling `advancePhase()`. A mid-excursion callee completing is a real blueprint completion; the runbook's restore step must sequence after that signal handling.
4. **Cross-workspace handoff already exists.** The audit's triage deliverable declares `ownership: shared`; generic promotion (`shared-promotion.ts`) auto-promotes the remediation pack to `/.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/`. The fix blueprint discovers and consumes promoted packs natively.
5. **The callees already collect their own inputs.** Audit preflight collects the target URL at a checkpoint; fix discovery enumerates promoted packs and `review-and-plan` gathers `output_path`/`project_name`. Threading is "present known values as defaults," not a new interpreter.
6. **The frontmatter validator validates string item fields fully (pattern) but object item fields only shallowly** ("must be an object", no nested-key recursion) — documented in-schema ("the validator does not recurse into nested `items:`"). The package-qualified pattern `^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$` already exists on the `subroutines` item field.
7. **Phase Contracts classification is verifier-enforced.** `contracts-verify.ts` fails `unclassified-phase`/`unknown-phase`/`overclassified-phase` — every appended tail phase must be classified or `framework:verify` fails. Hard gate, not style.
8. **`admin-select-blueprint` overwrites the active workspace's runtime** (resets `current_phase_index: 0`) and does not write the root sentinel. For the same-workspace fix call, the caller's runtime file *is* the callee's active runtime — any frame stored there sits in the blast radius of the write it must survive.
9. **Parking the caller with the resume/park primitive is actively wrong.** `workflow_state: awaiting_operator_resume` blocks normal phase dispatch in the active workspace; in a same-workspace call that would block the callee's own walk. The frame is the park; `admin-create-resume-state` stays a compaction primitive that composes orthogonally mid-excursion.
10. **The runbook lane is the proven extension lane for suspend/run/resume.** The mini-blueprint runbook already suspends the main walk, runs a transient plan, and resumes, and is classified as adding "no state-machine mode, schema field, gate type, or persistent plan artifact"; `resume-state.schema.yaml` carries `mini_blueprints_completed`, proving mid-walk excursions survive compaction.
11. **All three builders share an identical tail** ending `… → deployment → analytics-apply-preflight → analytics-apply-execute`; the new tail appends identically to all three.
12. **The mechanism generalizes beyond workspace-switching** — reusing `technical-seo-fix` requires a same-workspace call, so the primitive is "invoke a blueprint and return"; workspace-crossing is one variant. The first application exercises both variants.

## Judge Synthesis

Both consultants reached **go** independently with the same skeleton (additive phase metadata, a return frame, orchestrator-composed activate/select/walk/restore, callees unmodified, identical builder tail). Five real forks emerged across the rounds; all five closed on live-surface evidence, none by authorship:

1. **Bar wording (Codex's kill threat):** Codex would flip to kill if "no new orchestrator phase semantics" were read as "no new orchestrator behavior." Fork G locked the excursion as phase-driven orchestrator suspend/resume, so the bar's teeth are phase-kind/execution-model/walk-semantics, not behavior. Resolved by adopting Codex's honesty demand and Claude's hook-untouchability constraint as one canonical sentence (Decision, opening). Wording fork only; no go/kill consequence.
2. **Frame home (Claude: root sentinel; Codex initially: workspace runtime):** Resolved for the **root sentinel** — Codex conceded after the same-workspace clobbering evidence (Finding 8). The sentinel has one writer today; a single nullable slot structurally enforces one-level/no-nesting; startup reads the sentinel before any workspace state.
3. **String vs. object `invokes_blueprint` (Codex initially: structured object):** Resolved for the **pattern-locked string** — Codex conceded on the validator evidence (Finding 6) and its own stated condition: threading stays in the existing object-typed `inputs:` phase item field (statically visible at the call site) plus frame `call_context` (runtime values). `return_to: next` was dead configuration under the one-level lock; the `handoff:` mapping needed an interpreter nothing provides. A structured object is a documented seam if a future callee lacks a native input checkpoint.
4. **Hook advancement (Codex's "update phase advancement logic"):** Resolved as **runbook-owned** — Codex accepted that no `hook-state.ts` change is needed or wanted; manual-shaped phases have no hook advancement path, so the runbook owns the excursion while deterministic advancement stays untouched (Finding 2). Pinned in Non-Goals.
5. **Builder tail shape (Claude: 3-phase folded gate; Codex initially: 4-phase with `technical-seo-return-finalize`):** Resolved for the **3-phase tail** — Codex now chooses it too, conditional on the return gate being explicit, which this brief codifies: `checkpoint: true` on `seo-fix-call` is machine-enforced frontmatter riding `resolveCheckpointGate('approve') → advancePhase()`, the phase's Phase Contracts row names the boundary, and the checkpoint's presentation content is the excursion summary. The 4-phase shape would also have required one extra orchestrator-manual advancement — the drift class both sides flagged.

Cross-checked against the six planning lenses: QA (regression surface is additive-only; the highest-leverage test is field-preserving sentinel writes), Systems (one new composition rule, no new state machine), Security (no new execution surface; callee walks under existing gates), Scale (single slot caps excursion depth by construction), Intent (mid-walk return is exactly Fork C's locked semantics; fallback fails it), DRY (reuses activate/select/walk/promotion/checkpoint machinery; adds no parallel path).

## Decision

**Go.** Canonical bar statement: *the mechanism adds exactly one new orchestrator composition rule, delivered as a runbook (`blueprint-call.md`) plus one startup consistency rule; it changes zero hook advancement code, zero existing phase semantics, and introduces no phase-kind, gate class, or mode.*

### 1. Blueprint surface

Declare in `blueprint.schema.yaml` phase `item_fields`:

```yaml
invokes_blueprint:
  type: string
  required: false
  pattern: "^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$"
  description: "Package-qualified blueprint this phase invokes (<package>/<blueprint>). The orchestrator drives the call per workflow/orchestrator/blueprint-call.md."
```

Package-qualified form matches `admin-activate-workspace`'s input contract and removes duplicate-slug ambiguity. Call phases are ordinary manual-shaped phases (`skill: manual`, explicit `actor:`); no `skill:` overload, no new phase-kind. Static input threading, when needed, uses the existing object-typed `inputs:` item field.

### 2. State surface

Add to `state-root.schema.yaml` (version 1.0.0 → 1.1.0) a nullable `blueprint_call:` object: `caller_workspace`, `caller_blueprint`, `caller_phase`, `caller_phase_index`, `callee_workspace`, `callee_blueprint`, `opened_at`, optional `call_context` (e.g. deployed URL). No change to `state-workspace.schema.yaml`; no `workflow_state` extension. The single nullable slot is the structural one-level/no-nesting lock.

### 3. Drive rule — runbook `.claude/workflow/orchestrator/blueprint-call.md`

Registered in the Runbook Trigger Map; trigger: "current phase carries `invokes_blueprint:`".

1. Verify `blueprint_call` is null; if non-null, HALT via the standard halt envelope (`BLUEPRINT_CALL_ALREADY_OPEN`).
2. Write the frame (before any callee state write — ordering rule), populating `call_context` from named caller artifacts.
3. If callee workspace ≠ active workspace: run `admin-activate-workspace <callee-ws>`.
4. Run `admin-select-blueprint <callee-blueprint>`.
5. Walk the callee exactly per existing runbooks — its checkpoints, verification gates, and promotions apply unmodified.
6. On callee completion: **let the existing final-phase git signal handling settle first** (merge signal enqueues on last-phase approval, Finding 3); then if caller workspace ≠ active workspace, re-activate the caller; restore `blueprint`/`phase`/`current_phase_index` from the frame into the caller's runtime (do **not** re-run `admin-select-blueprint`, which resets the index); re-derive `/.spec/schema.md` from the caller's canonical blueprint; mark the call phase complete; clear the frame; record a Recent-Actions row.
7. The caller's next step proceeds under normal walk rules — if the call phase carries `checkpoint: true`, the checkpoint gate fires now and **is the return gate**.
8. Abort rule: on explicit operator abandonment mid-excursion, restore the caller per step 6, record the excursion as aborted, and leave the callee workspace parked where it stopped (durable, independently finishable).

### 4. Startup consistency rule

One addition to the startup resume gate: if the root sentinel carries a non-null `blueprint_call`, verify the callee workspace's active blueprint matches `callee_blueprint` and the caller fields still resolve; on mismatch, halt-and-repair before spawning — same posture as the existing state/blueprint disagreement repair rule.

### 5. `framework:verify` coverage

- `invokes_blueprint` declaration + pattern (rides the frontmatter validator once declared).
- Call-target resolution: every value resolves to `.claude/workspaces/<pkg>/blueprints/<name>.md` (browser-pack-id resolution precedent).
- Static no-nesting: a blueprint referenced by any `invokes_blueprint` must not itself contain `invokes_blueprint` phases (both current callees are clean).
- Parallel exclusion: `invokes_blueprint` must not combine with `parallelizable: true` or `parallel-with`.
- Phase Contracts classification of all appended phases (already enforced by `contracts-verify.ts`; hard gate).

### 6. First application — identical tail on all three builders, after `analytics-apply-execute`

```yaml
  - name: seo-audit-offer          # opt-in checkpoint at the excursion point
    skill: manual
    checkpoint: true
    actor: user
  - name: seo-audit-call           # cross-workspace call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: seo/technical-seo-audit
  - name: seo-fix-call             # same-workspace call; checkpoint = the return gate
    skill: manual
    checkpoint: true
    actor: system
    invokes_blueprint: website/technical-seo-fix
```

- **Return gate (explicit, per the merged fork 5 conditions):** the `checkpoint: true` on `seo-fix-call` fires after the callee returns; its Phase Contracts row names the boundary; its presentation content is the excursion summary (applied/deferred fixes, consumer record). Both callees keep all their own checkpoints (audit `seo-review`; fix `deliverable-discovery` + `review-and-plan`).
- **Input threading:** `call_context.target_url` from the `deployment` checkpoint → offered as default at audit preflight; just-promoted pack slug → offered at fix discovery; Astro `output_path`/`project_name` gathered by fix `review-and-plan` as today. Callees unmodified.
- **Skip path:** decline at `seo-audit-offer` → orchestrator records the decline and advances through both call phases as skipped manual phases in Recent-Actions → builder completes normally.
- Each builder gains three Phase Contracts rows (PCC pattern).

### 7. Fallback (recorded, not taken)

Status quo plus one terminal instructional checkpoint. It cannot provide mid-walk return: running `technical-seo-fix` requires selecting it in the website workspace, which overwrites the builder's runtime with no frame to restore from. It fails Fork C's locked mid-walk semantics; this asymmetry is the strongest evidence the frame carries its weight.

### 8. Issue identity

Slug stays `switch-workspace-blueprint` (lifecycle state, transition history, and checkpoint commits already reference it; a rename buys no function). The mechanism's canonical name in all design artifacts is **blueprint call/return**.

## Dependencies

- **Field-preserving root-sentinel writes:** `admin-activate-workspace` sets `workspace:` mid-excursion; its write must preserve the `blueprint_call` frame. Highest-leverage single regression test in the design.
- **Merge-signal sequencing:** restore must follow final-phase git signal handling (Decision §3.6).
- `extension-system` (in flight) stays disjoint: intra-workspace phase bundles vs whole-blueprint round-trip; cross-reference only.
- Operator visibility (`admin-project-status` reporting "in excursion for <caller>") is an optional non-blocking follow-up.

## Detailed Checklist

### Workstream 1 — Feasibility (closed by this decision)
- [x] Primitive map: switch = `admin-activate-workspace`; callee selection = `admin-select-blueprint`; data handoff = shared promotion + fix-side discovery; persistence = per-workspace runtime folders; visibility = root sentinel + startup gate; suspend/resume precedent = mini-blueprint runbook.
- [x] Phase shape: call phase = manual-shaped phase + additive optional `invokes_blueprint` string — no new phase-kind.
- [x] Return frame home: root sentinel `blueprint_call:` nullable object (survives same-workspace selection writes; structural one-level lock).
- [x] `workflow_state`: untouched; `awaiting_operator_resume` rejected (dispatch-gate collision in same-workspace calls).

### Workstream 2 — Schema & validation surfaces
- [ ] Declare `invokes_blueprint` in `blueprint.schema.yaml` phase `item_fields` (optional, pattern-locked string per Decision §1).
- [ ] Add `blueprint_call:` nullable object to `state-root.schema.yaml`; bump 1.0.0 → 1.1.0; confirm compatibility-mode warnings for older sentinels.
- [ ] `framework:verify`: call-target resolution, static no-nesting, parallel-exclusion (Decision §5).
- [ ] Prove all existing blueprints validate unchanged.

### Workstream 3 — Runbook & startup
- [ ] Author `.claude/workflow/orchestrator/blueprint-call.md` with the 8-step drive rule (Decision §3); register in the Runbook Trigger Map.
- [ ] Add the startup consistency rule to the resume gate (Decision §4).
- [ ] Document the abort rule and the merge-signal sequencing constraint inside the runbook.
- [ ] Cross-reference the mini-blueprint runbook (sibling suspend/resume lane) and `extension-system` boundary.

### Workstream 4 — Builder blueprint edits
- [ ] Append the identical 3-phase tail (Decision §6) to `national-brand-website`, `local-business-website`, `ecommerce-website` after `analytics-apply-execute`.
- [ ] Add three Phase Contracts rows per builder (PCC pattern); `seo-fix-call`'s row names the return-gate boundary explicitly.
- [ ] Specify the `seo-fix-call` checkpoint presentation content (excursion summary).

### Workstream 5 — Verification & regression
- [ ] Regression test: root-sentinel writes are field-preserving across `admin-activate-workspace` (frame survives activation), beside the existing workspace-state tests.
- [ ] Prove the frame survives a simulated compaction + startup cycle (resume-state composes orthogonally).
- [ ] Prove restore sequences after callee final-phase merge-signal handling.
- [ ] Test matrix: skip path; cross-workspace call; same-workspace call (caller runtime restored after `admin-select-blueprint` overwrite); callee checkpoint preservation; shared-pack handoff; nested-call halt (`BLUEPRINT_CALL_ALREADY_OPEN`); abort mid-excursion.
- [ ] `bun run framework:verify` green across the repo.

## Acceptance Criteria

Planning is accepted when:
- [x] A go/no-go decision is recorded with a feasibility argument grounded in the orchestrator runbooks, `blueprint.schema.yaml`, and the state machinery.
- [x] The additive blueprint field, the return-frame state field, the walk-composition/park-resume rule, checkpoint placement (opt-in + preserved sub-checkpoints + one return gate), input threading, and `framework:verify` coverage are specified to implementation-ready detail.
- [x] The fallback path is specified and its inadequacy for mid-walk return recorded.
- [x] The new tail is mapped onto all three builders, additive-only.
- [x] The `extension-system` boundary and the one-level no-nesting limit are stated.
- [ ] Operator approves this decision (gate for `P-synth → I-draft`).

## Done Means

An approved planning decision adopting the blueprint call/return mechanism — one optional `invokes_blueprint:` string field, one nullable root-sentinel `blueprint_call:` frame, one `blueprint-call.md` runbook plus startup consistency rule, verifier coverage — letting the three website builders optionally run the Technical SEO Audit after deploy, consume its shared remediation pack via `technical-seo-fix`, and return to finish, with zero hook-code changes and all existing blueprints valid unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/state-and-modes.md`
- `.claude/workflow/orchestrator/startup.md`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/skills/admin-activate-workspace/SKILL.md`
- `.claude/skills/admin-select-blueprint/SKILL.md`
- `.claude/skills/admin-create-resume-state/SKILL.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/state-root.schema.yaml`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/schemas/resume-state.schema.yaml`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/hooks/posttool/posttool-core.ts`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`
- `issues/open/extension-system.md`

## Doc/Code Tensions

- **Vocabulary / slug (resolved):** no existing codebase term covers "invoke a blueprint and return"; the slug `switch-workspace-blueprint` undersells the same-workspace variant. Resolution: slug retained as the lifecycle handle (Decision §8); canonical mechanism name **blueprint call/return**; the rename flag is closed.
- **Fork G vs Fork H tension (resolved):** "phase-driven orchestrator suspend/resume" vs "no new orchestrator semantics" coexist under the canonical bar wording in `## Decision` — one composition rule, zero hook-code changes, no phase-kind/gate-class/mode.
- **Orchestrator docs vs hook code (recorded for implementation):** `orchestrator.md` narrates the orchestrator "advancing state," but deterministic advancement for checkpoint and skill phases is hook-owned (`advancePhase()` in `hook-state.ts`); only manual-shaped phases are orchestrator-written. The runbook must be authored against the hook-owned reality.
- **Validator depth (consistent, load-bearing):** the frontmatter validator does not recurse into nested item objects — documented in-schema — which is why `invokes_blueprint` ships as a fully-pattern-validated string, not an object.
- No live-surface contract was found to be violated during the planning passes; shared promotion, checkpoint gating, merge-signal enqueueing, and `inputs:` item-field shape were all checked against the live surfaces and confirmed.

## Addendum Log

- 2026-06-11: Issue created with planning-grill signal. Grill pass run in place of the first independent Claude position.
- 2026-06-11 (grill round 1): Resolved Forks A–D; verified shared promotion is wired; opened Forks F–J.
- 2026-06-11 (grill round 2): Resolved F (reuse technical-seo-fix → mechanism generalizes to same-workspace calls), G (phase-driven), H (compose existing primitives + additive state, no new phase-kind), I (three builders).
- 2026-06-11 (grill round 3): Resolved optionality (opt-in at excursion), J (called-blueprint checkpoints + one return gate), recursion (one level, sequential), planning acceptance. Grill complete.
- 2026-06-11: Both independent positions, both rebuttal addendums, and both operator-requested rebuttal-of-rebuttal addendums completed; issue transitioned to P-synth.
- 2026-06-11 (synthesis): Brief rewritten as the merged planning decision. All five consult forks closed on live-surface evidence (bar wording; root-sentinel frame; string field + existing `inputs:`; runbook-owned drive with zero hook changes; 3-phase tail with explicit return gate). Slug-rename flag closed. Awaiting operator approval for `P-synth → I-draft`.
