# Planning Brief — consume-schema-drift

Seed: `issues/consume-schema-drift.md`
Phase: `planning`
Issue root: `issues/open/consume-schema-drift/`

## User Intent Snapshot

- **Requested change**: Make the deploy prep→consume artifact boundary contract-checked so a prep-produced artifact that a later phase (bring-up/go-live) cannot read fails *at prep/author time* with a clear message, not downstream as an opaque halt.
- **Outcome sought**: A `deploy.yaml` and a deploy handoff emitted/authored by one phase load without hand-editing in the next phase.
- **Why this matters now**: A real run (landing-pages Phase 21→22, 2026-06-15) stalled twice and required mid-run hand-fixes — a `plan:` block in `deploy.yaml` that failed the consumer's closed schema, and a `deploy_action` placed at the JSON top level instead of `inputs.deploy_action` where the skill reads it.
- **Constraints and exclusions**: Do not drop operator-reference information — relocate or model it. Preserve backward compatibility for existing valid `deploy.yaml` files and handoffs. Liveness-root and Workers Builds UUID gaps are separate seeds and out of scope.
- **Decision trigger**: This brief is ready to advance when the two seed defects are each resolved to one of {already-prevented + locked by test, or fixed with the smallest host-consistent change}, with the planning forks below settled.

## How The System Actually Works (grounded)

`dev-cf-workers-deploy` runs three actions — `prep`, `bring_up`, `go_live` — each dispatched with a handoff JSON path. The skill is `disable-model-invocation: true`; the blueprint dispatches it by running `bun .claude/skills/dev-cf-workers-deploy/scripts/run-<action>.ts <handoff>`.

```
prep handoff ──► runPrep ──► deploy.yaml (project-deploy.schema.json)  ──┐
                                                                          │ read by
bring_up handoff ─► runBringUp ─► readProjectConfig(deploy.yaml) ◄────────┘
go_live  handoff ─► runGoLive  ─► readProjectConfig(deploy.yaml)
```

- `deploy.yaml` shape is owned by `data/project-deploy.schema.json` (top-level `additionalProperties: false`).
- The handoff shape is owned by the `Handoff` discriminated union in `scripts/libraries/contracts.ts` (`BaseHandoff` has `outputs: { log_path }` only; the discriminant is `inputs.deploy_action`).
- The skill validates JSON artifacts with Ajv 2020 via `assertValidSchema(schema, value, label)` (`scripts/libraries/json-schema.ts`), using the `data/*.schema.json` files.

## Findings — live code vs. seed claims

The grounding pass found that **both seed defects diverge from current `deploy-core.ts`**. The seed describes a field state that the current code largely already prevents. This brief is scoped to the *residual* gap, not the seed's literal text. See `## Doc/Code Tensions` for the per-claim resolution.

### Defect (1) — `plan:` block in `deploy.yaml`, prep not validating its emit

- `runPrep` builds the config from `projectConfigFromPrep(handoff)` — a closed object literal containing only the six schema-allowed top-level keys. It is structurally impossible for this to emit a `plan:` block (`deploy-core.ts:94-120`).
- `runPrep` already calls `assertValidSchema(projectDeploySchema, projectConfig, ...)` **before** writing the file (`deploy-core.ts:231` precedes the `writeYaml` at `:235`). Prep already validates its emit against the exact consumer schema.
- The consumer also validates on read: `readProjectConfig` → `readYaml` → `assertValidSchema(projectDeploySchema, ...)` (`deploy-core.ts:88-92, 150-151`).
- **Conclusion**: Recommended-direction items 1 and 2 from the seed are already satisfied for the programmatic emit path. The field-observed `plan:` block must have originated from an older skill version or a hand-authored `deploy.yaml`, not the current emitter. The residual work is to *verify and lock* this, not re-implement it.

### Defect (2) — `deploy_action` at top level vs. reader path `inputs.deploy_action`

- The reader path is `handoff.inputs.deploy_action` (`deploy-core.ts:49, 55, 61`; `SKILL.md` Startup step 3). `SKILL.md` frontmatter declares `deploy_action` as a required `inputs` enum.
- The framework hook `validate-handoff-schema.ts` *would* reject a top-level-only `deploy_action` because `validateInputsAgainstManifest` reads `inputs[key]` (`:489-499`). BUT the deploy handoff's `outputs` carries only `log_path` (no `deliverable_path`/`deliverable_dir`), and the generic validator hard-requires one of those (`:898-904`). **The deploy handoff cannot pass the generic validator at all** — every deploy handoff would be rejected on outputs. Therefore the deploy dispatch lane (direct `bun run-*.ts`) bypasses `validate-handoff-schema` by necessity; the framework hook neither does nor can guard this handoff.
- The skill-local `parseHandoff` validates only `$schema === "handoff-v1"` and `outputs.log_path` (`deploy-core.ts:40-45`). A misplaced `deploy_action` therefore survives until `require*Handoff` fails the equality check (`inputs.deploy_action !== "prep"`) and halts with an opaque `INVALID_HANDOFF` "expected deploy_action prep" — exactly the downstream, hard-to-diagnose failure the seed reports.
- **Conclusion**: The real gap is that the deploy handoff has **no authoring-time schema** and **no clear placement assertion**. The host-consistent fix is skill-local, mirroring the four existing `data/*.schema.json` + `assertValidSchema` pairs: add a `data/deploy-handoff.schema.json` and validate the parsed handoff in `parseHandoff` before the discriminant equality check. "Reuse the framework handoff-schema hook" (seed item 4) is **not** viable as-is — that hook rejects the deploy handoff shape on unrelated output requirements.

## Scope

In scope:
- `scripts/deploy-core.ts` — `parseHandoff` / `require*Handoff` handoff validation; the existing emit/read validation paths.
- `scripts/libraries/contracts.ts` — `BaseHandoff` / `Handoff` types as the source of truth for a new handoff schema.
- `data/` — a new `deploy-handoff.schema.json` (and any wiring of `project-deploy` validation already present).
- `test/deploy-core.test.ts` — regression coverage for both defects.

Out of scope (per seed Constraints):
- Liveness-root assumption; Workers Builds trigger/UUID recovery (separate seeds).
- Whether operator-reference material should exist at all (only where it lives, if it lives in the schema-closed file).
- Any change to the framework `validate-handoff-schema.ts` hook or the orchestrator handoff convention — the deploy handoff is a bespoke contract on a bespoke dispatch lane.

## Non-Goals

- Do not introduce a parallel handoff-validation framework when the skill already has an Ajv `assertValidSchema` + `data/*.schema.json` pattern.
- Do not relax `project-deploy.schema.json`'s `additionalProperties: false` to admit a `plan:` block unless the planning fork below explicitly chooses the "model it" path.
- Do not add broad try/catch or success-shaped error handling around handoff parsing; the skill uses typed `halt(...)` codes.

## Deliverables

- A `data/deploy-handoff.schema.json` describing the deploy handoff (`handoff-v1` shape with `inputs.deploy_action` required and discriminant-keyed required inputs) — derived from the `Handoff` union in `contracts.ts`.
- A small error-text-returning helper in `scripts/libraries/json-schema.ts` (the boolean `validateWithSchema` does not surface `ajv.errorsText()`, which is module-internal). `parseHandoff` uses the non-throwing validation + the skill's `halt(...)`, not bare `assertValidSchema`.
- `parseHandoff` validates the parsed handoff against that schema and halts with a clear, located `INVALID_HANDOFF` message naming `inputs.deploy_action` when it is missing or misplaced.
- Regression tests proving: (a) a `deploy.yaml` emitted by `runPrep` is schema-valid with no extra top-level keys and validation runs at emit time; (b) a handoff with `deploy_action` at the JSON top level (and absent from `inputs`) is rejected at parse time with a placement-specific message.
- A short verification record (in this issue) of whether the skill ever emitted a `plan:` block, resolving defect (1) as already-prevented or surfacing a real residual.

## Inputs Reviewed

- Seed report: `issues/consume-schema-drift.md`.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`
- `.claude/skills/dev-create-pitch/subroutines/finalize/build-deploy-handoff.md`

## Decision Framing

The two seed defects are not equal in remaining work. The forks below are what planning must settle before implementation.

### Fork A — Defect (1): is there anything to build?

The current emitter cannot produce `plan:` and already validates at emit time. Options:
- **A1 (recommended)**: Treat defect (1) as already-prevented. Verify via git history that the `plan:` block is gone, then add one regression test that locks "prep emits only schema-allowed keys and validation runs at emit time." No production code change.
- **A2**: Also harden against *stale on-disk* `deploy.yaml` files. Not needed — `runPrep` always overwrites `project_config_path`, and `runBringUp`/`runGoLive` validate on read. Adds nothing.

### Fork B — Defect (2): where does the placement assertion live?

- **B1 (recommended)**: Skill-local `data/deploy-handoff.schema.json` validated inside `parseHandoff`, mirroring the existing `assertValidSchema` pattern. Catches misplaced/missing `deploy_action` (and other shape drift) before the opaque equality halt, with a clear message.
- **B2**: Only improve the `require*Handoff` halt message (no schema). Cheaper but narrow — it still doesn't assert the handoff shape at one boundary and doesn't catch other input drift the field run also hit.
- **B3**: Route deploy handoffs through the framework `validate-handoff-schema` hook. **Rejected by evidence**: that hook requires `outputs.deliverable_path|dir`, which the deploy handoff never carries; it would reject every deploy handoff. Recorded so implementation does not re-explore it.

### Fork C — `plan:` operator-reference material (only if defect 1 turns up a real residual)

If verification shows the skill is *expected* to carry operator-reference material in `deploy.yaml`:
- **C1 (recommended)**: Relocate it to a sibling doc outside the schema-closed file (preserves info, no schema change).
- **C2**: Add an explicitly-ignored `plan` property to `project-deploy.schema.json`. Only if an owner requires the material to live inside `deploy.yaml`.
- Default: if verification shows no such expectation (most likely), this fork is moot.

## Decision (judge synthesis)

Both consultants independently reached the same path and their rebuttals agree; no fork remains open. Settled:

- **Fork A → A1.** Defect (1) is treated as already-prevented. The current emitter builds `deploy.yaml` from a closed literal and validates before write (`deploy-core.ts:231` precedes `:235`), and the consumer revalidates on read. The only work is to confirm via git history that the `plan:` key is gone and lock the behavior with one regression test. No production change unless history surfaces a live residual.
- **Fork B → B1, with the validation mechanism settled.** Add a skill-local `data/deploy-handoff.schema.json` derived from the `Handoff` union and validate it inside `parseHandoff` before the `require*Handoff` discriminant check. The mechanism is **not** bare `assertValidSchema` — that throws a generic `Error` (`json-schema.ts:9-13`), bypassing the skill's typed `halt(...)`/`DeployHalt`/`writeFailure` path. Instead, use the non-throwing `validateWithSchema(...)` and on `false` call `halt("INVALID_HANDOFF", <ajv error text>, "validation/preflight")` — the same phase tag the existing `$schema`/`log_path` checks already use (`deploy-core.ts:42-43`). Because `ajv.errorsText()` is module-internal to `json-schema.ts`, expose a small error-text-returning helper there rather than reshaping the shared `assertValidSchema`/`validateWithSchema` primitives that back the four existing `data/*.schema.json` validations (reshaping that shared helper to emit deploy-specific halt codes is a layering regression the other three callers do not want).
- **Fork B2 is the fallback only.** Improving just the `require*Handoff` message is cheaper but leaves the handoff shape unvalidated and misses the next input-placement drift; keep it only if a reviewer rejects the new schema file.
- **Fork B3 rejected (recorded).** The framework `validate-handoff-schema.ts` hook hard-requires `outputs.deliverable_path|dir`, which the deploy handoff never carries, so it would reject every deploy handoff. Do not re-explore it.
- **Fork C inactive** unless the git-history check finds operator-reference material is still expected inside `deploy.yaml`; if it activates, prefer C1 (relocate to a sibling artifact) over relaxing the closed schema.

## Detailed Checklist

### Workstream 1 — Verify defect (1) status (no production code by default)
- [ ] `git log -p` on `scripts/deploy-core.ts` and `data/project-deploy.schema.json` to confirm whether `projectConfigFromPrep` ever emitted a `plan` key and when it was removed.
- [ ] Confirm `runPrep` validates before write: `assertValidSchema(projectDeploySchema, projectConfig, ...)` precedes `writeYaml(...)` (`deploy-core.ts:231` vs `:235`).
- [ ] Confirm consumer-side read validation in `readProjectConfig`/`readYaml` (`deploy-core.ts:88-92, 150-151`).
- [ ] Record the resolution (already-prevented vs residual) in `implementation/plan.md` findings and pick Fork A path.

### Workstream 2 — Author the deploy handoff schema (defect 2, Fork B1)
- [ ] Derive `data/deploy-handoff.schema.json` from the `Handoff` union in `contracts.ts`: `$schema` const `handoff-v1`; `outputs.log_path` required; `inputs.deploy_action` required enum `[prep, bring_up, go_live]`; per-action required `inputs` keys (use `if/then` or `oneOf` on `inputs.deploy_action`) matching `PrepHandoff`/`BringUpHandoff`/`GoLiveHandoff`.
- [ ] Keep `additionalProperties` decisions consistent with the existing schemas (closed where the contracts are closed; allow `objective`/`subroutines`/`dry_run` where the types do).
- [ ] Ensure the schema admits every shape the existing test fixtures already use (`test/deploy-core.test.ts` prep/bring-up/go-live handoffs) so backward compatibility holds.

### Workstream 3 — Validate handoffs at parse time (defect 2, Fork B1)
- [ ] Add a small error-text-returning helper to `scripts/libraries/json-schema.ts` (e.g. returning `{ ok: false, errors }`) so `ajv.errorsText()` is reachable without `parseHandoff` touching `ajv` directly; do not reshape the shared `assertValidSchema`/`validateWithSchema` primitives.
- [ ] In `parseHandoff`, after the existing `$schema`/`log_path` checks, validate with the non-throwing path and on failure call `halt("INVALID_HANDOFF", <ajv error text>, "validation/preflight")` — not bare `assertValidSchema` (which throws a generic `Error`, bypassing `DeployHalt`/`writeFailure`).
- [ ] Ensure a handoff with top-level `deploy_action` but no `inputs.deploy_action` produces a message that names the correct path (`inputs.deploy_action`), not just "expected deploy_action prep".
- [ ] Preserve the existing `require*Handoff` discriminant equality halts for the *valid-shape-but-wrong-action* case.
- [ ] Keep typed halt codes; no broad try/catch added.

### Workstream 4 — Regression tests
- [ ] Test: `runPrep` writes a `deploy.yaml` that `validateWithSchema(projectDeploySchema, loadedYaml)` accepts and whose top-level keys are exactly the schema-allowed set (locks defect 1).
- [ ] Test: a prep/bring-up/go-live handoff with `deploy_action` at the JSON top level and absent from `inputs` is rejected by `parseHandoff` with a placement-specific message (locks defect 2).
- [ ] Test: the existing valid fixtures still parse and run (backward compatibility).
- [ ] Run `bun test` for the skill and `bun run hooks:typecheck`.

### Preservation constraints
- [ ] Do not change the runtime behavior of valid handoffs or valid `deploy.yaml` files.
- [ ] Do not alter the framework handoff validator or orchestrator handoff convention.
- [ ] Do not drop operator-reference information; if Fork C activates, relocate or model it.

## Acceptance Criteria

- A `deploy.yaml` emitted by `runPrep` loads and validates in bring-up and go-live with no hand-editing, and a regression test asserts the emit is schema-valid with only allowed top-level keys.
- A handoff with `deploy_action` only at the top level is rejected at parse time with a clear message that names `inputs.deploy_action`; the read path and the asserted path are the same.
- Existing valid `deploy.yaml` files and handoffs continue to load (backward compatible); the existing skill test suite passes.
- Defect (1) is explicitly resolved as already-prevented-and-locked, or, if verification finds a residual, the operator-reference material is relocated/modeled with no `additionalProperties` violation.

## Done Means

The deploy skill rejects a misshapen handoff at its own parse boundary with a clear, located message, a regression test locks prep's already-valid emit, and no valid existing artifact changed behavior.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`
- `.claude/skills/dev-create-pitch/subroutines/finalize/build-deploy-handoff.md`

## Doc/Code Tensions

- **Seed defect (1) vs `deploy-core.ts`**: Seed states prep emits a top-level `plan:` block and "does not validate its own emitted `deploy.yaml`." Live `runPrep` builds the config from a closed literal (no `plan:` possible) and calls `assertValidSchema(projectDeploySchema, ...)` before writing (`deploy-core.ts:231`/`:235`). **Diverged** — defect (1) does not reproduce against current code; treated as already-prevented pending git-history confirmation.
- **Seed defect (2) reader path vs `deploy-core.ts`**: Seed states the reader path is `handoff.inputs.deploy_action`. **Confirmed** at `deploy-core.ts:49, 55, 61` and `SKILL.md` Startup step 3.
- **Seed Recommended Direction item 4 ("reuse the handoff-schema validation hook") vs `validate-handoff-schema.ts`**: The framework hook hard-requires `outputs.deliverable_path` XOR `outputs.deliverable_dir` (`:898-904`), which the deploy handoff (`BaseHandoff.outputs = { log_path }`) never carries. **Diverged** — the hook cannot validate the deploy handoff; reuse is not viable. The host-consistent fix is a skill-local Ajv schema, matching the four existing `data/*.schema.json` validations.
- **Seed "prep emitter (`prep/emit-deploy-config`)" naming vs code**: The emit logic lives in `runPrep` in `scripts/deploy-core.ts`; `prep/emit-deploy-config` is the subroutine label in `SKILL.md`. **Confirmed** equivalent surface, no contradiction.

## Addendum Log

- 2026-06-16: Imported from seed `issues/consume-schema-drift.md`. Planning brief authored with live-code grounding; both seed defects found to diverge from current `deploy-core.ts` (defect 1 already prevented; defect 2 fix is skill-local, not the framework hook). Forks A/B/C framed for resolution.
- 2026-06-16: Planning synthesis. Both consultants converged (A1; B1; B3 rejected; C inactive; B2 fallback). Locked the defect-2 validation mechanism to non-throwing `validateWithSchema` + skill `halt(...)` at the `parseHandoff` call site (re-confirmed `assertValidSchema` throws a generic `Error` and `ajv.errorsText()` is module-internal in `json-schema.ts`), plus a small error-text helper in `json-schema.ts`. No open fork; phase advanced to `P-synth`.
