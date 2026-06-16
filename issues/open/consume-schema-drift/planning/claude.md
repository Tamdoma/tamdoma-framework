# Position

The seed frames this as two live contract-drift defects to fix. The host codebase says otherwise, and the planning value here is mostly in *correcting the brief*, not in building four new things.

Grounding the seed against `scripts/deploy-core.ts`:

- **Defect (1) is already prevented.** `runPrep` constructs the project config from `projectConfigFromPrep`, a closed object literal with only the six schema-allowed top-level keys (`deploy-core.ts:94-120`) — it cannot emit a `plan:` block. It then calls `assertValidSchema(projectDeploySchema, projectConfig, ...)` *before* `writeYaml` (`:231` precedes `:235`), so prep already validates its emit against the exact consumer schema, and `readProjectConfig` validates again on the consume side (`:150-151`). The field-observed `plan:` block came from an older skill version or a hand-authored file, not the current emitter.
- **Defect (2) is real but its proposed fix is wrong.** The reader path `inputs.deploy_action` is confirmed (`:49, 55, 61`; `SKILL.md` Startup 3). The seed's item 4 ("reuse the handoff-schema validation hook") is not viable: `validate-handoff-schema.ts` hard-requires `outputs.deliverable_path` XOR `outputs.deliverable_dir` (`:898-904`), but the deploy handoff's `BaseHandoff.outputs` is `{ log_path }` only (`contracts.ts:59-66`). That hook would reject *every* deploy handoff on outputs alone, which is exactly why the deploy dispatch lane (direct `bun run-*.ts`) bypasses it. The only validation a deploy handoff gets today is `parseHandoff`'s `$schema` + `log_path` checks (`:40-45`), and a misplaced `deploy_action` then survives to the opaque `INVALID_HANDOFF` equality halt in `require*Handoff`.

So the issue is genuine — a misshapen handoff fails downstream with an unhelpful message — but the correct fix is **skill-local**, and it mirrors infrastructure the skill already owns.

# Recommended Direction

1. **Defect (1): verify and lock, do not rebuild (Fork A1).** Confirm via `git log -p` that the `plan:` key is gone from `projectConfigFromPrep`, then add one regression test asserting `runPrep` emits a `deploy.yaml` that `validateWithSchema(projectDeploySchema, ...)` accepts with exactly the allowed top-level keys. No production change.

2. **Defect (2): a skill-local `data/deploy-handoff.schema.json`, validated in `parseHandoff` (Fork B1).** This is the host-consistent move: the skill already pairs four `data/*.schema.json` files with `assertValidSchema` (`json-schema.ts`). Derive the handoff schema directly from the `Handoff` union in `contracts.ts` — `$schema` const `handoff-v1`, `outputs.log_path` required, `inputs.deploy_action` required enum, and per-action required `inputs` via `if/then` on `inputs.deploy_action`. Validate the parsed handoff against it inside `parseHandoff`, halting with `INVALID_HANDOFF` carrying the Ajv error text. A top-level-only `deploy_action` then fails immediately with a message that names `inputs.deploy_action`, at the boundary, before the discriminant equality check.

This keeps one validation boundary per artifact (deploy.yaml already has one; the handoff gains one), reuses the existing Ajv pattern, and changes no valid runtime behavior.

# Risks

- **Schema too strict breaks valid fixtures.** The new handoff schema must admit every shape the existing tests already exercise (`objective`, `dry_run`, `build_poll_budget_seconds`, the three action variants). Mitigation: derive it from `contracts.ts` and run the full skill test suite; assert the existing fixtures still parse.
- **`additionalProperties` mismatch.** `BaseHandoff` allows optional `objective`/`subroutines`; the per-action `inputs` are closed in the types. Over-closing `additionalProperties` on `inputs` could reject a forward-compatible field. Mitigation: match the closedness of the TS types, not stricter.
- **Defect (1) "already fixed" is wrong.** If git history shows the emitter still has a path that adds non-schema keys, Fork A1 is invalid and Fork C activates. Mitigation: the verification step is the first checklist item and gates the conclusion.
- **Scope creep into the framework hook.** Tempting to "make the framework validator handle deploy too." That is a much larger, cross-cutting change and is explicitly rejected by evidence. Keep the fix inside the skill.

# Simpler Alternative

If even a handoff schema feels heavy: **Fork B2** — leave the schema out and only make `parseHandoff` assert `inputs.deploy_action` is a present enum, halting with a placement-specific message before `require*Handoff`. This is ~5 lines, fixes the exact reported symptom, and adds no new file. Its cost: it catches only the `deploy_action` placement, not the other per-action input drift a future run could hit, and it does not give the skill a single declarative handoff contract. I recommend B1 over B2 because B1 reuses the existing `data/*.schema.json` + `assertValidSchema` pattern and is barely more code, but B2 is a legitimate KISS fallback if the reviewer wants the minimum.

# Checklist

- [ ] `git log -p -- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` to confirm the `plan:` block's origin and removal.
- [ ] Record defect (1) resolution; pick Fork A1 (already-prevented + locked) or activate Fork C if a residual exists.
- [ ] Author `data/deploy-handoff.schema.json` from the `Handoff` union (`contracts.ts:59-114`): `$schema` const, `outputs.log_path` required, `inputs.deploy_action` required enum, per-action required inputs via `if/then`/`oneOf`.
- [ ] Validate in `parseHandoff` via `assertValidSchema`/`halt`; message names `inputs.deploy_action`; preserve `require*Handoff` equality halts for valid-shape-wrong-action.
- [ ] Regression test: `runPrep` emit is schema-valid with only allowed top-level keys (locks defect 1).
- [ ] Regression test: handoff with top-level-only `deploy_action` rejected at parse with a placement-specific message (locks defect 2).
- [ ] Regression test: existing valid prep/bring-up/go-live fixtures still parse and run.
- [ ] `bun test` (skill) + `bun run hooks:typecheck`.

## Rebuttal Addendum

I respond to Codex's independent position. We converge on the substance — A1 for defect (1) (verify history, lock with a test, no production change), B1 for defect (2) (skill-local `data/deploy-handoff.schema.json` validated in `parseHandoff`), B3 rejected on the same evidence (the framework hook requires `outputs.deliverable_path|dir`, which the deploy handoff never carries), and Fork C inactive unless history surfaces a real residual. The disagreement-shaped content is one concession and one sharpening.

**Concession — Codex caught a real defect in my B1 wording.** My independent position said to validate "inside `parseHandoff`, halting with `INVALID_HANDOFF` carrying the Ajv error text," and named `assertValidSchema` as the vehicle. That is internally inconsistent. `assertValidSchema` does `throw new Error(...)` on failure (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts:9-13`) — a generic `Error`, not the skill's typed `halt("INVALID_HANDOFF", msg, phase)`. `parseHandoff` and `require*Handoff` deliberately use `halt(...)` so the failure flows through `DeployHalt`/`writeFailure` into a structured `error_code`/`phase` record (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:42-43, 49, 70-81`). A bare `assertValidSchema` call would bypass that path and surface an untyped exception. Codex is right; my recommendation must use the non-throwing branch.

**Sharpening — choose Codex's "focused validator," not its "reshape the helper" sub-option.** Codex offered two ways to preserve typed halt semantics: "add a focused deploy-handoff validator using the existing Ajv helper OR reshape the helper narrowly." Grounded in the host code, only the first is host-consistent. `assertValidSchema`/`validateWithSchema` back all four existing `data/*.schema.json` validations (`json-schema.ts:7-13`); reshaping that shared helper to emit a deploy-specific `INVALID_HANDOFF` would couple a generic primitive to one skill's halt codes — a layering regression the other three callers don't want. The clean move is at the call site: in `parseHandoff`, use the existing non-throwing `validateWithSchema(deployHandoffSchema, handoff)` and on `false` call `halt("INVALID_HANDOFF", <ajv error text>, "validation/preflight")` — the same phase tag the existing `$schema`/`log_path` checks already use (`deploy-core.ts:42-43`). This keeps the typed halt, keeps the generic helper generic, and lands the failure at the same boundary.

**One wiring note this exposes.** `ajv.errorsText()` is module-internal to `json-schema.ts` (the boolean `validateWithSchema` does not return it; `json-schema.ts:7`). To put real Ajv detail into the `halt` message, `json-schema.ts` should expose a small helper returning the error text (e.g. a `validateHandoffShape`-style function that returns `{ ok: false, errors }`) rather than `parseHandoff` reaching into `ajv` directly. This is a minor addition inside the existing helper module, not a new pattern — implementation should plan for it so the located message ("names `inputs.deploy_action`") is actually achievable, not just asserted.

Everything else in Codex's position I accept as written; the schema-drift risk, the "mirror the TS contract, don't over-close" guidance, and the "no production change for defect (1) absent a history residual" stance all match my own.

## Addendum Log

- 2026-06-16: Initial independent planning position. Grounded against live `deploy-core.ts`, `contracts.ts`, `json-schema.ts`, the framework handoff validator, and the skill test fixtures. Position: defect (1) already prevented (verify + lock); defect (2) real, fix skill-local via `data/deploy-handoff.schema.json` in `parseHandoff`, not the framework hook (which rejects the deploy handoff shape).
- 2026-06-16: Rebuttal addendum against Codex's independent position. Conceded that bare `assertValidSchema` throws a generic `Error` rather than the typed `INVALID_HANDOFF` halt (`json-schema.ts:9-13`); refined B1 to use the non-throwing `validateWithSchema` + the skill's `halt(...)` at the `parseHandoff` call site, and rejected reshaping the shared Ajv helper as a layering regression. Broad convergence with Codex on A1/B1/B3-rejected/C-inactive.
