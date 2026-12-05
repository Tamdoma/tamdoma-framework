# Sub-brief 2: bench tally core and CLI (unit U2)

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D8, D9, D10, D11, D13, D14 for the bench core: the transcript-scan extension, the tally computation, the pin wrapper, the session cap, sequencing verification, baseline rendering, and the `bench.ts` CLI. You own exactly these files:

- `.claude/scoreboard/bench-tally.ts`
- `.claude/scoreboard/bench-pin.ts`
- `.claude/scoreboard/bench.ts`
- `.claude/scoreboard/scan.ts` (additive extension only)
- `.claude/scoreboard/bench/` (data folder; create only what the CLI needs — `results.jsonl` starts empty or absent, do not invent rows)

Edit nothing else. Write and edit no test file: the planned tests already exist and are A's.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/scoreboard/bench-tally.test.ts` passes fully.
2. `bun test --isolate ./.claude/scoreboard/bench-scan-version.test.ts` passes.
3. The pre-existing `bun test --isolate ./.claude/scoreboard/stop-census.test.ts` still passes (scan.ts is shared).
4. `bun run hooks:typecheck` passes.

The locked tests define exact behavior — read `.claude/scoreboard/bench-tally.test.ts` and `bench-scan-version.test.ts` first. Key contracts they pin:

```ts
// scan.ts extension
SessionScan.versions: string[]   // distinct top-level "version" values, first-seen order

// bench-tally.ts exports
scanTrialTranscripts(files: { path: string; role: 'main' | 'subagent' }[]): {
  firstTs, lastTs, minutes, tokens: { output, cacheRead, cacheCreation },
  costUsd, versions: string[], stops: { byClass: Record<string,number>, byCode: Record<string,number> }, sessions
}
buildTallyRow(scan, meta: { runId, trialIndex, kind, job, model, effort, commit, sessionTotalAfter, transcriptsDir }): TallyRow
  // throws /version/i unless scan.versions.length === 1
checkCap(existing: number, requested: number): { allowed: boolean; refusal?: string }
  // allowed when existing + requested <= 100; refusal text matches /100/ and /<existing>/
checkMarkers(markerLines: number, sessions: number): void
  // throws /marker/i when unequal
verifySequencing(rows: TallyRow[]): { ok: boolean; violations: string[] }
median(values: number[]): number      // [1,2,3,4,5]→3, [1,2,3,4]→2.5
rangeOf(values): { min, max }
renderBaseline(rows: TallyRow[], meta: { pinnedVersion, commit }): string
  // contains 'median', and verbatim:
  // '(c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent'
  // 'this machine only'

// bench-pin.ts exports
wrapperScript(pinDir: string): string   // POSIX sh wrapper text
MARKER_ENV: string                      // the env var name the wrapper reads
```

TallyRow shape (exact keys, snake_case — the test's `seqRow` is authoritative): `schema` ('step-bench-tally/v1'), `run_id`, `trial_index`, `kind`, `job`, `model`, `effort`, `claude_version`, `commit`, `first_ts`, `last_ts`, `minutes`, `tokens` (`{ output, cacheRead, cacheCreation }`), `cost_usd`, `stops` (`{ byClass, byCode }`), `session_total_after`, `transcripts_dir`. Job (c) rows additionally carry `overlap` and `fanout` (optional keys).

## 3. Read-first list

- `.claude/scoreboard/bench-tally.test.ts`, `bench-scan-version.test.ts`, `bench-parallel.test.ts` — locked tests, read first (bench-parallel is another unit's, read only for the CLI's job-(c) interface)
- `.claude/scoreboard/scan.ts` — the reader you extend; `rowFields` is the cheap key scanner, extend it with `version`
- `.claude/scoreboard/class-table.ts` — `classify(code)` for stops by class
- `.claude/scoreboard/stop-census.test.ts` — synthetic transcript row shapes
- `.claude/workflow/scripts/lib/session-trace.ts` — SessionRecord/dispatch shapes
- ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The leaf plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/step-bench/plan.md` — decisions D1-D14; the binding facts are copied below

## 4. Change list and needed interfaces

**scan.ts (D13, additive):** extend `rowFields` to also extract a top-level `version` string key (same cheap scanner pattern as the existing keys); collect distinct values into `versions: string[]` in first-seen order in `scanSessionFile`; add `versions` to `SessionScan`. Rows of every type count (`attachment`, `api-request` rows carry version too) — collect before the type filter. Nothing else changes.

**bench-pin.ts (D2):** `PIN_DIR` = `$HOME/.cache/tamdoma/step-bench/bin` (compute from `os.homedir()`). `wrapperScript(pinDir)` returns a POSIX sh script that: sets `DISABLE_UPDATES=1` in the exec environment; scans argv for an argument exactly equal to `-p` or `--print` (never a substring match — prompt text must never trigger) and only then appends one line to the file named by `MARKER_ENV` (`TAMDOMA_BENCH_MARKER_FILE`); then `exec`s `<pinDir>/claude-bin` with all args. Embed pinDir or self-locate with `$(dirname "$0")` — your choice, the test copies it into a dir with a stub `claude-bin` next to it. `installPin()` copies `/usr/lib/claude-code/claude` with `cp --reflink=auto` to `<PIN_DIR>/claude-bin`, writes the wrapper to `<PIN_DIR>/claude`, chmods both executable, prints the copied binary's version.

**bench-tally.ts (D8, D9, D10, D14):** the exports above. Semantics: minutes = (max lastTs − min firstTs)/60000 across all files; tokens summed across all files; costUsd = sum of `costUSD` over files with role 'main' only; stops merged across all files counting each file independently with `classify` for the class buckets; sessions = count of 'main' files; versions = distinct union across files in first-seen order. `buildTallyRow` throws unless exactly one distinct version. `verifySequencing` groups by `run_id`, sorts by `trial_index`, flags each trial whose `first_ts` is earlier than the previous trial's `last_ts`. `renderBaseline` writes per job-and-measure median and full range over `kind === 'baseline'` rows and embeds the two verbatim sentences.

**bench.ts (D1, D4, D10, D11):** CLI with subcommands `pin`, `run`, `report`, `baseline`, `build-prep-input`. Binding behavior:
- `run --job <page-brief|seo-plan|parallel-pages> --trials <k> [--kind baseline|proof|chart] [--results <path>] [--buffer <path>]` — the `--results`/`--buffer` overrides exist for testability; defaults `.claude/scoreboard/bench/results.jsonl` and `$HOME/.cache/tamdoma/step-bench/tally-buffer.jsonl`. Order of operations per invocation: flush stale buffer rows into results (dedupe by run_id+trial_index) → cap check → THEN job validation. This order is locked: `run --job bogus-job --trials 2` against a 99-row results file must exit non-zero with the cap refusal, fast, writing nothing.
- Each trial: fresh evidence root under `os.tmpdir()`; spawn `akrogon run-check --name bench-<job> -- env PATH=<dispatchers>:<PIN_DIR>:<inherited> TAMDOMA_BENCH_MARKER_FILE=$HOME/.cache/tamdoma/step-bench/session-markers.log <job command>` shell-free (`Bun.spawn` array), waiting on its exit. `<dispatchers>` = `$HOME/.local/state/omarchy/agent-accounts/bin`.
- Job commands (the `<job command>` argv): page-brief → `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages --prep-only --recording-dir <evidence>/recording --evidence-root <evidence> --max-budget-usd 6`; seo-plan → `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case national --recording-dir <evidence>/recording --evidence-root <evidence> --max-budget-usd 6`; parallel-pages → `bun .claude/scoreboard/bench-parallel.ts run-trial --evidence-root <evidence> --max-budget-usd 6`.
- After each trial exits 0: locate transcripts in `$HOME/.claude/projects/<encoded>` where `<encoded>` is the consumer path `<evidence>/<slug>/consumer` with `/` and `.` replaced by `-` (leading `/` included); require exactly one top-level `.jsonl`, scan it plus `<session>/subagents/*.jsonl`; read the marker-file line count delta across the trial and `checkMarkers(delta, 1)`; build the row (`commit` = `git rev-parse HEAD` of the bench's repo); append to the buffer. parallel-pages rows merge `overlap`/`fanout` from the trial's stdout JSON line (bench-parallel prints one JSON object line; define the parse leniently: last line starting with `{`). A nonzero trial exit: flush completed buffer rows to results, then exit nonzero.
- After the last trial: flush buffer to results.
- `report`: print rows with the running `session_total_after` against 70, and run `verifySequencing` over rows sharing a `run_id`; exit nonzero on violations.
- `baseline`: `renderBaseline` over results rows → `.claude/scoreboard/bench/baseline.md`.
- `build-prep-input`: implement the D7 procedure (copy unique-pages recording artifacts + business, prune to bed-bugs/new-providence-nj/chatham-nj, statuses pending, `units_per_agent_per_round: 1` with one unit per batch, regenerate the three handoffs with the real `batch-lane create` in a scratch tree with symlinked `.claude`, write state.md). NOTE: unit U3 builds the committed input by the same procedure manually; your subcommand is for regeneration. If it is not needed for the tests, implement it simply and do not gold-plate.

Chunks that must land first: none. Shared test resource: none. You do not launch any real trial — the CLI's full run is A's verification, not yours.

Worktree creation commit (filled by A at launch): `c7edf3877f33f20ffa998af7f6f89be6fa7b0117` — your detached HEAD starts there; your final `git reset --soft` target if you WIP-commit is this commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file; a wrong or red planned test is a mismatch returned with evidence. Reason: tests are locked; exception: none in your power.
- Do not change scan.ts behavior beyond the additive versions field — census consumers depend on it; exception: none.
- Do not run any real capture or claude session: paid sessions are A's verification, and your grant covers none. Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside, WIP-commit and `git reset --soft <creation commit>` before your final single commit. Reason: A cherry-picks exactly one commit; exception: none.
- No command waiting on a human, no poll/sleep loops, slow commands once in the foreground with adequate timeout; re-express harness denials inside the same grant; never around secrets or `.env`; name no env file on a command line. Reason: no human answers a seat's command; no exception.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

0. Install dependencies first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
1. Read the locked tests, scan.ts, class-table.ts, the plan. (1-3)
2. scan.ts version extension; run bench-scan-version test. (2)
3. bench-pin.ts. (1)
4. bench-tally.ts; run bench-tally tests. (1)
5. bench.ts CLI including T4b's ordering; rerun the tally tests (T4b spawns the CLI). (1)
6. typecheck; confirm stop-census tests still pass. (3, 4)
7. One commit, no test files inside.

Advisory size: 4-5 files, under 45 turns.

## 7. Commands

```
akrogon run-check --name u2-bench-tally -- bun test --isolate ./.claude/scoreboard/bench-tally.test.ts
akrogon run-check --name u2-scan-version -- bun test --isolate ./.claude/scoreboard/bench-scan-version.test.ts
akrogon run-check --name u2-stop-census -- bun test --isolate ./.claude/scoreboard/stop-census.test.ts
akrogon run-check --name u2-typecheck -- bun run hooks:typecheck
```

Cite the printed `check <label>: <exit> <path>` lines. Never `akrogon verify`.

## 8. Done-when, evidence and report

Done when all four commands exit 0. Return the commit id, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
