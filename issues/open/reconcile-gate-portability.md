# Seeded Issue

## User Intent Snapshot

Pull a framework update through the gated `/admin-factory-update` entrypoint and have its mandatory reconciliation step actually run, so a structural merge is reconciled rather than left silently un-gated — on any supported checkout platform, including Windows.

## Observed Symptom

During `/admin-factory-update`, the conditional reconciliation step invokes the deterministic reconciliation core, and that core HALTs at load/startup before it can classify a single workspace. The gate therefore produces no reconciliation outcome: a structural framework merge reaches the reconciliation step and the step cannot execute. Two independent load-time defects both reproduce this:

1. **Unresolved repo-root path fields.** The core receives repo-root-relative path inputs (the workspaces root and the log destination) as `/.spec/...` handoff fields and passes them directly to filesystem calls (state-file enumeration, directory creation, log write) without first resolving them. On a non-POSIX-root checkout (Windows), a leading-slash repo-root path resolves against the drive root instead of the repository root, so enumeration finds zero workspace state files and the log write targets an unreachable path.

2. **Non-portable module import.** The core imports its YAML dependency with a default import while the rest of the framework imports the same dependency as a namespace. When the resolved dependency exposes no default binding, the module throws at import evaluation and the core never starts.

## Expected Behavior

The reconciliation core loads and runs deterministically on any supported checkout. It resolves every repo-root handoff path field to a real in-repository path before any filesystem access, enumerates every workspace runtime `state.md` under the resolved workspaces root, classifies each against the merge delta, and writes the reconciliation log to the resolved log path. The mandatory reconciliation gate either reconciles or hard-blocks — it never silently no-ops because its own core could not start.

## Violated Intent

Two framework conventions the core is expected to honor and does not:

- Repo-root path fields (leading-slash paths whose first segment is a repository-root marker) must be resolved through the canonical repo-root path-resolution helper before filesystem use. Every other skill script that consumes such fields routes them through this helper; the reconciliation core bypasses it.
- Shared dependencies are imported in the portable form used framework-wide. The core uses a one-off import shape that is not load-safe across resolvers.

## Why This Is Systemic

The reconciliation step is documented as a **required, non-bypassable** part of the framework-update flow: a merge carrying structural deltas must either reconcile or hard-block, and cannot complete silently. The deterministic core is the safety-critical component that enforces that contract over the whole workspace set. If the core cannot load on a supported platform, the mandatory gate is structurally unenforceable on that platform: every downstream project on that platform that pulls a structural framework update is left unable to satisfy its own reconciliation requirement. The failure is not a property of one project's data — it is a property of the shared lifecycle component, so it reproduces for every consumer on the affected platform. The exposing file is incidental; the broken promise is "the reconciliation gate runs deterministically and portably as a precondition of completing a structural update."

## Broken Systemic Contract

A lifecycle-gate core that participates in the framework-update flow must execute portably as a precondition of the gate it enforces. Concretely: it must resolve repo-root handoff path fields through the canonical path-resolution contract before any filesystem access, and it must load without depending on resolver-specific module-interop behavior. The reconciliation core violates both, so the gate's "reconcile-or-hard-block" guarantee silently degrades to "cannot run" on non-POSIX-root checkouts.

## Scope Of The Problem

- In scope: the framework-update reconciliation core's load-time and path-resolution behavior, framed as a portability contract for lifecycle-gate cores.
- Adjacent risk worth surfacing (not asserted as confirmed): other skill scripts that consume repo-root `/.spec/...` handoff fields could carry the same latent non-POSIX-root breakage if they also bypass the canonical resolver. This seed names the risk so planning can decide whether to widen to an audit; it does not pre-commit that scope.

## Recommended Direction

1. Route every repo-root path field the reconciliation core consumes (workspaces root, log path, and any sibling path inputs) through the canonical repo-root path-resolution helper before the first filesystem call, so leading-slash repo-root paths resolve against the repository root on every platform.
2. Bring the core's dependency imports to the framework-standard, load-safe form so the module evaluates regardless of the resolver's default-interop behavior.
3. Decide during planning whether to add a thin, durable guard against regression — for example a portability check or test that exercises the gate core on a non-POSIX-root path — rather than relying on convention alone.
4. Optionally, scope a follow-up audit of other skill scripts that consume repo-root handoff path fields to confirm they route through the canonical resolver.

## Acceptance Criteria

- The reconciliation core loads and runs to completion on a non-POSIX-root (Windows) checkout, producing a reconciliation log at the resolved log path.
- Workspace enumeration under the resolved workspaces root finds the real workspace `state.md` set (non-empty when state files exist), rather than resolving against the drive root.
- A structural framework merge drives the mandatory gate to a real `reconcile` or `hard-block` outcome on the affected platform — never a silent no-op caused by the core failing to start.
- No reliance on resolver-specific default module interop for the core to evaluate.
- Repaired runtime `state.md` files (when any) remain byte-identical except for the allowlisted reconciliation fields; protected frontmatter is unchanged.

## Constraints And Exclusions

- This is a portability/contract-adherence fix for the gate core, not a redesign of the reconciliation algorithm, its three-tier liveness classification, or its field allowlist.
- The one-off downstream remediation already applied in the discovering project is excluded as scope; it is evidence that the direction works, not the deliverable.
- Whether to widen into a repository-wide path-resolution audit is a planning decision, explicitly not pre-decided here.
- No change to the gating policy itself (reconciliation remains a required step); this only restores the core's ability to execute that policy portably.

## Sanitized Evidence Summary

While pulling a structural framework update through the gated entrypoint on a Windows checkout, the reconciliation step's deterministic core failed at startup: repo-root `/.spec/...` handoff path fields were passed unresolved to the filesystem (resolving against the drive root and finding no workspace state), and a non-portable dependency import threw at module evaluation. Resolving the path fields through the canonical repo-root path-resolution helper and adopting the framework-standard import form let the core run end-to-end over the real workspace set and emit a correct reconciliation log with workspace state left intact — confirming the systemic contract is "the reconciliation gate core must execute portably," not a single file's quirk.

## Grounding Anchors

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/skills/admin-apply-framework-update/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/docs/commands.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

- `.claude/docs/commands.md` documents reconciliation as a required, non-bypassable step of `/admin-factory-update` ("a merge with structural deltas cannot complete silently: it either reconciles or hard-blocks"). The live core `run-reconcile.ts` diverges from the repo-root path-resolution contract established by `resolveRepoPathField` in `.claude/hooks/infrastructure/paths.ts` (which resolves leading-slash repo-root-marker paths into the repository): the core consumes `/.spec/...` fields without that resolution, so on a non-POSIX-root checkout the documented mandatory gate cannot actually run. The doc states the guarantee; the code surface fails to honor the precondition that makes the guarantee portable. No other doc was found asserting a contract the live surface contradicts.
