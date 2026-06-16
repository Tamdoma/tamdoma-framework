# Implementation Brief — consume-schema-drift

Seed: `issues/consume-schema-drift.md`
Phase: `implementation`
Issue root: `issues/open/consume-schema-drift/`

Inherits the approved planning decision in `planning/plan.md` `## Decision (judge synthesis)`: Fork A1 (verify + lock defect 1, no production change), Fork B1 (skill-local `data/deploy-handoff.schema.json` validated in `parseHandoff` through the typed `halt(...)` path), B3 rejected, Fork C inactive, B2 fallback only. Implementation synthesis resolved both open decision points (see `## Decisions (synthesis-resolved)`).

## Inherited Intent Snapshot

- **Requested change**: Contract-check the deploy prep→consume boundary so a misshapen handoff (and a misshapen `deploy.yaml`) fails at parse/author time with a clear, located message instead of an opaque downstream `INVALID_HANDOFF` equality halt.
- **Execution outcome sought**: A `data/deploy-handoff.schema.json` derived from the `Handoff` union, validated inside `parseHandoff` via the non-throwing path + `halt("INVALID_HANDOFF", …)`, plus regression tests locking prep's already-valid emit and the new handoff rejection.
- **Why this implementation matters now**: A field run (landing-pages Phase 21→22, 2026-06-15) needed two mid-run hand-fixes; detection must move upstream to the producing/parsing boundary.
- **Constraints and exclusions**: Backward compatible with every valid existing handoff and `deploy.yaml` — including the live `dev-cf-workers-setup` producer's prep and smoke bring_up handoffs; no operator-reference information dropped; framework `validate-handoff-schema.ts` and orchestrator convention untouched; liveness-root and Workers-Builds-UUID gaps are separate seeds and out of scope.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: reuse the existing `data/*.schema.json` + Ajv pattern; do not add a parallel validation framework.
- **Execution trigger**: Implementation begins when implementation is synthesized into this brief (done) and the issue is explicitly approved to `I-ready`.

## Implementation Scope

- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — **new** JSON Schema (2020-12) for the deploy handoff, derived from the `Handoff` union.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` — **add** a non-throwing validator that returns Ajv error text, so `parseHandoff` can feed it into `halt(...)` without reaching into the module-internal `ajv` instance.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `parseHandoff`: import the new schema and validate the parsed handoff; on failure `halt("INVALID_HANDOFF", <ajv error text>, "validation/preflight")`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — regression coverage for defect (1) lock and defect (2) rejection, plus a backward-compatibility assertion for the existing three fixtures.
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — **test-only** add/extend: assert setup-generated prep and smoke bring_up deploy handoffs validate against the new deploy schema (the live producer is the real compat oracle).

## Non-Goals

- No change to `scripts/libraries/contracts.ts` — it is the source of truth the schema is derived from, not a target.
- No reshaping of the shared `assertValidSchema`/`validateWithSchema` primitives that back the four existing `data/*.schema.json` validations (layering regression; rejected in planning).
- No change to `data/project-deploy.schema.json` (`additionalProperties:false` stays) unless Fork C activates — it does not, by default.
- No change to the framework `validate-handoff-schema.ts` hook or the orchestrator handoff convention. (B3 stays rejected: that validator hard-requires `outputs.deliverable_path` or `outputs.deliverable_dir`, while deploy handoffs intentionally carry only `outputs.log_path` — `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/workflow/orchestrator/handoff-schema.md`.)
- No change to the production code of `dev-cf-workers-setup` — only its test surface gains a compatibility assertion.
- No broad try/catch or success-shaped handling around handoff parsing; the skill uses typed `halt(...)` codes.

## Deliverables

1. `data/deploy-handoff.schema.json` — `$schema` const `handoff-v1`; required top-level `["$schema", "outputs", "inputs"]`; `outputs` requires `log_path`; `inputs` requires `deploy_action` (enum `[prep, bring_up, go_live]`) and adds per-action required keys via conditional subschemas matching `PrepHandoff`/`BringUpHandoff`/`GoLiveHandoff`, each branch closed with `unevaluatedProperties:false`. Accepts every valid live shape: base optional `objective`/`subroutines`, per-action optional `dry_run`, prep-only optional `build_poll_budget_seconds`.
2. A non-throwing validator helper in `json-schema.ts` returning `{ ok: true } | { ok: false, errors: string }` (the boolean `validateWithSchema` does not surface `ajv.errorsText()`, which is module-internal — `json-schema.ts:7,11`).
3. `parseHandoff` validates the handoff through that helper and halts with `INVALID_HANDOFF` carrying the Ajv error text and the `inputs.deploy_action` location.
4. Regression tests: (a) `runPrep` emit is schema-valid with exactly the allowed top-level keys; (b) a handoff with top-level-only `deploy_action` is rejected at parse with a message naming `inputs.deploy_action`; (c) the three existing valid fixtures still parse and run; (d) setup-generated prep and smoke bring_up handoffs validate against the new deploy schema.
5. A one-line verification record (defect 1 git-history result) added to `## Doc/Code Tensions` / `## Addendum Log`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Decisions (synthesis-resolved)

Both implementation consultants converged; these were the two open decision points and are now settled.

1. **`inputs` closure idiom → conditional subschemas, not `oneOf` (settled).** Both consultants agree: require `inputs.deploy_action` as an enum, attach per-action `required` via `allOf` of `if {properties.deploy_action.const} then {required:[…]}`, and close each branch with `unevaluatedProperties:false`. Reason: this yields the precise `inputs must have required property 'deploy_action'` error the issue's observable promise depends on; a `oneOf` of three full branches reports "must match exactly one schema" plus every branch's failures. The current validator is `new Ajv2020(...)`, so `unevaluatedProperties` is available (`json-schema.ts:4`). A regression must prove the located message for the top-level-only-`deploy_action` case.
2. **Manual `$schema`/`outputs.log_path` checks → default remove, gated on a test-pin grep (settled rule).** The schema owns the full shape including `$schema` const and required `outputs.log_path`. Default: remove the two manual `if` lines (`deploy-core.ts:42-43`) so the schema is the single boundary (DRY; matches the codebase's schema-at-boundary pattern). Gate: grep the deploy test file for the pinned strings `"expected handoff-v1"` / `"missing outputs.log_path"` first — if either is pinned (or removing them materially worsens the message for those two cases), keep them as thin typed-halt pre-checks running immediately *before* schema validation, matching the sibling `dev-cf-workers-setup` `parseHandoff` shape (`setup-core.ts:78-83`). Either way the new schema is the authoritative owner of `inputs.deploy_action` and the per-action input shape, and the typed `INVALID_HANDOFF` / `validation/preflight` halt code+phase are preserved.

## Risks

- **Over-closing rejects a real producer.** The compat oracle is not just the three test fixtures — the live `dev-cf-workers-setup` skill emits real deploy handoffs with no schema check on write: `writePrepHandoff` (prep: `$schema`, `objective`, full prep `inputs` incl. optional `build_poll_budget_seconds`, `outputs.log_path`) and `runSmokeHandoff` (bring_up: `registry_path`, `dry_run`) via `writeJsonAtomic(..., {} as object)` (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:582-610,626-637`). Mitigation: derive closure from the TS types exactly and make the setup-producer shapes explicit acceptance tests (Deliverable 4d), not mental checks.
- **Per-action closure idiom.** Closing `inputs` with a single top-level `additionalProperties:false` would force listing the union of all action keys and let a `bring_up` handoff carry prep-only keys. Mitigation: per-branch `unevaluatedProperties:false` (Decision 1).
- **Removing the manual checks shifts their messages.** Mitigation: the Decision 2 grep gate — keep thin guards if a test pins the strings.
- **Ajv error text leaks internals into the halt message.** `errorsText()` is verbose. Mitigation: acceptable operator-facing detail; the located `instancePath` (`/inputs`) is exactly what makes the failure diagnosable, which is the issue's goal.
- **Defect (1) "already prevented" is wrong.** If git history shows a live emit path that adds non-schema keys, A1 is invalid and Fork C reactivates. Mitigation: the git-history check is execution step 1 and gates the no-production-change conclusion.

## Ordered Execution Structure

### Step 1 — Verify defect (1) (no production code)
- [x] `git log -p -- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` to confirm whether `projectConfigFromPrep` ever emitted a `plan` key and when it was removed.
- [x] Confirm at HEAD: `runPrep` calls `assertValidSchema(projectDeploySchema, projectConfig, …)` before `writeYaml` (`deploy-core.ts:231` precedes `:235`), and `readProjectConfig`/`readYaml` validates on read (`:88-92,150-151`).
- [x] Record the result (already-prevented vs residual) in `## Doc/Code Tensions`; if residual, stop and reactivate Fork C before proceeding.

### Step 2 — Author `data/deploy-handoff.schema.json`
- [x] Mirror the existing file shape: `"$schema": "https://json-schema.org/draft/2020-12/schema"`, `"$id": "https://tamdoma.local/schemas/dev-cf-workers-deploy/deploy-handoff.schema.json"`, `"type": "object"`.
- [x] Top level: `required: ["$schema", "outputs", "inputs"]`; properties `$schema` const `"handoff-v1"`, `objective` string, `subroutines` array of string, `outputs` (object, required `["log_path"]`, `log_path` string, `additionalProperties:false`), `inputs` (object). Top-level `additionalProperties:false`.
- [x] `inputs`: `required: ["deploy_action"]`; `deploy_action` enum `["prep","bring_up","go_live"]`; conditional subschemas (`allOf` of `if {properties.deploy_action.const} then {required:[…], properties:{…}}`) for the per-action required keys from `PrepHandoff`/`BringUpHandoff`/`GoLiveHandoff` (`contracts.ts:68-112`); optional `dry_run` boolean everywhere, optional `build_poll_budget_seconds` integer for prep; `unevaluatedProperties:false` for per-action closure.

### Step 3 — Add the non-throwing validator helper (`json-schema.ts`)
- [x] Add a function (e.g. `validateForHalt(schema, value): { ok: true } | { ok: false, errors: string }`) that runs `ajv.validate` and on `false` returns `{ ok: false, errors: ajv.errorsText() }`. Do not change `validateWithSchema`/`assertValidSchema` signatures or behavior.

### Step 4 — Wire validation into `parseHandoff` (`deploy-core.ts`)
- [x] `import deployHandoffSchema from "../data/deploy-handoff.schema.json"`.
- [x] In `parseHandoff`, after reading JSON, validate via the new helper; on `{ ok: false }` call `halt("INVALID_HANDOFF", \`handoff schema validation failed: ${errors}\`, "validation/preflight")`.
- [x] Apply Decision 2: grep `deploy-core.test.ts` for `"expected handoff-v1"` / `"missing outputs.log_path"`; if neither is pinned, remove the two manual `if` lines (`deploy-core.ts:42-43`); if pinned, keep them as thin pre-checks before schema validation.
- [x] Preserve the `require*Handoff` discriminant equality halts (`deploy-core.ts:49,55,61`) for the valid-shape-but-wrong-action case.

### Step 5 — Regression tests
- [x] Defect-1 lock (`deploy-core.test.ts`): after `runPrep`, `load` the emitted `deploy.yaml` and assert `validateWithSchema(projectDeploySchema, loaded) === true` and `Object.keys(loaded)` equals exactly the schema-allowed top-level set. (`validateWithSchema` is already imported, `deploy-core.test.ts:11`.)
- [x] Defect-2 reject (`deploy-core.test.ts`): write a prep handoff with `deploy_action` at the JSON top level and absent from `inputs`, then expect `runPrep(path)` to reject; assert the surfaced message names `inputs.deploy_action`.
- [x] Backward compat (`deploy-core.test.ts`): assert the three existing fixtures (prep/bring_up/go_live, including `objective`, `dry_run`, `build_poll_budget_seconds`) still parse and run as today.
- [x] Producer compat (`setup-core.test.ts`): assert setup-generated prep and smoke bring_up deploy handoffs validate against `deployHandoffSchema` (the live producer is the authoritative oracle — `setup-core.ts:582-610,626-637`).

### Step 6 — Verify
- [x] `bun test` for both the deploy and setup skills (full suites green, not just new tests).
- [x] `bun run hooks:typecheck`.

## Review Addendum

Implementation synthesis (2026-06-16): both consultants converged on B1 with conditional `inputs` closure, a deploy-local non-throwing `validateForHalt`-style helper leaving the shared primitives untouched, schema validation in `parseHandoff` via the typed `INVALID_HANDOFF` halt, preserved `require*Handoff` equality halts, and A1 verify-and-lock for defect (1). Decision Point 2 (closure idiom) is settled to conditional subschemas + `unevaluatedProperties:false` (Codex explicitly endorsed it as the better default for the located-message promise). Decision Point 1 (manual checks) is settled to a default-remove rule gated on a test-pin grep, with thin-guard retention as the gated alternative — both consultants gave the same evidence-backed decision procedure, so no user escalation is required. The setup-producer compatibility test (Deliverable 4d) was added after both rebuttals identified the live `dev-cf-workers-setup` producer, not just the fixtures, as the real backward-compat oracle.

QA reviewer pass (2026-06-16): no findings requiring production-code changes. Verified the worktree diff against this brief, reran the deploy + setup skill tests and hooks typecheck, confirmed the defect-1 git-history result, confirmed the new reference-index row for the added schema, and confirmed scope stayed out of setup production code and the shared framework validator.

## Regression Checklist

- [x] All three existing fixtures parse and run unchanged.
- [x] Setup-generated prep and smoke bring_up handoffs validate under the new deploy schema.
- [x] `runPrep` emit remains schema-valid with only allowed top-level keys.
- [x] Valid-shape-wrong-action still halts via `require*Handoff` (not the new schema path).
- [x] No change to `deploy.yaml` runtime behavior, the framework validator, or `dev-cf-workers-setup` production code.
- [x] Full deploy + setup `bun test` and `bun run hooks:typecheck` pass.

## Rollout Notes

Pure validation-tightening at the deploy parse boundary; no schema relaxation, no migration of existing artifacts. A previously-accepted *invalid* handoff (one that only worked by luck before the discriminant check) would now fail earlier with a clearer message — intended. No on-disk artifact format changes.

## Done Means

`parseHandoff` rejects a misshapen deploy handoff at its own boundary with a clear, located `INVALID_HANDOFF` message naming `inputs.deploy_action`; a regression test locks prep's already-valid emit; the three existing fixtures, the setup-generated producer handoffs, and the full deploy + setup suites stay green; no valid existing artifact changes behavior.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`

## Doc/Code Tensions

- **`Handoff` union vs new schema**: `BaseHandoff.outputs` is closed to `{ log_path }` and per-action `inputs` are closed in TS (`contracts.ts:59-112`). **Confirmed** — the schema must mirror this closedness via `unevaluatedProperties:false`, not over-close base optionals (`objective`/`subroutines`/`dry_run`).
- **`ajv.errorsText()` reachability**: `validateWithSchema` returns only a boolean and `errorsText()` is consumed only inside `assertValidSchema` (`json-schema.ts:7,9-13`). **Confirmed** — a new non-throwing helper is required to surface error text through `halt(...)`; `parseHandoff` must not reach into `ajv` directly.
- **Live producer compat surface**: `dev-cf-workers-setup` emits deploy prep + smoke bring_up handoffs with `writeJsonAtomic(..., {} as object)` and no schema check on write (`setup-core.ts:582-610,626-637`). **Confirmed** — these shapes are the authoritative backward-compat oracle and must be covered by acceptance tests; the new schema must accept them.
- **Sibling `parseHandoff` shape**: `dev-cf-workers-setup` `parseHandoff` keeps manual `$schema`/`outputs.log_path` typed-halt checks and does no schema validation (`setup-core.ts:78-83`). **Confirmed** — informs Decision 2's gated thin-guard-retention alternative.
- **Defect (1) git-history result**: **Confirmed already prevented** — `project-deploy.schema.json` was introduced already closed with top-level `additionalProperties:false`; the historical `projectConfigFromPrep` introduction did not emit a `plan` key; current HEAD validates `projectConfig` before `writeYaml` in `runPrep` and validates project config on read through `readProjectConfig`/`readYaml`. Fork C remains inactive.

## Addendum Log

- 2026-06-16: Brief authored from the approved planning decision (A1+B1) with live grounding against `contracts.ts`, `json-schema.ts`, `project-deploy.schema.json`, and the test harness. Two implementation decision points surfaced (manual-check removal; `inputs` closure idiom) for the rebuttal/synthesis round.
- 2026-06-16: Implementation synthesis. Both consultant positions + rebuttals folded into one execution brief. Decision Point 2 settled to conditional-subschema closure (Codex endorsed); Decision Point 1 settled to default-remove-gated-on-test-pin (both gave the same evidence-backed procedure). Added the setup-producer compatibility test/oracle (`setup-core.ts:582-610,626-637`) and the setup test surface to scope. No user escalation required.
- 2026-06-16: QA reviewer pass completed. No blocking findings; checklist state updated from the current worktree diff plus rerun verification (`bun test .\.claude\skills\dev-cf-workers-deploy\test .\.claude\skills\dev-cf-workers-setup\test`, `bun run hooks:typecheck`).
