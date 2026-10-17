# Sub-brief 2: deploy-core.test.ts rewires to recorded answers (unit U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/workers-replay-u2
Depends on: U1's `test/wrangler-replay.ts` (already on your HEAD — verify `ls .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts`; if absent return a mismatch).

## 1. Goal

Point every Wrangler-answering `Bun.spawn` fake in `deploy-core.test.ts` at `wranglerAnswer`/`wranglerProc` (plan D1–D3, D5–D7, D10). Non-wrangler argv keep their current handling. No test expectation changes except already-committed planned edits.

## 2. Numbered acceptance criteria

1. Every wrangler argv (cmd[0] ends with `wrangler`) in the file's spawn fakes is answered by `wranglerAnswer` with the right pin: `data/wrangler-version.txt` for standard flows, `data/wrangler-emdash-version.txt` for emdash flows.
2. `installUploadBringUpStubs(spawnedCmds, lifecycleCaseNames, r2BucketNames)` takes case names `"empty"`/`"configured"` and feeds a per-install queue `r2 bucket lifecycle list {bucket}` → `p2-r2-lifecycle-list-empty`/`p2-r2-lifecycle-list-configured`.
3. `installEmdashSpawnStub(state, calls, onCall?, options?)` gains trailing `options?: { select?: CaseSelector; inject?: Inject }`; committed tests pass `select`/`inject` through it. Its `d1Created`/`kvCreated`/`r2Created` state flags keep working by argv match.
4. `installWranglerDeploySuccess` is renamed `installWranglerReplayStub`; `installWranglerDeployFailure` uses the same stub plus `inject` returning `{ exit_code: 1, stdout: "", stderr: "attach rejected" }` on the go-live config basename (its committed assertion still expects `stderr: "attach rejected"`).
5. The inline stub at ~9852 delegates to the upload dispatcher (git passthrough + replay).
6. No unlabelled `"{}"` inside a `Bun.spawn` handler: wrangler argv come from replay; any non-wrangler `{}` answer that survives carries `// unrecorded:` on its line.
7. Committed planned tests turn green: kv-denial, deploy-exit-1 break, recorded-lists add-once, recorded dry-run stdout in the persist-IDs test, and the scan's deploy-core sites (507, 644, 5771, 6527, 6555, 9939 pre-edit line numbers — find them by content).

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` — the helper API (`wranglerAnswer`, `wranglerProc`, `CaseSelector`, `Inject`, `WranglerSpawnSpec`). Import it.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` — dispatcher semantics, especially queues/default/unrecorded-basename.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` — the `{}` ban rule.
- The fakes themselves: `installWranglerDeployFailure` (~489), `installWranglerDeploySuccess` (~502), `installLiveBringUpStubs` (~630), `installEmdashSpawnStub` (~5750), `installPrepVersionSpawnStub` (~5841), `installUploadSpawnStub` (~6464), `installUploadBringUpStubs` (~6481), inline (~9852). Line numbers drift; find by name.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — spawn contract.
- `implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` only.

Per-fake mapping:

- `installLiveBringUpStubs` / `installUploadSpawnStub` / inline-9852: non-git argv through `wranglerProc(wranglerAnswer(spec, STD_PIN))`; `git` keeps `realSpawn` passthrough where it exists today (`installUploadSpawnStub`, upload stubs); `installLiveBringUpStubs` has no git passthrough today and keeps non-wrangler behaviour as today (typed `{}` labelled `// unrecorded:`).
- `installUploadBringUpStubs`: same plus the lifecycle queue from its `lifecycleCaseNames` param; map `"empty"` → `p2-r2-lifecycle-list-empty`, `"configured"` → `p2-r2-lifecycle-list-configured`. Call sites become `["empty","configured"]` (9785-equivalent), `["configured"]` (9815, 10319), `["empty","empty"]` (9836), `[]` (9707). Remove the now-dead `lifecycleRuleText` if unreferenced, else keep.
- `installEmdashSpawnStub(state, calls, onCall?, options?)`: wrangler argv → `wranglerAnswer(spec, EMDASH_PIN, select, options?.inject)` where `select` is `options?.select ?? { default: "p3-kv-create", byPattern: { deploy: "p3-deploy" } }` (the bring-up sequence's built-in selector; `options.select` replaces it entirely). State flags (`state.d1Created` on `d1 create fixture-site-emdash` etc.) stay as today by exact argv match before answering. `bun run build` keeps today's typed `{}` answer labelled `// unrecorded:`; `bun --version` keeps its current branch.
- `installPrepVersionSpawnStub`: `wrangler --version` → `wranglerAnswer` emdash pin; `bun --version` keeps `"0.0.0\n"` labelled `// unrecorded: bun version fake`.
- `installWranglerReplayStub` / `installWranglerDeployFailure`: `wrangler --version` → `wranglerAnswer` STD_PIN; `deploy --config <wrangler.go-live.*.jsonc>` → helper's unrecorded answer (default success) or failure via `inject` matching `path.basename(spec.cmd[2]).startsWith("wrangler.go-live.")` → `{ exit_code: 1, stdout: "", stderr: "attach rejected" }`. Update call sites (3294, 3573, 3606, 9680 and their siblings).
- Spawn-call recording semantics unchanged: `installUploadSpawnStub`/`installEmdashSpawnStub` push `cmd` before answering; `installEmdashSpawnStub` keeps `onCall` firing per call.
- `wranglerAnswer` returns a `Promise<ReplayResult>`; always wrap in `wranglerProc`.

## 5. Do-not, reasons and exceptions

- Edit no test expectation, assertion or planned test; a wrong/red planned test returns a mismatch (locked tests rule).
- Edit no production file, no other test file, no `wrangler-replay.ts` (U1's; a defect returns a mismatch).
- Do not record `d1 delete`/`d1 execute` argv — fleet-replay owns those.
- Mismatch instead of scope change; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree (section 7 setup).
2. Rewrite the fakes per section 4; update call sites and the `installUploadBringUpStubs` signature + case-name call sites.
3. Run the committed new tests and the touched flows (section 7); iterate.
4. Commit with `Test-Change:` trailer for `deploy-core.test.ts`.

Advisory size: 1 file (~8 hunks), under 30 turns.

## 7. Commands

Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Then:
- `akrogon run-check --name u2-new-tests -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "kv denial|changed recorded deploy|recorded lists|creates resources then persists read-back IDs"`
- `akrogon run-check --name u2-scan -- bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` (emdash-profile site may stay red — expected)
- `akrogon run-check --name u2-file -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

## 8. Done-when, evidence and report

`deploy-core.test.ts` green end-to-end; new committed tests green; scan's deploy-core sites gone. Commit on worktree HEAD with `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts rewired spawn fakes to recordings per stub recordings 1a; no expectation changed` in the final trailer block. Return commit ID, check lines, and the four report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
