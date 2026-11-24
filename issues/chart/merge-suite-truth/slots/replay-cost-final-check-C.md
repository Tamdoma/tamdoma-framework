# Final-shape check: merge-suite-truth / replay-consumer-cost (slot C)

Checked on HEAD `cd021adb3d`.

1. **Unprovable done-criterion on T2 (`## Taken`, done-criteria bullet 1):**
   - The shape requires: `T2 runs on a clean committed tree, and its output contains claude exited 1 (B rebuttal 2, U2).`
   - In `.claude/hooks/tests/capture-failure-mode.test.ts`, `spawnChild` (`:81-88`) captures both `capture-verify.ts` children's stdout/stderr into `Buffer[]`, and the test body (`:403-439`) never prints `callerOutput` or `defaultOutput` on pass. On a clean committed tree, `worktreeDirty()` (`:90-91`, `:315`) is `false` so `:421` and `:431` assert `expect(...).toContain('claude exited 1')` internally, but `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` emits only Bun's pass line (`✓ capture-verify.ts --case record keeps failure evidence at caller and default holders [...]`) — its output never contains `claude exited 1`.
   - Fix: make the done-criterion either (a) empty `git status --porcelain` immediately before `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` passes (proving `dirty === false`, so `:421,431` enforced `claude exited 1`), or (b) one direct clean-tree `capture-verify.ts --case record` run under the stub `claude` + link-install `bun` shim so `claude exited 1` appears in stdout/stderr.

2. **T1 link-install shim probe (passes cleanly on HEAD `cd021adb3d`, no mechanism defect):**
   - Probed a scratch copy of `capture-review.test.ts` with the link-install `bun` shim (`install` -> `ln -s <checkout>/node_modules node_modules`, otherwise `exec process.execPath`) prepended to `PATH`.
   - Result: exit 0, 1 pass / 0 fail in **2.13 s** (2.24 s wall; vs 8.08 s without shim). Shim log confirmed `install --frozen-lockfile` was intercepted inside `consumer` and all 9 downstream `bun` scripts (`prepare-briefs.ts`, 4x `assemble-page.ts`, `finalize-network.ts`, 2x `check-review-edit.ts`, `verify-network.ts`) exec'd `process.execPath`. Checkout `node_modules` kept all 550 entries (`js-yaml/package.json` present) and `git status --porcelain` was unchanged.
   - Note for implementation: quote the target path in `ln -s` inside `_linked-install-helper.ts` so spaced checkouts stay safe (matching `spaced-checkout.test.ts`).
