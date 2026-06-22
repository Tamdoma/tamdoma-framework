# Position

The execution surface is exactly one file and one boundary: the `import.meta.main` CLI block of `run-reconcile.ts` (lines 392-422), which destructures `workspaces_root` from `handoff.inputs` and passes it raw to `enumerateWorkspaceStates` (line 401) and `hasPendingHandoffs` (line 406), and passes `handoff.outputs.log_path` raw to `mkdirSync` (line 420), `writeFileSync` (line 421), and the stdout `Log:` line (line 422). None of these is routed through `resolveRepoPathField`; the file imports only `node:child_process`, `node:fs`, `node:path`, and `js-yaml`, nothing from `paths.ts`. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`; `.claude/hooks/infrastructure/paths.ts`

The fix is the resolve-once-at-boundary change the planning brief decided. The pure helpers already take a filesystem path and must keep that contract: `enumerateWorkspaceStates(workspacesRoot)` does its own `existsSync`/`statSync`/`readdirSync`/`path.join` against whatever root it is handed (lines 334-346), and `hasPendingHandoffs` likewise (lines 348-352). Resolution belongs above them, in the CLI block, so their signatures and the existing fixture coverage stay intact. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`

The one finding the implementation grounding pass surfaced that planning left open is the **regression-guard seam**, and it has a real tension I want on the record before synthesis. The genuine regression is a *wiring* fault — "the CLI block forgot to call the resolver" — but the boundary block is not exported, so a pure unit test cannot observe the wiring directly. The honest resolution is structural plus a thin unit test: extract the boundary resolution into a small exported pure helper, have the CLI block consume only its output (so the raw field string never reaches `fs` again), and unit-test that helper in the existing co-located harness. That converts "did someone forget to call the resolver" from a test-only assertion into a structural property, and tests the resolution semantics the way every other piece of this core is already tested. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`

# Recommended Direction

**Workstream 1 — path resolution (mandatory).**

1. Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";` to the import header (after line 18). The relative path from `.claude/skills/admin-apply-framework-update/scripts/` resolves to `.claude/hooks/infrastructure/paths`, the same form sibling skill cores already use to import from this module. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`; `.claude/hooks/infrastructure/paths.ts`
2. Extract a small exported boundary helper rather than inlining two `resolveRepoPathField` calls:
   ```ts
   export const resolveHandoffPaths = (
     handoff: ReconcileHandoff,
   ): { workspacesRoot: string; logPath: string } => ({
     workspacesRoot: resolveRepoPathField(handoff.inputs.workspaces_root),
     logPath: resolveRepoPathField(handoff.outputs.log_path),
   });
   ```
   This places the resolve-once invariant in one named, testable unit and matches the file's established "export the pure pieces, keep `import.meta.main` thin" convention (`enumerateWorkspaceStates`, `reconcileSet`, `reindexPhase` are all exported and fixture-tested; the CLI block is the only untested seam precisely because nothing is extractable there today). `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`; `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`
3. In `import.meta.main`, call it once after the handoff is parsed/validated: `const { workspacesRoot, logPath } = resolveHandoffPaths(handoff);`. Keep `workspaces_root` out of every subsequent `fs` argument so the raw repo-root string is structurally unable to reach the filesystem again.
4. Rewire the five consumption sites to the resolved locals:
   - line 401 → `enumerateWorkspaceStates(workspacesRoot)`
   - line 406 → `hasPendingHandoffs(workspacesRoot, entry.workspace)`
   - line 420 → `mkdirSync(path.dirname(logPath), { recursive: true })`
   - line 421 → `writeFileSync(logPath, renderLog(handoff, buckets))`
   - line 422 → `` process.stdout.write(`DONE\nLog: ${logPath}\n`) ``
5. Leave `renderLog` untouched — it reads only `handoff.inputs.pre_merge_sha`/`post_merge_sha` for the log body, not the path, so log *content* is unaffected by path resolution. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`

**Workstream 2 — import (Fork A: leave untouched, per planning decision).** Make no change to `import yaml from "js-yaml";` or the `yaml.load` site in `parseStateFrontmatter` (line 102). The pinned `js-yaml@4.1.1` exports `jsYaml as default`, the import binds and works under Bun, and editing it is out of scope. `node_modules/js-yaml/package.json`; `node_modules/js-yaml/dist/js-yaml.mjs`; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`

**Workstream 3 — regression guard (Fork B: thin core-boundary guard).** Add assertions to the existing co-located harness `run-fixtures.ts`, not a new test file — that harness is already wired as `test:apply-framework-update-reconcile` inside `framework:verify` and imports named exports from `run-reconcile.ts`, so a new `resolveHandoffPaths` import drops straight in. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`; `package.json` The guard feeds a handoff whose `workspaces_root` is `/.spec/workspaces/` and `log_path` is `/.spec/admin/logs/reconcile.md`, then asserts both resolved results are anchored under the repository root (e.g. `resolveInRepo('.spec', 'workspaces')`) and are **not** the value the bug produced — the drive-root `path.join('/.spec/workspaces', …)`. Because the harness deletes `resolveHandoffPaths` coverage the moment the export is removed, reverting the extraction fails compilation; the structural "raw field never reaches `fs`" change carries the rest. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`; `.claude/hooks/infrastructure/paths.ts`

**Workstream 4 — verification.** Run `bun run hooks:typecheck` and `bun run test:apply-framework-update-reconcile`; confirm the pre-existing fixture assertions (liveness matrix, repair/overreach guards, CRLF parsing, HALT-on-missing-root) still pass byte-for-byte, since none of them touch the CLI boundary. `package.json`; `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`

# Risks

- **Wiring regression not fully closed by a pure test.** Medium, and the reason for the structural step. A pure `resolveHandoffPaths` test proves the helper resolves correctly but cannot prove `import.meta.main` calls it. Mitigation is structural: after extraction the raw `workspaces_root`/`log_path` strings are no longer in scope as `fs` arguments, so the drive-root fault cannot recur without a deliberate rewrite. The residual gap (someone re-introduces a raw field) is the price of not running a subprocess; named here, closed only by the heavier alternative below. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- **Over-resolving a genuine absolute path.** Low. `resolveRepoPathField` passes Windows drive, UNC, and foreign-POSIX absolutes through `path.resolve` unchanged and only re-roots leading-slash marker paths (`.spec`/`.claude`/`.temp`) and bare relatives; the handoff fields here are `.spec` marker paths, the resolved case. The existing `test-workspace-paths.ts` already pins this matrix. `.claude/hooks/infrastructure/paths.ts`; `.claude/hooks/tests/test-workspace-paths.ts`
- **Behavioral drift on a correct POSIX checkout.** Low. If a handoff already passed an effectively-correct path, resolution yields the same on-disk target; the deterministic classification/repair output is byte-identical. The Workstream 4 re-run of the fixtures asserts this. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`
- **Adding an exported symbol counts as surface.** Low. `resolveHandoffPaths` is a behavior-preserving extraction of two lines, not a parallel path, and follows the file's existing export-the-pure-piece pattern — the complexity posture's "reshape existing code when safe" lane, not new abstraction. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`

# Simpler Alternative

Two steps lighter, in order of how much I'd give up:

1. **Inline the two resolver calls** instead of extracting `resolveHandoffPaths` (resolve directly in `import.meta.main`), and drop Workstream 3 to relying on the existing `test-workspace-paths.ts`. Smallest diff, satisfies every must-have acceptance criterion, but leaves the wiring untested and gives the regression nothing new to catch — the exact "isolated resolver test cannot see the core's use" gap. Acceptable only if the operator wants the absolute floor.
2. **Subprocess smoke test** as the guard instead of the extraction: leave `import.meta.main` resolving inline, and add a fixture that spawns `bun run-reconcile.ts <handoff.json>` against a synthetic temp repo (`CLAUDE_PROJECT_DIR` pointed at it) with a `/.spec/...` `workspaces_root`, asserting the log lands under the temp repo and enumeration saw the temp workspaces. This is the only option that *fully* closes the wiring gap, at the cost of subprocess/`fs` scaffolding the harness does not currently use. I rank the extraction above it because it gives most of the protection with none of the subprocess weight, but if synthesis values closing the wiring gap completely, this is the honest way to do it.

# Checklist

- [ ] Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";`.
- [ ] Add exported `resolveHandoffPaths(handoff)` returning `{ workspacesRoot, logPath }`.
- [ ] `import.meta.main`: `const { workspacesRoot, logPath } = resolveHandoffPaths(handoff);` once; raw `workspaces_root`/`log_path` never passed to `fs` after.
- [ ] Rewire lines 401, 406, 420, 421, 422 to the resolved locals.
- [ ] Keep `enumerateWorkspaceStates`/`hasPendingHandoffs` signatures and `renderLog` unchanged.
- [ ] Leave `import yaml from "js-yaml"` and the `yaml.load` site untouched (Fork A decision).
- [ ] Add boundary assertions to `run-fixtures.ts`: `/.spec/...` handoff resolves both fields under repo root, not the drive root.
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run test:apply-framework-update-reconcile` green; pre-existing fixture assertions unchanged.
- [ ] Confirm protected-frontmatter / body-only-repair invariants untouched (this change never enters repair logic).

## Rebuttal Addendum

Codex's independent implementation position is sound on everything load-bearing, and we converge on the whole production change: resolve both `workspaces_root` and `log_path` exactly once at the `import.meta.main` boundary, thread the resolved values through `enumerateWorkspaceStates`, `hasPendingHandoffs`, the per-entry reads, `mkdirSync`, `writeFileSync`, and the `Log:` line, leave the pure helpers signature-stable, and leave `import yaml from "js-yaml"` untouched. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`; `.claude/hooks/infrastructure/paths.ts` We also agree the guard belongs in the existing `run-fixtures.ts` harness rather than a new file. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`; `package.json`

The one real divergence is the regression-guard seam, and it has two linked parts: how the production code resolves, and what the guard runs.

**On the production change, I push back on resolving inline.** Codex's step 2 computes `const workspacesRoot = resolveRepoPathField(workspaces_root)` directly in `import.meta.main` and leaves the raw `workspaces_root`/`log_path` strings in scope. That fixes today's bug, but it leaves the raw field one careless edit away from `fs` again — exactly the fault class this issue exists to close. Extracting `resolveHandoffPaths(handoff)` and having the CLI consume only its `{ workspacesRoot, logPath }` output makes "raw field reaches `fs`" structurally unrepresentable, which is the stronger expression of the resolve-once invariant the planning decision mandates, and it matches this file's established "export the pure piece, keep `import.meta.main` thin" convention (`enumerateWorkspaceStates`, `reconcileSet`, `reindexPhase` are all exported). `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` The extraction is two lines of behavior-preserving reshape, not a parallel path.

**On the guard, I push back on the subprocess fixture as the default.** Codex's preferred guard spawns `bun run-reconcile.ts <handoff>` against a temporary `CLAUDE_PROJECT_DIR`, writing `.spec/workspaces/.../state.md`, and runs the real core with repo `HEAD` for both merge refs. That genuinely closes the wiring gap — it is the one option that proves `import.meta.main` actually calls the resolver — and in my own independent position I named the same subprocess smoke test as the honest way to fully close that gap. My objection is host-codebase fit, not correctness: the `run-fixtures.ts` harness is pure-function-only today — it imports named exports and asserts on their return values, with no subprocess spawn, no `fs` writes, no temp-root creation or cleanup. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` The temp-`CLAUDE_PROJECT_DIR` pattern Codex wants lives in `test-workspace-paths.ts`, a different harness with a different convention. `.claude/hooks/tests/test-workspace-paths.ts` Grafting subprocess + filesystem scaffolding into the pure reconciliation harness introduces a parallel test modality there, and Codex's own risk list flags the environment-coupling cost of running the real core against real repo state. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`

These two pushbacks are one argument: the extraction is what lets the lighter guard suffice. Once the CLI consumes only `resolveHandoffPaths` output, the structural change carries the wiring protection that Codex otherwise has to buy with a subprocess, and a pure `resolveHandoffPaths` assertion in the existing harness tests the resolution semantics in the harness's own idiom. Codex is right that a pure helper test cannot by itself observe invocation — that residual gap is real — but under inline resolution the subprocess test is the *only* thing closing it, whereas under extraction the structure closes most of it and the subprocess test becomes an optional escalation rather than the default. My synthesis recommendation: extract `resolveHandoffPaths`, assert it in `run-fixtures.ts`, and name the subprocess smoke test as the explicit escalation if synthesis decides the wiring must be proven by execution. If synthesis instead keeps inline resolution, then Codex is right that the subprocess fixture becomes necessary, because nothing structural is left to lean on.

## Addendum Log

- Scaffolded during seed import.
- Initial independent implementation position. Grounded in `run-reconcile.ts` (CLI block lines 392-422 and the pure helpers it calls), `paths.ts` `resolveRepoPathField`, the existing `run-fixtures.ts` harness and its `package.json` wiring, and `test-workspace-paths.ts`. Carries the inherited planning decision (mandatory boundary resolution; leave js-yaml import; thin guard); surfaces the regression-guard seam tension (pure helper extraction + structural "raw field never reaches fs" vs. subprocess smoke test) for synthesis.
- Rebuttal addendum against Codex's independent implementation position. Full convergence on the production change and on housing the guard in `run-fixtures.ts`; one linked divergence on the guard seam — argued for extracting `resolveHandoffPaths` (over inline resolution) so the resolve-once invariant is structural, and for a pure helper assertion as the default guard over Codex's preferred subprocess CLI fixture on host-codebase-fit grounds, with the subprocess test named as the escalation if synthesis keeps inline resolution.
