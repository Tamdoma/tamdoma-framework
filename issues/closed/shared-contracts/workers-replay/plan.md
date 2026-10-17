# Plan: workers-replay

Debate is off (`debate: "no"`); this synthesis plans directly from the brief, the locked design and the live checkout. Production code is unchanged: this leaf rewires the `Bun.spawn` fakes inside `dev-cf-workers-deploy` tests so every Wrangler argv is answered by recording-replay's `replayRecording`, plus one recording data correction.

## Decisions

- **D1 — one shared dispatcher.** New test helper `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` wraps `replayRecording` (`.claude/skills/_shared/scripts/recording-replay.ts`). Both `deploy-core.test.ts` and `emdash-profile.test.ts` route every wrangler-bin argv through it; non-wrangler argv keep each fake's current handling (git real spawn, `bun --version`, `bun run build`, openssl unchanged).
- **D2 — the recorded answer is the default.** Injection order inside the dispatcher: (1) `cases` queue/pattern entry for the argv, else `replayRecording` resolves the case; an unrecorded argv throws `recording-missing` synchronously; (2) the test's `inject` callback may replace the resolved recorded answer (fault or deliberate break); (3) the `deploy --config <basename wrangler.go-live.*.jsonc>` argv has no recording (custom domains were outside the capture grant) and returns a typed success labelled `// unrecorded: custom-domain attach (handoff review 3a)`. The label check is basename-only, so bring-up `deploy --config .../wrangler.jsonc` and emdash `deploy` still replay.
- **D3 — ambiguous argv select by test-declared scenario.** `kv namespace create {ns}` → `p3-kv-create` (default) / `p3-kv-create-denied`; `deploy` → `p3-deploy`; `r2 bucket lifecycle list {bucket}` → `p2-r2-lifecycle-list-empty` / `p2-r2-lifecycle-list-configured` consumed as a per-test queue in production call order. `p3-deploy-missing-session(-escalated)` stay unselected — no production path reaches them (design F4 note).
- **D3b — stub signatures.** `installEmdashSpawnStub(state, calls, onCall?, options?)` gains a trailing `options: { select?: CaseSelector; inject?: Inject }`; `installSpawnStub(calls, select?, inject?)` replaces its `handler` parameter; `installUploadBringUpStubs(spawnedCmds, lifecycleCaseNames, r2BucketNames)` takes case names `"empty"`/`"configured"` mapped to `p2-r2-lifecycle-list-*`.
- **D4 — `cases.json` data correction.** `standard/cases.json` `p2-r2-lifecycle-add` declared argv drops the phantom `{prefix}` token → `["r2","bucket","lifecycle","add","{bucket}","{rule}","--expire-days","{days}","--force"]`, matching its own recorded argv and the production argv (`deploy-core.ts:2968`). The emdash `p3-r2-lifecycle-add`/`p3-r2-lock-add` declarations already match production (a prefix value follows the rule name there via capture argv; those cases are fleet-replay's anyway). No helper or capture change.
- **D5 — `secret put` replays, and the redaction test injects an echo.** `secret put {name}` → `p3-secret-put` by default. The `runner-secret` test injects a `ReplayResult` derived from the recorded answer that echoes the live stdin Blob text into stdout/stderr, proving `redact` works on live input (the recording's sanitized stdout cannot prove it).
- **D6 — fake-proc streams defer to a settled answer.** The dispatcher returns a `Bun.spawn`-shaped fake proc whose stdout/stderr streams emit the answer only after `stdin` is drained and `inject` resolves; `exited` resolves the recorded (or injected) `exit_code`. This is the only async seam; `replayRecording` itself stays synchronous.
- **D7 — criterion-5 scan is part of the test suite.** `test/wrangler-replay.test.ts` scans the two test files: any `"{}"` literal inside a `Bun.spawn` handler must carry `// unrecorded:` on the same statement. Non-wrangler branches (fetch bodies, `bun` answers) are untouched.
- **D8 — `runner-spawn` expectation change.** `runner.json` JSON-parses stdout; the recorded `deploy` answer is prose. The test switches to `runner.text` and asserts `runner.invocations[0].stdout` is the recorded `p3-deploy` stdout. This carries the `Test-Change:` trailer citing stub recordings 1a. No other expectation changes.
- **D9 — no production edits, no env, no grants.** `akrogon status` shows no `Missing:` env. `createWranglerRunner`, parsers and `assertWranglerVersion` are unchanged (design verified parse points: `translateAllocationFailure` 10000, `parseDryRunGzipSize`, `parseLifecycleRules` multipart-skip, `parseWranglerVersion`).
- **D10 — helper renames.** `installWranglerDeploySuccess` → `installWranglerReplayStub` (success); `installWranglerDeployFailure` installs the same stub plus an inject on the go-live config basename returning `exit_code 1, stderr "attach rejected"` (the labelled unrecorded exception's failure half). `installUploadBringUpStubs` keeps its signature but its `lifecycleLists` parameter becomes a queue of case names (`"empty" | "configured"`), not literal text.

## Read-first

1. `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording`, `ReplayResult`, pattern matching, `file_targets`.
2. `.claude/skills/_shared/scripts/recording-replay.test.ts` — helper semantics and `recording-missing` message shape.
3. `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/{standard,emdash}/cases.json` — declared argv patterns per pin file.
4. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the five fakes: `installWranglerDeployFailure` (489), `installWranglerDeploySuccess` (502), `installLiveBringUpStubs` (630), `installEmdashSpawnStub` (5750), `installPrepVersionSpawnStub` (5841), `installUploadSpawnStub` (6464), `installUploadBringUpStubs` (6481), inline dry-run stub (9852).
5. `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — `installSpawnStub` (122) and its wrangler callers.
6. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — spawn contract the fakes must satisfy.
7. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/r2-lifecycle.ts` — list→add→list order behind criterion 3.
8. `scripts/deploy-core.ts` argv sites: 2686, 2809–2812, 2947–2975, 3623–3624.

## Needed interfaces

```ts
// test/wrangler-replay.ts
import { replayRecording, type ReplayResult } from "../../_shared/scripts/recording-replay";

export type WranglerSpawnSpec = {
  cmd: string[];                       // full spawn cmd; cmd[0] is the wrangler bin path
  stdin?: unknown;                     // spawn options.stdin (Blob for secret put)
};

export type CaseSelector = {
  default?: string;                                    // case name when argv is ambiguous
  byPattern?: Record<string, string>;                  // "{slots}" pattern → case name
  queues?: Record<string, string[]>;                   // "{slots}" pattern → case names in call order
};

export const wranglerAnswer = (
  spec: WranglerSpawnSpec,
  pinFile: string,
  select?: CaseSelector,
  inject?: (recorded: ReplayResult, spec: WranglerSpawnSpec) => ReplayResult | Promise<ReplayResult>,
): ReplayResult | Promise<ReplayResult>;

export const wranglerProc = (
  answer: ReplayResult | Promise<ReplayResult>,
): ReturnType<typeof Bun.spawn>;                    // deferred stdout/stderr streams + exited
```

## Checklist — waves

### Wave 1

**U1 — `test/wrangler-replay.ts` + `standard/cases.json` fix.**
Owns: `test/wrangler-replay.ts` (new), `data/recordings/wrangler-4.143.1/standard/cases.json`. The red test files `test/wrangler-replay.test.ts` and `test/wrangler-spawn-scan.test.ts` are committed (bf1b3894); U1 makes them green alongside U2/U3.
Covered by committed tests:
- dispatcher returns recorded exit/stdout/stderr for `--version`, `r2 bucket lifecycle list {bucket}` (empty and configured cases), `deploy --config {path}`, `deploy --dry-run --outdir` (with outdir files), `secret put {name}` and the emdash allocation argv on their pins;
- `deploy --config …/wrangler.go-live.<run>.jsonc` returns the labelled unrecorded answer, not a recording;
- an unrecorded production argv throws `recording-missing` (deliberate break, criterion 1);
- ambiguity without a selector throws `recording-missing` (ambiguous).
The `cases.json` fix (`p2-r2-lifecycle-add` drops the phantom `{prefix}`) is verified indirectly: the upload lifecycle flow test asserts the recorded `lifecycle add` argv runs through `ensureR2Rule`.

### Wave 2 — depends on U1 (shared helper + corrected case data)

**U2 — `deploy-core.test.ts` rewiring.**
Owns: `test/deploy-core.test.ts`. Shared test resource: none beyond recordings read-only; fixture dirs are per-test mkdtemp.
- `installLiveBringUpStubs`, `installUploadSpawnStub`, `installUploadBringUpStubs`, `installWranglerReplayStub` (ex `…DeploySuccess`), `installWranglerDeployFailure`, `installEmdashSpawnStub`, `installPrepVersionSpawnStub`, inline stub at 9852: wrangler argv → `wranglerAnswer` with pin `data/wrangler-version.txt` or `data/wrangler-emdash-version.txt`; git/bun branches unchanged; emdash state flags (`d1Created`…) still set by argv match.
- `installUploadBringUpStubs` `lifecycleLists` → case-name queue; call sites at 9785, 9815, 9836, 10319, 9707 updated (`["empty","configured"]`, `["configured"]`, `["empty","empty"]`, `[]`).
- Committed red tests it turns green: kv-denial (criterion 2), deploy-exit-1 deliberate break (criterion 4), recorded-lists add-once (criterion 3), recorded dry-run stdout inside the persist-IDs test (criterion 4), and the criterion-5 scan sites at 507/644/5771/6527/6555/9939.

**U3 — `emdash-profile.test.ts` rewiring.**
Owns: `test/emdash-profile.test.ts`. Shared test resource: none beyond recordings read-only.
- `installSpawnStub` drops its `handler` parameter for `(calls, select?, inject?)` and routes wrangler argv through `wranglerAnswer` with the emdash pin; `--version` callers become recorded (`p3-version`) except the deliberate version-mismatch injection (`wrangler 0.0.1\n`).
- `runner-secret` injects the recorded `p3-secret-put` answer echoing live stdin (D5); `runner-spawn` switches `runner.json` → `runner.text` per D8 (`Test-Change:` trailer); `runner-export-missing` and `runner-export` shims untouched (real shell shims are not wrangler fakes).
- Committed red it turns green: the scan site at emdash-profile.test.ts:608 (`installSpawnStub` `{}` handler in `runner-no-bin`).

U2 and U3 share one wave: disjoint owned paths, no shared mutable test resource, both depend only on U1.

### Serial-solo check

Wave 1 = {U1}, wave 2 = {U2, U3} → waves of two and one; not serial-solo. Workers may take U2/U3 in parallel.

## Criterion → proof map

1. **Criterion 1** — every wrangler call under test replays the matching pin directory; a new unrecorded production argv fails `recording-missing`. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` (asserts recorded answers per argv + `recording-missing` on unrecorded argv) plus `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/` (every existing bring-up/preflight/upload test now exercises the dispatcher). Observation: replay errors text contains `recording-missing` + argv + pin_dir; size seconds; rerun on any test-file spawn-handler or cases.json change.
2. **Criterion 2** — kv denial → `EMDASH_TOKEN_PERMISSION_MISSING` naming `kv`, no later Cloudflare change. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "kv namespace denial"` — asserts halt code/context and that recorded spawn calls stop at `kv namespace create` with no `r2 bucket create`/`deploy`/`secret put` after. Size seconds; rerun when allocation order or `translateAllocationFailure` changes.
3. **Criterion 3** — recorded empty list → add once; configured list → no add; multipart default never taken. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "lifecycle"` — the three upload tests (adds-once, skips-when-configured, halts-on-missing-after-add) plus the dispatcher byte-equality assertion. Size seconds; rerun on `r2-lifecycle.ts`, `cases.json` or stub changes.
4. **Criterion 4** — gzip size from recorded dry run; injected `deploy` exit 1 → `WRANGLER_DEPLOY_FAILED`. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "creates resources then persists read-back IDs|changed recorded deploy"` (the dry-run invocation stdout is the recorded `p3-deploy-dry-run` text `parseDryRunGzipSize` reads; the deliberate break halts). Size seconds; rerun on deploy/bundle-check changes.
5. **Criterion 5** — no `{}` wrangler answers; injections start from recordings; the unrecorded attach is labelled. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` (source scan) and `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts -t "unrecorded"` (go-live config-basename routing). Size seconds; rerun on any `Bun.spawn` handler edit.
6. **Whole-suite regression** — `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/` must be green after rewiring. Size minutes (suite currently includes playwright paths already gated); rerun as the implement-phase gate. `test:cf-workers-deploy` inside `framework:verify:core` covers it at merge.

## Planned red evidence (committed bf1b3894, before any implementation)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` → red: `Cannot find module './wrangler-replay'` (check `workers-replay-wrangler-replay-red`).
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` → red: 7 unlabelled `{}` sites (deploy-core.test.ts:507, 644, 5771, 6527, 6555, 9939; emdash-profile.test.ts:608) (check `workers-replay-spawn-scan-red2`).
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "kv denial|changed recorded deploy|recorded lists"` → red: kv-denial test ran to success instead of halting; deploy-break test ran to success; recorded-lists test halted `UPLOAD_BUCKET_SETUP_FAILED` on typed non-recorded answers (check `workers-replay-deploy-core-red`).
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "creates resources then persists read-back IDs"` → red: dry-run invocation stdout is the typed `6144.00 KiB / gzip: 4087.16 KiB` string, not the recorded `p3-deploy-dry-run` stdout (check `workers-replay-dryrun-assert-red`).

## Implementation notes (2026-10-16)

- `wranglerAnswer` builds argv with `cmd.slice(1).map(String)` (spawn cmd arrays may carry non-strings) and always returns `Promise<ReplayResult>`; `wranglerProc` wraps that promise into deferred stdout/stderr `ReadableStream`s plus `exited`.
- The unrecorded exception check is `path.basename(configTarget).match(/^wrangler\.go-live\..*\.jsonc$/)` on the token after `--config`.
- `CaseSelector.queues` values are consumed destructively (shifted) across calls; each stub install builds a fresh queue.
- `wranglerAnswer` resolution order: `byPattern` hit → `queues` head → `replayRecording` argv match → on `ambiguous` only, `select.default` → `recording-missing` propagates.
- `inject` runs after answer resolution, including over the unrecorded typed answer, so the failure stub injects `exit_code 1` on the go-live basename.
- Non-wrangler argv inside the rewritten spawn handlers keeps each predecessor's exact behavior (`git` real spawn where it already was real; `bun` typed answers; other spawns keep the typed `{}` with `// unrecorded:` on the line).

## Notes

- The `wrangler.go-live.<runId>.jsonc` config-name convention (deploy-core.ts:3618) is the dispatch key for the unrecorded exception; the comment at that site and the helper must name each other.
- `installUploadBringUpStubs` semantic change (`lifecycleLists` text → case names) is an internal test-helper contract; call sites updated in the same diff.
- Dry runs make no wrangler calls (runner short-circuits); stubs under dry-run tests still install the dispatcher but stay unused — that is the intended state.

## Docs

No agent or human doc changes: `SKILL.md` documents production behavior (unchanged); the recordings `README.md` files already describe replay; `wrangler-replay.ts` carries the unrecorded-exception comment in code.
