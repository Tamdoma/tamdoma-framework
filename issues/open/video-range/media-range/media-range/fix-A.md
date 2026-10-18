# fix-A — media-range check.fix

- Head: `bfe4e8841` (verify green)
- Scope: B's three handoffs only — F1 proof correction, F5 break recordings, F6 fixture corrections. No new product scope.

## F1 proof correction (criterion 3)

The Bun unit test called `serveMediaRange` directly; `FixedLengthStream` does not exist under Bun. Moved the proof into workerd per the handoff: the same test name now boots `media-worker.mjs` through Miniflare with ASSETS bound to an **external service** (`serviceBindings: { ASSETS: { external: { address } } }`) — a paced node HTTP server writing a 4MB file in 64 chunks. A function binding buffers its body across the bridge (measured: 65/65 pulls, no cancel), which would have hidden the streaming guarantee; the external socket preserves backpressure so `sent < 64` and `cancelled` are observable. Assertions preserved: 206, exact window bytes, `cancelled === true`, `sent < chunks`. No production fallback added. Commit `bfe4e8841`.

## F5 deliberate breaks (criterion 8)

All four recorded against the named planned commands on this head:

| Break | Command result | Log |
|---|---|---|
| ASSETS passthrough | `check fix-break1-passthrough: 1` (15 fails incl. all window/416/routing cases) | `implementation/check-fix-break1-passthrough-*.log` |
| Whole-source buffering | `check fix-break2-buffering: 1` (stream/cancel fails: `cancelled` false, all chunks sent) | `implementation/check-fix-break2-buffering-*.log` |
| Dropped go-live patterns | `check fix-break3-dropped-patterns: 1` (durable go-live wrangler config test fails) | `implementation/check-fix-break3-dropped-patterns-*.log` |
| Length-only comparison | `check fix-break4-length-only: 1` (divergent-window and wrong-window cases pass the check they must reject) | `implementation/check-fix-break4-length-only-*.log` |

Source restored after each; `git status` clean and `git diff --check` passes on the final head.

## F6 fixture and expectation corrections

- `prepareReviewDeployFixture` now commits the project tree (`commitFixtureProject`), so the post-commit head-byte guard sees committed kit bytes — matching the real flow where `commitExactFiles` commits before the guard runs. All 10 prior review_deploy red cases pass with their original CSP/build/pin/remote assertions intact.
- Removed now-redundant manual commits in `review_deploy commit list carries both kit files` and B's `review_deploy` drift-reproduction phase.
- `missing_tree` test restored to its original fixture. The two requirements were mutually exclusive at that path — committed kit under `project/` requires the tree `missing_tree` must not exist. Resolved by a one-guard correction in `assertMediaKitHeadBytes` (commit `6e7b37089`): when `HEAD:./` is not a tree there is nothing to compare and the source-tree guard owns the `missing_tree` halt, exactly as the design orders validation before deployment.

## Final green evidence

- `check fix-media-range: 0` — 19/19 (workerd streaming proof included)
- `check fix-media-checker: 0` — 7/7
- `check fix-deploy-core: 0` — 367/367 (all prior reds, B reproductions, and writer proofs green)
- `check fix-suite: 0` — 511/511 (`bun run test:cf-workers-deploy`)
- `akrogon verify` — **green on `bfe4e8841`** (`verify cheap: 0`, `implementation/check-cheap-1792291625994-3567618.log`)

No operator-only actions remain. Leaf is clean, committed, and verified.
