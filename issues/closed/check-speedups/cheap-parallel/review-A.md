# Review A: cheap-parallel

Base: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` · Reviewed head: `57478074cc8e1c3daae439600427d6ef27a5d613`

## Scope reviewed

`git diff f0fdc4bc0..HEAD`: 3 files, 4 lines — `package.json` runner flag only (member list byte-identical after the flag word), `verify-aliases.test.ts` runner pin, `run-with-root-state-guard.test.ts` pin + test name. All inside the design's owned surfaces; nothing in the exclusion list touched (`framework:verify:core`, `run-verify-stages.ts`, `run-with-root-state-guard.ts`, akrogon config, playback test untouched).

## Evidence checked

- Plan-time red: both pin edits red against the sequential script, only the two intended assertions failing (`check-plan-red-cheap-runner-pin-aliases`, `check-plan-red-cheap-runner-pin-guard` logs).
- C1: `cheap-parallel-green` exit 0; all 21 member prefixes present exactly once, interleaved from the first output lines — concurrent.
- C2: deliberate `exit 3`/`exit 4` break names `bun:verify-pin` and `lint`, outer exit 3; stage runner prints `verify-stage framework:verify:core not_run`; reverted, worktree clean after.
- C3: three green runs; `git status --porcelain` before run 1 = after run 3 (empty); member prefix sets hash-identical (`d95c8447…`) across all three logs.
- C4: membership pins (9 pass), alias guards (26 pass), stage pins (39 pass); deliberate `lint`-in-core break turns `no executable check alias is reached twice across cheap+core` red naming both referrers; reverted.
- C5: alternating 3+3 timed runs, base worktree at `f0fdc4bc0` (its log shows the `$ bun run --sequential` header and strict member-list ordering), head worktree; median 15.32/30.37 = 0.504 ≤ 0.80; wall/loadavg/both Bun versions recorded per run in report.md; pair-start quiet-host check, no discards needed.
- `akrogon verify` on head: `verify cheap: 0`, `verify leaf 57478074c: green` — the configured `checks.cheap` command itself runs green on a fresh checkout.
- `Test-Change:` trailers on `50499ff53` for both edited test files, citing design.md standing design.
- Report records commands, commits, logs, limitations; base-side timing couldn't use `run-check` (refuses outside leaf worktree) — captured with the same external timer into the implementation folder, disclosed in the report.

## Docs

No AREA.md in the diff. Changed behavior (cheap runner mode) is documented nowhere: planning's grep over `docs/`, `.claude/README.md`, `.claude/guides/`, `.claude/skills/`, `.claude/workflow/` found no claim about cheap's ordering — no documented behavior changed.

## Findings

No Fix. No Nit held.

## Verdict

`ready`
