# Implementation Brief — switch-workspace-blueprint (blueprint call/return)

## Inherited Intent Snapshot

- **Requested change:** Implement the approved blueprint call/return mechanism (`planning/plan.md` Decision §1–§8): one optional `invokes_blueprint:` blueprint phase field, one nullable root-sentinel `blueprint_call:` frame, the `blueprint-call.md` runbook plus Runbook Trigger Map row, one startup consistency rule, `framework:verify` coverage, and the identical opt-in post-deploy SEO tail on the three website builders.
- **Execution outcome sought:** All surfaces land additively. Every existing blueprint and both callees (`seo/technical-seo-audit`, `website/technical-seo-fix`) validate unchanged; `bun run framework:verify` is green; the new verify lane statically rejects unresolved targets, nested calls, parallel-mixed calls, and non-manual call phases.
- **Why this implementation matters now:** Planning closed with a converged **go**; today nothing connects the end of a website build to the Technical SEO Audit except manual operator re-activation.
- **Constraints and exclusions:** Zero changes to `hook-state.ts` advancement paths or any hook enforcement decision path; no `workflow_state` extension; no `state-workspace.schema.yaml` change; callees referenced, never modified; one level of call/return, no nesting; no new phase-kind, gate class, or mode. Two narrow scope additions are explicitly ruled in under `### Scope Rulings`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approves this brief (`I-synth → I-ready`); execution then follows `## Ordered Execution Structure` top to bottom.

## Implementation Scope

Nine concrete surfaces, all additive:

1. `.claude/schemas/blueprint.schema.yaml` — declare the `invokes_blueprint` phase item field (Decision §1).
2. `.claude/schemas/state-root.schema.yaml` — add nullable `blueprint_call:` object; bump `version: "1.0.0"` → `"1.1.0"` (Decision §2).
3. `.claude/workflow/.spec-template/orchestrator/state.md` — the byte-for-byte new-sentinel seed: stamp `_schema_version: "1.1.0"`, seed `blueprint_call: null`. Secondary doc-consistency touch: the root-activation example in `.claude/workflow/templates/state-template.md` (documentation, not a seed).
4. `.claude/hooks/infrastructure/phase-actor.ts` — two additive lines: optional `invokes_blueprint?: string` on `ParsedPhase` and its pass-through in the `parseBlueprintPhases()` literal (see `### Scope Rulings`).
5. `.claude/hooks/tests/test-blueprint-call-refs.ts` (new) — the call-reference verify lane, wired into `hooks:selftest` in `package.json`; plus parser-field carry-through coverage modeled on `test-browser-packs-phase-field.ts`.
6. `.claude/workflow/orchestrator/blueprint-call.md` (new) — the 8-step drive rule (Decision §3) hardened with the frame-write `_schema_version` stamp and post-activation frame re-verify; Runbook Trigger Map row in `.claude/workflow/orchestrator.md`.
7. `.claude/workflow/orchestrator/startup.md` — one numbered Resume Gate step: non-null `blueprint_call` consistency check (Decision §4).
8. `.claude/skills/admin-activate-workspace/SKILL.md` — one sentence requiring preservation of unrelated root-sentinel fields, including `blueprint_call:` (see `### Scope Rulings`).
9. Three builders — `national-brand-website.md`, `local-business-website.md`, `ecommerce-website.md` — identical 3-phase tail after `analytics-apply-execute`; three coordinated touches each (frontmatter phases, numbered phase table, Phase Contracts rows).

### Scope Rulings

Two additions sit outside the planning surface list. Both are ruled **in scope** here, with the reasoning recorded so a reviewer can check them against the pinned Non-Goal:

- **`ParsedPhase` pass-through (`phase-actor.ts`).** Justified as verifier/parser DRY reuse, **not** as a runtime trigger: the Runbook Trigger Map is prompt-native and no runtime decision path consumes `ParsedPhase.invokes_blueprint`. Without the pass-through, the call-refs test must reparse raw frontmatter and can drift from `parseBlueprintPhases()` — the duplicate-interpretation failure this framework's test lane exists to avoid (`test-blueprint-pack-refs.ts` precedent). The Non-Goal's teeth are advancement and enforcement *decision paths*; an inert parsed field read only by tests changes neither. Any future change that makes a hook decision path read this field re-opens the Non-Goal and requires a new planning round.
- **`admin-activate-workspace` preservation sentence.** The skill owns `workspace:` in the root sentinel and rewrites the file whole; planning's top dependency is that this write must not drop the frame. Deterministic old-vs-new drop detection at PreToolUse would be new hook enforcement — pinned out. One sentence in the skill's owned-fields wording is the smallest root-cause fix; leaving it silent would leave the top frame-preservation risk as operator memory.

## Non-Goals

Inherited pinned set, restated as execution guards:

- No changes to `hook-state.ts` advancement paths or any hook enforcement decision path. The `phase-actor.ts` touch is bounded by the scope ruling above.
- No `workflow_state` enum extension; no reuse of `awaiting_operator_resume` for the excursion.
- No `state-workspace.schema.yaml` change — the frame lives only in the root sentinel.
- No modification of `technical-seo-audit`, `technical-seo-fix`, `shared-promotion.ts`, or any callee checkpoint.
- No nesting / call stack; no structured `invokes_blueprint` object shape (string only).
- No new skill; no new phase-kind, gate class, or mode; no migration script for live sentinels (they ride compatibility mode until the first frame write stamps them forward).
- No `extension-system` coupling beyond a cross-reference in the runbook.

## Deliverables

- Two schema edits (`blueprint.schema.yaml`, `state-root.schema.yaml` @ 1.1.0).
- Updated sentinel seed (`.spec-template/orchestrator/state.md` @ 1.1.0 with `blueprint_call: null`) and the matching root-activation example in `templates/state-template.md`.
- `ParsedPhase.invokes_blueprint` pass-through (two lines).
- New `test-blueprint-call-refs.ts` in `hooks:selftest`: pattern conformance, target resolution, static no-nesting, parallel exclusion, manual-shape, parser carry-through, and the validator fixtures listed in `## Regression Checklist`.
- New runbook `blueprint-call.md` + Trigger Map row + startup Resume Gate step.
- One preservation sentence in `admin-activate-workspace/SKILL.md`.
- Three builder tails × three touches each.
- Green `bun run contracts:verify`, `bun run hooks:verify`, `bun run framework:verify`.

## Risks

1. **Compatibility-mode masking (highest leverage).** A sentinel still stamped `1.0.0` that gains a frame is validated in compatibility mode — warnings only, field checks skipped (`validate-yaml-frontmatter.ts:214-223`). Exactly the write the design hinges on would never be validated on any live project. Mitigation: the runbook's frame-write step stamps `_schema_version: "1.1.0"` in the same operation, and a fixture asserts that a 1.0.0-stamped sentinel carrying a frame yields the compatibility warning, not a pass.
2. **Frame dropped by sentinel rewrite.** `admin-activate-workspace` rewrites the sentinel whole mid-excursion. Protection stack: the skill's preservation sentence (root cause), the runbook's post-activation frame re-verify (detection), the startup consistency rule (repair). Residual risk is prose-discipline, not machinery — stated plainly in `## Rollout Notes`.
3. **Skill-shaped call phase racing the runbook.** If an author puts `invokes_blueprint:` on a non-manual phase, posttool advancement races the runbook's restore. Closed statically by the manual-shape assertion in `test-blueprint-call-refs.ts` (fail any `invokes_blueprint` phase without `skill: manual`).
4. **Phase Contracts row authoring.** Rows are parsed, not prose; malformed rows fail `contracts:verify`. Author against the `contracts-verify.ts` parser and run `bun run contracts:verify` after each builder edit, not once at the end. `seo-fix-call`'s return-gate row uses existing blocking-row vocabulary: `blocks_at_kind: checkpoint`.
5. **Doc-only drive rule.** Excursion correctness is orchestrator-discipline plus startup repair, deliberately not hook-enforced — the accepted planning posture. The implementation must not quietly compensate by adding enforcement.

## Ordered Execution Structure

Schema first so every later artifact validates as it lands; verify lane before builder edits so the new checks gate the tail authoring.

### Step 1 — Schema surfaces

- [x] `blueprint.schema.yaml`: declare `invokes_blueprint` in phase `item_fields` exactly per Decision §1 — `type: string`, `required: false`, `pattern: "^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$"`, description referencing `workflow/orchestrator/blueprint-call.md`. The existing validator enforces patterns on string item fields with no code change.
- [x] `state-root.schema.yaml`: add `blueprint_call:` as `type: object`, `nullable: true`; bump `version: "1.1.0"`; document the eight frame fields (`caller_workspace`, `caller_blueprint`, `caller_phase`, `caller_phase_index`, `callee_workspace`, `callee_blueprint`, `opened_at`, optional `call_context`) and the validator's shallow-object limit in the field description, mirroring the in-schema documentation precedent.

### Step 2 — Sentinel seed + doc touch

- [x] `.spec-template/orchestrator/state.md`: frontmatter becomes `_schema_version: "1.1.0"` and gains `blueprint_call: null` (currently stamps `"1.0.0"` with no frame field).
- [x] `templates/state-template.md`: extend the root-activation example to show `blueprint_call: null` so the format documentation matches the seed. Documentation touch only — this file seeds nothing.

### Step 3 — Parser carry-through + parser tests

- [x] `phase-actor.ts`: add optional `invokes_blueprint?: string` to `ParsedPhase` and carry it through the `parseBlueprintPhases()` object literal. Two additive lines; no runtime reader (scope ruling above).
- [x] Parser-field tests modeled on `test-browser-packs-phase-field.ts`: carry-through when present, absence behavior, non-string handling. These live in `test-blueprint-call-refs.ts` (step 4) unless splitting them beside the browser-pack test proves cleaner during authoring.

### Step 4 — Call-reference verify lane

- [x] Author `.claude/hooks/tests/test-blueprint-call-refs.ts` mirroring `test-blueprint-pack-refs.ts`'s unit-plus-production shape (synthetic cases + enumeration of all production blueprints via `listAvailableBlueprints()`/`parseBlueprintPhases()`):
  - [x] Pattern conformance of every `invokes_blueprint` value.
  - [x] Target resolution: every value resolves to `.claude/workspaces/<pkg>/blueprints/<name>.md`.
  - [x] Static no-nesting: no blueprint referenced by any `invokes_blueprint` itself contains `invokes_blueprint` phases.
  - [x] Parallel exclusion: `invokes_blueprint` never combines with `parallelizable: true` or `parallel_with`.
  - [x] Manual-shape: every `invokes_blueprint` phase carries `skill: manual`.
- [x] Wire into the `hooks:selftest` chain in `package.json`.

### Step 5 — Runbook + Trigger Map + startup

- [x] Author `.claude/workflow/orchestrator/blueprint-call.md` with the 8-step drive rule from Decision §3, hardened with: the frame write stamps `_schema_version: "1.1.0"` in the same operation; the cross-workspace activation step re-verifies the frame immediately after `admin-activate-workspace` returns; the merge-signal sequencing constraint (restore only after final-phase git signal handling settles); the abort rule; the skip path; cross-references to the mini-blueprint runbook (sibling suspend/resume lane) and the `extension-system` boundary.
- [x] Add the Runbook Trigger Map row in `orchestrator.md`: trigger "current phase carries `invokes_blueprint:`".
- [x] Add the startup consistency rule as a numbered Resume Gate step in `startup.md`: on non-null `blueprint_call`, verify the callee workspace's active blueprint matches `callee_blueprint` and the caller fields resolve; halt-and-repair on mismatch, same posture as the existing state/blueprint disagreement rule.

### Step 6 — Preservation sentence

- [x] `admin-activate-workspace/SKILL.md`: one sentence in the skill's owned-fields/must-not wording requiring preservation of unrelated root-sentinel fields, including `blueprint_call:`, when rewriting `/.spec/orchestrator/state.md`.

### Step 7 — Builder tails (three coordinated touches per builder)

For each of `national-brand-website.md`, `local-business-website.md`, `ecommerce-website.md`:

- [x] Frontmatter: append the identical 3-phase tail from Decision §6 after `analytics-apply-execute` — `seo-audit-offer` (manual, checkpoint, actor user), `seo-audit-call` (manual, no checkpoint, actor system, `invokes_blueprint: seo/technical-seo-audit`), `seo-fix-call` (manual, checkpoint, actor system, `invokes_blueprint: website/technical-seo-fix`).
- [x] Numbered phase table in the body: three rows continuing each builder's numbering — offer manual/user/Yes, audit-call manual/system/No, fix-call manual/system/Yes.
- [x] Phase Contracts: three rows per builder; `seo-fix-call`'s row is a blocking row with `blocks_at_kind: checkpoint` naming the return gate; its checkpoint presentation content is the excursion summary (applied/deferred fixes, consumer record).
- [x] Run `bun run contracts:verify` after the builder edits.

### Step 8 — Full verification

- [x] `bun run hooks:typecheck` clean after the `phase-actor.ts` touch.
- [x] `bun run contracts:verify` clean, with existing backlink-portfolio warnings.
- [ ] `bun run hooks:verify` and `bun run framework:verify` all green. Both currently fail at the unrelated browser-pack doc parity error documented in the Review Addendum.
- [x] Confirm both callees and all pre-existing blueprints validate unchanged (the field is `required: false`; the validator checks only declared fields).

## Review Addendum

- 2026-06-11 implementation QA pass: Carson reviewed the diff against this plan and found no code-contract blockers. Process findings were that the two new deliverable files were untracked and lifecycle state was still `I-ready`; the new files are now staged/tracked in the implementation worktree, and lifecycle advancement is handled by the final transition.
- Verification gap: focused implementation checks pass, but `bun run hooks:verify` and `bun run framework:verify` still stop at an unrelated browser-pack doc parity failure in `.claude/skills/_shared/subroutines/connectors/browser-automation.md:71` (`render_pdf` is published as an unknown canonical op). The failing surface is outside this issue diff.

## Regression Checklist

- [x] Fixture: a 1.1.0-stamped sentinel with an open `blueprint_call` frame passes validation.
- [x] Fixture: a 1.0.0-stamped sentinel carrying a frame yields the compatibility-mode warning, not a pass (proves the masking risk and the stamp rule's necessity).
- [x] Fixture: a malformed frame (non-object `blueprint_call`) on a 1.1.0 sentinel fails validation.
- [x] Fixture: a blueprint whose call target itself contains `invokes_blueprint` fails no-nesting.
- [x] Fixture: an `invokes_blueprint` phase without `skill: manual` fails manual-shape.
- [x] Fixture: an `invokes_blueprint` phase with `parallelizable: true` or `parallel_with` fails exclusion.
- [x] Fixture: an unresolved call target (no such `<pkg>/<blueprint>.md`) fails resolution.
- [x] Parser: `invokes_blueprint` carries through `parseBlueprintPhases()`; absent field stays absent; existing parsed fields unchanged (`test-phase-actor.ts` still green).
- [x] All pre-existing blueprints and both callees validate unchanged; no Phase Contracts regressions in unedited blueprints.
- [x] `seo-fix-call` checkpoint rides the existing `resolveCheckpointGate('approve') -> advancePhase()` path; `test-phase-advancement.ts` now points the final-phase case at the new final phase and remains green.

What is deliberately *not* claimed testable: LLM write behavior in `admin-activate-workspace` is prose-disciplined, not deterministically testable. The testable surface is the validator (frame-bearing sentinel accepted/rejected correctly) plus the static call-refs checks; the preservation guarantee rests on the protection stack in Risk 2.

## Rollout Notes

- **Live projects need no migration.** Existing sentinels stay at `1.0.0` and validate in compatibility mode untouched. The first frame write stamps `_schema_version: "1.1.0"` forward per the runbook; from then on the sentinel is fully validated.
- **Frame preservation is a discipline guarantee, not a machine guarantee.** The skill sentence, the runbook re-verify, and the startup rule are the stack; if a frame is ever found dropped, repair via the startup halt-and-repair posture and treat it as a prose-discipline defect in the skill wording, not cause for new hook enforcement.
- **Abort path:** operator abandonment mid-excursion restores the caller per the runbook, records the excursion as aborted, and leaves the callee workspace parked where it stopped — durable and independently finishable.
- **Skip path:** declining at `seo-audit-offer` advances through both call phases as skipped manual phases in Recent-Actions; the builder completes normally.
- Optional non-blocking follow-up (inherited): `admin-project-status` reporting "in excursion for <caller>".

## Done Means

All nine surfaces landed additively; `test-blueprint-call-refs.ts` green in `hooks:selftest`; the three builders carry the validated opt-in SEO tail; both callees and every pre-existing blueprint validate unchanged; `bun run framework:verify` green; zero hook advancement or enforcement code changed beyond the two-line inert `ParsedPhase` pass-through ruled in scope.

## Grounding Anchors

- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/state-root.schema.yaml`
- `.claude/workflow/.spec-template/orchestrator/state.md`
- `.claude/workflow/templates/state-template.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/startup.md`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/hooks/infrastructure/ensure-spec-exists.ts`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/hooks/posttool/posttool-core.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/tests/test-blueprint-pack-refs.ts`
- `.claude/hooks/tests/test-browser-packs-phase-field.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/admin-activate-workspace/SKILL.md`
- `.claude/skills/admin-project-init/SKILL.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `package.json`

## Doc/Code Tensions

- **Compatibility mode vs the frame's validation (load-bearing, resolved by design):** the validator skips field checks when a document's `_schema_version` is older than the schema's (`validate-yaml-frontmatter.ts:214-223`). Without a stamp rule, every frame write on a live 1.0.0 sentinel would dodge validation forever. Resolved: the runbook's frame write stamps the version forward in the same operation; a regression fixture pins the masking behavior.
- **Template naming vs template roles (resolved):** `templates/state-template.md` reads like a seed but is state-format documentation linked from `orchestrator.md`; the byte-for-byte new-sentinel copy source is `.spec-template/orchestrator/state.md` (`admin-project-init/SKILL.md`; `ensure-spec-exists.ts`). The seed gets the real edit; the doc gets a consistency touch.
- **`ParsedPhase` closed type (consistent, drives the design):** `parseBlueprintPhases()` builds a typed literal and drops undeclared fields, so schema-declared fields are invisible to the parsed lane until explicitly carried through — why step 3 exists and why skipping it would force a second parse path.
- **Orchestrator docs vs hook-owned advancement (inherited from planning):** `orchestrator.md` narrates the orchestrator "advancing state," but deterministic advancement is hook-owned for checkpoint and skill phases; only manual-shaped phases are orchestrator-written. The runbook is authored against the hook-owned reality.

## Addendum Log

- 2026-06-11: Placeholder created during issue scaffold. Implementation planning begins after planning is approved.
- 2026-06-11 (synthesis): Brief rewritten as the merged execution plan from both independent implementation positions plus both rebuttal addendums. Convergent skeleton adopted; merged deltas: `_schema_version` stamp rule + compat-mode fixture, manual-shape verifier assertion, `.spec-template/orchestrator/state.md` as the real sentinel seed (with `templates/state-template.md` as a doc touch), `ParsedPhase` pass-through ruled in scope as verifier/parser DRY reuse, `admin-activate-workspace` preservation sentence ruled in scope, three-touch builder edits, `blocks_at_kind: checkpoint` return-gate row, concrete fixture list. No operator fork remained. Awaiting approval for `I-synth → I-ready`.
