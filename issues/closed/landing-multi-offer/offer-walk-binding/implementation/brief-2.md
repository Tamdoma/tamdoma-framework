# Brief U2: bound-project resolver (crit 2, 3)

## 1. Goal

Implement plan D1 and D2 in `handoff-resolver.ts` and prove acceptance criteria 2 and 3 in `handoff-resolver.test.ts`: a blueprint declaring `project_binding` resolves `[project]`/`[project_slug]` and the `project_name`/`project_slug` inputs from the bound value, refuses conflicts with `PROJECT_BINDING_CONFLICT` through one shared helper, and leaves unbound blueprints untouched.

## 2. Numbered acceptance criteria

1. Bound draft resolves `[project]`/`[project_slug]` candidate paths from `blueprintBindings[project_binding]`; unbound blueprints resolve exactly as today.
2. A `--project` (input `project`) differing from the bound value throws `PROJECT_BINDING_CONFLICT`.
3. `project_name`/`project_slug` resolve from the bound value ahead of existing-handoff, overlay, literal-binding, and programmatic sources; any differing value from those sources throws `PROJECT_BINDING_CONFLICT` through the same helper as AC2; resolved source is `project_binding`.
4. Real-manifest test per the collective reading: `dev-build-astro` drafts diverge on `project_name` per slug, `arch-create-analytics-config` drafts diverge on `project_slug` per slug, astro's real `phases/component-build` subroutine manifest drafts diverge on `[project]` verification paths per slug, `dev-cf-workers-deploy` drafts clean under both bindings (identical, no conflict), and a conflicting overlay value throws.
5. `bun run hooks:typecheck`, the targeted test file, and the section 7 command pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/handoff-resolver.ts`: `interpolatePattern` (l.241), `resolveDraftBlueprintContext`, `resolveDraftIdentity`, `createDraftContext`, `resolveImmediateEntry` (l.715-729). Copy the existing `throw new Error(...)` refusal style (blueprint mismatch, phase contradiction).
- `.claude/hooks/tests/handoff-resolver.test.ts`: `setBlueprintState` (extend with `blueprint_bindings`), `assertThrowsWith`, and the `loadSubroutineInputs('dev-build-astro', 'phases/component-build')` precedent (l.406).
- `.claude/hooks/infrastructure/phase-actor.ts`: `PROJECT_BINDING_VALUE_PATTERN` and `parseBlueprintProjectBinding` (landed by U1; names byte-exact).
- `.claude/workflow/skill-dependencies.yaml`: `design_system_path` / `component_library_path` entries carry real `[project]` patterns for AC1 without inventing a registry.
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: U1 (pattern, parser, `'project_binding'` source member). Paths this unit owns: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`. Shared test resource: none. Consumed output: U1's exact export names.

Needed shapes (names byte-exact):

```ts
interface ResolverInput { projectBinding?: string | null; /* rest unchanged */ }
interface EffectiveBlueprintContext { projectBinding: string | null; /* rest unchanged */ }
interface DraftResolutionContext { boundProject: string | undefined; /* rest unchanged */ }
function assertProjectBindingAgrees(key: string, value: unknown, bound: string): void; // throws PROJECT_BINDING_CONFLICT
```

Behavior contract: key resolution is `input.projectBinding ?? parseBlueprintProjectBinding(context.blueprint) ?? null`; bound value is `context.blueprintBindings[key]`; malformed bound value (fails the shared pattern) throws `PROJECT_BINDING_CONFLICT` fail-closed; `draft()` normalizes `project` to the bound value once so `interpolatePattern` needs no signature change; the `resolveImmediateEntry` project-keys block runs after the excluded/skipped check and before the existing-handoff check.

Live-surface facts (verified, do not re-derive): no skill-level required key of the three skills has a `[project]` registry entry, so AC4's path divergence must use the component-build subroutine manifest; analytics has no variants; deploy proves no-op only.

## 5. Do-not, reasons and exceptions

- Do not change `interpolatePattern`'s signature: normalization upstream keeps the diff to one site and every existing caller working. Exception: none.
- Do not interpolate `[project]` in overlay, existing-handoff, or phase-input string values: those are user/programmatic literals and rewriting them corrupts intentional content. Exception: none.
- Do not touch `phase-actor.ts`, `contracts.ts`, checkpoint, receipt, schema, validator, blueprint, or replay-test files: other units own them. Exception: none.
- Do not touch `.claude/hooks/checksums.json`: A regenerates it last. Exception: none.
- Do not weaken AC4 to synthetic manifests for the named skills: the criterion demands real manifests. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: no signature change, no literal interpolation, no foreign files, no checksums, real manifests only, without a revised brief.

## 6. Ordered steps

1. `handoff-resolver.test.ts` (AC1-AC4): extend the blueprint-state helper with `blueprint_bindings`, write the criterion 2 trio plus the AC4 real-manifest tests and overlay refusal first; show red.
2. `handoff-resolver.ts` (AC1-AC3): plumb `projectBinding` through context and draft context, add normalization plus `assertProjectBindingAgrees`, add the project-keys-first block; show green.
3. Run `bun run hooks:typecheck`, `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`, and the section 7 command.
4. Commit only the two owned files.

Advisory size: 2 files, under 12 turns (test file is large; keep new cases tight).

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red/green and command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
