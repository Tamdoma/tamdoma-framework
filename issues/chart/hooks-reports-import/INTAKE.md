# Intake: hooks-reports-import

## Scope
Destination: the legacy hooks reports become chart intake with provenance so later charts can drain them. No leaf destination yet; grouping is Not Yet Specified until each report is grilled.

## Provenance
- Operator: 2026-09-12 /chart-issues note
- Legacy path: issues/open/hooks-typecheck-cross-project-scope-leak.md
- Legacy path: issues/open/hooks-typecheck-toolchain.md
- Legacy path: issues/open/bash-pretool-command-substitution-crash.md
- Legacy path: issues/open/output-window-lifetime.md
- Legacy path: issues/open/declared-output-window-blocks-versioning.md
- Legacy path: issues/open/async-agent-declared-output-window.md
- Legacy path: issues/open/pending-log-path-mismatch.md
- Legacy path: issues/open/orphaned-refactor-consumers.md
- Legacy path: issues/open/unscoped-library-load.md
- Legacy path: issues/open/claude-code-async-agent-model.md
- Legacy path: issues/open/activate-workspace-ordering.md

- Legacy path: issues/open/browser-cdp-launch-policy.md (joined 2026-09-12, consolidation)
- Legacy path: issues/open/open-tab-steals-focus.md (joined 2026-09-12, consolidation)

## Source: operator 2026-09-12
fix the two failing test-phase-actor cases so hooks:selftest can become blocking. import the reports about hooks. Use slot b

## Source: issues/open/hooks-typecheck-cross-project-scope-leak.md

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

## Source: issues/open/hooks-typecheck-toolchain.md

# Seeded Issue

## Observed Behavior

`bun run hooks:typecheck` failed in a fresh consumer project in two ways. First, `tsc` is not on the path, so the script exits with `command not found`. Second, running it through `bunx tsc` pulls the current TypeScript release, which rejects the project config with `TS5108: Option 'moduleResolution=node10' has been removed` (the config spells it `node`, which TypeScript treats as `node10`). The hook self-tests themselves pass, so the policy change made in the session could be verified by the test runner but not by the type-checker that `hooks:verify` runs first.

## Expected Behavior

`hooks:typecheck` should run on a fresh clone with the framework's declared dependencies alone, and the hook `tsconfig` should compile under the TypeScript version the framework pins. The verify chain should not fail before reaching the tests because of a toolchain gap outside the hooks themselves.

## Where It Happened

Consumer project bootstrapped today on Arch Linux. Scripts: `hooks:typecheck`, `hooks:verify:core`. Config: `tsconfig.hooks.json`.

## Reproduction Context

Fresh project, no global TypeScript. Run `bun run hooks:typecheck`. Fails with `tsc: command not found`. Run `bunx tsc --noEmit -p tsconfig.hooks.json`. Fails with TS5108. Recurs on every machine without a globally installed, older TypeScript.

## Urgency

Medium. `hooks:verify` is the sanctioned proof that a hook change is safe, and it cannot run on a fresh install. Workaround is running the individual `bun` test files directly.

## Recommended Direction

Pin `typescript` as a dev dependency in the framework `package.json` so `bun run` resolves the local binary, and replace `moduleResolution: node` in `tsconfig.hooks.json` with `bundler` or `node16` to match the pinned version.

## Grounding Anchors

- `tsconfig.hooks.json` — declares `moduleResolution: node`, which current TypeScript rejects as the removed `node10`
- `package.json` — `hooks:typecheck` calls bare `tsc`, and `hooks:verify:core` runs it before any test

## Source: issues/open/bash-pretool-command-substitution-crash.md

# Seeded Issue

## Observed Behavior

`pretool-bash-astro-init.ts` throws on Bash commands containing `$(...)`:

```
PreToolUse:Bash hook error: [bun ".../pretool-bash-astro-init.ts"]:
[tamdoma][BLOCK][browser-pre-enforcement-error] Pre-enforcement error:
null is not an object (evaluating 'command.slice(offset).match(...)')
```

The exception is converted into a BLOCK, so the command never runs. Hit by the orchestrator (`F=$(ls ...)`) and by execution worker r1-b1 during its manifest update. Every occurrence cost a retry turn at full context.

The same pre-enforcement pass also blocks nested interpreters that touch `.spec` (`spec-bash-write-unresolved`, six occurrences in the day: python and bun one-liners used by workers to update the manifest), while `sed -i` and shell redirects to the same file pass. Workers cannot predict which write form is allowed and learn it by being blocked.

## Expected Behavior

A malformed or unexpected command shape produces a clear policy decision, not a null dereference. Policy on `.spec` writes from Bash is one rule, stated once, that a worker can follow without trial and error.

## Where It Happened

Consumer project D & R Maintenance, orchestrator session and worker r1-b1, r1-b3, r1-b4.

## Reproduction Context

Run any Bash tool call whose command contains `$(` on a project with the hooks installed.

## Urgency

Medium. Workaround is to avoid substitution, which agents do not know in advance.

## Grounding Anchors

- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — offset scan
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `spec-bash-write-unresolved`
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L19

## Source: issues/open/output-window-lifetime.md

# Seeded Issue

## User Intent Snapshot

An operator ran a composed framework-update command whose merge unit was dispatched, per the canonical lane, as a background agent carrying a validated handoff. The worker executed its transactional work correctly and reported honestly — but it could never persist its mandated execution log: every write to the output paths its own handoff declared was blocked by the framework's enforcement, and no re-dispatch or recovery path existed. The previous day a completely different skill's background-dispatched worker hit the identical wall. The operator asked whether this was systemic; investigation confirmed a timing defect in a shared hook contract, and the operator requested a portable seed.

## Observed Symptom

A worker agent is spawned through the agent-plus-handoff lane with a handoff declaring its output paths (an execution log, and optionally a deliverable). The dispatch is backgrounded, so the spawning tool call returns immediately while the worker runs afterward. When the worker later writes to exactly the paths its handoff declared, the orchestrator-write guard blocks it with a "declared-output window: none matched" diagnostic — the write authority that was opened for it at dispatch has already been closed.

The trap then compounds: the handoff's spawn admission was finalized when the dispatching tool call returned, so an attempt to re-dispatch the same handoff to regain authority is refused by the duplicate-admission guard. The worker, correctly refusing to bypass enforcement, is left with no legitimate path to persist its run record. The only surviving record of the run is the worker's return message.

## Expected Behavior

The declared-output window — the temporary authorization that lets a dispatched worker write to the exact output paths its handoff declared — must remain open for the worker's entire execution lifetime and close when the worker completes. Whether the dispatch was foreground or background must not change what the worker is allowed to write. A worker that runs cleanly should always be able to persist the log its handoff obligates it to produce.

## Violated Intent

The handoff contract obligates every dispatched worker to leave a durable execution log at a declared path; that log is the framework's audit trail and the artifact the orchestrator is told to read before the next dispatch. The declared-output window exists to *protect* that contract — to scope worker writes to declared paths — not to prevent declared writes from happening at all. Here the enforcement mechanism inverts its purpose: it blocks precisely the writes the handoff mandates, and the audit trail silently degrades to an ephemeral return message. A framework whose enforcement makes its own logging contract unsatisfiable for a whole dispatch mode has broken the intent of both contracts at once.

## Why This Is Systemic

The window's lifecycle is split across two independent hooks with a hidden synchrony assumption:

- The pre-dispatch hook opens the window when the agent dispatch passes enforcement — at dispatch time.
- The post-dispatch hook closes the window when the agent *tool call returns* — treating tool-call return as worker completion.

Those two moments coincide only for foreground dispatches. For a background dispatch — a lane the runtime supports and compositions actually use — the tool call returns before the worker executes a single action, so the window opens and closes with the worker still queued. Nothing about any particular run, skill, handoff, or operator input causes or avoids this; the outcome is fixed by the hook pair's design.

The evidence that this is a contract defect and not a run accident: two workers from unrelated skills (a merge connector and an audit worker), on consecutive days, with independently authored and validated handoffs, hit the identical block on their declared paths. Any future background-dispatched handoff worker with declared outputs inherits the same wall.

A second shared mechanism deepens the failure: spawn-admission finalization also fires at tool-call return, so by the time the worker discovers its window is gone, its admission is already finalized and the duplicate-handoff guard forecloses the one obvious recovery (re-dispatch). Two lifecycle mechanisms both mistake "dispatch returned" for "worker finished," and together they leave no exit.

## Broken Systemic Contract

The contract as intended: "a dispatched worker holds write authority over its handoff's declared output paths for the duration of its execution; the window closes when the work is done."

The contract as implemented: "the window closes when the dispatching Agent tool call returns" — which equals worker completion only under a foreground-dispatch assumption that the runtime does not actually guarantee.

Beneath it sits the deeper broken invariant: **lifecycle state keyed to a worker (output-write authority, spawn-admission finalization) must be advanced by worker-lifecycle events, not by dispatcher-lifecycle events.** The current hooks have no signal for "worker completed" distinct from "tool call returned," so every worker-scoped lifecycle transition silently binds to the wrong clock whenever dispatch is asynchronous.

## Scope Of The Problem

- The declared-output window's open/close pair: opened by the pre-dispatch enforcement hook, closed by the post-dispatch hook on tool-call return, with the window state held in shared hook state keyed by handoff path.
- The spawn-admission finalization that also fires at tool-call return, whose duplicate-handoff guard then blocks the only recovery path.
- Every background-dispatched handoff worker with declared outputs — log-only postures included — across all skills, present and future.
- The framework's audit-trail completeness: runs whose only record is a transient return message, with the declared log path silently absent.
- The worker experience: an agent that follows every rule is structurally unable to satisfy its own handoff's output obligation and must choose between a missing log and bypassing enforcement.

## Recommended Direction

Rebind the worker-scoped lifecycle transitions to worker-lifecycle events:

- **Close the window on worker completion, not dispatch return.** If the runtime surfaces a worker-completion event (background task completion notification), close there. If no such hook event exists, approximate it structurally: for background dispatches, defer the close — e.g., close when the declared log path comes into existence, at the next dispatch of a *different* handoff, or via a session-end sweep — rather than at tool-call return.
- **Keep a leak guard.** The window must still close deterministically; an orphaned worker must not leave standing write authority forever. A bounded fallback (next-dispatch sweep or session-end close) preserves the guard's spirit.
- **Align admission finalization with the same clock.** Finalizing a spawn admission before the worker has run is the same wrong-clock defect; a stranded worker should be classifiable as a reclaimable provisional admission, not a finalized duplicate, so a legitimate recovery dispatch is possible.
- **Make the failure diagnosable.** When a write is blocked because a window *was* opened for that handoff and already closed, the diagnostic should say so ("window closed at dispatch-return; dispatch was backgrounded") instead of the generic none-matched message, so the next occurrence self-identifies.

This is one issue, not a series: the window close, the admission finalization, and the diagnostic are one contract (worker-lifecycle clock) touched in one hook subsystem.

## Acceptance Criteria

- A background-dispatched worker whose handoff declares a log path (and optionally a deliverable path or directory) successfully writes those paths during its execution, with no orchestrator-write block.
- Foreground dispatches behave exactly as before: window opens at dispatch, closes when the work is done, writes outside declared paths remain blocked.
- Write authority never outlives its purpose: an orphaned or crashed worker's window is closed by a deterministic bound (completion event, sweep, or session end), and that bound is documented.
- A stranded background worker's handoff is not a finalized duplicate: a recovery re-dispatch of a genuinely unfinished admission is possible, while true duplicate admissions of completed work remain hard-blocked.
- A blocked declared-path write whose window already closed produces a diagnostic naming the closure cause, not a bare none-matched.
- The two sighting patterns — a background merge-connector worker and a background audit worker — re-run with their declared logs persisted at the declared paths.

## Constraints And Exclusions

- Do not resolve this by removing or weakening the declared-output guard, widening write authority beyond declared paths, or letting workers write with no window at all; the guard's scoping function is correct and load-bearing.
- Do not make window reopening a general bypass: reopening must be tied to the specific admitted-but-unfinished handoff, never available for undeclared paths or completed admissions.
- The two specific runs' missing log files are local remediation (their return-message records were accepted as run records) and are out of scope.
- The sibling seeded issue about the handoff validator's missing transaction-output category (the same composed command's merge unit failing handoff validation) is a distinct registration-level defect and must not be merged into this one; fixing either does not fix the other.

## Sanitized Evidence Summary

During a composed framework-update run, the merge-connector worker was dispatched in the background through the canonical agent-plus-handoff lane with a validated handoff declaring its execution-log path. The pre-dispatch hook opened the declared-output window; because the dispatch was backgrounded, the Agent tool call returned immediately and the post-dispatch hook closed the window before the worker had executed anything. Every subsequent worker write to the declared log path was blocked by the orchestrator-write guard with a "declared-output window: none matched" diagnostic. Re-dispatch under the same handoff was refused by the duplicate-admission guard because the admission had been finalized — also at tool-call return. The worker refused to bypass enforcement and delivered its run record as a return message only; the declared log was never persisted.

One day earlier, a background-dispatched audit worker from an unrelated skill hit the identical block on its declared output paths and worked around it outside the declared lane. Inspection of the live hooks confirmed the mechanism: the window is opened by the pre-dispatch enforcement hook at dispatch time and closed by the post-dispatch hook when the dispatching tool call returns, and spawn-admission finalization fires on the same event. Both worker-scoped lifecycle transitions are driven by the dispatcher's clock; background dispatch decouples the two clocks, and the contract fails deterministically.

## Grounding Anchors

- .claude/hooks/pretool/pretool-agent.ts
- .claude/hooks/pretool/declared-output-window.ts
- .claude/hooks/posttool/posttool-agent.ts
- .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts
- .claude/docs/reference-index.md

## Doc/Code Tensions

- The handoff contract obligates every dispatched worker to persist an execution log at its declared `log_path`, and the post-dispatch hook itself emits a notice telling the orchestrator to read that log before the next spawn; the same hook file closes the declared-output window at tool-call return, which for background dispatches makes the obligated log unwritable — the framework's logging obligation and its write-authority lifecycle contradict (diverged).
- The declared-output window is documented and implemented as write authority scoped to a dispatched worker's declared outputs, but its close event is the dispatcher's tool-call return, an event with no defined relationship to worker completion under background dispatch; no surface declares the window foreground-only (diverged).
- Spawn-admission finalization treats the dispatching tool call's return as work completion, so the duplicate-handoff hard gate classifies a never-executed background worker's handoff the same as completed work, foreclosing legitimate recovery re-dispatch (diverged).

## Source: issues/open/declared-output-window-blocks-versioning.md

# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the declared-output window admit the version snapshot that the invoke contract requires a skill to write before it overwrites a deliverable, so a targeted single-file edit can comply with the framework's own versioning mandate.

**Outcome sought:** A worker holding a valid `deliverable_path` handoff can copy the target to a timestamped sibling, verify it, then apply its edit — without widening its write window to the whole artifact directory and without routing around enforcement.

**Why this matters now:** Two independent skills hit the identical block in a single round of targeted edits on 2026-08-19. Both halted with the edit unapplied. The only available unblock is to declare `outputs.deliverable_dir` instead, which grants write authority over sibling deliverables the objective explicitly excludes.

## Observed Symptom

A handoff declaring `outputs.deliverable_path` for a single-file deliverable is refused when its worker writes the pre-edit version snapshot beside the target:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool
path=...\.spec\workspaces\website\deliverables\architecture\ia\archival-aesthetics.md.2026-08-19T140431Z.bak
type=artifact declared_output_window=none-matched
```

Reproduced twice on the same day with different skills, different artifact classes, and different directories:

| handoff | skill | target | outcome |
|---|---|---|---|
| `a2624e10` | `arch-create-ia` | `deliverables/architecture/ia/archival-aesthetics.md` | HALT, edit unapplied |
| `8d81189d` | `test-audit-technical-seo` | `deliverables/testing/seo-planning/.../meta-mapping.md` | HALT, edit unapplied |

Both workers behaved correctly. The handoff instructed HALT on a refused write, and versioning was declared a precondition of the edit, so neither applied a content change without a rollback path.

Bash is not an alternate lane. `classify-spec-bash-mutation.ts` routes `cp`, `mv`, and `tee` targets through the same `decideSkillOutputPath` decision, so a shell copy of the snapshot is refused with the same classification.

## Expected Behavior

A skill authorized to overwrite `X` should be authorized to write `X`'s version snapshot, because the framework requires that snapshot as a precondition of the overwrite. Authority to replace a file necessarily implies authority to preserve its prior state.

## Violated Intent

- `invoke-contract.md` **Step 7 → Deliverable Versioning** instructs: "Before a skill overwrites an existing deliverable: 1. Check whether the target deliverable already exists. 2. If it does, copy it to a timestamped sibling version. 3. Keep the last 5 versions and delete older ones." The enforcement layer denies step 2.
- The same runbook adds "Skills should still version anything they find on disk" — an instruction no `deliverable_path` skill can follow.
- `handoff-schema.md` calls `deliverable_path` the correct choice for "single-file outputs (most common)". The most common output shape is the one that cannot version.

## Why This Is Systemic

This is not a property of these two skills or this blueprint. It follows directly from how the window is built and matched.

`buildDeclaredOutputAuthority` composes the window from a closed set of keys (`.claude/hooks/pretool/declared-output-window.ts:49`):

```ts
const exactPaths = [handoff.outputs.log_path, handoff.outputs.deliverable_path]
  .filter((value): value is string => typeof value === 'string')
  .map(normalizePath);
const directoryRoots = typeof handoff.outputs.deliverable_dir === 'string'
  ? [normalizeDirectoryRoot(handoff.outputs.deliverable_dir)]
  : [];
```

`matchDeclaredOutputWindow` tests exact paths by strict membership (`.claude/hooks/infrastructure/hook-state-tracking.ts:74`):

```ts
window.exact_paths.includes(normalizedPath)
|| window.directory_roots.some((root) => normalizedPath === root || normalizedPath.startsWith(`${root}/`))
```

A snapshot path is by construction a different string from the deliverable path, and a `deliverable_path` handoff contributes no directory root. There is no filename-pattern tolerance and no sibling allowance. The refusal is therefore guaranteed for every handoff that declares `deliverable_path` and targets an existing file — not probabilistic, not dependent on skill, artifact class, or directory.

The two handoffs that succeeded on the same day (`cfdb3745`, `6354253e`) did so only because they happened to declare `deliverable_dir`, which supplies a directory root. Nothing about those skills made them safer; their output shape differed.

## Broken Systemic Contract

Two framework rules are individually sound and jointly unsatisfiable:

1. **Versioning mandate** — a skill must snapshot a deliverable before overwriting it.
2. **Write-authority mandate** — a skill may write only paths inside its declared-output window.

For any single-file deliverable, the set of paths satisfying (1) is disjoint from the set permitted by (2). Compliance with both is impossible.

## Scope Of The Problem

- 20 of the 23 `output_path_pattern` declarations across `.claude/skills/*/SKILL.md` name a single file rather than a directory, so most catalog outputs resolve to `deliverable_path` handoffs.
- All four skills carrying a `targeted/apply-change` subroutine (`write-content`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-technical-seo`) exist specifically to make bounded edits to existing artifacts — the exact case where versioning applies and where this fails.
- Severity is worst for artifacts outside version control. `.spec/` is gitignored. `git ls-files --error-unmatch` reports `meta-mapping.md` as unknown to git, so its snapshot was the only rollback path in existence. The IA artifact happens to be tracked, so it retained a second path — but that difference is incidental, not designed, and cannot be relied on.

**The failure mode this creates is the concern, more than the halt itself.** A worker that does not halt has three ways to continue, and all three are bad: apply the edit with no rollback, widen its own window beyond the objective's scope, or route the snapshot through a non-observed write path. This repository already carries a documented incident of agents routing around a broken write lane (`state.md` Open Issue 1, phase 3 write-path incident, prior judgment withdrawn twice). A rule that cannot be satisfied trains exactly that behavior.

## Recommended Direction

- Admit version siblings of a declared `deliverable_path` in the window itself, so authority to overwrite implies authority to preserve. A narrow predicate — same directory, basename beginning with the deliverable's basename — grants the snapshot without granting the directory.
- Prefer that over an `outputs.version_snapshot_path` key. An explicit key requires every orchestrator to remember to declare it, and forgetting reproduces the current halt rather than failing loudly.
- Do not resolve this by instructing orchestrators to declare `deliverable_dir` for single-file edits. That contradicts `handoff-schema.md`'s own guidance, and it grants write authority over every sibling artifact in the directory — in the reproduction here, over `schema-recommendations.md` and `archival-aesthetics-navigation.md`, both explicitly out of scope.
- Define the snapshot naming convention in one place that both the versioning rule and the window predicate read. The convention currently in use, `<filename>.<YYYY-MM-DDTHHMMSSZ>.bak`, is worker-invented and unstated anywhere in the framework.
- Add a regression fixture that opens a `deliverable_path` window and asserts a snapshot write beside the target is admitted, so the two rules are locked together by a test rather than by convention.

## Acceptance Criteria

- A worker holding a `deliverable_path` handoff can write, verify, and prune version snapshots beside its target without a block.
- The same worker is still refused when writing any sibling that is not a version snapshot of its declared deliverable.
- `deliverable_dir` is not required for, and confers no advantage on, a single-file targeted edit.
- The snapshot naming convention is stated once in the framework and consumed by both the versioning instruction and the window predicate.
- A fixture fails if a future change re-tightens the window so that a snapshot is refused.

## Constraints And Exclusions

- Do not clear this by dropping or softening the versioning mandate. For gitignored `.spec/` artifacts the snapshot is the only rollback that exists.
- Do not clear it by exempting Bash writes for snapshots. That reopens the unobserved write path the declared-output window exists to close.
- Do not widen `exact_paths` to the deliverable's parent directory. The narrow basename-scoped predicate is the point; a directory root is the workaround being replaced.
- Retention pruning must stay inside the same predicate, or deleting the sixth-oldest snapshot becomes the next refused operation.

## Sanitized Evidence Summary

Handoff `a2624e10` (`arch-create-ia`, subroutine `targeted/apply-change`) declared `outputs.deliverable_path` for a one-line keyword edit at `ia/archival-aesthetics.md:84`. Startup completed, the handoff validated clean against `validate-handoff-schema.ts` with zero errors and zero warnings, and the subroutine reached its versioning precondition. The `Write` of `archival-aesthetics.md.2026-08-19T140431Z.bak` was refused with `orchestrator-write ... declared_output_window=none-matched`, and the worker halted with the edit unapplied.

Handoff `8d81189d` (`test-audit-technical-seo`, same subroutine) declared `outputs.deliverable_path` for a one-cell edit at `meta-mapping.md:201` and halted identically on `meta-mapping.20260819T140239Z.md`.

Both were reissued with `outputs.deliverable_dir` set to the containing folder and both then succeeded, including the snapshot write — confirming the output-shape declaration, not the skill or the artifact, determines the outcome. The reissued SEO run was verified to have left the newly exposed sibling `schema-recommendations.md` byte-unchanged (MD5 `25642e583fd76db0eaba81198d954e0c` before and after), but that boundary held because the objective forbade the write and the orchestrator checksummed it, not because enforcement prevented it.

Two of the halted workers' proposed unblocks were checked and rejected. Declaring the snapshot as an additional path under `outputs` has no effect, because `buildDeclaredOutputAuthority` reads only the three named keys. Relying on git to recover the pre-edit state is unavailable for `.spec/` artifacts, which are gitignored.

## Grounding Anchors

- .claude/hooks/pretool/declared-output-window.ts
- .claude/hooks/infrastructure/hook-state-tracking.ts
- .claude/hooks/validation/validate-orchestrator-work.ts
- .claude/hooks/validation/classify-spec-bash-mutation.ts
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/workflow/orchestrator/handoff-schema.md

## Doc/Code Tensions

- `invoke-contract.md` Step 7 mandates a timestamped sibling before overwrite, while `declared-output-window.ts` composes authority from three named keys none of which can express that sibling — the instruction and the enforcement disagree.
- `handoff-schema.md` names `deliverable_path` the correct choice for single-file outputs and `deliverable_dir` the choice for batch outputs with `work.items`, while the only way to satisfy versioning on a single file is to declare `deliverable_dir` without `work.items` — the schema's guidance and the working configuration disagree.
- `invoke-contract.md` states that after validation "PreToolUse opens the handoff's path-scoped declared-output window so the worker's normal Write/Edit calls can reach only its declared outputs", presenting the window as covering what the skill is contracted to produce; the versioning snapshot is contracted output that the window does not reach.
- The snapshot naming convention exists only as worker-invented precedent on disk (`ia-sections.yaml.2026-08-19T140241Z.bak`) with no framework declaration, so any window predicate written against it today would be matching an undocumented shape.

## Source: issues/open/async-agent-declared-output-window.md

# Seeded Issue

## Observed Behavior

Every worker spawned through the canonical `Agent` lane halted at its first write with `DECLARED_OUTPUT_WINDOW_MISSING`, and the `.libraries.md` sidecar for the handoff never appeared, even though running the PreToolUse hook manually with the same stdin wrote both. Two defects combined. First, Claude Code runs `Agent` asynchronously, so PostToolUse fires at launch, not completion, and `posttool-agent.ts` closed the declared-output window before the worker wrote anything. Second, `hook-logger.ts` mapped `toolOutput` from `tool_output`, `output`, and `result`, but Claude Code sends the tool result under `tool_response`, so `toolOutput` was always an empty string and no hook could inspect an Agent result.

## Expected Behavior

A declared-output window opened at spawn stays open until the worker finishes or the TTL expires. Hooks can read the real tool response so launch-time and completion-time PostToolUse events are distinguishable.

## Where It Happened

Consumer project, blueprint `local-business-website`, phase wireframing. Four spawn rounds were lost before the cause was isolated.

## Reproduction Context

Spawn any handoff through `Agent` in a Claude Code version where the agent runs async. Inspect `.hook-state.json` immediately after the spawn: `authorized_handoffs` contains the id, `active_declared_output_windows` does not. Recurs on every async spawn.

## Urgency

Fixed. Commits `7781279e2` and `975fe2e3f` on main: `hook-logger.ts` reads `tool_response`, and `posttool-agent.ts` leaves the window open when `tool_response` carries `isAsync: true` or `status: async_launched` (the real payload shape, captured from a live PostToolUse). Remaining risk: detection keys off Claude Code's undocumented response fields. A completion-time PostToolUse does not fire for async agents, so windows now close only by TTL.

## Recommended Direction

Replace the string match with an explicit completion signal. Options: close the window from the worker's own log write, or from a SubagentStop hook if Claude Code exposes one, so window lifetime does not depend on result text or TTL.

## Grounding Anchors

- `.claude/hooks/posttool/posttool-agent.ts` — `isAsyncAgentLaunch` and `closeDetectedDeclaredOutputWindow`
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` `toolOutput` mapping
- `.claude/hooks/tests/test-declared-output-window.ts` — passes but never exercised an async launch payload

## Source: issues/open/pending-log-path-mismatch.md

# Seeded Issue

## Observed Behavior

After any Agent spawn, the pending-log gate blocked every further spawn with `pending-log: Read pending logs before invoking more Tasks`, and reading the log with the Read tool did not clear it. `setPendingLogRead` stores the framework-style key (`/.spec/workspaces/...`) while the Read tool reports an absolute filesystem path. `findMatchingPendingLogPath` ran both through `normalizePath` from `repo-paths`, which only normalizes separators, so the strings never matched. The orchestrator had to hand-edit `.hook-state.json` to continue.

## Expected Behavior

Reading the pending log through the Read tool clears the gate, whatever path form either side uses.

## Where It Happened

Consumer project, every spawn after the first in phases wireframing, seo-planning, and content-writing-prep.

## Reproduction Context

Spawn a handoff, let the worker return, then Read the log path with the Read tool. The gate stays armed. Recurs on every spawn.

## Urgency

Fixed. Commit on main adds a repo-relative key helper in `hook-state-tracking.ts` that maps `/.spec/...`, `<repo>/.spec/...`, and the test spec root to `.spec/...` before comparing, with a regression test in `test-workspace-state-scoping.ts`. Related pattern: `validate-orchestrator-work.ts` has its own private normalizer that does the same mapping. Two copies of the same path logic now exist.

## Recommended Direction

Export one repo-relative normalizer from `infrastructure/paths.ts` and use it in both `hook-state-tracking.ts` and `validate-orchestrator-work.ts`. Delete the private copies. Consider this in the async-agent restructure, since pending-log state is one of the items set at launch instead of completion.

## Grounding Anchors

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `repoRelativeKey`, `findMatchingPendingLogPath`, `setPendingLogRead`
- `.claude/hooks/validation/validate-orchestrator-work.ts` — private `normalizePath` with the same mapping
- `.claude/hooks/posttool/posttool-read.ts` — the only caller that clears pending logs

## Source: issues/open/orphaned-refactor-consumers.md

# Seeded Issue

## User Intent Snapshot

The operator ran a routine framework update (`/admin-factory-update`) and observed the hook engine printing rule-load failures on every agent spawn. They want to know whether this is their fault or a framework defect, and — having confirmed it is framework-owned — to capture it as a portable, systemic report for upstream planning rather than patch it locally.

## Observed Symptom

On every canonical `Agent` spawn, the PreToolUse enforcement engine emits two non-fatal load errors:

```
[engine] Failed to load rule pending-qa.ts: Export named 'getAllPendingQaTasks' not found in module '.../hook-state.ts'.
[engine] Failed to load rule routing-lock.ts: Export named 'getRoutingDecision' not found in module '.../hook-state.ts'.
```

The engine catches each failure, logs it, and continues with the rules that loaded. A framework typecheck (`hooks:typecheck`) fails, and the dangling references extend beyond the two rules into live runtime and validation surfaces (a UserPromptSubmit routing hook, a task-routing validator, and a routing config loader) plus a dead helper module and several tests.

## Expected Behavior

After removing an internal capability (a state API, a subsystem), the framework should ship with **no dangling importers of the removed capability**. The enforcement engine should discover only rules that load successfully, the framework should not release with unresolved imports, and every rule the engine treats as part of its active set should actually be active — not silently inert.

## Violated Intent

Two framework refactors removed capabilities but left their consumers behind:

- the routing system was removed, but `getRoutingDecision` / `reserveRoutingDecision` consumers (an enforcement rule, a runtime UserPromptSubmit hook, a validator, a config loader) were not;
- the tiered QA model was replaced by the test-verify verification model, but the `getAllPendingQaTasks` consumer rule and its dead helper module and tests were not removed.

The intent — "removing a capability removes or updates everything that depended on it, atomically, so the shipped framework always resolves" — was violated. The removals were partial.

## Why This Is Systemic

- The broken files live under the framework-owned tree, which is **upstream-preferred** during merge, so a downstream operator cannot durably fix it; any local repair is overwritten on the next update.
- The defect arrived **through the framework update itself**, not through any operator action or project content.
- Any project that pulls this framework version reproduces the identical errors — it is not environment- or repo-specific.
- The mechanism that surfaces it is a general one: the enforcement engine treats a directory's contents as its authoritative rule set and swallows per-rule load failures, so any orphaned consumer degrades enforcement silently rather than failing loudly at release time.

## Broken Systemic Contract

Two coupled contracts are broken:

1. **Capability-removal completeness.** When a shared export or subsystem is deleted, all of its importers must be deleted or migrated in the same change. Nothing in the framework's release path enforces this; a change can remove an export and leave dangling imports that still ship.

2. **Rule-set load integrity.** The enforcement engine enumerates its rules by scanning a directory and loading every file it finds, but a rule that fails to load is downgraded to a logged warning and silently dropped. "Present in the rules directory" is therefore not equivalent to "active enforcement," and nothing guarantees the two agree. A release with an unloadable rule passes unnoticed.

## Scope Of The Problem

- Systemic: the absence of a release-time integrity gate that would fail an update carrying unresolved imports or an unloadable enforcement rule; and the enforcement engine's silent tolerance of load failures in its own rule set.
- Manifestation surfaces (evidence, not scope): two orphaned enforcement rules, one runtime routing hook, one routing validator, one routing config loader, one dead QA helper module, and their associated tests, all referencing symbols removed in prior refactors.
- The one-off deletion/migration of those specific orphaned files is downstream implementation, explicitly excluded here (see Constraints And Exclusions).

## Recommended Direction

1. Decide the intended end state for each half-removed subsystem (routing, tiered QA): fully remove the remaining consumers, or restore the removed APIs if the enforcement is still wanted. Evidence favors full removal — both subsystems were deleted deliberately and have no live writers or callers.
2. Add a release/verification gate to the framework so an update cannot ship with unresolved imports (a green `hooks:typecheck`, or equivalent, as a merge precondition on the framework repo).
3. Harden the enforcement engine's rule loader so a rule that fails to load is a loud, blocking failure (or an explicit, asserted allowlist of optional rules) rather than a swallowed warning — so "in the rules directory" and "active enforcement" cannot silently diverge.
4. Fix at the framework source so the correction propagates to all downstream consumers and is not clobbered by the upstream-preferred merge.

## Acceptance Criteria

- After a framework update, no rule-load failure is emitted on agent spawns, and the framework typecheck passes.
- No source file imports a symbol that no longer exists; removed subsystems have no surviving consumers (rules, runtime hooks, validators, config loaders, helper modules, or tests).
- The enforcement engine either loads its entire discovered rule set successfully or fails loudly/blocks, with no silent per-rule drop.
- A release-time gate exists that would have caught this class of dangling-import defect before it shipped.
- The fix lives in the framework source, verified to survive a subsequent downstream update.

## Constraints And Exclusions

- Excluded: the one-off local deletion of the currently-orphaned files in any single downstream checkout. That is local cleanup, not the systemic fix, and would be overwritten upstream anyway.
- Excluded: any change to downstream project content (websites, project state).
- Preserve the canonical `Agent` spawn lane and the existing loud, blocking behavior of rules that do load; do not weaken active enforcement while removing the inert rules.
- The architectural choice (remove vs restore each subsystem) is owned by the framework maintainer.

## Sanitized Evidence Summary

During a routine framework update, the enforcement engine failed to load two of its rules because both imported state-accessor functions that earlier framework refactors had deleted (one refactor removed the routing subsystem, another replaced the tiered QA model). The engine discovers rules by scanning a directory and swallows per-rule load failures, so the orphaned rules shipped and degraded silently; a framework typecheck confirmed the same dangling references reach live runtime and validation surfaces, not only the two rules. Because the affected tree is upstream-preferred on merge, the defect is framework-owned and not durably fixable downstream.

## Grounding Anchors

- issues/config.yaml
- .claude/docs/reference-index.md
- .claude/docs/framework-overview.md
- .claude/docs/llm-context.md
- .claude/hooks/infrastructure/hook-state.ts
- .claude/hooks/infrastructure/enforcement/engine.ts
- .claude/hooks/infrastructure/enforcement/rules/pending-qa.ts
- .claude/hooks/infrastructure/enforcement/rules/routing-lock.ts
- .claude/hooks/infrastructure/lightweight-qa.ts
- .claude/hooks/userprompt/userprompt-routing.ts
- .claude/hooks/validation/validate-task-routing.ts
- .claude/routing/load-config.ts

## Doc/Code Tensions

- `framework-overview.md` presents hooks as "the guardrails — quality enforcement" and documents the enforcement engine's canonicalization anchor, but neither it nor `llm-context.md` states any contract for rule-set load integrity — i.e., that every file in the rules directory must load and be active. The defect violates this *implied but undocumented* invariant: two rules are present yet silently inert while the docs frame the guardrail layer as active. No documented contract is directly contradicted; the tension is a documentation gap around load integrity rather than a doc-vs-code mismatch.

## Source: issues/open/unscoped-library-load.md

# Seeded Issue

## Observed Behavior

When the framework hires a specialist worker for one named job, two things go wrong together: it packs every methodology manual that skill owns, and it cannot put that bag into the worker’s received context. The worker then pays a second, mandatory full read of the same bag from disk.

The job slip can already name a slice of work (`handoff.subroutines`) or leave planning to the skill. Either way, loading does not follow the work the skill actually runs. The spawn-time packer sees the skill marked `legacy_full` and concatenates every `default_load` library plus the domain principles file into the handoff’s `.libraries.md` sibling.

The packer also mirrors that same block onto the spawn call as `updatedInput.prompt`, which is the channel that is supposed to deliver text into the hired worker without a tool call. Claude Code does not deliver that mutation on `Agent` spawns. The original report (#39814, 2026-03-27, CC 2.1.85+) is explicit: from the **same** hook response, `permissionDecision` is honored, `additionalContext` is delivered, and `updatedInput` is silently dropped — the subagent receives the original prompt verbatim. The reporter’s workaround is SubagentStart `additionalContext` wrapped in `hookSpecificOutput`; a bare `{"additionalContext": "..."}` without that wrapper is also ignored on SubagentStart. #39814 was closed 2026-05-21 as `not_planned` by the stale bot, with no engineer comment that prompt rewrite works.

Later tickets re-state the same hole rather than close it:

- #44412 (2026-04-06) is the same bug (hook fires, `updatedInput` dropped on `Agent`). Auto-closed as a duplicate of #39814.
- #56151 (2026-05-04) is a worse sibling: `matcher: "Agent"` never runs at all on parent spawn. Auto-closed as a duplicate. The same report also tried `matcher: "Task"` (the old spawn-tool name); that did not fire either.
- #69545 (2026-06-19, CC **2.1.183**) is the newest empirical re-test. The author wrote that #39814 and #44412 were **still reproducible on 2.1.183**. Their matrix: PreToolUse `matcher: "Agent"` did not fire; SubagentStart fired; SubagentStart `additionalContext` was injected; SubagentStart `updatedInput.model` and `decision: block` were silently ignored. Closed 2026-08-04 as `not_planned` by the stale bot.
- #58967 (2026-05-14, CC 2.1.141) shows the danger if `updatedInput` is applied as a **replace**: a hook that returned only `{model: "opus"}` crashed Agent with `K.length` because required fields vanished. Do not treat a later “it applied” report as a safe prompt-injection path.
- #76999 (2026-07-12, CC 2.1.207, still open) implies `updatedInput.model` can now be applied and then fail schema on `sonnet[1m]`. That is the **model** field, not the spawn prompt. It does not mean library text lands in the worker’s first context.

Two nearby tickets are **not** this bug and must not be treated as a substitute fix: #21460 (do subagent Write/Edit/Bash hooks fire) and #16126 (put agent identity on hook stdin). A collaborator closed #21460 as already working and noted `agent_id` / `agent_type` shipped in v2.1.69+. That is inheritance and identity, not prompt rewrite.

`Task` is not a second spawn lane. Claude Code renamed the spawn tool from `Task` to `Agent` in v2.1.63 (#29677). Current docs still accept `Task` as an alias; hook payloads use `tool_name: "Agent"`. Tamdoma recognizes only `Agent` (`normalize.ts` has no `Task` case). Switching the spawn tool would not make `updatedInput` work, and it would skip this repo’s injection, spawn gates, and declared-output windows.

The invoke contract already records that worker delivery must not rely on the `updatedInput` mirror. So every hire still writes a dead prompt mutation, then falls through to the workaround: SubagentStart and the canonical spawn prompt tell the worker that if `<!-- BEGIN INJECTED LIBRARIES -->` is absent from received context, it must read the sidecar sibling **in full** before any subroutine work.

That extra read is not optional. The skill-shape contract’s Step 0 library discovery makes it mandatory whenever the marker is missing, which is every current `Agent` hire, because the ignored mutation is why the marker never arrives. The sidecar text itself tells the worker “the files below are already loaded in this fork,” but they are not: the worker is about to load them by reading the file.

That dump does not depend on which work the skill will actually run. A one-line class edit, a font-setup pass, a mobile-check, and a from-scratch site build of the same skill all receive the same bag.

Measured on this repo’s current skill manifests:

- Site-build skill, 13 always-loaded libraries: about 134 KB of methodology on every spawn, including a 29 KB content-separation guide and a 24 KB performance checklist, even when the job is “apply one change.”
- Mockup skill, 4 always-loaded libraries: about 95 KB, including a 50 KB design-classification manual, even when the job is “validate mobile.”
- Information-architecture skill: about 51 KB of ecommerce, product, industry, and geo guides together.
- Technical-SEO skill: about 44 KB across all eight guides.
- Writing skill: about 37 KB (SEO conversion blueprint plus humanizer index) even for a one-line copy tweak.

The worker then still reads the skill’s own entry file (12–29 KB catalogs of every advertised subroutine) and the one subroutine it actually runs. Unused manuals stay in context for the whole hire. Tokens are billed for those words. The worker also plans and tool-calls against procedure that does not apply.

The two defects amplify each other. Unsliced packing makes the sidecar huge. The ignored spawn-prompt mutation makes that huge sidecar a required first tool call on every hire, including the one skill already on `conditional`.

The existing `conditional` mode is **not** the intended fix. It still keys the spawn-time bag off `handoff.subroutines`. When that list is empty, it loads `targets.full` — the whole inventory. That keeps the orchestrator in the librarian seat and turns “no subroutine list” into `legacy_full` with extra steps. Filling those maps would still make the handoff suggest which work to pack for, and still dump unused manuals whenever the skill local-plans after spawn.

It is also not an unknown platform bug. The invoke contract, the injection rule, and SubagentStart are already written around #39814. The later comment record (#44412, #56151, #69545) confirms the prompt-rewrite hole was still live through at least CC 2.1.183. What the framework has not done is stop using a discarded mutation as if it were delivery, or stop treating the handoff as the place that decides manuals and subroutine order.

## Expected Behavior

The orchestrator writes a thin job slip: skill identity, objective, inputs, outputs, log path. It does not list libraries. It does not list which subroutines to run, or when. `handoff.libraries.force_load` and `handoff.subroutines` are not the packing or planning signal on the normal path.

The skill owns two deterministic declarations:

1. **Always-load** on the skill: domain principles plus the few manuals every run of that skill needs.
2. **Per-subroutine load** on the subroutine file itself: zero or more library paths, declared next to the procedure.

Loading follows execution, not the handoff:

- At spawn, the worker’s received context contains only the always-set. That set is small. If “always” is still a dozen guides, the spend problem is not fixed.
- After spawn, the skill local-plans from `handoff.objective` plus resolved inputs. It chooses advertised subroutines or the whole-skill path, or it halts. That choice is internal.
- When the skill opens `subroutines/<partition>/<name>.md`, it then reads only the libraries that file declares, then runs the procedure. No second `Agent` spawn. No orchestrator follow-up.

A worker hired to change one class starts with the always-set, picks `targeted/apply-change` from the objective, and reads only that leaf’s manuals. It must not be required to read CSP, view-transitions, islands, and test-setup first. A worker hired to validate a mockup on mobile must not be required to read the full design-classification manual first.

Delivery of the always-set must not depend on `updatedInput.prompt`. That channel is known-dead for `Agent` prompt rewrite through the #39814 / #44412 / #69545 comment record. On the happy path the worker’s **received** context already contains the always-set and the injection marker, so Step 0 does not fire a full-sidecar read of unused manuals. The sidecar, if kept, is only the durable always-set copy. The “read the sibling in full if the marker is absent” rule stays as a fallback for a lost always-set, not as a dump of the skill corpus.

Comment-confirmed received channels for the always-set:

- The spawn prompt the controller writes (not a hook mutation).
- SubagentStart `additionalContext` **inside** `hookSpecificOutput` (#39814 workaround; #69545 re-confirmed on 2.1.183).

Not received, or unsafe:

- `updatedInput.prompt` on PreToolUse `Agent`.
- Bare `additionalContext` without the `hookSpecificOutput` wrapper on SubagentStart.
- Partial `updatedInput` that replaces the whole Agent input (#58967 crash).
- `updatedInput.model` succeeding or failing (#76999) as proof that prompt text is delivered.
- Renaming the spawn tool back to `Task`.

If some phases still need a controller-forced slice (batch IDs, an exact verify leaf), that is a separate, explicit dispatch exception. Even then the list must not select libraries. Libraries still come from the always-set plus the subroutine files that actually run. Prefer stating the job in the objective (“apply this class change”) and letting the skill pick the leaf.

## Where It Happened

Framework spawn and skill-dispatch machinery, on every `Agent` hire of a library-bearing skill.

The surface is the invoke path: write a handoff (today often with subroutine lists and implied library duty), spawn the worker through `Agent`, let PreToolUse publish the full sidecar **and** attempt `updatedInput.prompt`, watch that mutation get dropped, let SubagentStart tell the worker to read the sidecar in full.

It shows up in Direct mode (operator names a skill and a narrow objective) and in Blueprint mode (a phase may pin subroutines today). The packing waste is most visible when the real work is a targeted or prep/finalize slice of a large skill: site build, mockup, writing, information architecture, technical SEO. The delivery waste is visible on **every** library-bearing `Agent` hire, including the already-conditional subroutine-updater.

It is not a defect in one project’s deliverables. The same packing rule, the same handoff-as-librarian shape, and the same ignored mutation fire for any workspace that invokes those skills.

## Reproduction Context

Two stacked reproductions, plus a third that shows why “just use conditional maps” is the wrong repair. No special project data is required.

**Unsliced packing** — every spawn of a `legacy_full` skill:

1. Ask for a bounded edit that an existing skill already advertises as a targeted subroutine (one class swap, one copy tweak, one token edit).
2. The manager writes a handoff. Today it may list that subroutine; the intended future slip would list only the objective.
3. PreToolUse writes a `.libraries.md` sibling containing every default-load library for that skill, and also writes `updatedInput.prompt` with the same block.
4. The worker’s received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->`.
5. Before any edit, the worker reads that sibling in full.
6. The same dump appears if the next hire is a different slice of the same skill.

**Dead delivery** — every library-bearing `Agent` spawn, including the one `conditional` skill:

1. Spawn any mapped skill through the canonical `Agent` lane with a valid handoff.
2. Confirm PreToolUse published the sidecar and set `updatedInput.prompt`.
3. Inspect the worker’s first context. The injection marker is absent.
4. The worker’s first substantive act is a full Read of the sidecar, as SubagentStart and the spawn prompt instructed.

**Wrong existing slice** — the one `conditional` skill, or any skill migrated the current way:

1. Omit `handoff.subroutines` so the skill must local-plan.
2. Spawn-time collection loads `targets.full` (the whole inventory).
3. Or name the subroutines on the handoff so the hook can pack. That makes the orchestrator the librarian and the planner, which is the coupling this issue rejects.

Packing waste is the mismatch: sliced or locally planned execution, unsliced spawn-time loading. Delivery waste is independent of that mismatch: even a correctly small always-set is still loaded by an extra full-file read if the intended prompt mutation never arrives.

What makes packing appear: any library-bearing skill whose frontmatter still says `context_loading.mode: legacy_full`, and any `conditional` skill whose spawn-time bag is keyed off the handoff.

What makes delivery appear: any `Agent` hire of a library-bearing skill while prompt rewrite stays undelivered and the only live delivery path is “read the sibling.” Re-confirmed by #69545 on CC 2.1.183 (2026-06-19). Closures of #39814, #44412, and #69545 were stale-bot or duplicate, not an engineer “fixed” note.

What does not make packing appear: skills that declare no libraries.

What does not prove delivery is fixed: #21460 / #16126 (different bugs; collaborator said Write hooks fire and `agent_id` shipped); #76999 applying `updatedInput.model`; #23901 shipping SubagentStart `additionalContext` (already the Tamdoma fallback instruction channel, not a prompt rewrite); switching the spawn tool to `Task`.

What does not make delivery appear: nothing in the current invoke path. The ignored prompt mutation is the documented Agent behavior through the comment record above.

## Urgency

It does not halt a run. Every hire still completes, just heavier and slower than the job requires.

It taxes every subsequent hire twice. First the bag is too big, and the orchestrator is in the loop for manuals and often for subroutine IDs. Then the worker must Read that bag from disk because the intended in-prompt injection is discarded. Parallel waves multiply both (each page-writer or variant-builder currently gets the same full bag **and** the same extra Read). There is no honest operator workaround that keeps the canonical spawn lane: skipping the sidecar read violates the skill-shape discovery rule while the marker is absent; forcing a smaller bag by deleting `default_load` flags breaks `legacy_full`; filling `conditional` maps still dumps `full` on omitted-target local planning; and no operator flag can make Claude Code honor `updatedInput` on `Agent`.

Work continues. Spend and latency stay inflated until always-load is small and received, subroutine manuals load only when that file runs, and the handoff stops being the planner of libraries or of routine subroutine order.

## Recommended Direction

Stop treating the hook and the handoff as librarians. Put always-load on the skill, put the rest on the subroutine file, and let the skill plan from the objective.

**Ownership**

1. Thin the normal handoff to skill, objective, inputs, outputs, log path. Remove library lists from the slip. Do not use `handoff.subroutines` as the signal for what to pack, or as the normal signal for what to run.
2. Skill frontmatter declares the always-set (principles plus the few manuals every run needs). Keep that set small.
3. Each subroutine file declares its own library list, including `[]` when none are needed. A library is listed only when that subroutine’s procedure, or a rule it owns, names it. Catalog mention in `SKILL.md` is not enough.
4. The skill local-plans from `objective` plus resolved inputs, then reads each chosen subroutine file, then reads that file’s libraries, then runs the procedure inline. No extra `Agent` spawn.

**Spawn-time hook**

5. PreToolUse injects **only** the always-set. It must not read `handoff.subroutines` to build a bag. It must not treat omitted targets as `targets.full`.
6. Deliver that always-set on a comment-confirmed received channel so the first context already contains the injection marker. Prefer the controller-authored spawn prompt (not hook-dependent; survives #56151). If the block must come from a hook, use SubagentStart `hookSpecificOutput.additionalContext`. Do not use a bare `additionalContext` object. Do not return a partial `updatedInput` object (#58967). Do not count `updatedInput.prompt` as delivery. Do not treat #21460, #16126, #23901, or #76999 as closing the hole.
7. If a sidecar remains, it is the durable always-set only. Stop wording it as “already loaded in this fork” when the worker still has to read unused manuals. The “read the sibling if the marker is absent” rule, if kept, is fallback for a lost always-set, not a corpus dump.
8. Stay on `Agent`. Do not switch to `Task`.

**Existing `conditional` machinery**

9. Do not migrate the 19 `legacy_full` skills onto today’s handoff-keyed `conditional` maps. That is the wrong slice: it still makes the orchestrator choose the bag, and empty `handoff.subroutines` still loads `full`.
10. Retire or stop using spawn-time `targets.subroutines` / `targets.full` / `force_load` as the packing path. Per-subroutine coverage lives on the subroutine file. Adding a subroutine without a library declaration (including explicit empty) must still fail closed.

**Dispatch exception, if any**

11. Retiring `handoff.subroutines` as the normal planner is an explicit contract change, separate from packing. Today a non-empty list is mandatory exact dispatch (blueprint pins, parallel batches). Keep a pinned list only if some phases still need a controller-forced slice. Even then it must not select libraries. Prefer encoding the job in the objective.

Do not wait for a later `SKILL.md` slim-down to get the packing win. Do not wait for Anthropic to reopen #39814. Unused process text in skill entry files is a related leftover, not this defect.

## Constraints And Exclusions

- Do not change what the worker may write, spawn authorization, declared-output windows, or the `Agent` lane requirement.
- Do not switch the spawn tool to `Task`. It is the old name of `Agent` (v2.1.63), not a lane that honors `updatedInput`. Tamdoma’s normalizer has no `Task` case.
- Do not put library lists or routine subroutine plans on the handoff. Do not keep `force_load` as the way to get the right manuals.
- Do not migrate skills onto current `context_loading.mode: conditional` maps keyed by `handoff.subroutines`, and do not treat omitted targets as `targets.full`.
- Do not inject the full skill library inventory at spawn. Spawn injects only the always-set.
- Do not spawn a second `Agent` worker to load a subroutine’s libraries.
- Do not remove a fallback for a lost always-set if one is still needed. Do not use that fallback to dump unused subroutine manuals.
- Do not treat a future Claude Code fix of #39814 as required. Do not design delivery so that it only works if `updatedInput` starts being honored. Do not treat #21460 / #16126 or #76999 as substitutes.
- Do not delete methodology files. This is when and who loads them, not a content rewrite.
- Do not require `default_load: true` on every required library after a skill leaves `legacy_full`.
- Do not fold leftover full-process walkthroughs inside skill entry files into this issue. Those violate the shape contract’s “procedure lives in the subroutine file” rule and can be a follow-on.
- Do not split large skills into smaller skills as part of this work.

## Acceptance Criteria

- A normal handoff for a library-bearing skill carries no library list and, on the default path, no subroutine list. The orchestrator is not the librarian and is not the routine subroutine planner.
- Skill frontmatter declares a small always-set. Each advertised subroutine file declares its own library list, including explicit empty.
- PreToolUse / sidecar / received spawn context for that skill contain only the always-set (plus principles). They do not contain unused subroutine manuals (for the site-build skill: not CSP, view-transitions, islands, or testing-setup on a class-change job).
- A worker given only an objective such as “apply this one class change” local-plans the matching leaf, reads that leaf’s libraries after opening the subroutine file, and does not receive the rest of the skill corpus at spawn.
- Omitting `handoff.subroutines` no longer causes a `full` inventory dump at spawn.
- Adding a subroutine without a library declaration (including explicit empty) fails closed.
- Existing injection tests are updated to the always-set-only spawn contract; new fixtures cover always-only spawn, a leaf that declares libraries, a leaf that declares none, and a missing declaration.
- A correct `Agent` spawn delivers the always-set in the worker’s received context (controller spawn prompt and/or SubagentStart `hookSpecificOutput.additionalContext`). The worker’s first tool call is not a Read of a full-corpus sidecar.
- Invoke-contract and skill-shape wording name the thin handoff, skill-owned local planning, always-set vs per-subroutine load, `updatedInput.prompt` as non-authoritative for `Agent` (still reported on CC 2.1.183, #69545), and the sidecar/`Task` non-fixes.
- If a pinned `handoff.subroutines` exception remains for batches or an exact verify leaf, tests show it does not change which libraries are packed at spawn.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (spawn-time bag; `conditional` uses `handoff.subroutines` or `targets.full`)
- `.claude/hooks/infrastructure/enforcement/normalize.ts` (`Agent` only; no `Task` alias)
- `.claude/hooks/subagentstart/subagentstart-libraries.ts`
- `.claude/hooks/tests/context-loading-coverage.md`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/workflow/orchestrator/invoke-contract.md` (Default-Load Libraries; `updatedInput` ignored on `Agent`; Task→Agent rename)
- `.claude/workflow/skill-shape-contract.md` (Step 0 Library Discovery; `handoff.subroutines` exact dispatch vs omitted local planning)
- https://github.com/anthropics/claude-code/issues/39814 (original: same hook honors permission and additionalContext, drops updatedInput; SubagentStart wrapper required; closed stale `not_planned`)
- https://github.com/anthropics/claude-code/issues/44412 (same bug; auto-closed as duplicate of #39814)
- https://github.com/anthropics/claude-code/issues/56151 (PreToolUse `matcher: "Agent"` and `"Task"` never fire on parent spawn)
- https://github.com/anthropics/claude-code/issues/58967 (partial Agent `updatedInput` replace crashes dispatch)
- https://github.com/anthropics/claude-code/issues/69545 (newest empirical re-test, CC 2.1.183: #39814 still live; SubagentStart additionalContext works; closed stale 2026-08-04)
- https://github.com/anthropics/claude-code/issues/29677 (Task renamed to Agent in v2.1.63; payload `tool_name` is `Agent`)
- https://github.com/anthropics/claude-code/issues/23901 (SubagentStart additionalContext path; not a prompt-rewrite fix)
- https://github.com/anthropics/claude-code/issues/21460 (different bug: subagent Write hooks; collaborator said already working)
- https://github.com/anthropics/claude-code/issues/16126 (different request: agent identity on hook stdin; later noted as `agent_id` in v2.1.69+)
- https://github.com/anthropics/claude-code/issues/76999 (open; `updatedInput.model` schema — not prompt delivery)
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` (the one `conditional` skill; handoff-keyed maps — the slice this issue rejects)
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`

## Source: issues/open/claude-code-async-agent-model.md

# Seeded Issue

## Observed Behavior

Claude Code (2.1.263 at the time of this note) launches every `Agent` call asynchronously. The tool returns immediately with `tool_response: { isAsync: true, status: "async_launched", agentId, outputFile }`, the worker runs in the background, and its result arrives later as a system task notification, not as a tool result. The framework's hook model assumes the old blocking behavior: PreToolUse opens state at spawn, PostToolUse closes it at completion, and the orchestrator reads the worker's return value directly. Under async that model breaks in several places at once, and each break showed up as a separate symptom this session before the shared cause was found.

## Expected Behavior

The framework treats spawn and completion as two distinct events with no PostToolUse at completion. Anything that must happen when a worker finishes (closing the declared-output window, finalizing spawn admission, setting pending-log reads, parsing DONE/HALT from output) needs a source other than the Agent tool's PostToolUse.

## Where It Happened

Consumer project on Linux after moving from Windows. Not platform related. The same Claude Code version behaves the same on Windows.

## Reproduction Context

Spawn any handoff through `Agent`. PostToolUse fires within a second, before the worker has read its handoff. Recurs on every spawn.

## Urgency

High for planning, because the operator intends a broad restructure of the framework and this is a design assumption that runs through the hook layer, not a single bug. Point fixes so far: `7781279e2` and `975fe2e3f` (async launch detection, `tool_response` mapping). Still open after those fixes:

- Windows close only by TTL (60 min), never on completion.
- `pending_log_reads` is set at launch from an empty output, so it can reference a log the worker never wrote (a HALT with no log). The orchestrator then gets blocked on a Read of a missing file and has to hand-edit `.hook-state.json`.
- `posttool-agent.ts` output analysis (DONE, HALT, log path extraction, artifact tracking) never sees worker output at all under async.
- Spawn admission finalization runs at launch, not completion.

## Recommended Direction

Decide on one completion signal and build the hook layer around it. Candidates: a SubagentStop or equivalent hook if Claude Code exposes it, the worker's own log write (the log path is already the exact-path window entry, so the Write PostToolUse on that path can close the window and clear pending state), or the orchestrator's next Read of the log. Then delete the launch-time completion logic from `posttool-agent.ts` rather than guarding it.

## Grounding Anchors

- `.claude/hooks/posttool/posttool-agent.ts` — all completion-time logic currently runs at launch
- `.claude/hooks/pretool/pretool-agent.ts` — spawn-time window and admission opening
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — window TTL and pending-log state
- `issues/open/2026-09-08/async-agent-declared-output-window.md` — the first symptom and its point fix

## Source: issues/open/activate-workspace-ordering.md

# Seeded Issue

## Observed Behavior

Running `/admin-activate-workspace website` on a freshly initialized project (Direct mode, no workspace active) had its runtime-state writes under `.spec/workspaces/website/` blocked by the pretool spec-path hook. The hook only admits writes under `.spec/workspaces/<name>/` once the root sentinel `.spec/orchestrator/state.md` already carries `workspace: <name>`. The skill's documented procedure creates the runtime state (step 3) before it sets the sentinel (step 6), so following the steps in order fails on the first workspace activation. The worker completed only by reordering the steps itself: sentinel first, then runtime state.

Separately, `/admin-project-init` could not copy the `.spec-template` files with `cp` because the Bash pretool hook refuses schema-bound copy destinations under `.spec/` and demands canonical Write/Edit. The skill text says "copy byte-for-byte", which the sanctioned write lane cannot express directly, so the byte-identical requirement had to be reproduced by hand.

## Expected Behavior

The activation skill's step order should match what the hooks enforce. Either the skill sets the root sentinel before creating workspace runtime state, or the hook admits runtime-state scaffolding for the workspace being activated. Following the SKILL.md steps literally on a fresh project should succeed without the worker improvising a different order.

The init skill's "copy byte-for-byte" instruction should be achievable through a lane the hooks allow, or the hook should admit copies from `.claude/workflow/.spec-template/` into `.spec/`.

## Where It Happened

Framework bootstrap sequence in a consumer project: `/admin-project-init` followed by `/admin-activate-workspace <name>`. Surfaces involved are the two admin skills and the pretool hooks that gate `.spec/` writes.

## Reproduction Context

Fresh consumer project with the framework installed and no `.spec/` folder. Run `/admin-project-init`, then `/admin-activate-workspace website`. Recurs on every first activation because the sentinel has no workspace yet. Second and later activations of the same workspace do not hit it.

## Urgency

Low. The worker recovered by reordering and the workspace ended up correct. It costs one confused spawn per new project and leaves the skill documentation contradicting the hook contract.

## Grounding Anchors

- `.claude/skills/admin-activate-workspace/SKILL.md` — steps 3 and 6 create runtime state before setting the root sentinel
- `.claude/skills/admin-project-init/SKILL.md` — "copy byte-for-byte" from `.claude/workflow/.spec-template/`
- `.claude/hooks/validation/validate-spec-path.ts` — `workspaceSpecPrefixPattern` returns null when no active workspace, so workspace-scoped paths cannot resolve
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — classifies Bash copies into `## Source: issues/open/browser-cdp-launch-policy.md
# Seeded Issue

## Observed Behavior

The browser policy hook refuses any Chrome-family launch that carries `--remote-debugging-port`, reporting `chrome-debug-launch`. The CDP control path of the browser connector has exactly one prerequisite: a Chrome instance started with that flag. So the sanctioned live-browser path cannot be set up by the orchestrator at all. The operator had to be asked to launch Chrome by hand, and on a fresh Linux install the documented `google-chrome` binary name did not even exist (`google-chrome-stable` did), so the round trip failed twice before a browser was reachable.

Separately, once a debug-enabled Chromium 152 was running, it never wrote `DevToolsActivePort` into its profile directory, and a stale `DevToolsActivePort` from an earlier Google Chrome run sat in the default Chrome profile. Connector discovery picked the stale file first and reported `connection_refused` on a dead port. The only way to attach was to delete the stale file and hand-write a port file for the live Chromium from the `DevTools listening on` line in its stderr.

Local fix applied in the consumer project: an approved `chrome-cdp-launch` allowance in `browser-policy.ts` that accepts a standalone Chrome-family launch carrying both `--remote-debugging-port=<n>` and `--remote-debugging-address=127.0.0.1`, plus two fixture cases. The chained and non-loopback fixture cases still block.

## Expected Behavior

A loopback-only remote-debugging launch of a Chrome-family binary is the connector's own prerequisite and should be an approved framework browser path, not a violation. Connector discovery should prefer a port file whose port actually answers, or fall back to probing loopback ports declared in the launch, instead of failing on the first stale file it finds.

## Where It Happened

Consumer project, orchestrator session, phase `info-gathering`. Hooks: `browser-policy.ts` through `pretool-bash-astro-init.ts`. Connector: `browser-core` CDP path, `cdp-core.mjs` discovery. Platform: Arch Linux, Chromium 152, Google Chrome running without the flag.

## Reproduction Context

Operator asks the orchestrator to open sites that block headless rendering in a real browser. Orchestrator runs `google-chrome-stable --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1` and is blocked. After the operator launches Chromium by hand, `list_tabs` refuses on the stale port from the other browser's profile. Recurs on every project that needs the live-browser path on a machine where the operator's daily browser is not the debug-enabled one.

## Urgency

Medium. Every live-browser task starts with a manual browser relaunch and a discovery failure. Workaround is the local allowance plus a hand-written port file.

## Recommended Direction

Promote the local `chrome-cdp-launch` allowance into the framework policy. In `cdp-core.mjs` discovery, verify the candidate port answers `/json/version` before using it and skip stale files. Document the Linux binary names (`google-chrome-stable`, `chromium`) in the connector subroutine.

## Grounding Anchors

- `.claude/hooks/infrastructure/browser-policy.ts` — `CHROME_LAUNCH_PATTERN` plus `REMOTE_DEBUGGING_PATTERN` block the launch; new `CHROME_CDP_LAUNCH_PATTERN` allowance added locally at the top of `APPROVED_COMMANDS`
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` — two `chrome-cdp-launch` allowed cases added; existing `chrome-debug-launch` blocked cases unchanged
- `.claude/browser-core/scripts/cdp-core.mjs` — `devToolsCandidatePaths()` returns the first existing file without checking the port is alive
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — documents the CDP prerequisite but not the launch command or Linux binary names

## Source: issues/open/open-tab-steals-focus.md
# Seeded Issue

## Observed Behavior

Every `open_tab` call through the browser connector raised the Chromium window and took keyboard focus away from the operator, who was working in another application. Six tabs opened in sequence meant six focus steals. The operator asked for the window to stay in the background, and the connector offers no way to do that: `open_tab` uses `Target.createTarget` with the default foreground behaviour, and there is no `background` flag on the operation.

## Expected Behavior

Agent-driven browsing should not interrupt the operator. New tabs should open in the background by default, or the operation should accept a flag that keeps the window unfocused. Navigation inside an already-open tab should likewise never bring the window forward.

## Where It Happened

Consumer project, orchestrator session driving the `browser-core` CDP path against a live Chromium on Linux/Wayland. Operation: `open_tab <url>`.

## Reproduction Context

Operator is working in another window. Orchestrator opens several research tabs in a row. Each call brings Chromium to the front. Recurs on every live-browser task with more than one page.

## Urgency

Low. Nothing breaks, but it makes the live-browser path unusable while the operator is doing anything else on the same machine.

## Recommended Direction

Pass `background: true` to `Target.createTarget` in `open_tab`, and add an explicit `--foreground` opt-in for the rare case a human needs to watch. Avoid `Page.bringToFront` in `navigate`, `reload`, and `back`.

## Grounding Anchors

- `.claude/browser-core/scripts/cdp-core.mjs` — `open_tab` implementation calling `Target.createTarget`
- `.claude/browser-core/scripts/browser-core.mjs` — canonical `open_tab [url]` signature with no background option
- `.claude/browser-core/SKILL.md` — operation table documents `open_tab` without a focus contract

.spec/` as unresolved schema-bound writes

## Detected Overlap

- seed:declared-output-window-blocks-versioning — shared: .claude/hooks/validation/classify-spec-bash-mutation.ts

## Agent findings
Selection rule: the report's subject is the hooks subsystem under .claude/hooks/. Two reports (async-agent-declared-output-window, pending-log-path-mismatch) self-mark Fixed in their Urgency section; imported for the record pending the operator's boundary decision. Excluded as not primarily hooks: forked-skill-worker-with-injected-libraries, rebuild-on-skill-lane, orchestrator-session-cost, self-test-flake-issue-master-watchdog (issues/.scripts, not hooks).
