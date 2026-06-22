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

Deferred to the consultant rebuttal + synthesis round. The initial Claude planning position is in `planning/claude.md`. Codex's independent position is pending. Synthesis will resolve the two open forks (import normalization; regression guard) once both independent positions and both rebuttal addendums exist.

## Decision Framing

- **Fork A — Import normalization.** The seed lists the import fix as recommended-direction #2, but Findings #2 shows it does not fix a reproduced load failure on this repo. Options: (1) leave the default import untouched and record why; (2) normalize it to the framework YAML-core named form (`import { load } from "js-yaml"`) as a zero-risk consistency change that also closes the theoretical downstream-pin gap. This is a real fork because global scope rules favor minimal diffs, while the seed and discovering project both touched the import. *Recommended:* see `planning/claude.md` — lean toward (2) as a one-line consistency change explicitly framed as non-load-defect, but it is genuinely optional and a defensible (1) exists.
- **Fork B — Regression guard.** Options: (1) rely on the existing `resolveRepoPathField` unit tests in `test-workspace-paths.ts`; (2) add a focused test that drives `run-reconcile.ts`'s enumeration/log-path resolution against a synthetic non-POSIX-root-shaped path. *Recommended:* see `planning/claude.md`.
- **Settled (not re-opened):** Use `resolveRepoPathField`, not a new resolver. Do not touch the reconciliation algorithm or allowlist. Do not perform a repo-wide audit inside this issue.

## Detailed Checklist

### Workstream 1 — Path resolution (mandatory)
- [ ] Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` to `run-reconcile.ts` (path verified against sibling cores at `.claude/skills/<skill>/scripts/`).
- [ ] In the `import.meta.main` block, resolve `workspaces_root` once: `const workspacesRoot = resolveRepoPathField(handoff.inputs.workspaces_root);` and use it for `enumerateWorkspaceStates`, `hasPendingHandoffs`, and the per-entry `path.join`/`readFileSync`.
- [ ] Resolve the log path once: `const logPath = resolveRepoPathField(handoff.outputs.log_path);` and use it for `mkdirSync(path.dirname(logPath))`, `writeFileSync(logPath, …)`, and the `DONE\nLog:` line.
- [ ] Keep the pure exports (`reconcileSet`, `enumerateWorkspaceStates`, etc.) signature-stable; resolution happens at the CLI boundary, not inside the pure helpers, matching the existing pure-core/CLI split.
- [ ] Confirm `root_workspace` comparison still keys off the workspace *name* (`entry.workspace`), unaffected by path resolution.

### Workstream 2 — Import decision (Fork A)
- [ ] Record the Fork A decision in `## Decision` after synthesis.
- [ ] If normalizing: change `import yaml from "js-yaml";` to `import { load } from "js-yaml";` and update the two `yaml.load(...)` call sites in `parseStateFrontmatter`. If leaving: add no code; the decision rationale lives in this brief only.

### Workstream 3 — Regression guard (Fork B)
- [ ] Record the Fork B decision in `## Decision` after synthesis.
- [ ] If adding a test: place it beside the existing path tests (`.claude/hooks/tests/`) or as a core test, asserting that a leading-slash `/.spec/...` input is resolved under the repo root before enumeration.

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
