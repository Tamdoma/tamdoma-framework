# Planning Brief — reconcile-gate-portability

## User Intent Snapshot

- **Requested change:** Make the framework-update reconciliation core (`run-reconcile.ts`) load and run portably on any supported checkout — including a Windows (non-POSIX-root) drive — so the mandatory reconciliation gate in `/admin-factory-update` actually executes instead of silently no-opping.
- **Outcome sought:** A structural framework merge drives the reconciliation gate to a real `reconcile` / `hard-block` / `manual-attention` outcome over the real workspace set, with the reconciliation log written to the resolved log path. Never a silent no-op caused by the core failing to start or enumerating against the drive root.
- **Why this matters now:** Reconciliation is documented as a **required, non-bypassable** step of the gated update flow (`.claude/docs/commands.md`: "A merge with structural deltas cannot complete silently: it either reconciles the live candidate set or hard-blocks"). On Windows the gate's safety guarantee currently degrades to "cannot run."
- **Constraints and exclusions:** Portability/contract-adherence fix only — not a redesign of the reconciliation algorithm, its three-tier liveness classification, or the field allowlist. The downstream one-off remediation already applied in the discovering project is excluded as scope (evidence, not deliverable).
- **Decision trigger:** Approve the planning brief so implementation planning can begin on the path-resolution fix plus the scoped-down import/guard decisions below.

## How The System Actually Works

```
/admin-factory-update  (gated entrypoint)
  → capture pre/post merge SHA
  → fetch/merge upstream
  → delta scan
  → if structural deltas:  bun run-reconcile.ts <handoff.json>   ← THE CORE
        handoff.inputs.workspaces_root   e.g. "/.spec/workspaces/"   (repo-root field)
        handoff.outputs.log_path         e.g. "/.spec/admin/logs/..."(repo-root field)
  → one consolidated report

run-reconcile.ts CLI wrapper (lines 392-423):
  enumerateWorkspaceStates(workspaces_root)   → existsSync / readdirSync / path.join(workspaces_root, ...)
  hasPendingHandoffs(workspaces_root, ws)     → path.join(workspaces_root, ...)
  mkdirSync(dirname(log_path)) ; writeFileSync(log_path, ...)
                              ▲
                              └── leading-slash repo-root path passed UNRESOLVED to fs
```

On a POSIX checkout a leading-slash `/.spec/...` happens to be near the repo root often enough to mask the bug. On Windows, `path.join("/.spec/workspaces", name)` / `existsSync("/.spec/workspaces")` resolves against the **drive root** (`C:\.spec\...`), not the repository. Enumeration finds zero `state.md` files and the log write targets an unreachable path — the gate produces no outcome.

The framework already owns the fix surface: `resolveRepoPathField` in `.claude/hooks/infrastructure/paths.ts` resolves leading-slash repo-root-marker paths (`.spec`, `.claude`, `.temp`) into the repository, passes through genuine Windows drive / UNC / foreign-absolute paths, and is the convention every other handoff-consuming skill core uses (teardown-core, dev-cf-pages-deploy, content-quality-core, audit-core, arch-define-entity, …). `run-reconcile.ts` does not import `paths.ts` at all.

## Scope

- **In scope:** `run-reconcile.ts` load-time and path-resolution behavior — routing the repo-root handoff path fields it consumes (`workspaces_root`, `log_path`) through `resolveRepoPathField` before the first filesystem access.
- **In scope (decision):** Whether to also normalize the `js-yaml` import (see Findings — the seed's claim #2 does not reproduce on the live dependency) and whether to add a durable regression guard.
- **Adjacent risk, not pre-committed:** Other skill cores that consume repo-root `/.spec/...` handoff fields could share the same latent breakage. The grep evidence below shows most already route through `resolveRepoPathField`; `run-reconcile.ts` is the notable outlier. A wider audit is named, not scheduled.

## Non-Goals

- No change to the reconciliation algorithm, liveness tiers, rename-pairing, or the body-only field allowlist.
- No change to the gating policy (reconciliation stays required).
- No re-shaping of `resolveRepoPathField` itself — it already handles drive/UNC/marker cases and is unit-tested in `.claude/hooks/tests/test-workspace-paths.ts`.
- No repository-wide path-resolution audit inside this issue (it may be a follow-up).

## Deliverables

1. `run-reconcile.ts` resolves `handoff.inputs.workspaces_root` and `handoff.outputs.log_path` through `resolveRepoPathField` before any `fs` call.
2. A decision (recorded in this brief and executed in implementation) on the `js-yaml` import: leave as-is vs. normalize to the framework's YAML-core form.
3. A decision on a durable regression guard against the non-POSIX-root breakage.
4. `bun run hooks:typecheck` clean; no behavioral change to the deterministic classification/repair logic.

## Inputs Reviewed

- Seed report: `issues/open/reconcile-gate-portability.md` (imported source).
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` (the core; CLI wrapper lines 392-423, `enumerateWorkspaceStates` 334-346).
- `.claude/hooks/infrastructure/paths.ts` (`resolveRepoPathField` lines 130-146).
- `.claude/skills/admin-apply-framework-update/SKILL.md` (Step 5 invokes `bun … run-reconcile.ts <handoff>`).
- `.claude/skills/admin-factory-update` flow + `.claude/docs/commands.md` (mandatory-gate framing).
- `node_modules/js-yaml/package.json` (4.1.1) + `dist/js-yaml.mjs` export line.
- Cross-repo grep of `js-yaml` import shapes and `resolveRepoPathField` call sites.

## Findings

1. **Claim #1 (unresolved repo-root path fields) — CONFIRMED, load-bearing.** The CLI wrapper passes `workspaces_root` and `log_path` straight to `existsSync` / `statSync` / `readdirSync` / `path.join` / `mkdirSync` / `writeFileSync` with no resolution, and the file imports no helper from `paths.ts`. On a Windows checkout the leading-slash repo-root path resolves against the drive root. This is the real defect and the one that breaks the gate.

2. **Claim #2 (non-portable default import that "throws at import evaluation") — DOES NOT REPRODUCE on the live dependency.** Two independent facts contradict the seed's framing:
   - The pinned dependency is `js-yaml@4.1.1`. Its package `exports["."].import` resolves to `dist/js-yaml.mjs`, whose final line is `export { … jsYaml as default, dump, load, … }`. A **default binding exists**. Under the framework's Bun runtime (`#!/usr/bin/env bun`; "Bun runs .ts directly"), `import yaml from "js-yaml"` binds that default and `yaml.load(...)` works. It does not throw at import evaluation.
   - The default-import shape is **not a one-off**. The same `import yaml from 'js-yaml'` appears in at least five other framework scripts: `_shared/libraries/humanizer-validator/scripts/{lib/rule-loader.ts,lib/report-emitter.ts,verify-rule-consistency.ts}`, `_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts`, and `arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`. There is no single "framework-standard" import — the codebase mixes namespace (`import * as yaml`), named (`import { load, dump }`), default, and `require`.

   The seed's underlying instinct (resolver-interop fragility) is only real for a downstream project that pins an **older** js-yaml without an `mjs` default export, or runs the core under a strict bundler/Node-ESM path that selects a no-default build. Against this repository's pinned dependency and runtime, the import is portable. So the import change, if made at all, is **consistency normalization, not a load-defect repair** — and the brief must not assert it fixes a reproduced startup halt.

3. **`resolveRepoPathField` is the right primitive and is already the house convention.** It is imported and used by every other handoff-consuming core for exactly this purpose, and its drive/UNC/marker behavior is unit-tested. Reusing it (not inventing a new resolver) is the lowest-net-complexity fix and satisfies the host-codebase-fit rule.

4. **Audit surface is narrow.** The `resolveRepoPathField` grep shows the other `/.spec`/`/.claude` handoff consumers already resolve their fields; `run-reconcile.ts` is the outlier. A repository-wide audit is therefore likely low-yield — worth naming, not worth bundling into this fix.

## Judge Synthesis

Both consultants reached full convergence across two independent positions and two rebuttal rounds (including an operator-requested rebuttal-of-rebuttal). Judged on evidence rather than authorship:

- **Root cause (agreed, load-bearing).** The single defect that breaks the gate is that `run-reconcile.ts` consumes the repo-root handoff fields `workspaces_root` and `log_path` and passes them straight to `fs` without routing them through `resolveRepoPathField`. On a non-POSIX-root checkout the leading-slash `/.spec/...` resolves against the drive root, enumeration finds zero `state.md` files, and the log write targets an unreachable path — the documented non-bypassable gate silently produces no outcome. The fix reuses the exact primitive every other handoff core already uses; no new resolver, no new convention.
- **Resolve once at the CLI boundary (agreed invariant).** Both consultants flag the same top risk — resolving too deep inside `enumerateWorkspaceStates`/`hasPendingHandoffs` would muddy the pure-helper contract and risk double-resolving an already-resolved path. Resolution happens exactly once each for the two fields inside `import.meta.main`; the pure helpers keep receiving already-resolved filesystem paths and stay signature-stable.
- **Seed claim #2 (agreed challenge).** The seed's "default `import yaml from "js-yaml"` throws at import evaluation" does not reproduce on the pinned `js-yaml@4.1.1`, whose `dist/js-yaml.mjs` exports `jsYaml as default`; the default import binds and works under Bun, and the shape appears in 5+ other framework scripts. Any import change is consistency normalization, never a load-defect repair.
- **Fork A converged to leave-untouched.** Claude's independent position leaned toward normalizing the import; Codex leaned toward leaving it. In the rebuttal-of-rebuttal Claude conceded the "zero-risk" framing was wrong — zero *runtime* risk on this checkout, but non-zero *scope* cost, since it edits working code to chase a non-reproduced failure. Both consultants now default to leaving the import untouched under the minimal-diff rule.
- **Fork B converged to a thin core-boundary guard.** Codex's initial synthetic-root + `CLAUDE_PROJECT_DIR` end-to-end test was narrowed; both consultants now agree on a small guard that proves the entry path routes `/.spec/...` through `resolveRepoPathField` before enumeration/log-write, relying on the existing `test-workspace-paths.ts` for the resolver's own marker/drive/UNC/foreign-absolute semantics. The exact seam is an implementation-phase detail.

No fork remains in genuine dispute on the evidence; the decision below is final and ready for approval.

## Decision

- **Workstream 1 — mandatory.** Route `workspaces_root` and `log_path` through `resolveRepoPathField` once each at the `import.meta.main` boundary, then thread the resolved values through enumeration, the pending-handoff check, per-entry reads, `mkdirSync`, `writeFileSync`, and the `Log:` line. Pure helpers stay signature-stable.
- **Fork A — DECIDED: leave the `js-yaml` import untouched.** Do not change `import yaml from "js-yaml"`. The default binding exists on the pinned dependency, the import is a working repo pattern, and editing it chases a failure that does not reproduce here. Normalization to `import { load }` remains a consciously-rejected optional consistency tweak — available only if the operator explicitly wants it, and labeled as consistency, never as a load fix. It is not part of the recommended diff.
- **Fork B — DECIDED: add one thin core-boundary regression guard.** Add a small test asserting the reconciliation entry path resolves a leading-slash `/.spec/...` `workspaces_root`/`log_path` under the repo root before enumeration and log-write. Keep it off the reconciliation algorithm; the exact seam (resolver-call assertion vs. synthetic-root drive) is chosen at implementation against `run-reconcile.ts`'s actual export surface.
- **Settled (not re-opened):** Use `resolveRepoPathField`, not a new resolver. Do not touch the reconciliation algorithm, liveness tiers, rename-pairing, or the body-only allowlist. Do not perform a repo-wide audit inside this issue (named as an optional follow-up).

## Detailed Checklist

### Workstream 1 — Path resolution (mandatory)
- [ ] Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` to `run-reconcile.ts` (path verified against sibling cores at `.claude/skills/<skill>/scripts/`).
- [ ] In the `import.meta.main` block, resolve `workspaces_root` once: `const workspacesRoot = resolveRepoPathField(handoff.inputs.workspaces_root);` and use it for `enumerateWorkspaceStates`, `hasPendingHandoffs`, and the per-entry `path.join`/`readFileSync`.
- [ ] Resolve the log path once: `const logPath = resolveRepoPathField(handoff.outputs.log_path);` and use it for `mkdirSync(path.dirname(logPath))`, `writeFileSync(logPath, …)`, and the `DONE\nLog:` line.
- [ ] Keep the pure exports (`reconcileSet`, `enumerateWorkspaceStates`, etc.) signature-stable; resolution happens at the CLI boundary, not inside the pure helpers, matching the existing pure-core/CLI split.
- [ ] Confirm `root_workspace` comparison still keys off the workspace *name* (`entry.workspace`), unaffected by path resolution.

### Workstream 2 — Import decision (Fork A — DECIDED: leave untouched)
- [ ] Do not change `import yaml from "js-yaml";` or the `yaml.load(...)` call sites. Add no code; the rejected-normalization rationale lives in `## Decision` only.

### Workstream 3 — Regression guard (Fork B — DECIDED: thin core-boundary guard)
- [ ] Add a small test beside the existing path tests (`.claude/hooks/tests/`) or as a core test, asserting a leading-slash `/.spec/...` `workspaces_root`/`log_path` resolves under the repo root before enumeration and log-write. Keep it off the reconciliation algorithm; choose the exact seam against `run-reconcile.ts`'s export surface at implementation.

### Workstream 4 — Verification & preservation
- [ ] `bun run hooks:typecheck` clean.
- [ ] Deterministic classification/repair output byte-identical for an already-correct POSIX path (no behavioral drift).
- [ ] Repaired `state.md` files remain byte-identical except allowlisted reconciliation fields; protected frontmatter unchanged (unchanged invariant — this fix does not touch repair logic).
- [ ] `## Doc/Code Tensions` updated if any cited contract drifts during implementation.

## Acceptance Criteria

- The core loads and runs to completion on a non-POSIX-root (Windows) checkout, producing a reconciliation log at the resolved log path.
- Workspace enumeration under the resolved `workspaces_root` finds the real `state.md` set (non-empty when state files exist), not the drive root.
- A structural framework merge drives the mandatory gate to a real `reconcile` / `hard-block` / `manual-attention` outcome on the affected platform — never a silent no-op from the core failing to start.
- The brief does not assert the import change fixes a reproduced startup halt; any import change is recorded as consistency normalization.
- Repaired runtime `state.md` files (when any) remain byte-identical except for the allowlisted reconciliation fields; protected frontmatter unchanged.

## Done Means

`run-reconcile.ts` resolves its repo-root handoff path fields through the canonical helper before any filesystem access, the gate runs end-to-end over the real workspace set on Windows, and the two open forks (import, guard) are decided and reflected — with the import change honestly scoped as consistency, not a load fix.

## Grounding Anchors

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/skills/admin-apply-framework-update/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/docs/commands.md`
- `.claude/docs/reference-index.md`
- `.claude/hooks/tests/test-workspace-paths.ts`
- `node_modules/js-yaml/package.json`, `node_modules/js-yaml/dist/js-yaml.mjs`
- `issues/config.yaml`

## Doc/Code Tensions

- **`.claude/docs/commands.md` vs. `run-reconcile.ts` (CONFIRMED divergence).** The doc states reconciliation is required and non-bypassable ("a merge with structural deltas cannot complete silently: it either reconciles … or hard-blocks"). The live core consumes `/.spec/...` repo-root handoff fields without routing them through `resolveRepoPathField` (the contract every other handoff core honors in `.claude/hooks/infrastructure/paths.ts`), so on a non-POSIX-root checkout the documented mandatory gate cannot run. Doc states the guarantee; code fails the portability precondition. **Resolution:** route the fields through `resolveRepoPathField`.
- **Seed claim #2 vs. live dependency (seed-asserted contract resolves to nothing).** The seed asserts the core's default `import yaml from "js-yaml"` "throws at import evaluation" because the dependency "exposes no default binding," and that the rest of the framework imports it as a namespace. Re-resolved against `node_modules/js-yaml@4.1.1`: the ESM build `dist/js-yaml.mjs` exports `jsYaml as default`, so the default binding **does** exist and the import does not throw under Bun; and the default-import shape is used in 5+ other framework scripts, so it is not a one-off and there is no single namespace standard. The seed's "throws at import evaluation" contract does not reproduce here and is flagged accordingly; the import question is reframed as optional consistency normalization in Fork A.
- No other doc was found asserting a contract the live surface contradicts.

## Addendum Log

- Imported from portable seed `issues/open/reconcile-gate-portability.md`; translated into the canonical planning brief. Grounding pass confirmed claim #1 and challenged claim #2 (js-yaml 4.1.1 ships a default export; default import is not a one-off) — recorded under Doc/Code Tensions and reframed as Fork A. No grill pass requested.
- Planning synthesis. Both consultant positions plus both rebuttal rounds (incl. operator-requested rebuttal-of-rebuttal) judged through the six planning lenses and host-codebase fit. Finalized `## Decision`: mandatory resolve-once-at-boundary (Workstream 1); Fork A decided leave-import-untouched (normalization a rejected optional consistency tweak); Fork B decided thin core-boundary regression guard (exact seam at implementation). No evidentiary fork remains; brief awaits approval to begin implementation planning.
