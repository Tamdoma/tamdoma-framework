# Load flakes: merged view, 2026-10-10

Sources: load-flakes-B.md, load-flakes-C.md, A's inspection. HEAD ee556c1c2.

## Agreed

- M1 (A,B,C). No gate retry, no capacity limit, no lane serialization, no global timeout raise. Every failure stays visible. Each mechanism is fixed at its source.
- M2 (B,C). The audit fixture runner throws away errors: run-fixtures.ts:3290 returns 'fail' with no message, and :3770 prints names only. That breaks the "every failure shown" lock and is why 5 audit failures across 3 bounces have no known cause. First step: print message and stack per failed fixture, keep cleanup in finally, keep collecting all failures.
- M3 (B,C). Both EPIPE bounces fail the same test (protected live-built route) through the dist capture path (unchanged-output.ts). 9a2eaadc1 (2026-10-08 16:15 +0200, `Connection: close`) is on HEAD. All EPIPE records predate it, and none has been seen since (C). Historical cause unproven.
- M4 (B,C). The Wrangler bundle test (deploy-core.test.ts:1342-1382) runs two real `bun x wrangler deploy --dry-run` inside Bun's default 5 s deadline and failed at 5022 ms. It needs an explicit deadline sized from measured runs, keeping both the positive and the missing-import cases.
- M5 (A,B,C). The 47 apply-change-routes timeouts ran on Bun 1.4.2, which matches the closed spawnSync stall class. Unproven. The root checkout and pre-2026-10-08 worktrees still run /usr/bin/bun 1.4.2 because `bun install` never ran there after the pin. C's 13-minute selftest stall today ran at the root.
- M6 (A,B,C). blepsis "No page list cached": page-measure gives each browser its own runtime dir, and open/list write pages.json before navigate reads it. Why the file was missing is unproven.

## Disagreements

- X1. EPIPE.
  - (B) Keep 9a2eaadc1. Add a transport-level regression test and verify under the real parallel run. No new code unless it fails again.
  - (C) Remove the socket. For `{ distDir }` captures, answer routes from disk inside the Playwright handler (read file, sha256, existing MIME table). Keep the http server and route.fetch only for `{ baseUrl }` remote captures. Production deploy-core.ts:1601-1602 uses the same path. About 60 lines in one library.
  - (A) Leans C: it removes the part that fails instead of guarding it.
- X2. 5 s deadlines on tests that spawn processes.
  - (C) One repo rule: every test that spawns a process declares a deadline sized to its work, enforced by a test that fails any spawnSync test file without one. bunfig `[test] timeout` is not honored on 1.4.2 (C probe).
  - (B) Only the Wrangler case gets an explicit deadline now. Raising deadlines can hide hangs. apply-change-routes needs the runtime confirmed and child start/exit captured first.
- X3. blepsis.
  - (C) Change blepsis so `open` returns the full target id and target commands accept it without pages.json. page-measure uses the full id. The framework pins the blepsis commit. Owner: the blepsis repo.
  - (B) Trace runtime dir, cache ownership and teardown first. Fix the proven cause at its owner. No extra list call or retry.
  - (A) C's change removes a file-cache dependency that programmatic callers never need, whatever the historical cause. Leans C.
- X4. Shared browser state (C). audit-core.ts:1041-1047 drives blepsis on the default shared `~/.blepsis/runtime`, while the render lane runs its own browsers in parallel. A candidate coupling for the audit failures and possibly blepsis. B does not raise it.
- X5. Runtime match. (C) assert the running Bun equals the package.json pin at the start of verify. (B) apply the existing setup, record parent and child Bun versions before any reproduction. (A) An assert turns "wrong Bun" from a hidden cause into a named failure.
- X6. (C Q) Convert run-fixtures.ts into `bun test` files so per-fixture output and deadlines come from the runner. Not proposed by B.
- X7. Proof bar (B D3). A repair needs the failure reproduced or a controlled equivalent, then a pass, then one full parallel verify with Bun version and load recorded. A green rerun is not proof.
