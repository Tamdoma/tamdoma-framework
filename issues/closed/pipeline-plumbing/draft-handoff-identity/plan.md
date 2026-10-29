# Plan: draft-handoff-identity

Source: brief.md (criteria 1-5), design.md (Q1 taken; standing-design recorded). Serial-solo: every wave holds one unit, so A implements this plan itself with no workers.

## Decisions

- D1 — Effective project is resolved once inside `draft()` as `bound ?? resolvedInput.project ?? resolvedInput.existingHandoff?.inputs?.project_name` (non-empty string only) and threaded through `projectInput`/`draftInput` as `input.project` with `boundProject` preserved. `project_name` is the sole existing-handoff source; `project_slug` is never a source. Scope and blueprint name are never a project.
- D2 — `interpolatePattern` uses `input.project` alone for `[project]`; `project_slug` derives from that same value (unchanged derivation, `boundProject` override kept). With no `input.project`, `[project]` and `[project_slug]` stay literal. `[workspace]` keeps its `global` default and `[client_slug]` keeps its literal fallback.
- D3 — STRATEGY_PATH_KEYS re-interpolation uses the same source list with no new logic: `draft()` threads the effective project into `context.input.project`, so `interpolateStrategyPathValue` inherits it and a literal `[project]` inside a strategy key still fails through the existing `STRATEGY_PLACEHOLDER_RE` -> `STRATEGY_BINDING_CONFLICT`. (Answers design "Open for the plan": yes, same source list.)
- D4 — New pass `applyUnresolvedProjectReporting(context)` runs after `applyStrategyPathBinding`, before the outputs block. For every `resolved_fields` value still matching `/\[project(_slug)?\]/` and every `draftHandoff.inputs` string value still matching it (deduped by key), it deletes the key from inputs, removes that key's `resolved_fields` entries and its `[project]`/`[project_slug]` `verification_actions` targets, and pushes an `ambiguous_fields` entry `{ reason: 'unresolved_project_placeholder', candidates: [remaining project placeholder], value: templated string }` plus one `ask_user` next_step whose message names the input key and the three legal project sources. Resolved-bucket entries keep their original `source`; inputs-scan entries use `skill_manifest`. Reason string chosen over `missing_fields`: the input carries a templated value, not an absent value, matching how other carry-a-value problems report (AMBIGUOUS).
- D5 — `createDraftHandoff` reconciles `input.workspace` against the merged inputs it builds (phase inputs + existing inputs): merged `inputs.workspace` absent -> write `inputs.workspace = input.workspace`; different non-empty -> throw `WORKSPACE_BINDING_CONFLICT: input "workspace" value <X> does not match supplied workspace <Y>` (same shape as `assertProjectBindingAgrees`, both values named). `input.workspace` undefined -> write nothing, preserving any existing value.
- D6 — Callers relying on scope-as-project: none. `draft()` is invoked only by the resolver's own CLI (`handoff-resolver.ts` main) and tests; every other resolver consumer calls the CLI. In-repo grep finds no code path feeding scope into a project slot as an identity claim. The `page-assembly` fidelity tests all pass `project` explicitly. (Answers design "Open for the plan": no caller relies on it.)

## Read-first paths

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `interpolatePattern`, `createDraftHandoff`, `resolveImmediateEntry`, `applyStrategyPathBinding`, `draft()`, `parseCliArgs`.
- `.claude/hooks/tests/handoff-resolver.test.ts` — project-binding describe (lines ~2073-2590) covers criterion 3; `setBlueprintState`/`setWorkspace`/`existsFromSet` harness; `page-assembly real blueprint phase` test (line ~1016) is the criterion-1/4 pattern.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateSubroutineOutputParity` (`subroutine-output-placeholder-unresolved`, line ~305) and `resolveRouteEntries` consumption.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — `collectObligations`/`collectRouteObligations` resolve `outputs_written` via `substituteTemplateSegments(handoff.inputs)`.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `substituteTemplateSegments` replaces `[key]` from `inputs[key]` only; unchanged.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — `outputs_written: /.spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml`; required `workspace`.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `development-page-assembly-prep` declares `analytics_config_path: .../analytics-config/[project]/analytics-config.yaml` (line ~175).
- `.claude/hooks/tests/harness/state-fixtures.ts` — `seedWorkspaceState`, `resolvedEffectivePhases`, `writeActiveWorkspaceState`.
- `.claude/workflow/orchestrator/handoff-drafting.md` — resolver behavior doc; gains one Precedence line.

## Interfaces

- `draft(input: ResolverInput): ResolverReport` — unchanged signature; behavior changed per D1-D5.
- `interpolatePattern(pattern: string, input: ResolverInput): string` — unchanged signature; `[project]`/`[project_slug]` literal when `input.project` undefined (D2).
- `draftHandoff.inputs.workspace` — newly written from `--workspace` (D5); consumed by `substituteTemplateSegments` in the validator's parity check and `collectObligations`.
- `ResolverField.reason: string` — already open-typed; `'unresolved_project_placeholder'` needs no type change.

## Checklist (waves)

Wave 1 — unit U1 (serial-solo):
- `.claude/hooks/tests/handoff-resolver.test.ts` — new tests T1 (criterion 1), T2a/T2b (criterion 2), T4 (criterion 4), T5 (criterion 5), plus criterion-3 explicit-project and project_name-agreement checks folded into T1/T4. Committed on the leaf branch before product code.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — D1-D5: effective-project threading in `draft()`, `interpolatePattern` project-source change, `applyUnresolvedProjectReporting`, `createDraftHandoff` workspace reconciliation.
- `.claude/workflow/orchestrator/handoff-drafting.md` — Precedence/behavior line: `[project]` fills only from `--project`, blueprint project binding, or existing `inputs.project_name`, else the input is reported unresolved; `--workspace` writes `inputs.workspace` and a differing existing value is refused.

Doc line: `handoff-drafting.md` is the only affected doc; no SKILL.md, AREA.md, guide, or operator doc changes.

## Criterion verification

### C1 — national-brand-website page-assembly-prep draft, no `--project`, existing `inputs.project_name: klobuk` -> `analytics_config_path` ends `analytics-config/klobuk/analytics-config.yaml` (red on base)

- Observation: `draft()` in-process report, `draft_handoff.inputs.analytics_config_path` before (base: `.../analytics-config/page-assembly-prep/analytics-config.yaml`, scope-derived) and after (`.../analytics-config/klobuk/analytics-config.yaml`). Real boundary: resolver `draft()` against the real blueprint phase inputs; catches the #450 product failure (nonexistent scope-named dir reported RESOLVED).
- Test: T1 `page-assembly-prep draft fills [project] from existing inputs.project_name` in `handoff-resolver.test.ts` — `setBlueprintState('website/national-brand-website','development-page-assembly-prep')`, `draft({skillName:'dev-build-astro',mode:'blueprint',blueprint:'national-brand-website',phase:'development-page-assembly-prep',scope:'page-assembly-prep',workspace:'website',existingHandoff:{inputs:{project_name:'klobuk',output_path:'website/klobuk'}},userOverlay:{outputs:{log_path}}})`, assert `status==='RESOLVED'` and `inputs.analytics_config_path==='/.spec/workspaces/website/deliverables/architecture/analytics-config/klobuk/analytics-config.yaml'`.
- Command: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` (file-level, repo's configured runner via `bun run hooks:selftest` superset). Size: seconds. Rerun trigger: any edit under `.claude/hooks/infrastructure/handoff-resolver.ts` or blueprint phase inputs.
- Condition check (D1): the condition "project_name, not scope, fills [project]" can break if D1's chain falls through to a stale fallback — T1 is itself that case (base state = violation), red shown below; no separate temp edit needed.

### C2 — no project source: `[project]` stays, input reported unresolved naming input + missing placeholder, not RESOLVED, no scope/blueprint segment (A,B,C)

- Observation: `draft()` report for the same draft minus `project_name`. Before (base): `inputs.analytics_config_path` = scope-derived path, `status RESOLVED`. After: `status !== 'RESOLVED'`, an `ambiguous_fields` entry `{key:'analytics_config_path', reason:'unresolved_project_placeholder'}` whose `value`/`candidates` contain literal `[project]`, and the draft inputs either lack the key or keep the raw `[project]` template — no `page-assembly-prep` or `national-brand-website` segment.
- Tests: T2a (real receiving manifest; `analytics_config_path` is optional, so demotion comes from the inputs scan) `page-assembly-prep draft with no project source reports the optional analytics input unresolved`, and T2b (manifest requiring `analytics_config_path` so `resolveImmediateEntry` resolves the templated value and the resolved-bucket cleanup is exercised) `a required input interpolated with no project source demotes its resolved field and verification`. Both assert `status !== 'RESOLVED'`, an `ambiguous_fields` entry `reason: 'unresolved_project_placeholder'` naming literal `[project]`, no `resolved_fields` entry, no `[project]` verification action, and no scope/blueprint segment.
- Command: same runner. Size: seconds. Rerun trigger: resolver edits.
- Condition check (D4): the condition "a demoted key must not appear in resolved_fields or keep its verification action" can break if D4 forgets the cleanup — T2b asserts `resolved_fields` has no `analytics_config_path` and no verification action targets a `[project]` path; shown red against a temporary edit where D4 pushes the ambiguous entry but skips the resolved/verification cleanup, discarded before commit. Output recorded below.
- Condition check (D2): "literal [project] must survive interpolation" — T2a/T2b's template assertion covers it (base = violation), red below.

### C3 — explicit `--project` and blueprint binding unchanged; bound project still refuses conflicts (A,C)

- Proof: existing project-binding describe covers all conditions: `bound blueprint resolves [project]/[project_slug]` (line 2073), `explicit context callers ... input.projectBinding` (2107), `a differing --project value refuses` (2129), `unbound blueprint resolves [project] from the project input unchanged` (2148), `bound project keys refuse a differing literal binding/existing/overlay/phase input` (2288), `supplied non-required project keys still enforce the binding conflict` (2491). Plus T1/T4 assert the unbound explicit path keeps working (`project_name` source and `--workspace` carry).
- Observation: before/after identical green for the whole describe; catches a D1 regression that would drop bound or explicit sources.
- Command: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`. Size: seconds. Rerun trigger: resolver edits.
- Condition check (D1): "bound wins over existing project_name" — covered by existing `bound project keys resolve from project_binding ahead of agreeing sources` (2250); no new case needed since the same condition is already locked.

### C4 — dev-build-astro page-assembly-prep draft with `--workspace website` carries `inputs.workspace: website`, passes dispatch validator, completion obligation resolves to `/.spec/workspaces/website/...` (red on base)

- Observation: two boundaries. (a) `draft()` report `draft_handoff.inputs.workspace` before (base: absent) vs after (`'website'`). (b) `validateHandoffSchema` errors on the drafted handoff before (base: `subroutine-output-placeholder-unresolved ... [workspace]`) vs after (absent), and `collectObligations` on the draft yields `/.spec/workspaces/website/context/development/klobuk/unit-specs/form-keys.yaml` in obligations. Catches the #451 product failure (dispatch blocked without hand edit).
- Test: T4 `page-assembly-prep draft with --workspace writes inputs.workspace and resolves the forms-provision obligation` — draft as in T1 with `workspace:'website'` and `existingHandoff` carrying `project_name`/`output_path`; assert `inputs.workspace==='website'`; build the handoff as `draft_handoff` + `objective` + `user_confirmation:{proceed:true}`; run `validateHandoffSchema(h,'dev-build-astro',createHandoffValidationContext(()=>resolvedEffectivePhases('website/national-brand-website', parseBlueprintPhases('website/national-brand-website'))))` and assert `valid===true` with no `subroutine-output-placeholder-unresolved` error; run `collectObligations(null, h, 'dev-build-astro')` and assert obligations contain the resolved form-keys path and `unknown` is empty.
- Command: same runner. Size: seconds. Rerun trigger: resolver edits, forms-provision `outputs_written`, validator changes.
- Condition check (D5): "only `input.workspace` writes the key" — the no-`--workspace` half of T5 (below) covers it.

### C5 — differing existing `inputs.workspace` refused naming both values; no `--workspace` never synthesizes the key and preserves an existing value (A,B)

- Observation: `draft()` outcome before (base: existing `seo` overwritten silently / key absent) vs after (`WORKSPACE_BINDING_CONFLICT` throw naming `seo` and `website`; absent-supply case leaves `inputs.workspace` undefined; existing `seo` with no `--workspace` stays `seo`).
- Test: T5 `workspace binding agreement` — (a) existing `{inputs:{workspace:'seo'}}` + `workspace:'website'` -> `assertThrowsWith(...,'WORKSPACE_BINDING_CONFLICT',...)` asserting both `seo` and `website` appear; (b) no `workspace` arg, existing `{inputs:{workspace:'seo'}}` -> `inputs.workspace==='seo'`; (c) no `workspace` arg, no existing -> `inputs.workspace===undefined`.
- Command: same runner. Size: seconds. Rerun trigger: resolver edits.
- Condition check (D5): "existing value preserved when nothing supplied" can break by unconditional write — case (b) is the case; shown red at planning by a temporary edit writing `inputs.workspace` unconditionally (undefined clobber visible), discarded before commit; red recorded below.

## Red evidence (recorded at plan.synthesis; check logs under `implementation/`)

- T1 red on base (`check plan-t1-t2-t4-t5-red: 1`): `Expected "/.spec/workspaces/website/deliverables/architecture/analytics-config/klobuk/analytics-config.yaml"`, `Received "/.spec/workspaces/website/deliverables/architecture/analytics-config/page-assembly-prep/analytics-config.yaml"` — the #450 scope-derived path.
- T2a red on base (same run): `Expected: not "RESOLVED"` — base reports the templated input resolved; the violation is the criterion failure itself.
- T2b/D4-cleanup temp-edit red (`check plan-t2b-cleanup-violation: 1`): temporary demotion that pushes the ambiguous entry but skips resolved/verification cleanup fails `Demoted input must leave resolved_fields: Expected false, Received true`. Edit discarded before commit.
- T4 red on base (same run): `--workspace must write inputs.workspace: Expected "website", Received undefined` — the #451 missing key.
- T5 conflict red on base (same run): `A differing existing inputs.workspace must be refused: expected function to throw`.
- T5 (b) preserve temp-edit red (`check plan-t5-preserve-violation2: 1`): unconditional `inputs.workspace` write fails `An existing value survives when no workspace is supplied: Expected "seo", Received undefined`. Edit discarded before commit.
- Green after implementation (`check plan-fix-verify: 0`): 118 pass, 0 fail; sibling resolver consumers (`check plan-sibling-regressions: 0`, `check plan-remaining-regressions: 0`) 381 pass, 0 fail.

## Implementation notes

- 2026-10-28: Repair F1 by checking workspace agreement after required-input and remaining-overlay resolution, retaining the initial existing-input check. Brief criterion 4 and design Q1 require the supplied workspace to reach the handoff and completion reader unchanged.
