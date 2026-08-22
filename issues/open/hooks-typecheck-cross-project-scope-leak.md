# Seeded Issue

## User Intent Snapshot

An operator pulled a framework update from upstream through the sanctioned factory-update lane. The merge landed cleanly with no conflicts. Immediately afterward the framework's own `hooks:typecheck` gate went red with three errors, all located in the issue-lifecycle subsystem — code the operator did not write and the merge did not conflict on. Investigation traced the failure to the hooks typecheck project silently typechecking a sibling subsystem that a different project owns, reached through a single un-annotated cross-subsystem import bridge. The operator asks whether this is a genuine framework defect and, if so, for a portable seed carrying the systemic diagnosis upstream rather than the local narrowing that restored green.

Seed grill gate: no material fuzz across the upstream facets. The bridge reachability and both error classes were reproduced against the merged tree.

## Observed Symptom

- After a clean upstream merge, `bun run hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json`) exits non-zero with three errors:
  - `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts(38,43)` — TS2339 `Property 'dir' does not exist on type 'ImportMeta'` (Bun's `import.meta.dir`).
  - `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts(75,66)` — TS2339, same `import.meta.dir`.
  - `issues/.scripts/lifecycle/run-status-boundaries.ts(281,42)` — TS2353 `'maxAliases' does not exist in type 'LoadOptions'` (js-yaml load option).
- None of the three files is in the hooks project's `include` set. `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`. The three files live under `issues/.scripts/lifecycle/**`.
- They are pulled into the hooks project transitively. One in-scope root file, `.claude/workflow/scripts/classify-merge-for-docs-review.ts`, carries `import type { DiffEntry } from '../../../issues/.scripts/audit-reference-index-drift'`. Although type-only at the bridge, that target module carries value imports (`import { ... } from './lifecycle'`), and `issues/.scripts/lifecycle.ts` in turn value-imports `./lifecycle/cli/cli-core` and `./lifecycle/run-status-boundaries`, so the whole lifecycle graph enters the hooks program for type checking.
- The subsystem declares a different owning project. `issues/.scripts/package.json` defines its typecheck as `tsc -p ../../tsconfig.json` — the root project, not the hooks project. The root project supplies the ambient types the lifecycle code assumes; the hooks project historically did not.
- The two error classes have different root causes. The `import.meta.dir` errors are a pure ambient-types mismatch: the lifecycle code is correct Bun code and typechecks under a `bun`-typed project, but `tsconfig.hooks.json` pinned `"types": ["node"]`, which suppresses the installed `bun` ambient declarations. The `maxAliases` error is a genuine type error against `@types/js-yaml@4.0.9` (the version resolved in this environment), whose `LoadOptions` does not declare `maxAliases`; that error would also surface under the subsystem's own project unless it resolves a js-yaml types version that still carries the option.

## Expected Behavior

A typecheck project checks the files it owns. A project's `include` globs plus the ambient-type and dependency contract in its `compilerOptions` should describe one coherent unit; an import that reaches out of that unit into a sibling subsystem with a different contract should either not exist, be annotated so it does not drag the sibling's implementation into scope, or be accompanied by a shared contract that makes the two projects' assumptions agree. A clean merge of correct upstream code should not turn a green gate red on files that gate does not own.

## Violated Intent

- The hooks typecheck gate's purpose is to verify the hooks and workflow code. It instead verifies the issue-lifecycle subsystem as a side effect, so its verdict now depends on a subsystem outside its stated scope and on that subsystem's dependency versions.
- The framework declares, in `issues/.scripts/package.json`, that the lifecycle subsystem is typechecked by the root project. The hooks project annexes the same files under a different ambient-type contract, so one body of code is checked by two projects that disagree about which ambient types and dependency options are in force.
- The lifecycle code depends on the Bun ambient environment (`import.meta.dir`) and on a js-yaml load option, but neither dependency is declared at the boundary the bridge crosses. Nothing in the hooks project's contract records that importing this subsystem requires `bun` types or a specific js-yaml types version.

## Why This Is Systemic

- The failure is unconditional after any merge that carries this code. It does not depend on operator action, handoff content, or project data; it depends only on the bridge import existing and on the hooks project's ambient-type contract, both fixed by the framework.
- The bridge is invisible until it breaks. `classify-merge-for-docs-review.ts` needs only a single type from the issues subsystem, yet its import forces the entire lifecycle value-import graph into the hooks program. The cost of the cross-subsystem edge is paid in a different project than the one that declares the edge.
- Two independent contracts are entangled. The hooks project's `types` array and the resolved js-yaml types version now co-determine whether a file in `issues/.scripts/lifecycle/**` compiles. A change to either — narrowing `types`, bumping js-yaml — can redden a gate that names neither subsystem.
- The ownership split is unbound. The producing subsystem declares its own owning project; the consuming project silently overrides that by import. No shared declaration reconciles the two, so neither side can detect that it is checking the other's code under the wrong contract.
- The blast radius is the framework's core verification gate. `hooks:typecheck` is a dependency of `hooks:verify:core` and `framework:verify:core`, so a red hooks typecheck blocks the whole verification chain out-of-the-box after a clean update.

## Broken Systemic Contract

The smallest broken contract: the hooks typecheck project (`tsconfig.hooks.json`) transitively typechecks the `issues/.scripts/lifecycle/**` subsystem through an un-annotated cross-subsystem import bridge (`.claude/workflow/scripts/classify-merge-for-docs-review.ts`), even though that subsystem declares a different owning project (`issues/.scripts/package.json` → root `tsconfig.json`) with a different ambient-type and dependency contract. The two projects disagree about which ambient types (`bun`) and which dependency option surface (`js-yaml` `maxAliases`) are in force for the same files, and nothing binds the producing and consuming projects to one declaration, so a clean merge reddens the hooks gate on code it does not own.

## Scope Of The Problem

- Affects every consumer that pulls this revision through the factory-update lane. The bridge and the lifecycle code are framework-owned, so the reach is universal, not project-specific.
- The `import.meta.dir` half affects every consumer whose hooks project restricts `types` to exclude `bun`; the `maxAliases` half affects every consumer whose resolved `@types/js-yaml` omits the option. The two halves can present together or separately depending on the consumer's environment, which makes the symptom look inconsistent across sites.
- Detection is displaced to the operator at update time, and the failure presents as three ordinary type errors in an unfamiliar subsystem rather than as a scope-leak diagnosis, so the operator must trace the import graph to learn that the hooks project is checking files it does not own.
- The subsystem's own project may or may not be green depending on its js-yaml types version, so "the lifecycle code is fine, only the scope leak is wrong" is true for the `import.meta.dir` half but not necessarily for the `maxAliases` half. The report separates these deliberately.

## Recommended Direction

1. **Sever the subsystem from the hooks project, or annotate the bridge so it does not drag the implementation in.** The clean boundary is to keep `issues/.scripts/**` out of the hooks project entirely, since the subsystem declares the root project as its owner. Because TypeScript still follows value imports out of an in-scope file regardless of `exclude`, severing means removing the one in-scope root importer (`classify-merge-for-docs-review.ts`) from the hooks project, or breaking its dependency on the issues subsystem (for example by relocating the single shared `DiffEntry` type to a boundary module the hooks project owns) rather than adding `issues/**` to `exclude`, which does not prune import-reachable files.
2. **Declare the ambient-type contract at the boundary.** If the framework intends any project to typecheck the lifecycle subsystem, that project must carry `bun` in its `types` (matching how `skills:typecheck` and the other sibling typecheck scripts already pass `--types bun`). A subsystem that depends on the Bun ambient environment should not be checkable under a `node`-only contract.
3. **Bind the js-yaml dependency contract.** The `maxAliases` usage should either target a js-yaml types version that declares the option, pinned so producer and consumer resolve the same surface, or be removed if the option is not part of the js-yaml major the framework depends on. A dependency-version-specific option used without a pinned types contract is a latent break for any consumer that resolves a different version.
4. **Add a cross-project scope-leak guard.** A test that asserts the hooks project's resolved file set contains no `issues/**` file (or, generally, no file outside its declared subsystems) would have caught the annexation at the point the bridge was introduced, and would catch the next instance.

Whether the shared `DiffEntry` type belongs in a boundary module, a schema, or a shared contract file is a consult-time decision; this report stops before that planning.

## Acceptance Criteria

- `bun run hooks:typecheck` exits zero on a clean merge of this revision, with no error located outside `.claude/hooks/**` or `.claude/workflow/**`.
- The hooks project's resolved file set contains no file under `issues/**`, asserted by a test rather than by inspection.
- Any project that does typecheck `issues/.scripts/lifecycle/**` carries the `bun` ambient types the code requires, so `import.meta.dir` resolves without error.
- The js-yaml `maxAliases` usage compiles against the js-yaml types version the framework declares, with that version pinned so consumers resolve the same option surface, or the usage is removed.
- Introducing a new cross-subsystem import from an in-scope hooks/workflow file into `issues/**` fails a guard test instead of silently re-annexing the subsystem.

## Constraints And Exclusions

- Local remediation in the reporting project is excluded from this seed. To restore green locally, the consumer added `"bun"` to the hooks project's `types` and added `.claude/workflow/scripts/classify-merge-for-docs-review.ts` to the hooks project's `exclude`, severing the bridge from the root set. That local narrowing is not part of this issue; the seed carries the systemic diagnosis.
- Not a defect in the lifecycle code's use of `import.meta.dir`. Bun's `import.meta.dir` is correct in a `bun`-typed project; the defect is that the hooks project checks it under a `node`-only contract.
- The js-yaml `maxAliases` question is left mixed: it is a genuine type error against `@types/js-yaml@4.0.9`, and whether it is also wrong under the subsystem's own project depends on that project's resolved js-yaml types version, which this report does not assume.
- No change proposed to the docs-review classification logic itself. The bridge file's behavior is correct; only its cross-subsystem import edge and the project boundary are in scope.

## Sanitized Evidence Summary

An operator pulled a framework update through the factory-update lane; the merge landed with no conflicts. Immediately afterward `bun run hooks:typecheck` failed with three errors, all in `issues/.scripts/lifecycle/**`, a subsystem the hooks project does not list in its `include` globs. The files enter the hooks program transitively: an in-scope workflow file type-imports a module in the issues subsystem, and that module's value imports pull the whole lifecycle graph into the hooks project for checking. The subsystem declares a different owning project in its own `package.json`. Two of the three errors are a Bun ambient-types mismatch (`import.meta.dir` under a `node`-only `types`); the third is a js-yaml `maxAliases` option absent from the resolved `@types/js-yaml@4.0.9`. The condition is framework-owned and reproduces for any consumer pulling this revision.

## Grounding Anchors

- `issues/config.yaml`
- `tsconfig.hooks.json`
- `tsconfig.json`
- `issues/.scripts/package.json`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `issues/.scripts/audit-reference-index-drift.ts`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/lifecycle/run-status-boundaries.ts`
- `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts`
- `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts`

Grounding: `issues/config.yaml` (read), `tsconfig.hooks.json` (confirmed — include/exclude/types verified), `tsconfig.json` (confirmed — root extends astro strict, no explicit include), `issues/.scripts/package.json` (confirmed — typecheck targets root tsconfig), `.claude/workflow/scripts/classify-merge-for-docs-review.ts` (confirmed — sole in-scope root bridge, type-only import), `issues/.scripts/audit-reference-index-drift.ts` (confirmed — value import of `./lifecycle`), `issues/.scripts/lifecycle.ts` (confirmed — value imports of `cli/cli-core` and `run-status-boundaries`), lifecycle error files (confirmed — exact error lines from `tsc`).
