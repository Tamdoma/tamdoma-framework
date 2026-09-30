# Plan: offer-walk-binding

Direct synthesis (debate: no). Brief + locked design + live surfaces only.

## Findings

- F1: every advance path deletes departed-phase records (`hook-state-checkpoint.ts:317`, `posttool-core.ts:418`, `advance-phase.ts:535`), and plain-phase completion auto-advances. A walk that reaches `phase: completed` through real progression therefore holds zero blueprint-mode records at re-entry. Under the locked "no records, no receipt" rule, no completed walk could ever leave a receipt, which defeats the leaf's Why. Resolved by D6 (retain on final advance) plus open limitation L1.
- F2: none of the three named skills' real skill-level manifests has a required key that resolves through a `[project]`-bearing registry pattern (`skill-dependencies.yaml` has no entries for `output_path`, `project_name`, `project_slug`, `deploy_action`, or any deploy variant key; analytics has no variants). Only astro's real `phases/component-build` subroutine manifest requires `[project]`-pattern keys (`component_library_path`, `design_system_path`). Deploy's real manifests offer no project surface at all. Resolved by D10 (collective reading with per-skill assertions).

## Decisions

- D1: `draft()` normalizes the bound project once. After identity resolution, when the active blueprint declares `project_binding`, the bound value is `blueprintBindings[key]`. A CLI `--project` that differs throws `PROJECT_BINDING_CONFLICT`. The resolved input carries the bound value as `project`, so `interpolatePattern` observes it with no signature change. New optional `ResolverInput.projectBinding` overrides the key for explicit-`blueprintPhases` callers; otherwise the key comes from `parseBlueprintProjectBinding(context.blueprint)`. `EffectiveBlueprintContext` gains `projectBinding: string | null`.
- D2: `resolveImmediateEntry` handles `project_name`/`project_slug` first (after the excluded/skipped check, before existing-handoff, overlay, and programmatic sources). The bound value wins; any differing value from existing handoff, overlay, literal binding, or draft input throws `PROJECT_BINDING_CONFLICT` through one shared `assertProjectBindingAgrees(key, value, bound)` helper, which also refuses a `--project` conflict. Resolved source is the new `ResolverSource` member `project_binding` (`contracts.ts`; no exhaustive switches exist on this union).
- D3: the slug pattern lives as exported `PROJECT_BINDING_VALUE_PATTERN = /^[a-z][a-z0-9-]*$/` in `phase-actor.ts`, next to the new `parseBlueprintProjectBinding(blueprintName): string | null` (reads frontmatter `project_binding`, non-string yields null). Both modules already import from `phase-actor.ts`, so no new dependency edge. The resolver validates the bound value against it before use (fail-closed `PROJECT_BINDING_CONFLICT`); entry validates the incoming value (D5).
- D4: receipt directory derives from `dirname(snapshot.path)`, which equals the brief's `/.spec/workspaces/<workspace>/orchestrator/walks/...` for workspace states and degrades to `/.spec/orchestrator/walks/...` for root states. Blueprint and binding-value segments are sanitized for path safety (only adversarial values change; normal slugs pass through byte-identical).
- D5: `enterBlueprintChecked` order is validate inputs (binding keys, then project value format: missing/non-string/off-pattern refuses `BLUEPRINT_BINDING_INVALID`) → unfinished-records check → build receipt → write receipt file (any write failure refuses with no state mutation) → delete records → arm gate → result. `BlueprintEntryResult` entered variant gains `receiptPath: string | null`; `enter-blueprint.ts` prints a `receipt: <path>` line when non-null and is otherwise unchanged (the write already happens inside its `withProgression` call).
- D6 (design amendment, for review): the final advance (destination `completed`) retains departed-phase records. Guard the three deletion call sites with `advancement.to !== 'completed'` (`hook-state-checkpoint.ts:317`, `posttool-core.ts:418`, `advance-phase.ts:535`). Without this, F1 makes criterion 5's letter unachievable: no completed walk could present records at re-entry. Behavior change is confined to post-completion record lifetime; completed records never block re-entry (unfinished check only) and re-entry still deletes them.
- D7: a walk with no blueprint-mode records writes no receipt (locked design kept).
- D8: schema change is additive with no version bump (browser-packs precedent). `blueprint.schema.yaml` gains optional `bindings` (array, no `item_fields`: items are strings, and the generic item validator assumes objects) and optional `project_binding` (string). The `project_binding`-names-a-declared-binding rule is a post-check in `validate-yaml-frontmatter.ts` gated on `schemaFile === 'blueprint.schema.yaml'`, next to the `parallel-with` cross-check precedent.
- D9: no `validate-spec-path.ts` allowlist change. The receipt is written by the entry script via `fs`, not through an agent write lane, and no skill declares it in `produces:`.
- D10 (brief reading, for review): criterion 3 reads collectively across the three real drafts. Astro drafts prove `project_name` divergence per slug; analytics drafts prove `project_slug` divergence; `[project]` deliverable-path divergence is proven through astro's real `phases/component-build` subroutine manifest (existing `loadSubroutineInputs` precedent in `handoff-resolver.test.ts:406`); deploy drafts under both bindings prove a clean no-op (no project keys, no conflict). The conflict refusal is proven with an overlay value differing from the bound slug. Deploy cannot prove differing paths because F2 leaves it no project surface.
- D11: criterion 5/6/7 replay tests run under `workspace: global` (root sentinel plus workspace `state.md`) so the brief's exact `workspaces/<workspace>` receipt path is exercised and bare fixture-blueprint names keep resolving in the global package. The test file gains workspace-aware helper variants (state path, hook-state read, handoff writer under the workspace orchestrator dir) mirroring the existing root helpers; `resetWorkspaceCache()` after sentinel writes.
- D12: the shared replay fixture `test-adv-offer` declares `bindings: [offer_slug]` plus `project_binding: offer_slug` with one parallelizable phase. Multi-unit manifest close walks offer-a to `completed` with all unit records present (D6); the receipt then holds every dispatch path, `phase: completed`, `finished: true`. A second fixture `test-adv-offer-ext` declares `offer_slug` plus one `extension_points` entry for criterion 8.
- D13: no selection-code change for criterion 8. The test simulates the step-8 write via `fs` (no backend function exists; the recipe is agent-executed), re-enters, and asserts `selected_extension_ids: []`, `extension_selection_log: []` (read from state text; the snapshot type lacks the log) plus the re-resolved full offer list (allowlist plus manifest `description`, mirroring Common Resolution steps 3-7). The offered extension is the copied known-valid `fixture-extension-proof` package.
- D14: the later-offer paragraph lands as `### Later offer` in the blueprint's Workflow Diagram section: `/admin-select-blueprint advertising-landing-page` with a new `offer_slug`, running `enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.
- D15: checksum regeneration is the last write to the hook tree (repo script; surgical update acceptable on a drifted base per learnings).

## Risks

- R1: D6 changes post-completion record lifetime; an existing test may assert deletion after the final advance. Mitigation: full `hooks:selftest` plus `hooks:parity` before finishing; no other advance semantics change.
- R2: criterion-6 byte-equality must account for `mutateHookStateStrict` always persisting; compare parsed hook-state (both reads normalized) and exact `state.md` bytes, with no deprecated fields in the seed.

## Open limitation

- L1: on multi-phase blueprints, intermediate advances still delete per-phase records before re-entry, so the receipt captures only records still present at re-entry (the final phase's after D6). Per-phase accumulation across advances is future work, out of locked scope.

## Read-first paths

- `.claude/hooks/infrastructure/handoff-resolver.ts` (`interpolatePattern` l.241, `resolveImmediateEntry` l.715-729, `resolveDraftBlueprintContext`, `createDraftContext`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`enterBlueprintChecked` l.669, `withProgression` l.473, approval deletion l.317)
- `.claude/hooks/infrastructure/phase-actor.ts` (`parseBlueprintBindings` l.340)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch`, `mutateHookStateStrict` always persists)
- `.claude/hooks/types/contracts.ts` (`ResolverSource`)
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`parallel-with` cross-check precedent)
- `.claude/workflow/scripts/enter-blueprint.ts`, `.claude/workflow/scripts/advance-phase.ts` (close deletion l.534)
- `.claude/hooks/posttool/posttool-core.ts` (auto-advance deletion l.417)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (bind trio, `completeDispatch`, manifest close, `test-adv-bind` fixture)
- `.claude/hooks/tests/handoff-resolver.test.ts` (subroutine-manifest precedent l.406, `setBlueprintState`)
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` (inline blueprint cases)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/schemas/blueprint.schema.yaml`
- `.claude/skills/admin-select-blueprint/SKILL.md` (steps 5-8), `.claude/skills/_shared/subroutines/mapping/extension-selection.md`
- `learnings/LESSONS.md`: bare-blueprint-name-needs-workspace, orchestrator-path-allowlist, repo-root-cache, bun-test-path-needs-dot-slash, checksums-after-post-generation-edits.

## Needed interfaces

```ts
// phase-actor.ts
export const PROJECT_BINDING_VALUE_PATTERN: RegExp; // /^[a-z][a-z0-9-]*$/
export function parseBlueprintProjectBinding(blueprintName: string): string | null;

// handoff-resolver.ts
interface ResolverInput { projectBinding?: string | null; /* rest unchanged */ }
interface EffectiveBlueprintContext { projectBinding: string | null; /* rest unchanged */ }
interface DraftResolutionContext { boundProject: string | undefined; /* rest unchanged */ }
function assertProjectBindingAgrees(key: string, value: unknown, bound: string): void; // throws PROJECT_BINDING_CONFLICT

// contracts.ts
type ResolverSource = /* existing members */ | 'project_binding';

// hook-state-checkpoint.ts (via hook-state.ts facade)
type BlueprintEntryResult =
  | { status: 'entered'; blueprint: string; phase: string; phaseIndex: number; enteredAt: number; receiptPath: string | null }
  | { status: 'refused'; message: string };

// walk-receipt.ts (new)
interface WalkReceipt {
  schema: 'walk-receipt-v1';
  blueprint: string;
  bindings: Record<string, string>;
  phase: string;
  workflow_state: string;
  finished: boolean;
  dispatches: Array<{ key: string; skill: string; handoff_path: string; log_path: string; opened_at: number; completed_at: number }>;
  step_commits: string[];
  written_at: string;
}
export function buildWalkReceipt(state: HookStateData, snapshot: WorkspaceStateSnapshot): WalkReceipt | null; // null when no blueprint-mode records
export function walkReceiptPath(orchestratorDir: string, blueprint: string, bindings: Record<string, string>, firstOpenedAt: number): string;
// walks/<blueprint>/<values joined by "+" in key order>/<firstOpenedAt>.json; segments sanitized
```

`buildWalkReceipt` is pure; the caller writes the file and computes `firstOpenedAt` (min `opened_at` over deleted records) during its deletion scan. Every receipt dispatch has `completed_at` because the unfinished check runs first.

## Acceptance criteria

1. Blueprint frontmatter declares `bindings: [offer_slug]` and `project_binding: offer_slug`; schema defines both; `project_binding` must name a declared binding; fixture with undeclared key fails validation.
2. Bound blueprint resolves `[project]`/`[project_slug]` from `blueprintBindings[project_binding]`; differing `--project` refuses `PROJECT_BINDING_CONFLICT`; unbound blueprints resolve as today.
3. Bound `project_name`/`project_slug` resolve ahead of existing, overlay, and programmatic sources with one shared conflict check; real three-skill drafts diverge per slug per D10; conflicting overlay refuses.
4. Malformed project value (`../x`, `Offer A`, empty) refuses `BLUEPRINT_BINDING_INVALID` before any record change.
5. Re-entry writes the receipt to the brief's path before deleting records, holding bindings, phase, workflow state, `finished`, each deleted record's paths and times, and step commits; replay walks offer-a to completion and finds every dispatch path.
6. Failed receipt write refuses with `state.md` and `.hook-state.json` unchanged.
7. Same slug twice writes a second receipt and leaves the first unchanged.
8. Re-entry clears extension selection and the full offer list resolves again; no selection-code change.
9. Blueprint body names the later-offer entry command.
10. `hooks:typecheck`, `hooks:verify`, `hooks:parity`, `contracts:verify`, `hooks:selftest` pass.

Credentials: the design names no env vars; no `.env` check applies.
Dependencies: none. Within-leaf order follows the checklist.

## Ordered checklist

1. `phase-actor.ts`: add `PROJECT_BINDING_VALUE_PATTERN` and `parseBlueprintProjectBinding` beside `parseBlueprintBindings`. (crit 2, 3, 4)
2. `contracts.ts`: add `'project_binding'` to `ResolverSource`. (crit 3)
3. `handoff-resolver.ts`: context/input `projectBinding` plumb-through; bound-project normalization in `draft()` with `--project` conflict refusal; `assertProjectBindingAgrees`; `resolveImmediateEntry` project-keys-first block recording source `project_binding`. (crit 2, 3)
4. `walk-receipt.ts` (new): `WalkReceipt`, `buildWalkReceipt`, `walkReceiptPath` with segment sanitization. (crit 5, 6, 7)
5. `hook-state-checkpoint.ts`: `enterBlueprintChecked` project-value validation plus build-write-receipt-before-delete ordering; `receiptPath` on the entered result. (crit 4, 5, 6, 7)
6. `enter-blueprint.ts`: print `receipt: <path>` when the result carries one. (crit 5)
7. Final-advance retention guards at the three deletion call sites (D6). (crit 5, 7)
8. `blueprint.schema.yaml`: optional `bindings` (no `item_fields`) and `project_binding`; no version bump. (crit 1)
9. `validate-yaml-frontmatter.ts`: `project_binding`-in-`bindings` post-check for blueprint schema. (crit 1)
10. `advertising-landing-page.md`: frontmatter bindings plus `### Later offer` body paragraph. (crit 1, 9)
11. `validate-yaml-frontmatter.test.ts`: undeclared-key fixture fails; bound `advertising-landing-page` frontmatter passes. (crit 1)
12. `handoff-resolver.test.ts`: criterion 2 trio (bound value via real registry `[project]` pattern, conflict refusal, unchanged fallback on an unbound real blueprint); criterion 3 real-manifest drafts per D10 plus overlay refusal. Extend the blueprint-state helper with `blueprint_bindings`. (crit 2, 3)
13. `phase-advance-replays.test.ts`: workspace-aware helpers; `test-adv-offer` and `test-adv-offer-ext` fixtures; criterion 4 invalid trio with unchanged-state assertions; criterion 5 walk-to-completion receipt assertions; criterion 6 unwritable-walks refusal with unchanged-state assertions (restore perms after); criterion 7 same-slug-twice assertions; criterion 8 selection-clear plus full-offer re-resolution. (crit 4, 5, 6, 7, 8)
14. Regenerate hook checksums last; run the full criterion-10 suite. (crit 10)

Docs: only the blueprint file itself changes (criterion 9 deliverable); no skill, subroutine, or operator doc needs edits.

## Verification map

| Criterion | Proof command (repo root) | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` | schema/cross-check regression | seconds | after touching schema, validator, blueprint frontmatter |
| 2, 3 | `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` | resolver bound-project regression | seconds | after touching resolver, contracts, phase-actor |
| 4-8 | `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` | entry/receipt/selection regression | minutes | after touching checkpoint, receipt, advance paths, fixtures |
| 10a | `bun run hooks:typecheck` | type drift in hook tree | seconds | after touching any hook `.ts` |
| 10b | `bun run hooks:parity` | enforcement parity drift | minutes | after touching enforcement-adjacent code |
| 10c | `bun run contracts:verify` | contract drift (blueprint coverage, deps) | seconds | after touching blueprints, skills, deps |
| 10d | `bun run hooks:selftest` | any hook-suite regression incl. D6 fallout | minutes | before finishing, after any hook change |
| 10e | `bun run hooks:verify` | full gate incl. typecheck, selftest, scans | minutes | final gate before delivery |

Review notes: D6 amends the locked design (advance-path retention, required by F1); D10 fixes the collective reading of criterion 3 (required by F2). L1 records the remaining multi-phase intermediate-evidence limitation.

## Implementation notes (check.fix round 1, 2026-09-30)

Repair brief: `implementation/brief-6.md`. No locked decision changed; criteria unweakened.

- R-D1 refines D1 (review-B F1): `[project_slug]` must preserve an accepted bound identity byte-identical (`offer--a` and `offer-a-` are distinct accepted bindings that the lossy slugify collapses to `offer-a`, breaking offer isolation). `interpolatePattern` gains provenance: new optional `ResolverInput.boundProject` carries the validated bound value; `projectSlug` is `boundProject` as-is when present, else the existing slugify of `project`. Unbound resolution stays byte-identical (criterion 2's unchanged fallback), and the locked pattern text is untouched. Agreement test covers consecutive and trailing hyphens.
- R-D2 refines D2 (review-B F2): conflict detection moves to a single pre-resolution sweep in `draft()` because the merged draft hides sources. When bound, every supplied value for `project_name`/`project_slug` from existing handoff, overlay, original phase inputs (`effectivePhaseInputs`, not the merged draft), and literal binding is asserted through `assertProjectBindingAgrees` regardless of required-entry status; `resolveImmediateEntry`'s project block then only writes the bound value with source `project_binding`. Regressions: agreeing existing value masking a conflicting phase input throws; supplied non-required project keys are enforced.
