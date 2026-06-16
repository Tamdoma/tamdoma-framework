# Seeded Issue

## User Intent Snapshot

The operator expects the deployment-prep phase to emit artifacts that the later bring-up and go-live phases can consume without hand-editing. Prep writes `deploy.yaml` and the handoff that drives bring-up; the operator should be able to push and dispatch without the next phase halting on a shape the previous phase produced.

## Observed Symptom

The bring-up run could not read its own prep artifacts until two prep-stage shape defects were fixed by hand:

1. **`deploy.yaml` carried a top-level `plan:` block** (an "operator reference; not consumed by the schema" section emitted by prep), but the reader validates against `project-deploy.schema.json`, whose top level is `additionalProperties: false`. The presence of `plan:` made the file fail schema validation, so bring-up could not load it. The block had to be deleted to proceed.
2. **The handoff placed `deploy_action` at the JSON top level**, but the deploy entrypoint reads `handoff.inputs.deploy_action` (`deploy-core.ts` startup / `SKILL.md` Startup step 3). The action was invisible until `deploy_action` was duplicated into `inputs`.

Both are mismatches between what prep (and the handoff convention) produce and what the consuming phase requires.

## Expected Behavior

Prep emits a `deploy.yaml` that validates against the same `project-deploy.schema.json` the consumers enforce — either by not writing keys the schema forbids, or by the schema explicitly allowing an ignored operator-reference section. Handoffs carry `deploy_action` in the exact location the skill reads (`inputs.deploy_action`), validated at authoring time. The prep→consume boundary is contract-checked so a prep artifact that a later phase cannot read is caught when prep runs, not when bring-up halts.

## Violated Intent

Phase outputs must satisfy the input contract of the phases that consume them. Emitting a `deploy.yaml` with a section the consumer's `additionalProperties: false` schema rejects, and authoring a handoff with the action key outside the read path, both break that contract silently — the failure surfaces only downstream, at mutation time, as an opaque read/validation halt.

## Why This Is Systemic

The schema, the prep emitter, and the handoff convention are shared framework surfaces. Any project whose prep emits the operator-reference `plan:` block inherits defect (1); any handoff authored with `deploy_action` at the top level inherits defect (2). The drift is in the contract definitions and the emitter/author conventions, not in one workspace's files.

## Broken Systemic Contract

Prep and consume disagree on two contracts: (a) the `deploy.yaml` shape — prep treats it as a human-extensible document while the consumer treats it as a closed schema (`additionalProperties: false`); (b) the handoff shape — the authoring convention and the reader's access path (`inputs.deploy_action`) are not pinned together, so a structurally valid-looking handoff is unreadable. Neither mismatch is detected at the producing step.

## Scope Of The Problem

- `project-deploy.schema.json` top-level `additionalProperties: false` versus prep emitting a `plan:` operator-reference block.
- The prep emitter (`prep/emit-deploy-config`) that writes the non-schema section.
- The handoff schema/convention for `deploy_action` placement versus the reader path `handoff.inputs.deploy_action` (`SKILL.md` Startup; `deploy-core.ts`).
- The validation timing: prep does not validate its own emitted `deploy.yaml` against the consumer schema, and handoff authoring does not assert the action is in the read path.

Out of scope: the liveness-root assumption and the build-trigger UUID recovery gap (separate seeds); the content of the operator-reference material itself (whether it should exist, vs where).

## Recommended Direction

1. Make prep validate the `deploy.yaml` it emits against `project-deploy.schema.json` before writing, so an unreadable artifact fails at prep time with a clear message.
2. Resolve the `plan:` tension deliberately: either stop emitting the operator-reference block into the schema-closed file (move it to a sibling doc), or extend the schema with an explicitly-ignored `plan` property — not leave it as silent drift.
3. Pin `deploy_action` to `inputs.deploy_action` in the handoff schema and validate it at authoring/dispatch, so a top-level-only action is rejected before dispatch.
4. Add a prep→consume contract check (or reuse the handoff-schema validation hook) that asserts prep outputs are loadable by the next phase.

## Acceptance Criteria

- A `deploy.yaml` emitted by prep loads and validates in bring-up and go-live with no hand-editing.
- Prep fails loudly at emit time if it would write a `deploy.yaml` the consumer schema rejects.
- A handoff with `deploy_action` only at the top level is rejected at authoring/dispatch with a clear message; the read path and the authored path are the same.
- The operator-reference material is either out of the schema-closed file or explicitly modeled, with no `additionalProperties` violation.

## Constraints And Exclusions

- Do not lose the operator-reference information; relocate or model it, do not silently drop it.
- Backward compatibility: existing valid `deploy.yaml` files and handoffs continue to load.
- This seed is the prep→consume artifact contract only; liveness and Workers Builds wiring are separate seeds.

## Sanitized Evidence Summary

- A prep-emitted `deploy.yaml` failed the consumer's closed schema because of a top-level operator-reference `plan:` block and had to be edited before bring-up could read it.
- A bring-up handoff was unreadable until `deploy_action` was moved/duplicated into `inputs`, the location the skill's startup actually reads.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`

## Field Findings (landing-pages Phase 21→22, 2026-06-15)

- The Phase 21 prep `deploy.yaml` included a `plan:` operator-reference block (routes, form-integration notes) that the Phase 22 reader rejected under `additionalProperties: false`; it was removed to proceed. The bring-up handoff carried `deploy_action` at the top level and had to have it added to `inputs` before the skill could resolve the action. Both were hand-fixed mid-run; the systemic fix is emit-time validation plus pinning the handoff action location.
