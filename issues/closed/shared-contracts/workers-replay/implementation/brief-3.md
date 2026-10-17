# Sub-brief 3: emdash-profile.test.ts rewires to recorded answers (unit U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/workers-replay-u3
Depends on: U1's `test/wrangler-replay.ts` (already on your HEAD — verify `ls .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts`; if absent return a mismatch).

## 1. Goal

Rewire `installSpawnStub` in `emdash-profile.test.ts` so every wrangler argv is answered by `wranglerAnswer`/`wranglerProc` under the emdash pin (plan D1, D3b, D5, D8). Non-wrangler argv are out of scope today — all current callers spawn wrangler only; keep the recording of `SpawnCall` fields (`cmd`, `cwd`, `stdin`, `envKeys`) exactly as today.

## 2. Numbered acceptance criteria

1. `installSpawnStub(calls, select?, inject?)` replaces the `handler` parameter: wrangler argv → `wranglerProc(wranglerAnswer({ cmd: call.cmd, stdin: options.stdin }, EMDASH_PIN, select, inject))`.
2. `wrangler runner spawns the project-local binary with cwd at the project root` uses `runner.text` (not `runner.json`) and asserts `runner.invocations[0].stdout` equals the recorded `p3-deploy` stdout read from `data/recordings/wrangler-4.143.1/emdash/p3-deploy/stdout.txt` (plan D8; recorded `deploy` stdout is prose, not JSON).
3. `wrangler runner secretPut pipes the secret on stdin and redacts it from output` injects over `p3-secret-put`: `inject: async (recorded, spec) => ({ ...recorded, stdout: `echo ${await (spec.stdin as Blob).text()}`, stderr: await (spec.stdin as Blob).text() })` — the assertions (stdin blob text, redacted invocations) stay unchanged.
4. `wrangler runner exportToFile halts EMDASH_RESOURCE_CREATE_FAILED when no output file appears` injects over `p3-d1-export`: `inject: (recorded, spec) => { rmSync(<output path from --output argv>, { force: true }); return { ...recorded, stdout: "export ran without writing the file\n" }; }` — the recorded export file is removed so the real check sees no output file.
5. `emdash preflight halts WRANGLER_VERSION_MISMATCH on the wrong project-local version` injects `{ ...recorded, stdout: "wrangler 0.0.1\n" }` over `p3-version`.
6. `--version` callers (`preflight-pass`, `preflight-subdomain-sender`) call `installSpawnStub(spawnCalls)` with no inject — the recorded `p3-version` answers.
7. `wrangler runner halts WRANGLER_NOT_INSTALLED before spawn` calls `installSpawnStub(spawnCalls)` with no handler (the old `{ stdout: "{}" }` goes — never invoked since spawn isn't reached).
8. The criterion-5 scan site at emdash-profile.test.ts:608 (the `"{}"` handler) is gone.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` — helper API.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` — dispatcher semantics (inject sees `spec.stdin`, `p3-secret-put` is the secret-put case).
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — the file itself: `installSpawnStub` (~122) and every call site (grep `installSpawnStub(`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — spawn contract (`secretPut` stdin Blob; `exportToFile` checks `existsSync(outputPath)` after the run).
- `implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` only.

- Signature: `const installSpawnStub = (calls: SpawnCall[], select?: CaseSelector, inject?: Inject): void` — import `{ wranglerAnswer, wranglerProc, type CaseSelector, type Inject }` from `./wrangler-replay` and `{ rmSync }` from `fs` (already imported there? check imports: `existsSync` is imported from `fs`; extend it).
- `EMDASH_WRANGLER_PIN_PATH` constant already exists for the pin file — reuse it for the pinFile argument (the helper resolves it against repo root).
- `runner-spawn` (criterion 2): replace `runner.json<{ ok: boolean }>(["deploy"], "validation/test")` + `expect(result).toEqual({ ok: true })` with `await runner.text(["deploy"], "validation/test")` and assert `runner.invocations[0].stdout` equals the recorded `p3-deploy` stdout (read via `readFile(path.join(SKILL_DIR, "data", "recordings", "wrangler-4.143.1", "emdash", "p3-deploy", "stdout.txt"), "utf8")`).
- All other `installSpawnStub(calls, handler)` call sites: wrangler argv → selector/inject per criteria 3–6; verify each call site is only ever handed wrangler argv (they are: `--version`, `deploy`, `secret put`, `d1 export`).
- `runner-export` and `runner-export-relative` use real shell shims, not `installSpawnStub` — untouched.

## 5. Do-not, reasons and exceptions

- Edit no test expectation beyond criteria 2–5's named edits; anything else returns a mismatch (locked tests rule).
- Edit no production file, no other test file, no `wrangler-replay.ts`.
- Keep `installSpawnStub`'s `SpawnCall` capture unchanged (`cmd`, `cwd`, `stdin`, `envKeys`).
- Mismatch instead of scope change; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree (section 7 setup).
2. Rewrite `installSpawnStub` per section 4; update each call site.
3. Run section 7 commands; iterate until green.
4. Commit with `Test-Change:` trailer.

Advisory size: 1 file (~6 hunks), under 20 turns.

## 7. Commands

Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Then:
- `akrogon run-check --name u3-file -- bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`
- `akrogon run-check --name u3-scan -- bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` (deploy-core sites may stay red — expected; U2 covers them)

## 8. Done-when, evidence and report

`emdash-profile.test.ts` green end-to-end; scan site gone. Commit on worktree HEAD with `Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts rewired installSpawnStub to recordings per stub recordings 1a; runner-spawn moved to runner.text on recorded prose stdout` in the final trailer block. Return commit ID, check lines, and the four report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
