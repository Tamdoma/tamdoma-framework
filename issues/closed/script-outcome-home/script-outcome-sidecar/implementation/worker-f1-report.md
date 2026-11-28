# Worker F1 report — smoke bring_up handoff id stamp

## What changed

One line added in `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`, `runSmokeHandoff`: the inline bring-up handoff object now carries `id: \`${handoff.id}:bring-up\``, mirroring the prep derivation (`writePrepHandoff(..., handoff.id)` appends `:prep` internally). `handoff.id` is in scope as the first parameter of `runSmokeHandoff(handoff: SetupHandoff, declared: SetupHandoff)`.

F1 mechanism: the deploy outcome writer (`writeFailure`/`writeDone` in deploy-core.ts) passes `handoff.id` to `writeLogFacts`, which refuses when it is undefined. With no id on the generated handoff, a guarded_smoke bring-up failure threw `UnresolvedLogFacts: handoff_id is missing` and masked the real `DeployHalt INVALID_CONFIG`; no outcome was readable.

## Exact diff

```diff
diff --git i/.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts w/.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts
index 81c8a3f36f..360e74e780 100644
--- i/.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts
+++ w/.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts
@@ -571,6 +571,7 @@ const runSmokeHandoff = async (handoff: SetupHandoff, declared: SetupHandoff): P
   await writePrepHandoff(declaredSmoke, smoke.prep_handoff_path, path.join(path.dirname(declared.outputs.log_path), "workers-smoke-prep.log"), true, handoff.id);
   await writeJsonAtomic(smoke.bring_up_handoff_path, {
     $schema: "handoff-v1",
+    id: `${handoff.id}:bring-up`,
     objective: "run guarded Workers smoke bring_up",
     inputs: {
       deploy_action: "bring_up",
```

1 file changed, 1 insertion(+), 0 deletions. No other files touched.

## Test results

1. Reproduction red before fix:
   `timeout 200 bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts -t "generated smoke bring_up handoff records"`
   — FAILED as described in the brief: `UnresolvedLogFacts: handoff_id is missing` in place of `DeployHalt INVALID_CONFIG` (0 pass, 1 fail).

2. Reproduction after fix: **1 pass, 0 fail, 4 expect() calls**.

3. Full file after fix:
   `timeout 300 bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`
   — **31 pass, 0 fail, 357 expect() calls**.

4. `bun run skills:typecheck` — exit 0 (green). Baseline check before the edit was also exit 0, so no pre-existing errors were masked or introduced.

## Commit

`361f291db2 fix(script-outcome): smoke bring_up handoff carries the dispatch id`

Message body explains F1 and carries the trailer:
`Test-Change: .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts reproduction committed red by slot A; this repair turns it green`

## Deviations

- D1: `node_modules` was absent in this worktree and `tsc` was not resolvable, so `bun install` was run once to make `bun run skills:typecheck` executable. No dependency declarations were changed; install only populated the worktree environment. Typecheck exit was verified green both before and after the edit.
- No test files edited. No `git stash` used. Scope held to the single file.
