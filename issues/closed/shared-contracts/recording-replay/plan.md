# Plan: recording-replay

Phase: plan.synthesis, slot A. Debate is off (`debate: "no"`); this plan synthesizes the brief and locked design directly.

Scope from the locked design: copy the 49 recorded cases beside each pin, build the shared replay helper, the production-import check, the operator-run capture command, case declarations, READMEs, and the `package.json` wiring. No skill's tests are rewired here — that belongs to workers-replay, fleet-replay and satellite-deploy-truth. `issues/` is not checked into the worktree; recordings are copied from the chart record at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/recordings/`, and nothing is written under `issues/`.

## Decisions

- D1 — Pin → directory resolution: the helper takes `pinFile` (repo-relative path, or absolute path with `repoRoot`). It scans `<dir(pin)>/recordings/` recursively for `case.json` files, keeps cases whose `pin_file` basename equals the pin basename (distinguishes `wrangler-version.txt` → `standard/` from `wrangler-emdash-version.txt` → `emdash/`), then compares the pin content (trimmed) to each kept case's `version`. All kept versions equal → replay proceeds; any directory for the pin's basename exists but versions differ → `recording-pin-stale` naming pin content and recorded version; no candidate directory at all → `recording-pin-stale` naming the pin version and "no recordings". Answers "Open for the plan: argv matching" root half.
- D2 — Argv matching: each case declares a positional `argv` pattern in a `cases.json` declaration beside the cases (one per case-holding leaf directory: `recordings/wrangler-4.54.0/cases.json`, `recordings/wrangler-4.143.1/standard/cases.json`, `recordings/wrangler-4.143.1/emdash/cases.json`). Tokens inside `{…}` match any single argv element; literals match exactly; flag values that arrive `=`-joined must be split by the caller before matching — not needed for any recorded case. `recording-missing` fires on no pattern match (naming argv, scenario input, and the pin directory) or on multiple matches without a case name. This keeps the strict check: commands run exactly as written, matching changes no argv.
- D3 — Scenario key: the case directory name (`p1-whoami-json`, `p3-deploy`, …) is the scenario selector, passed as `case` to the helper. Recorded files are never edited. A case name that exists but whose declared pattern the argv fails is `recording-missing`. This resolves "Open for the plan: scenario key" without a new field.
- D4 — Correlated IDs: the helper returns recorded stdout/stderr verbatim and never rewrites IDs in streams. A stateful fake maps its own state to the recorded IDs in its wiring leaf; per-invocation content differences belong in `file_contents` overrides, which apply only to `files_written` payloads, never to streams. This resolves "Open for the plan: correlated IDs" on the side of verbatim replay.
- D5 — Hook level: one library entry `replayRecording(input)` plus a thin CLI adapter in the same file (`bun recording-replay.ts --pin <file> --case <name> -- <argv…>` prints recorded stdout/stderr and exits with the recorded code). Pages wiring later puts a generated `wrangler` bin on PATH that execs this adapter; Workers and fleet wiring call the library in-process. Adapters live in the wiring leaves. This resolves "Open for the plan: hook level" with one entry per level over one case reader.
- D6 — File outputs: `files_written` entries are case-relative paths. `cases.json` declares per case `file_targets: [{ flag, file }]` (flag `--output`/`--file`/`--outdir`; `file` e.g. `files/export.sql` or directory `files/outdir`). The helper takes the destination from the argv element following `flag`; a flag absent from argv is `recording-missing` input error. Caller override: `fileContents: { '<case-relative>': <string> }` supplies the fake account's bytes. The CLI adapter requires no override (Pages writes no files).
- D7 — Import check: a function `scanRecordingImports(source)` scans `.claude/skills/*/scripts/**` (non-`.test.ts`) for a `data/recordings/` path reference; violations are reported with file path and line. `kit/fixtures/recordings/` and `test/recordings/` precedents (emdash `spine.ts`, backlink capture scripts) are not `data/recordings/` and stay clean. Exported from `recording-replay.ts`, proven by `recording-import-check.test.ts`, run under `test:recording-replay`.
- D8 — Capture command shape: `.claude/skills/_shared/scripts/recording-capture.ts` with `runCapture(args, opts)` and a `main` adapter. Flags: `--pin <file>` selects the declarations file beside its recordings; `--list` prints every declared case and its resources and exits 0 with no env reads, no network, no writes. Live mode requires `--live --identity <label> --probe-prefix <prefix>` plus `--token-env <NAME>` and `--account-env <NAME>` (values read only inside the run). Every declared resource name must start with the probe prefix or the run refuses. Per case: generate the run's resource name `probe-<yyyymmdd>-<run>-<label>`, substitute into declared argv slots, spawn the pinned `wrangler`, capture streams, write the new capture under `<case>/.capture-<timestamp>/` with a diff summary against the existing recording, replace the existing recording only with `--replace`. Cleanup runs the declared `cleanup_argv` then an authenticated absence read-back via `cf-transport` R2 bucket list; a cleanup failure is reported with the bucket name and owning identity label.
- D9 — Runnable subset: `cases.json` entries carry `runnable: boolean` and `resources`/`cleanup_argv` only when true. Of the 49 cases only `p2-r2-bucket-create` is runnable in this leaf (criterion 5's named case); other entries are declarations for `--list` and future runs. The command stays within capture plan 1a's step vocabulary: create, use, read, delete, inventory, read-back, sanitize.
- D10 — Normalization for the live diff: the run's format-preserving replacement map (the meta.json `normalization.kinds` set) plus a `volatile-token` kind covering the wrangler log filename timestamp and the update-available version banner — both recorded as normalized away in `meta.json` notes, never hand-edited. "Normalized match" for criterion 5 compares exit code, normalized stdout/stderr and `files_written` bytes.
- D11 — Wiring of checks: `skills:typecheck` gains `.claude/skills/_shared/scripts/recording-replay.ts` and `recording-capture.ts`; a new `test:recording-replay` script (`bun test --timeout=30000` over the three test files) joins `framework:verify:core`. Existing `_shared/scripts` tests (`pool-smell`, `retirement-retry`) stay under their own entry points, out of scope.
- D12 — Recordings copy: `cp -r` the three directories byte-for-byte from the chart record into `<skill>/data/recordings/…`. Byte-identity is proven at implement time by `diff -r` against the chart source (command below), not by a committed test — a test cannot observe files that do not yet exist. The committed criterion-1 test covers the pin resolution and version-equality half.

## Read-first paths

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` and `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — the two production call surfaces (bare `wrangler` on PATH vs project-local `.bin`, args array).
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — the `WranglerRunner` fake the fleet wires to.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/recordings/` — the 49 source cases and their literal shape.
- `.claude/skills/_shared/libraries/cf-transport/` — authenticated Cloudflare reads for absence checks.
- `.claude/skills/_shared/scripts/retirement-retry.ts` + `.test.ts` — the local script/test style.
- `package.json` `skills:typecheck`, `framework:verify:core` — the two wiring points.
- The brief's `data/wrangler-version.txt` and `data/wrangler-emdash-version.txt` pins under both skills.

## Needed interfaces

```ts
// recording-replay.ts
type ReplayInput = {
  pinFile: string;                 // repo-relative or absolute
  argv: string[];
  case?: string;                   // scenario selector = case dir name
  fileContents?: Record<string, string>; // case-relative files_written overrides
  repoRoot?: string;
};
type ReplayResult = { exit_code: number; stdout: string; stderr: string };
function replayRecording(input: ReplayInput): ReplayResult;      // throws recording-missing | recording-pin-stale with named context
type ProductionFileSource = { productionFiles(): string[]; read(p: string): string };
function scanRecordingImports(source: ProductionFileSource): string[]; // violations with file+line

// recording-capture.ts
async function runCapture(args: string[], opts: {
  repoRoot?: string; declarationsRoot?: string;
  print?: (line: string) => void; noWriteDir?: string;
}): Promise<number>;
// flags: --pin --list | --case --live --identity --probe-prefix --token-env --account-env [--replace]

// cases.json (per case-holding recordings leaf dir)
{ version, tool, pin_file, cases: [{
  name, argv: string[],            // {slot} tokens
  file_targets?: [{ flag, file }],
  runnable: boolean,
  resources?: [{ slot, kind, name }],
  cleanup_argv?: string[],
}] }
```

## Checklist by wave

Wave 1 (2 units, parallel — disjoint owned paths, no shared resource):
- U1: `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/` (9 cases copied), plus `cases.json` and `README.md` in that directory. No shared test resource; no dependency.
- U2: `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/{standard,emdash}/` (6 + 34 cases), plus `cases.json` and `README.md` in each directory. Disjoint from U1.

Wave 2 (1 unit — depends on W1 declaration format, which this plan fixes but files must exist to run tests):
- U3: `.claude/skills/_shared/scripts/recording-replay.ts`, `.claude/skills/_shared/scripts/recording-capture.ts`, and `package.json` `skills:typecheck` + `test:recording-replay` + `framework:verify:core` wiring. The three committed test files go green under this unit.

Wave 3 (1 unit — depends on U3's shipped command):
- U4: the criterion-5 live run of `recording-capture.ts` against tamdoma-primary on `p2-r2-bucket-create` (grant `readiness.grants`, bounds: one live run + one rerun after a fixed failure), evidence lines recorded, `.capture-*` dir left beside the recording, bucket deleted and absence confirmed.

Docs: `README.md` beside each case directory names the command and its flags (U1/U2). No other agent or human doc is affected — `wrangler-runner.ts` files stay unchanged and wiring leaves own their docs.

## Criterion → observation map

1. Byte-identity + pin resolution:
   - `diff -r` each copied tree against `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/recordings/<skill>/data/recordings/…` → empty diff. Boundary: filesystem copy. Size: seconds. Rerun: after any recordings edit.
   - Committed test `recording-replay.test.ts` criterion 1 via `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts`.
2. Exact replay: committed tests in `recording-replay.test.ts` (whoami-json exit 1; locked delete exit 0 + "Delete complete."; `p3-d1-export` recorded bytes and test-supplied override; recorded file untouched). Command: `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts`. Size: seconds. Rerun: any helper or recordings change.
3. Failures red: `recording-missing`, `recording-pin-stale` tests plus `recording-import-check.test.ts` fixture-violation + live-tree-clean tests. Command: `bun test` over the two files (the `test:recording-replay` script). Size: seconds. Rerun: helper, capture, declarations or scripts change.
4. Capture refusals + list mode: `recording-capture.test.ts` — `--live` missing, `--identity` missing, probe-prefix refusal, `--list` prints cases/resources with no writes (`noWriteDir` stays empty). Command: `bun test ./.claude/skills/_shared/scripts/recording-capture.test.ts`. Size: seconds.
5. Live run: `bun --env-file=<framework>/.env .claude/skills/_shared/scripts/recording-capture.ts --pin .claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt --case p2-r2-bucket-create --live --identity <label> --probe-prefix probe-<yyyymmdd>-<run> --token-env TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN --account-env TAMDOMA_CF_ACCOUNT_ID`. Evidence: new `.capture-*` written beside the recording with a diff summary; normalized match to the existing recording; bucket absent in an authenticated `cf-transport` R2 list; `GET /r2/buckets` probe-prefix sweep empty. Boundary: real account. Size: minutes. Rerun trigger: a fixed failure, once (grant bound). Cleanup failure is reported with bucket name and owner; a leftover is a recorded blocker. This is the only proof the shipped command reproduces a real answer and cleans up.
6. Command isolation + typecheck: `scanRecordingImports` covers production scripts; `test:recording-replay` is in `framework:verify:core` so `bun run framework:verify:cheap` (`skills:typecheck`) type-checks both new scripts; README files are verified by reading. Command: `bun run framework:verify:cheap` (seconds–minutes) and the `test:recording-replay` script.

## Credentials

`TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` are required only for U4. `akrogon status recording-replay` shows no `Missing:` lines; readiness inputs record both as already in the framework `.env`. Values are never read into artifacts; U4 runs under `bun --env-file=<framework>/.env` per the recorded grant. No blocker.

## Risks

- R1: pin-basename matching (D1) assumes `wrangler-version.txt` is unique per skill `data/` dir; a third pin in the same dir would need a `pin_file` path segment in `cases.json` instead of basename — out of scope, noted for wiring leaves.
- R2: the `p3-deploy*` three-way ambiguity is resolved by the case-name selector; any wiring test that relied on argv-only `deploy` matching gets `recording-missing` and must name the case — by design.
- R3: `--list` before W1 lands finds no `cases.json` files; the capture test provides its own fixture root, so unit order stays safe.

## Test status at plan.synthesis

Planned tests committed at `149994dd2` before product code:
- `.claude/skills/_shared/scripts/recording-replay.test.ts`
- `.claude/skills/_shared/scripts/recording-capture.test.ts`
- `.claude/skills/_shared/scripts/recording-import-check.test.ts`

Red evidence: `check recording-replay: 1` — 3 files fail, all on `Cannot find module './recording-replay' / './recording-capture'` (missing product code, as intended). Log: `implementation/check-recording-replay-1792149406921-103558.log` in the leaf folder.
