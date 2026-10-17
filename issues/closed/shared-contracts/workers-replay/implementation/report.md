# Implementation report: workers-replay

Base: `eca46b05d` (origin/main at pass start; refresh re-fetched before the final verify — unchanged). Committed head: `aa4de1c6e`.

## What changed

Three units, two waves, delegated (config `implement: subagents`):

- **U1 (commit `4dbdc78cc`, worker `sa-1`)** — new `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts`: `wranglerAnswer` (argv → recorded exit/stdout/stderr via `replayRecording`, `byPattern`/`queues`/`default` scenario selection, `inject` post-resolution, the labelled `// unrecorded:` custom-domain attach on `wrangler.go-live.*.jsonc` configs) and `wranglerProc` (Bun.spawn shape with deferred streams). `standard/cases.json` `p2-r2-lifecycle-add` declared argv dropped the phantom `{prefix}` token to match its recorded argv and production's `r2 bucket lifecycle add <bucket> expire-30d --expire-days 30 --force`.
- **U2 (commit `4af29ce0f`, worker `sa-2`)** — `deploy-core.test.ts`: every wrangler-answering `Bun.spawn` fake routes through the dispatcher (`installLiveBringUpStubs`, `installUploadSpawnStub`, `installUploadBringUpStubs` with `"empty"`/`"configured"` case-name queues, `installWranglerReplayStub` ex-`DeploySuccess`, `installWranglerDeployFailure` injecting the attach rejection, `installEmdashSpawnStub` with `{select,inject}` options, `installPrepVersionSpawnStub`, the inline dry-run stub delegating to `installUploadSpawnStub`). Non-wrangler argv keep typed answers labelled `// unrecorded:`.
- **U3 (commit `aa4de1c6e`, worker `sa-3`)** — `emdash-profile.test.ts`: `installSpawnStub(calls, select?, inject?)` replaces the handler param; `--version` callers take `p3-version`; secret-put echoes live stdin over `p3-secret-put`; export-missing removes the recorded output file; `runner-spawn` uses `runner.text` on the recorded `p3-deploy` prose (`Test-Change:` trailer on the commit).

Planned red tests committed first at `bf1b3894` (`Test-Change:` trailer on `deploy-core.test.ts`).

## Commands run and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` | 4dbdc78cc | 8 pass | `check u1-lane-dispatcher: 0 …/check-u1-lane-dispatcher-1792152919407-479579.log` |
| `bun test wrangler-spawn-scan.test.ts wrangler-replay.test.ts` | aa4de1c6e | 9 pass | `check wave2-scan: 0 …/check-wave2-scan-1792153351864-568332.log` |
| `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/` | aa4de1c6e | 467 pass, 0 fail, 87.5s | `check wave2-suite: 0 …/check-wave2-suite-1792153441412-572935.log` |
| `akrogon verify` (all `checks`, fresh checkout) | aa4de1c6e | green | `verify leaf aa4de1c6ed1cd212477e6abda99817c2f3480314: green` |

Planned red evidence (pre-implementation, `bf1b3894`): `check workers-replay-wrangler-replay-red` (module missing), `check workers-replay-spawn-scan-red2` (7 `{}` sites), `check workers-replay-deploy-core-red` (3 flow tests red), `check workers-replay-dryrun-assert-red` (typed dry-run text).

## Criterion → proof

1. Every wrangler call replays its pin; unrecorded argv fails `recording-missing` — `wrangler-replay.test.ts` green (byte-exact per pin, ambiguity, deliberate-break argv) + whole suite exercises the dispatcher.
2. Recorded kv denial → `EMDASH_TOKEN_PERMISSION_MISSING` `kv`, no later change — `deploy-core.test.ts` "halts EMDASH_TOKEN_PERMISSION_MISSING on the recorded kv denial" green.
3. Recorded lifecycle lists drive add-once/skip/halt; multipart default never counts — "recorded lists" test + queues test + parse test green.
4. Recorded dry-run gzip text feeds `parseDryRunGzipSize`; injected `deploy` exit 1 → `WRANGLER_DEPLOY_FAILED` — persist-IDs assertion + deliberate-break test green.
5. No unlabelled `{}` in spawn handlers; injections start from recordings; attach labelled — `wrangler-spawn-scan.test.ts` green.

## Known limitations

- The go-live custom-domain attach keeps its typed `{}`/"attach rejected" answer labelled `// unrecorded:` until a custom-domain capture is approved (handoff review 3a) — real open limitation per design.
- `runner-export-missing` (U3) adds `--remote` to its `d1 export` argv so it matches the recorded pattern; production callers all pass `--remote`.
- `queues` selectors are consumed destructively; each stub install builds a fresh queue (documented in `wrangler-replay.ts`).
- No env, grants or produces touched; `akrogon status` showed no `Missing:`.

## Unverified criteria

None. Worker worktrees removed; `git status` clean at verify.
