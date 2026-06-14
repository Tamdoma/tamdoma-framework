# Implementation Brief

Status: Synthesized; awaiting operator approval to execute. On approval this leaf advances `I-synth -> I-ready`.

## Inherited Intent Snapshot

- **Requested change:** Teach blueprint selection to ask the extension questions up front, and add a narrow pre-attach add/remove surface, both writing the contracts-wave state fields through the validated write path.
- **Execution outcome sought:** At blueprint binding the operator answers per offered extension (grouped by attach point, each shown with its manifest description); answers land in `selected_extension_ids`. Before the walk reaches an attach point the operator can add/remove an allowed extension through a separate skill that logs each change; at/after the boundary it refuses and names the mini-blueprint escape hatch. Selections survive resume.
- **Why this implementation matters now:** This is the operator-facing half of the runtime wave; the mechanism is useless until something asks the question and records the answer. The `07s` integration leaf walks this surface end to end.
- **Constraints and exclusions:** No retro-insertion; no removal after extension phases run; the mini-blueprint mechanism is referenced but never modified; offered-extensions-only (never offer an id absent from the blueprint's `extension_points[]`); operator-facing wording says "extension", never "plugin"; state writes use the existing validated write path, no direct frontmatter string surgery and no new persistence.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The shared logic gets exactly one named home; no new TypeScript primitive is introduced by this leaf.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

Three deliverable surfaces, files-disjoint from `05p-walk-composition`:

- **Shared selection procedure (one named home).** A prompt-native shared-procedure document owning the common core: resolve the active blueprint, read its `extension_points[]`, resolve each offered id's registry-manifest `description`, restrict candidates to the blueprint's allowlist, and the single validated state-write recipe. Placed at `.claude/skills/_shared/subroutines/mapping/extension-selection.md` (the live shared-procedure home; `goal-to-gtm.md` already lives in that partition).
- **`admin-select-blueprint` (extended).** After the existing blueprint-binding steps, an up-front ask that calls the shared procedure, presents offers grouped by `after_phase`, accepts yes/no per offer (default no), and writes accepted ids to `selected_extension_ids`. No `extension_selection_log` rows at initial selection.
- **`admin-select-extensions` (new, flat user-invocable admin skill).** Pre-attach add/remove of an already-bound blueprint's allowed extensions only. Calls the shared procedure, runs the write-time boundary check, mutates `selected_extension_ids`, and appends exactly one `extension_selection_log` row per applied change. Refuses at/after the boundary.

## Non-Goals

- No composition/walk logic (owned by `05p-walk-composition`).
- No verify checks: per-id format, dangling-id resolution, registry-wide validation, and the duplicate-`extension_id`-across-boundaries check are owned by `06s-verify-gates` / `framework:verify`.
- No new `extension-resolution.ts` (or any new TypeScript primitive) in this leaf; the manifest-description read is prompt-native inside the shared procedure.
- No state-schema migration; no broadening of `admin-select-blueprint`'s one-time blueprint-binding effects.
- The mini-blueprint mechanism (`admin-design-mini-blueprint`, `mini-blueprint-plan.md`) is referenced in the refusal message, never modified.
- No re-implementation of the 05p boundary predicate; it is quoted and consumed.

## Deliverables

1. `.claude/skills/_shared/subroutines/mapping/extension-selection.md` — shared common-core procedure (new).
2. `.claude/skills/admin-select-blueprint/SKILL.md` — extended with the post-binding up-front ask (edit).
3. `.claude/skills/admin-select-extensions/SKILL.md` — new flat admin skill (new).
4. Targeted test coverage for selection-field validity, phase-advancement preservation, delta-only log semantics, and skill-shape scan coverage of the new skill + shared procedure.
5. Cross-leaf coordination records (duplicate-`extension_id` v1 requirement; delta-only log semantics; the 05p predicate recorded identically in both 04p and 05p plans).

## Judge Synthesis

Both consultants converged on the spine the planning brief locked: split surfaces, one shared home, write-time refusal, delta-only log, offered-extensions-only, and the `admin-design-mini-blueprint` escape hatch. The implementation round resolved the remaining execution-shape questions on evidence, with no decision fork left for the operator.

- **Shared-home placement — resolved to `_shared/subroutines/mapping/`.** Claude's independent position vaguely named `.claude/shared/`; both rebuttals rejected it. `.claude/shared/` holds assets/catalogs (backgrounds, logos, section catalogs), while `.claude/skills/_shared/subroutines/` is the shared-procedure home, and `mapping` is a live partition (`goal-to-gtm.md`). Claude conceded; Codex hardened the point. Adopted: `.claude/skills/_shared/subroutines/mapping/extension-selection.md`.
- **Shared-home factoring — resolved to common-core-only (Claude's refinement).** Codex framed the shared doc with two call shapes (`initial selection` / `pre-attach delta`). The skill-shape contract states a subroutine "owns one specific execution procedure" (`.claude/workflow/skill-shape-contract.md`), and a procedure that branches its write semantics on which caller invoked it is the flag-switches-logic shape the framework keeps out of single procedures. Adopted Claude's factoring: the shared doc owns only the genuinely common core; each skill owns its own thin distinct step (blueprint writes the set with no log rows; extensions runs the boundary check and appends one log row per delta). One shared truth, no mode flag, both lifecycle moments preserved — which is exactly Codex's stated intent.
- **Extension-manifest read — resolved to prompt-native, no new TS.** Claude's independent position made a missing extension resolver its highest risk and pushed a new `extension-resolution.ts`; Claude withdrew it on rebuttal and Codex independently reached the same place. For 04p's offer presentation a prompt-native read of `.claude/extensions/<id>/extension.yaml` inside the shared procedure is sufficient, and the registry is inert until a fixture lands. What survives is a coordination note (not a primitive): `05p` and `06s` also resolve ids against the registry, so one agreed manifest-read convention is recorded so no leaf hand-rolls its own reader.
- **Boundary predicate — resolved to quote-verbatim, checkpoint-inclusive.** Claude's "not yet frozen" framing was over-cautious; the predicate substance is already defined by 05p's synthesized plan. Adopted Codex's quoted form: an `after_phase` is passed once it is phase-complete — log registered, deterministic verification passed, required shared-output promotion done, **and** checkpoint-gate approval when the anchor phase is checkpointed. The checkpoint clause matters: a "log + verification only" reading would close the add/remove window too early. Pinning the exact consumed signature and recording it identically in both 04p and 05p plans remains a pre-execution coordination item (WS4).
- **Fixture-gated proof — resolved to mechanism-complete now / integration-proven at 07s.** Both agree the registry is inert today (`.claude/extensions/README.md`), so the mechanism is buildable and validatable against a temporary/fixture-shaped manifest now, but the real grouped-offer and resume proofs complete only when `07s-fixture-extension` supplies a registry entry. Acceptance is split accordingly.
- **State-write confirmation — resolved to confirm, minimal touch.** `admin-select-blueprint`'s illustrative state block names `active_skill`, while `state-workspace.schema.yaml` requires `active_agent`/`blocked`/`last_updated`. Execution must confirm the actual schema-governed workspace runtime `state.md` and write `selected_extension_ids` there; if the skill's state-write prose is stale against the validator, update only the touched write recipe enough that the extension fields land, without widening into a schema migration.
- **Verification surface — resolved to Codex's concrete tests.** Adopt the existing tests scoped to this leaf's behavior; registry-wide/dangling enforcement stays on `06s`.

Through the implementation lenses: Intent and Systems favor the split with a single shared core; DRY is satisfied by the one named home plus reuse of `blueprint-resolution.ts`; Security favors no blueprint-copy/config/phase-reset blast radius on a state-only delta; QA/Scale are neutral. No lens favors a different shape.

## Decision

1. **Shared home:** `.claude/skills/_shared/subroutines/mapping/extension-selection.md`, owning only the common core (resolve blueprint via `blueprint-resolution.ts` -> read `extension_points[]` -> resolve manifest `description` -> restrict to allowlist -> single validated state-write recipe). No initial/delta mode switch inside it.
2. **Up-front ask:** extend `admin-select-blueprint` after its existing binding steps; write `selected_extension_ids`, no log rows.
3. **Add/remove:** new flat `admin-select-extensions` skill; write-time boundary check, one `extension_selection_log` row per applied delta.
4. **Manifest read:** prompt-native inside the shared procedure; no new TypeScript primitive; record the one-convention coordination note for 05p/06s.
5. **Boundary predicate:** consume 05p's checkpoint-inclusive predicate verbatim; pin the exact signature and record it identically in both plans before execution.
6. **Acceptance split:** mechanism-complete in 04p (validatable against a temporary fixture); end-to-end grouped-offer + resume proven at `07s`.
7. **State target:** confirm the schema-governed workspace `state.md`; minimal touch only if the existing write recipe is stale.
8. **Verification:** Codex's concrete test list, scoped to this leaf; registry-wide/dangling checks stay on `06s`.

## Risks

1. **Flat-skill consumption of a `_shared/subroutines/` doc (confirm at execution).** The skill-shape contract blesses *subroutine* -> `_shared/subroutines/<partition>/<name>.md` consumption; both target skills are flat with no `## Subroutines` catalog. The contract neither blesses nor forbids a flat `SKILL.md` reading that doc (`.claude/workflow/skill-shape-contract.md`). Smallest safe path: adopt `_shared/subroutines/mapping/extension-selection.md` as the nearest existing shared-procedure home and have each flat skill read it as a plain shared markdown procedure; do **not** invent a parallel `.claude/shared/` location. Verification: `scan-skill-shape.ts` does not flag the new skill/shared procedure.
2. **Predicate signature pin (cross-leaf barrier).** WS4/WS5 final wiring depends on 05p publishing the exact consumed signature; everything else proceeds independently. Fix: gate only the final refusal wiring on the recorded shared signature. Verification: both 04p and 05p implementation plans cite the identical signature string, including the checkpoint clause.
3. **State-file/schema field-set divergence (confirm, do not migrate).** `admin-select-blueprint` writes `mode/blueprint/phase/current_phase_index/active_skill`; the schema requires `mode/phase/active_agent/blocked/last_updated` plus the selection fields. Confirm which physical `state.md` the validator governs and that the ask writes the new fields there, so they pass validation. Confirmation item, not a divergence this leaf resolves.
4. **No-proof-until-fixture (schedule, not correctness).** The live grouped-offer and resume proofs cannot run against an empty registry. Fix: acceptance is split (mechanism-complete now, integration-proven at 07s); do not declare the leaf done on an unprovable criterion.
5. **`recorded_at` timestamp source.** Log rows require ISO8601 `recorded_at`. The skill is a prompt; it must obtain the real current time at write, not invent one. Name the timestamp source in `admin-select-extensions`.
6. **Refusal must be terminal.** Post-boundary add/remove is a final refusal message, not a silent no-op or partial write. Each delta either applies fully (pre-boundary) or refuses with the named escape hatch — no half-write, no swallowed condition.
7. **Manifest-read drift across leaves.** 04p/05p/06s all resolve ids against the registry; if each hand-rolls a read, three parallel readers grow. Fix: record one agreed manifest-read convention. Verification: a grep across the three leaves' deliverables shows one read convention, not three ad-hoc ones.

## Ordered Execution Structure

Build in dependency order so the shared contract exists before either consumer, and so the fixture-gated tail never blocks the core.

### Step 1 — Shared selection procedure (WS3), first

- [x] Create `.claude/skills/_shared/subroutines/mapping/extension-selection.md`.
- [x] It owns only the common core: resolve the active blueprint via `resolveBlueprint` (`.claude/hooks/infrastructure/blueprint-resolution.ts`); read `extension_points[]` (`.claude/schemas/blueprint.schema.yaml`); resolve each offered id's manifest `description` prompt-natively from `.claude/extensions/<id>/extension.yaml` (`.claude/schemas/extension.schema.yaml`); restrict candidates to the blueprint's allowlist; define the one validated state-write recipe (coherent `state.md` frontmatter rewrite, never per-field string surgery).
- [x] It carries **no** initial/delta mode switch and **no** caller-branching write semantics.
- [x] Confirm flat-skill consumption against `scan-skill-shape.ts` (Risk 1); keep this as the only shared home (no `.claude/shared/` location).

### Step 2 — Up-front ask in `admin-select-blueprint` (WS1)

- [x] After the existing blueprint-binding steps (copy blueprint -> `/.spec/schema.md`, flip `/.spec/config.md` to `mode: blueprint`, write execution state), append the ask section invoking the Step-1 procedure.
- [x] Present offers grouped by `after_phase`, each showing id + manifest `description`; accept yes/no per offer, default no; never offer an id absent from `extension_points[]`.
- [x] Write accepted ids to `selected_extension_ids` in the schema-governed workspace `state.md`; write **no** `extension_selection_log` rows here (Decision 5).
- [x] Preserve every existing guarantee in the skill's `## Must Not` / `## Ownership`: no workspace activation/switching, no duplicate-slug guessing, no root-sentinel `mode:` writes, blueprint-copy/config-flip/phase-init unchanged.
- [x] Confirm the state-write target matches the validator (Risk 3); minimal touch to the write recipe only if its illustrative block is stale (`active_skill` vs `active_agent`/`blocked`/`last_updated`).

### Step 3 — New `admin-select-extensions` skill (WS2)

- [x] Author a flat user-invocable admin skill (`disable-model-invocation: true`, `user-invocable: true`), mirroring `admin-select-blueprint`'s front-matter and Step-0 guard shape; no `## Subroutines` catalog.
- [x] Step 0: require an active workspace and an already-bound blueprint; stop with a clear message otherwise.
- [x] Call the Step-1 procedure to resolve the blueprint and restrict candidates to its `extension_points[]` ids.
- [x] `add`: append id to `selected_extension_ids` if absent, then append one `extension_selection_log` row `{action: add, extension_id, recorded_at}`.
- [x] `remove`: drop id from `selected_extension_ids`, then append one row `{action: remove, extension_id, recorded_at}`.
- [x] Name the real ISO8601 `recorded_at` timestamp source (Risk 5).
- [x] `## Must Not`: never copy a blueprint, never write `/.spec/schema.md`, never flip `/.spec/config.md` mode, never move the active phase.

### Step 4 — Boundary predicate + refusal gate (WS4/WS5)

- [x] In `admin-select-extensions`, re-read `state.md` and re-resolve the blueprint immediately before the write; evaluate the 05p predicate against freshly-read state (write-time, never prompt-time).
- [x] Quote the 05p predicate verbatim into both the execution plan and the skill: An attach point is passed when its `after_phase` is phase-complete under the normal phase lifecycle: execution log registered, deterministic deliverable verification passed, required shared-output promotion done, and checkpoint-gate approved when the anchor phase carries `checkpoint: true`. (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`; `.claude/workflow/orchestrator/state-and-modes.md`).
- [x] Pin the exact consumed signature at execution-planning time and record it identically in both 04p and 05p implementation plans before final wiring.
- [x] At/after the boundary: terminal refusal message naming `admin-design-mini-blueprint` as the post-attach-point upgrade path; verify `mini-blueprint-plan.md` is unmodified.

### Step 5 — Cross-leaf coordination records (WS7)

- [x] Record the duplicate-`extension_id` v1 requirement for `06s`/`framework:verify` (the blueprint validator covers duplicate `after_phase`, not duplicate `extension_id`, per `.claude/schemas/blueprint.schema.yaml`).
- [x] Record the delta-only log semantics so `06s` expects no initial-selection log row.
- [x] Record the one agreed manifest-read convention so 04p/05p prose and 06s's check do not drift (Risk 7).

### Step 6 — Resume proof, fixture-gated (WS6)

- [ ] Author the named re-read path: a fresh session re-reads `selected_extension_ids`/`extension_selection_log` from workspace `state.md` via the startup/resume runbook (`.claude/workflow/orchestrator/state-and-modes.md`; `.claude/workflow/templates/workspace-state-template.md`).
- [ ] Mark the live end-to-end grouped-offer + resume proof as exercised during `07s-fixture-extension` (registry inert today, `.claude/extensions/README.md`); state the dependency rather than claiming a proof that cannot run yet.

### Step 7 — Targeted verification

- [x] `bun .claude/hooks/tests/test-blueprint-extension-points.ts`
- [x] `bun .claude/hooks/tests/test-validate-mode-source.ts`
- [x] `bun .claude/hooks/tests/test-phase-advancement.ts` (selection fields preserved across phase advancement)
- [x] `bun .claude/hooks/scripts/scan-skill-shape.ts` (new skill + shared procedure)
- [x] `bun issues/.scripts/lifecycle.ts --self-test`
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` if any `.ts` is touched (none planned).
- [x] Add/extend tests for delta-only log semantics (initial yes answers produce no log row; each pre-attach delta produces exactly one row).

## Review Addendum

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready (control-root state at review time; no lifecycle transition applied during implement-issue QA pass)
- Merge readiness: ready for independent check; not D-merge-ready before check-issue.
- Summary: QA's required cross-leaf predicate pin is complete; no required fix item remains open.

#### Fix Checklist
- [x] Record the exact consumed attach-point predicate string identically in both the 04p and 05p implementation plans before treating final refusal wiring as complete.

## Regression Checklist

- [x] `admin-select-blueprint`'s one-time effects (copy blueprint -> `/.spec/schema.md`, flip `/.spec/config.md` mode, write execution state) are unchanged and still run exactly once.
- [x] No new workspace activation/switching, duplicate-slug guessing, or root-sentinel `mode:` writes introduced.
- [x] Initial selection writes `selected_extension_ids` only; no `extension_selection_log` rows at initial ask.
- [x] Each pre-attach delta appends exactly one log row; no duplicate or missing rows.
- [x] Neither surface ever offers an id absent from the active blueprint's `extension_points[]`.
- [x] Post-boundary add/remove refuses terminally and names `admin-design-mini-blueprint`; `mini-blueprint-plan.md` byte-unchanged.
- [x] Phase advancement preserves `selected_extension_ids`/`extension_selection_log`.
- [x] The shared procedure is the single home; no duplicated resolve/read/write block in either skill and no `.claude/shared/` placement.
- [x] All state writes pass `state-workspace.schema.yaml` validation via the existing validated write path.

## Rollout Notes

- The mechanism is buildable and unit-validatable now against a temporary/fixture-shaped manifest; the live grouped-offer presentation and resume proof complete at `07s-fixture-extension`.
- Final refusal wiring (Step 4) is gated on the 05p predicate signature being pinned and recorded in both plans; Steps 1-3, 5 proceed independently of that barrier.
- No new TypeScript is planned; if execution discovers a genuine shared programmatic need, homing `extension-resolution.ts` is a separate cross-leaf decision, not a unilateral 04p add.

## Done Means

Blueprint selection asks the extension questions up front and records the answers in `selected_extension_ids`; a separate `admin-select-extensions` skill lets the operator add/remove allowed extensions before the attach point (logging each change) and refuses afterward pointing at the mini-blueprint path — all sharing one resolve/read/write home at `_shared/subroutines/mapping/extension-selection.md` that resolves the blueprint via `blueprint-resolution.ts`, with selections surviving resume. Mechanism-complete here; end-to-end proven at `07s`.

## Grounding Anchors

- `.claude/skills/admin-select-blueprint/SKILL.md`
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
- `.claude/hooks/infrastructure/blueprint-resolution.ts`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/schemas/extension.schema.yaml`
- `.claude/extensions/README.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/state-and-modes.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/hooks/tests/test-blueprint-extension-points.ts`
- `issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`

## Doc/Code Tensions

- The skill-shape contract grants *subroutines* the right to read `_shared/subroutines/<partition>/<name>.md` (line 40), but `admin-select-blueprint` and `admin-select-extensions` are flat skills with no `## Subroutines` catalog; flat-skill consumption of a `_shared/subroutines/` doc is neither blessed nor forbidden by the contract. Resolution: adopt `_shared/subroutines/mapping/extension-selection.md` as the nearest existing shared-procedure home, consumed by both flat skills as a plain shared markdown procedure; confirm against `scan-skill-shape.ts` at execution; never create a parallel `.claude/shared/` location. (diverged)
- `admin-select-blueprint`'s illustrative state block names `active_skill`, while `state-workspace.schema.yaml` requires `active_agent`/`blocked`/`last_updated` plus `selected_extension_ids`/`extension_selection_log`. The execution plan confirms the schema-governed write surface before adding fields and touches the write recipe only if stale, without a schema migration. (diverged)
- `blueprint.schema.yaml` documents `framework:verify` coverage for duplicate `after_phase` but not duplicate `extension_id` across boundaries; the v1 unique-id requirement is an unhomed check recorded as a coordination item for `06s`. (confirmed gap)
- `.claude/extensions/README.md` states the registry is inert until extension-aware verification is wired, so the live grouped-offer and resume proofs are gated on `07s-fixture-extension`; acceptance is split mechanism-complete / integration-proven. (confirmed)

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Both implementation consultant files written (independent positions + rebuttal addendums); leaf reached `I-synth`.
- 2026-06-14: Implementation synthesis written. No decision fork: shared home resolved to `_shared/subroutines/mapping/extension-selection.md` (common-core only, no mode switch); manifest read prompt-native (no new TS); 05p checkpoint-inclusive predicate consumed verbatim; acceptance split mechanism-complete/07s; verification adopts Codex's concrete test list. Open confirmation items recorded (flat-skill `_shared` consumption; state-write surface; predicate-signature pin). State stays `I-synth` pending operator approval to execute.
- 2026-06-14: Codex QA review found one required cross-leaf coordination fix; Codex recorded the exact consumed attach-point predicate string identically in the selection skill plus 04p and 05p implementation plans, then re-verified the shared procedure home, flat-skill consumption, state-write field names, offered-extensions-only wording, delta-only logs, terminal post-boundary refusal naming `admin-design-mini-blueprint`, timestamp source, reference-index coverage, and no mini-blueprint behavior changes.
