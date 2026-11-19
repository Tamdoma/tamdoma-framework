# Brief U3 — update replay retargets wrangler to the tool folder

Worktree: `/home/ivan/.akrogon/worktrees/framework/pages-wrangler-home-u3` (detached, creation commit `32d8b8e599d01e2eae987e726f2268231977f3d5`).

## 1. Goal

Every place `run-satellite-update-replay.ts` addresses the consumer's wrangler binary moves from `<consumer root>/node_modules/.bin` to `pagesWranglerRoot(<consumer root>)/node_modules/.bin`; `materialize` installs the consumer's tool folder before the seam is built; `applyConsumerEnv` strips `TAMDOMA_WRANGLER_ROOT`. Plan decision D4. Test-side edits are already committed on the lane (`run-satellite-update-replay.test.ts`) — you implement the product side only.

## 2. Numbered acceptance criteria

1. `seamFromState` builds `consumerBinDir` (and `wrangler_path`/`wrangler_hidden_path`) from `path.join(pagesWranglerRoot(state.consumer.root), "node_modules", ".bin")`.
2. `materialize` runs `bun install --frozen-lockfile --cwd <pagesWranglerRoot(consumer.root)>` between `createReplayConsumer` and `installOfflineCloudflare`, using `consumer.env`, erroring the way the consumer constructor's install does (`install failed: <stderr>` halt style — read the constructor in `lib/satellite-replay-consumer.ts` for the exact shape to mirror). `installOfflineCloudflare(...)` gains `pagesWranglerRoot(consumer.root)` as its `wranglerRoot` argument.
3. The live-wrangler block (`prepareLiveWrangler`, `assertLiveWrangler`, `installLiveKillShim`, `restoreLiveWrangler`, and the `kill_shim`/`wrangler_version`/`SEAM_HIDDEN` constants) addresses `pagesWranglerRoot(consumerRoot)` — including `installLiveKillShim`'s destination; its SOURCE stays `consumerRoot + KILL_SHIM_REL` exactly as today (do not "fix" the source path — a known excluded-paths issue is recorded for review).
4. `applyConsumerEnv` deletes `TAMDOMA_WRANGLER_ROOT` after the consumer env merge (add it to the stripped-vars list or delete it in the same place the others are stripped — match the file's existing mechanism).
5. `materialize` and `applyConsumerEnv` are exported; `materialize` gains an optional `consumerOptions` pass-through parameter (`{ root?: string; claudeJsonPath?: string }` forwarded to `createReplayConsumer`) — the committed test calls `materialize(evidenceDir, hosting, consumerOptions)`.
6. `bun run hooks:typecheck` passes and `bun test --isolate --timeout=120000 ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` is fully green.
7. No test file changes in your commit; `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` untouched.

## 3. Read-first list

- `.claude/workflow/scripts/run-satellite-update-replay.ts` — the only file you edit. Anchor points: `applyConsumerEnv` ~:336, `seamFromState` ~:1200, `materialize` ~:2424, live wrangler block ~:2560–2623, `STRIPPED_ENV_VARS`-equivalent handling.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — constructor install + env (read-only; mirror its error shape).
- `.claude/skills/_shared/libraries/wrangler-bin.ts` — `pagesWranglerRoot` to import (do not edit).
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — `installOfflineCloudflare(root, world, controls, wranglerRoot)` signature.
- `.claude/workflow/scripts/run-satellite-update-replay.test.ts` — the committed test calling `materialize`/`applyConsumerEnv`; match its call shape exactly.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files you own:

- `.claude/workflow/scripts/run-satellite-update-replay.ts` only.

Interface you consume (already on your base):

```ts
export const pagesWranglerRoot = (root: string): string; // <root>/.claude/tools/pages-wrangler
```

Interfaces you export (the committed test imports them):

```ts
export async function materialize(
  evidenceDir: string,
  hosting: ...,
  consumerOptions?: { root?: string; claudeJsonPath?: string },
): Promise<...>   // keep the existing return type
export function applyConsumerEnv(...)  // existing signature
```

Read the committed test's `materialize(...)` call and `applyConsumerEnv(...)` call and make the signatures serve them; do not widen `consumerOptions` beyond the two fields unless the test needs more.

Chunks that must land first: U1's `pagesWranglerRoot` (on your creation commit). Shared test resources: none — consumer dirs are `mkdtemp`; a sibling worker runs the pages-deploy suite concurrently, never run its files.

## 5. Do-not, reasons and exceptions

- Do NOT touch `lib/satellite-replay-consumer.ts` (design exclusion: the constructor still runs `bun install --frozen-lockfile` at the consumer root — that's intentional for `bun.lock` parity; the tool folder install is your separate step).
- Do NOT touch any `*.test.ts` or fixture file — a red/wrong planned test returns as a mismatch with evidence.
- Do NOT change the kill-shim SOURCE path — see AC3; moving the destination is the change, the source question is recorded for review.
- Do NOT run `git stash` in any form — stash is shared across all worktrees. To set work aside: WIP commit, `git reset --soft 32d8b8e599d01e2eae987e726f2268231977f3d5`, one returned commit.
- Do NOT run `akrogon verify`, the `checks` command, or other test files.
- `materialize` does real `bun install` inside a synthetic consumer — that hits the public npm registry once (~seconds); if the registry is unreachable, retry once, then return a mismatch with the error.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` at the worktree root.
2. Read the file's seam/live/apply regions and the committed test's new cases (`materialize ... decoy`, `applyConsumerEnv strips`).
3. Make the edits: import `pagesWranglerRoot`; retarget `consumerBinDir`, the four live functions and their constants' uses; add the tool install inside `materialize` before the seam call + pass `wranglerRoot` to `installOfflineCloudflare`; add the `consumerOptions` parameter; export `materialize` and `applyConsumerEnv`; strip `TAMDOMA_WRANGLER_ROOT` in `applyConsumerEnv`; update the two comments that name the old path. (AC1–AC5)
4. Run section-7 commands via `akrogon run-check`, cite `check <label>: <exit> <path>` lines. (AC6)
5. One commit on the detached HEAD, e.g. `fix(update-replay): seam and live wrangler at the consumer tool folder`. No test changes → no `Test-Change:` trailer.

Advisory size: 1 file (~30 changed lines), under 25 turns.

## 7. Commands

```bash
akrogon run-check --name u3-replay -- bun test --isolate --timeout=120000 ./.claude/workflow/scripts/run-satellite-update-replay.test.ts
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Done when AC1–AC7 hold, both commands exit 0, and your one commit exists. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
