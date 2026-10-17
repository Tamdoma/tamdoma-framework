# Sub-brief 1: wrangler-replay dispatcher + standard cases.json fix (unit U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/workers-replay-u1

## 1. Goal

Build the shared test dispatcher the leaf's tests call to answer Wrangler argv from recordings (plan D1–D6, D9). Also fix one declared argv in the standard recordings index (plan D4).

## 2. Numbered acceptance criteria

1. `wranglerAnswer` answers covered argv byte-exact from recordings under each pin dir.
2. Ambiguous argv select through `select.byPattern`, `select.queues` (consumed in call order) or `select.default`; ambiguity without a selector propagates `recording-missing`.
3. `deploy --config <basename wrangler.go-live.*.jsonc>` returns `{ exit_code: 0, stdout: "{}", stderr: "" }` labelled `// unrecorded: custom-domain attach (handoff review 3a)`; other argv never reach it.
4. `inject` runs after answer resolution and may replace the `ReplayResult` (sync or async).
5. `wranglerProc` returns a `Bun.spawn`-shaped object whose `stdout`/`stderr` ReadableStreams emit the settled answer and `exited` resolves its `exit_code`; a rejected answer propagates.
6. `standard/cases.json` `p2-r2-lifecycle-add` declared argv is `["r2","bucket","lifecycle","add","{bucket}","{rule}","--expire-days","{days}","--force"]` (drop the `{prefix}` token).

The planned test files `test/wrangler-replay.test.ts` and `test/wrangler-spawn-scan.test.ts` are already committed on the branch; they define the contract. `wrangler-spawn-scan.test.ts` stays red after this unit — its remaining violations live in U2/U3 files; that is expected, not a failure.

## 3. Read-first list

- `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording`, `ReplayResult`, `CaseSelector` pattern rules (`{slot}` token = `{...}`), `file_targets` file writing.
- `.claude/skills/_shared/scripts/recording-replay.test.ts` — helper semantics, `recording-missing`/`ambiguous` error text.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` — the exact contract to satisfy; read every assertion.
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/cases.json` — the file to fix.
- `implement-issue/ponytail.md` — lazy-senior rules: write the minimum, reuse `replayRecording` verbatim.

## 4. Change list and needed interfaces

Owns (create/edit only these):
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` (new)
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/cases.json` (one argv array)

Export from `wrangler-replay.ts`, matching the test file's usage:

```ts
export type WranglerSpawnSpec = { cmd: string[]; stdin?: unknown };
export type Inject = (
  recorded: ReplayResult,
  spec: WranglerSpawnSpec,
) => ReplayResult | Promise<ReplayResult>;
export type CaseSelector = {
  default?: string;
  byPattern?: Record<string, string>;
  queues?: Record<string, string[]>;
};
export const wranglerAnswer = (
  spec: WranglerSpawnSpec,
  pinFile: string,
  select?: CaseSelector,
  inject?: Inject,
) => Promise<ReplayResult>;
export const wranglerProc = (
  answer: Promise<ReplayResult>,
): ReturnType<typeof Bun.spawn>;
```

Binding facts:

- argv = `spec.cmd.slice(1).map(String)` (cmd[0] is the wrangler bin path).
- Resolution order: `byPattern` whose `{slot}`-pattern matches argv → its case name; else `queues` key whose pattern matches → `shift()` a name; else `replayRecording({ pinFile, argv, repoRoot })`; if that throws `ambiguous` and `select.default` set, retry with `case: select.default`; `recording-missing` propagates.
- `repoRoot` = `path.resolve(import.meta.dir, "..", "..", "..", "..")` (test/ is 4 levels below repo root).
- Unrecorded exception first: `argv[0]==="deploy" && argv[1]==="--config" && /^wrangler\.go-live\..*\.jsonc$/.test(path.basename(argv[2]))` → `{ exit_code: 0, stdout: "{}", stderr: "" }` with the comment `// unrecorded: custom-domain attach (handoff review 3a)` on the stdout line.
- `inject` receives the resolved answer (recorded or the unrecorded one) and the spec; its return replaces it.
- `wranglerProc`: `const settled = Promise.resolve(answer)`; `stdout`/`stderr` are `new ReadableStream<Uint8Array>({ async start(c) { c.enqueue(new TextEncoder().encode((await settled)[field])); c.close(); } })`; `exited` = `settled.then(r => r.exit_code)`; cast to `ReturnType<typeof Bun.spawn>`.
- `queues` matching uses the same `{slot}` rule as `cases.json` (`/^\{[^}]+\}$/` tokens match any value; literals must equal). Reuse the same small matcher locally — do not import unexported internals.
- The recorded-cases scan in `wrangler-replay.test.ts` expects `wranglerAnswer` for `r2 bucket lifecycle list` under the standard pin to need a queue (two cases share the argv).

## 5. Do-not, reasons and exceptions

- Do not edit `recording-replay.ts` or any test file — the helper is the product of this leaf; tests are locked. A genuinely wrong test returns a mismatch.
- Do not touch `emdash/cases.json` — its declared argv already match production (`{prefix}` is a real position there).
- Do not add exports beyond the four above — YAGNI; workers write no abstraction the plan didn't name.
- Do not install new dependencies.
- Mismatch instead of scope change; the exception is a revised brief from A.

## 6. Ordered steps

1. Read `wrangler-replay.test.ts` fully; read `recording-replay.ts`.
2. Fix `standard/cases.json` `p2-r2-lifecycle-add` argv (criterion 6).
3. Write `wrangler-replay.ts` per section 4 (criteria 1–5).
4. Run section 7 command; iterate until `wrangler-replay.test.ts` is green (scan file stays red, expected).

Advisory size: 2 files, under 10 turns.

## 7. Commands

Worktree setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Then: `akrogon run-check --name u1-dispatcher -- bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts`

## 8. Done-when, evidence and report

`wrangler-replay.test.ts` fully green; commit on the worktree HEAD carrying a `Test-Change: .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts new test helper for workers-replay dispatcher` trailer in the final trailer block. Return the commit ID, pasted check line, and the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
