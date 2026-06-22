# Implementation Brief — reconcile-gate-portability

## Inherited Intent Snapshot

- **Requested change:** Route the repo-root handoff path fields `run-reconcile.ts` consumes (`workspaces_root`, `log_path`) through `resolveRepoPathField` before any filesystem access, so the reconciliation gate runs portably (including Windows).
- **Execution outcome sought:** The core enumerates the real workspace `state.md` set and writes the log at the resolved path on any supported checkout.
- **Why this implementation matters now:** Reconciliation is the documented non-bypassable step of the gated update flow; on a non-POSIX-root checkout it currently degrades to a silent no-op.
- **Constraints and exclusions:** Portability fix only. No change to the reconciliation algorithm, liveness tiers, rename-pairing, or body-only field allowlist. The `js-yaml` import is left untouched (planning Fork A). The regression guard is a thin core-boundary guard (planning Fork B).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Issue reaches `I-ready` after this synthesized brief is approved.

## Implementation Scope

One file carries the fix and one file carries the guard:

- **Production:** `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — its `import` header and its `import.meta.main` CLI block (lines ~392-422). The repo-root handoff fields `handoff.inputs.workspaces_root` and `handoff.outputs.log_path` are passed raw into `enumerateWorkspaceStates`, `hasPendingHandoffs`, `mkdirSync`, `writeFileSync`, and the stdout `Log:` line; none is routed through `resolveRepoPathField`, and the file imports nothing from `paths.ts`.
- **Regression guard:** `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — the existing co-located, pure-function fixture harness for this core, already wired as `test:apply-framework-update-reconcile` inside `framework:verify`.

Line numbers are pre-edit anchors and will shift once the import and helper are added; the named sites are authoritative.

## Non-Goals

- No edits to `resolveRepoPathField` or `paths.ts`.
- No edits to the pure reconciliation helpers' logic or signatures (`enumerateWorkspaceStates`, `hasPendingHandoffs`, `reconcileWorkspace`, `reconcileSet`, liveness classification, rename detection, body-only repair, `renderLog`).
- No change to `import yaml from "js-yaml"` or the `yaml.load` site in `parseStateFrontmatter`.
- No change to the gating policy (reconciliation stays required).
- No repository-wide path-resolution audit (named as an optional follow-up in planning).
- No new test file and no new test modality grafted into the pure harness as the required guard; the subprocess smoke test is an explicit optional escalation only.

## Deliverables

1. `run-reconcile.ts` imports `resolveRepoPathField` and exposes a small exported boundary helper `resolveHandoffPaths(handoff)` returning `{ workspacesRoot, logPath }`.
2. The `import.meta.main` block calls `resolveHandoffPaths` exactly once and threads only the resolved locals into every subsequent `fs` consumer; the raw `workspaces_root`/`log_path` strings never reach `fs` after resolution.
3. A thin boundary regression assertion in `run-fixtures.ts` proving a leading-slash `/.spec/...` handoff resolves under the repo root (not the drive root), honestly labeled as a structural proxy for the wiring.
4. `bun run hooks:typecheck` clean and `bun run test:apply-framework-update-reconcile` green, with the pre-existing fixture assertions unchanged.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The `resolveHandoffPaths` extraction is a behavior-preserving reshape of two resolver calls into one named unit — the "reshape existing code when safe" lane, not a new abstraction — and it matches the file's established "export the pure piece, keep `import.meta.main` thin" convention.

## Risks

- **Wiring regression not closed by execution.** Medium → reduced to Low by the extraction. A pure `resolveHandoffPaths` assertion proves the helper resolves correctly but does not execute `import.meta.main`, so it cannot by itself observe that the CLI calls the helper. Mitigation is structural: once the CLI consumes only `resolveHandoffPaths` output, the raw `workspaces_root`/`log_path` strings are out of scope as `fs` arguments, so the drive-root fault cannot recur without a deliberate rewrite that reaches back into `handoff.inputs`. The residual gap is named honestly in the Review Addendum; the optional subprocess escalation is the only thing that closes it by execution.
- **Resolving too deep.** Low. Resolution must happen once at the CLI boundary, never inside `enumerateWorkspaceStates`/`hasPendingHandoffs`; pushing it into the pure helpers would force already-resolved callers through repo-root semantics and muddy the pure-core contract.
- **Only one field resolved.** Low, guarded by the helper. Resolving `workspaces_root` but not `log_path` would fix enumeration while still writing the log to the platform root. `resolveHandoffPaths` resolves both, so a partial fix is structurally prevented.
- **Over-resolving a genuine absolute path.** Low. `resolveRepoPathField` passes Windows drive, UNC, and foreign-POSIX absolutes through `path.resolve` unchanged and only re-roots leading-slash marker paths (`.spec`/`.claude`/`.temp`) and bare relatives; the handoff fields here are `.spec` marker paths. `test-workspace-paths.ts` already pins this matrix.
- **Behavioral drift on a correct POSIX checkout.** Low. For an already-correct path, resolution yields the same on-disk target; deterministic classification/repair output stays byte-identical, asserted by the unchanged fixture re-run.

## Ordered Execution Structure

### Workstream 1 — Path resolution at the CLI boundary (mandatory)

1. Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` to the import header (after the `js-yaml` import, ~line 18). The relative path from `.claude/skills/admin-apply-framework-update/scripts/` resolves to `.claude/hooks/infrastructure/paths`, the same form sibling skill cores use (`admin-pbn-network-teardown/scripts/teardown-core.ts`, `dev-cf-pages-deploy/scripts/deploy-core.ts`).
2. Add the exported boundary helper, typed by the existing `ReconcileHandoff`:
   ```ts
   export const resolveHandoffPaths = (
     handoff: ReconcileHandoff,
   ): { workspacesRoot: string; logPath: string } => ({
     workspacesRoot: resolveRepoPathField(handoff.inputs.workspaces_root),
     logPath: resolveRepoPathField(handoff.outputs.log_path),
   });
   ```
3. In `import.meta.main`, immediately after the handoff is parsed/validated, call it once: `const { workspacesRoot, logPath } = resolveHandoffPaths(handoff);`. Do not retain or re-reference the raw `workspaces_root` / `handoff.outputs.log_path` as `fs` arguments after this point.
4. Rewire the five consumption sites to the resolved locals:
   - `enumerateWorkspaceStates(workspacesRoot)` (~line 401)
   - `hasPendingHandoffs(workspacesRoot, entry.workspace)` (~line 406)
   - `mkdirSync(path.dirname(logPath), { recursive: true })` (~line 420)
   - `writeFileSync(logPath, renderLog(handoff, buckets))` (~line 421)
   - `` process.stdout.write(`DONE\nLog: ${logPath}\n`) `` (~line 422)
5. Leave `renderLog` untouched — it reads only `handoff.inputs.pre_merge_sha`/`post_merge_sha` for the log body, not the path, so log content is unaffected.
6. Confirm `root_workspace` comparison still keys off the workspace *name* (`entry.workspace`), unaffected by path resolution.

### Workstream 2 — Import (Fork A: leave untouched)

7. Make no change to `import yaml from "js-yaml";` or the `yaml.load` call site. Add no code; the rejected-normalization rationale lives in the planning `## Decision` only. The pinned `js-yaml@4.1.1` exports `jsYaml as default`, the import binds under Bun, and the default shape is used in 5+ other framework scripts.

### Workstream 3 — Regression guard (Fork B: thin core-boundary guard)

8. In `run-fixtures.ts`, import `resolveHandoffPaths` from `../scripts/run-reconcile` (the harness already imports named exports from that module) and, alongside it, `resolveInRepo` (or the existing repo-root assertion helper the harness uses) from `paths.ts` for the expected value.
9. Build a `ReconcileHandoff` whose `inputs.workspaces_root` is `/.spec/workspaces/` and `outputs.log_path` is `/.spec/admin/logs/reconcile.md`, call `resolveHandoffPaths(handoff)`, and assert:
   - `workspacesRoot` is anchored under the repository root (e.g. equals `resolveInRepo('.spec', 'workspaces')`) and is **not** the drive-root value the bug produced (`path.join('/.spec/workspaces', …)`).
   - `logPath` is anchored under the repository root and is **not** the drive-root value.
10. Keep the guard off the reconciliation algorithm — it asserts only boundary resolution, relying on `test-workspace-paths.ts` for the resolver's own marker/drive/UNC/foreign-absolute matrix. Because the harness imports `resolveHandoffPaths`, removing the export breaks compilation, so the extraction cannot be silently reverted.
11. **Optional escalation (not required):** if execution-level proof of the wiring is wanted, add a subprocess smoke fixture that spawns `bun run-reconcile.ts <handoff.json>` against a temporary `CLAUDE_PROJECT_DIR` (matching the temp-root pattern in `test-workspace-paths.ts`), seeded with `.spec/workspaces/<ws>/orchestrator/state.md` and a `/.spec/...` handoff, asserting the log lands under the temp root and enumeration saw the temp workspaces. This is the only guard that proves `import.meta.main` actually calls the resolver; it is left optional because the Workstream 1 extraction makes the wiring fault structurally unrepresentable, and the subprocess modality does not exist in the pure `run-fixtures.ts` harness today.

### Workstream 4 — Verification & preservation

12. `bun run hooks:typecheck` clean.
13. `bun run test:apply-framework-update-reconcile` green; the pre-existing fixture assertions (liveness matrix, repair/overreach guards, CRLF parsing, manual-attention, hard-block, clean, unparseable→HALT, stale-ref detection, reindex/phantom, set-aware pass, HALT-on-missing-root) pass byte-for-byte, since none touch the CLI boundary.
14. Optionally run `bun .claude/hooks/tests/test-workspace-paths.ts` if the new fixture leans on resolver behavior beyond the boundary wire-up.

## Review Addendum

- **Guard honesty (Codex's standing condition, accepted):** the required Workstream 3 assertion is a **structural proxy**. It proves resolution semantics and that the exported boundary unit exists and is the thing the CLI consumes; it does **not** execute `import.meta.main`. The wiring is protected structurally (raw fields out of `fs` scope), not by execution. The implementer must keep the planning phrase "thin core-boundary guard" literal — the guard must assert boundary resolution, never collapse back into an isolated resolver test that duplicates `test-workspace-paths.ts` without touching `resolveHandoffPaths`.
- The exact assertion seam (helper-return assertion vs. the optional subprocess) is chosen at implementation against `run-reconcile.ts`'s actual export surface, exactly as planning Fork B authorized.

### Review - Claude

- Last review date: 2026-06-22
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Implementation matches the synthesized brief exactly across both files — boundary extraction, five-site rewire, untouched `js-yaml`/pure helpers, and the honestly-labeled structural-proxy guard. `hooks:typecheck` clean; reconcile fixtures green at 40 assertions with pre-existing assertions addition-only. No required fixes.

#### Fix Checklist
- [x] Contract coverage — every Workstream 1–4 deliverable present and correct (verified against the worktree diff).
  - [x] `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` present; exported `resolveHandoffPaths(handoff)` returns `{ workspacesRoot, logPath }`.
  - [x] `import.meta.main` drops raw `workspaces_root` from destructuring, calls `resolveHandoffPaths(handoff)` once; all five `fs`/stdout sites consume the resolved locals; raw fields never reach `fs` afterward.
  - [x] `enumerateWorkspaceStates`/`hasPendingHandoffs` signatures, `renderLog`, and `import yaml from "js-yaml"` untouched.
- [x] Regression guard — `run-fixtures.ts` asserts `/.spec/...` resolves under repo root and not the drive root via `resolveHandoffPaths`, labeled a structural proxy in the section comment.
- [x] Verification re-run by reviewer: `bun run hooks:typecheck` clean; `bun run test:apply-framework-update-reconcile` → 40 assertions passed; pre-existing fixtures addition-only (no edits to prior assertions).

## Regression Checklist

- [x] `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` added.
- [x] Exported `resolveHandoffPaths(handoff)` returns `{ workspacesRoot, logPath }`.
- [x] `import.meta.main` calls `resolveHandoffPaths` once; raw `workspaces_root`/`log_path` never passed to `fs` afterward.
- [x] Sites rewired: `enumerateWorkspaceStates`, `hasPendingHandoffs`, `mkdirSync`, `writeFileSync`, stdout `Log:` line all use resolved locals.
- [x] `enumerateWorkspaceStates`/`hasPendingHandoffs` signatures and `renderLog` unchanged.
- [x] `import yaml from "js-yaml"` and the `yaml.load` site untouched.
- [x] `run-fixtures.ts` asserts `/.spec/...` handoff resolves both fields under repo root, not drive root, via `resolveHandoffPaths`.
- [x] Guard labeled as a structural proxy in the test/comment; no isolated-resolver-only regression.
- [x] `bun run hooks:typecheck` clean.
- [x] `bun run test:apply-framework-update-reconcile` green; pre-existing fixture assertions byte-identical.
- [x] Deterministic classification/repair output byte-identical for an already-correct POSIX path.
- [x] Protected-frontmatter / body-only-repair invariants untouched (this change never enters repair logic).

## Rollout Notes

Single-commit change isolated to one skill core plus its co-located test harness. No migration, no data change, no consumer of `run-reconcile.ts` beyond `admin-apply-framework-update` Step 5. The fix is behavior-preserving on POSIX checkouts and behavior-restoring on Windows checkouts; no rollback coordination needed.

## Done Means

`run-reconcile.ts` resolves both repo-root handoff path fields through `resolveHandoffPaths`/`resolveRepoPathField` before any filesystem access, the `js-yaml` import is untouched, the `run-fixtures.ts` boundary assertion proves `/.spec/...` fields resolve under the repo root (honestly labeled as a structural proxy), and both `hooks:typecheck` and `test:apply-framework-update-reconcile` pass with the existing fixtures unchanged.

## Grounding Anchors

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`
- `.claude/hooks/tests/test-workspace-paths.ts`
- `.claude/skills/admin-apply-framework-update/SKILL.md`
- `package.json`
- `node_modules/js-yaml/package.json`, `node_modules/js-yaml/dist/js-yaml.mjs`

## Doc/Code Tensions

None newly observed during the implementation grounding pass. The planning-phase tensions stand: `.claude/docs/commands.md` asserts reconciliation is non-bypassable while `run-reconcile.ts` does not route `/.spec/...` handoff fields through `resolveRepoPathField` (resolved by Workstream 1); and seed claim #2 ("`js-yaml` default import throws at import evaluation") does not reproduce on the pinned `js-yaml@4.1.1` (resolved as Fork A leave-untouched).

## Addendum Log

- Scaffolded during seed import. Implementation planning not yet started; awaited planning approval.
- Implementation synthesis. Judged both independent implementation positions plus both rebuttal addendums through the six implementation lenses and host-codebase fit. Full convergence on the production change (import `resolveRepoPathField`, resolve both handoff fields once at the `import.meta.main` boundary, thread resolved locals through the five `fs` sites, leave pure helpers and the `js-yaml` import untouched) and on housing the guard in `run-fixtures.ts`. Resolved the one real fork (regression-guard seam): adopt Claude's `resolveHandoffPaths` extraction (Codex accepted it as a reasonable structural aid) so the wiring fault is structurally unrepresentable; require the thin boundary assertion in `run-fixtures.ts` and record Codex's honesty condition that it is a structural proxy, not an end-to-end guard; name the subprocess smoke test as an explicit optional escalation rather than the default, on host-codebase-fit grounds. No evidentiary fork remains; brief awaits approval to execute.
- 2026-06-22 — Contract review (Checked by: Claude; Checker LLM: Claude Opus 4.8 / claude-opus-4-8). Reviewed Codex's implementation against the brief on the worktree diff (`run-reconcile.ts` +21/-6, `run-fixtures.ts` +30). All Workstream 1–4 deliverables present and correct; `js-yaml`/pure helpers untouched; guard labeled a structural proxy. Re-ran `hooks:typecheck` (clean) and `test:apply-framework-update-reconcile` (40 assertions, pre-existing assertions addition-only). No required fixes; merge-ready, awaiting operator approval; held at C-ready (no transition). Review persisted to the primary-checkout plan.md; noted drift where the worktree's issue-folder plan.md snapshot still shows the Regression Checklist unchecked while the primary copy is checked.
