# Brief U1: declared-type gate-arg binder

Worktree: `/home/ivan/.akrogon/worktrees/framework/declared-type-binding-u1`

## 1. Goal

Bind every `${key}` placeholder in verification-gate `args` and `evidence.path` by the key's declared type, per plan decisions D1, D2, D4, D5, D6, D7. Path-typed values resolve once through `resolveRepoPathField` to an absolute repo path; non-path types pass through unchanged; undeclared and untyped keys fail `GATE_INPUT_UNBOUND` naming the reason; `dist_root` keeps its own resolver.

## 2. Acceptance criteria

1. `loadDeclaredArgTypes(skillDir)` exists in `.claude/hooks/infrastructure/subroutine-registry.ts` and returns a `Map<string, string | undefined>`: key present with a type string = declared-typed; key present with `undefined` = declared-untyped; key absent = undeclared.
2. `resolveGateArg` substitutes a `path`-typed key with `resolveRepoPathField(value)`; a non-path key with the raw string; a suffixed arg `${key}/rest` keeps the literal rest appended.
3. Undeclared key → `GATE_INPUT_UNBOUND` with reason `undeclared`; declared-untyped → `untyped`; declared but no non-empty string value in `handoff.inputs[key]` then `handoff.outputs[key]` → `no bound value`.
4. `resolveGateProjectPath` uses the same declared-type bind (D5), preserving `GATE_INPUT_UNBOUND` on `project_path` and all `GATE_DIST_ROOT_FOREIGN_BUILD` codes.
5. `evidence.path` is consumed by `resolveRepoPathField(sourcePathRaw)` instead of strip-slashes + `resolveInRepo` (D6).
6. `${dist_root}` bypasses the type map entirely.
7. Both `GATE_INPUT_UNBOUND` failure messages (script argv arg index and `evidence.path`) append the reason.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` lines ~975-1460 (`GateArgBinding`, `resolveGateProjectPath`, `resolveGateDistRoot`, `resolveGateArg`, `runVerificationGates` gate loop, evidence-path site)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`canonicalSubroutineMarkdownFiles`, `readSubroutineFrontmatter`, `loadSubroutineInputs`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`)
- `.claude/hooks/types/contracts.ts` (`InputManifest`, `ManifestEntry`, `Frontmatter` in `.claude/hooks/types/`)
- `.claude/hooks/tests/gate-declared-type-binding.test.ts` (committed; defines expected behavior)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Add to `subroutine-registry.ts`:
  ```ts
  export function loadDeclaredArgTypes(skillDir: string): Map<string, string | undefined>
  ```
  Implementation: `extractFrontmatter(fs.readFileSync(skillDir + '/SKILL.md'))` guarded by `fs.existsSync` (reuse the `isFrontmatterError` guard as in `readSubroutineFrontmatter`); record `inputs.required`, `inputs.optional`, `inputs.variants[].required` entries (`{key, type}`; `typeof e.type === 'string' ? e.type : undefined`), first-wins via `if (!map.has(key)) map.set(key, type)`. Then `canonicalSubroutineMarkdownFiles(repoRoot())`, filter `entry.skill === skillName` where `skillName = path.basename(skillDir)`, iterate sorted order; per file use `readSubroutineFrontmatter(skillName, entry.subroutine)` and skip non-`ok` statuses; per file record `inputs` sections (same shapes) before `outputs` entries (`Array.isArray(fm.outputs)`, entries `{key, type}`).
- `skill-completion.ts`:
  - `GateArgBinding` gains `types: Map<string, string | undefined>`.
  - `GateArgResolution`'s `GATE_INPUT_UNBOUND` variant gains `reason: string`.
  - New private `bindDeclaredKey(key, binding): GateArgResolution` implementing criterion 3 logic; `resolveGateProjectPath` delegates to it for `project_path` (cache in `binding.projectPath` as today); `resolveGateArg` calls it for every non-`dist_root` key.
  - `runVerificationGates`: `const gateArgBinding: GateArgBinding = { handoff, openedAt, types: loadDeclaredArgTypes(skillDir) }` — `skillDir` is already `path.dirname(skill.path)` in scope.
  - Failure message sites: `placeholder "<key>" <reason>` instead of `has no bound value` alone — keep the existing `GATE_INPUT_UNBOUND: gate "<id>" arg <index> placeholder "<key>"` and `GATE_INPUT_UNBOUND: evidence gate "<id>" evidence.path placeholder "<key>"` prefixes and append the reason (`is undeclared` / `is untyped` / `has no bound value`).
  - Evidence path site: `const sourcePath = resolveRepoPathField(sourcePathRaw);` (drop the `.replace(/^[/\\]+/, '')` + `resolveInRepo`).
  - Import `loadDeclaredArgTypes` from `../infrastructure/subroutine-registry`.

Owned paths: `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/posttool/skill-completion.ts`. No shared test resource. No prerequisite.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, SKILL.md, subroutine file or `verification-gates.json` — declarations are U2's scope; a red test on real-skill declarations is expected until U2 lands (see section 7).
- Do not change `resolveGateDistRoot`, `resolveDispatchRoute`, or route-binding code — behavior is locked (criterion 5).
- Do not change `HandoffOutputs` or handoff contracts — read `binding.handoff.outputs` through a narrow cast inside `bindDeclaredKey`, e.g. `(binding.handoff.outputs as Record<string, unknown> | undefined)?.[key]`.
- Do not read types from `skill.inputs` (registry) — D1 requires the disk read so the live-list check uses the identical function.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restated: scope, interfaces and exclusions above stand unless A revises this brief.

## 6. Ordered steps

1. Add `loadDeclaredArgTypes` to `subroutine-registry.ts` (criterion 1). Advisory: 1 file.
2. Rewrite the binding block in `skill-completion.ts` (criteria 2-7): `GateArgBinding.types`, `bindDeclaredKey`, `resolveGateArg`, `resolveGateProjectPath`, message sites, evidence-path resolution. Advisory: 1 file, under 12 turns.
3. Run `bun run hooks:typecheck` from the repo root of the worktree (needs `bun install --frozen-lockfile --backend=copyfile` first; it is already run once in this worktree? No — run it first under `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).
4. Run the targeted commands in section 7.

## 7. Commands

Keep outputs with `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-route-binding -- bun test ./.claude/hooks/tests/gate-route-binding.test.ts` — expected: all green (fixture declarations are committed; the real-skill fixture there is `test-gate-worker`, fully declared).
- `akrogon run-check --name u1-residue-runner -- bun test ./.claude/hooks/tests/residue-gate-runner.test.ts` — expected: all green.
- `akrogon run-check --name u1-declared-binding -- bun test ./.claude/hooks/tests/gate-declared-type-binding.test.ts` — expected: fixture-skill cases green; the three `arch-create-analytics-config` cases may still be red because U2's `type: path` corrections are not in this worktree yet — report each result honestly; do not edit declarations.
- `akrogon run-check --name u1-live-list -- bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` — expected: the new criterion-6 test fails naming undeclared real keys (`project_path` in `dev-build-astro`, `design_system_path` in `design-create-design-system`, mis-typed `deliverable_dir`); other tests in the file may also fail on the same missing declarations. That red is U2's scope; report it, do not fix.

## 8. Done-when, evidence and report

Commit only your chunk on the detached HEAD with a `feat(declared-type-binding):` or `fix(declared-type-binding):` style message, and return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check log lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
