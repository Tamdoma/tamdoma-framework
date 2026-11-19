# Plan: held-print-summary

Execution plan for the grouped automatic held print. Brief and design are
authoritative; where they disagree the design wins (none found).

## Decisions

- D1 — New exported pure function `renderHeldPrint` in
  `.claude/hooks/infrastructure/step-commit.ts`, directly beside
  `readLiveHeldFiles`. Signature:
  `renderHeldPrint(entries: readonly LiveHeldEntry[]): string[]`. It returns
  lines (not one string): every caller joins with `'\n'` or prints per line,
  and an empty list returns `[]`, which is exactly today's empty signal.
  This resolves the design's open question "lines or one string" as lines.
- D2 — New exported type `LiveHeldEntry = HeldFileEntry & { path: string }`
  in `step-commit.ts`. `readLiveHeldFiles()` keeps its pruning and returns
  `{ entries: LiveHeldEntry[]; lines: string[] }`; `entries` already carries
  `path` at runtime today — only the declared type changes. `HeldFileEntry`
  in `hook-state-core.ts` does not change (stored shape).
- D3 — Group key is exactly `(reason, step, skill)` per the binding;
  `commit_key` is not part of the key (paths from different commits sharing
  reason+step+skill collapse into one group — the group line drops
  `commit <key>`). Entries are rendered in first-seen entry order;
  `readLiveHeldFiles` emits entries in sorted stored-path order.
- D4 — Missing handling: any entry with `missing_at !== undefined` never
  joins a group; it renders today's full single line
  `held: <reason> — <path> (step <step>, skill <skill>, commit <key>) (missing)`
  in place. (P1/L2: applies to untracked-deleted paths; a deleted tracked
  file stays a plain entry inside its group.)
- D5 — Group line wording, exactly:
  `held: <reason> — <N> paths under <folder> (step <step>, skill <skill>)`
  and, when the group's paths share no folder,
  `held: <reason> — <N> paths (step <step>, skill <skill>)` (P3: count with
  no folder).
- D6 — Deepest shared folder is a pure function over the group's paths: the
  longest common `/`-joined segment prefix of the paths' directory parts
  (path minus its last segment). Two same-directory files share that
  directory; repo-root files and paths in disjoint directories share none.
  This resolves the design's open question: computed in `renderHeldPrint`
  itself (pure, no I/O), not stored or precomputed.
- D7 — Reader-command line, exactly:
  `full list: bun .claude/hooks/scripts/held-files.ts`
  appended once as the last line when at least one group has several paths.
  (Design's open wording resolved to the drawing's `full list:` prefix.)
- D8 — The four automatic print points replace `readLiveHeldFiles().lines`
  with `renderHeldPrint(readLiveHeldFiles().entries)`:
  `handleCheckpoint` and `handleCheckpointOverride` in
  `userprompt-controls.ts` (`controls.readLiveHeldFiles()`),
  `takeCompletionNotices` in `hook-state-tracking.ts` (same lazy `require`
  of `./step-commit`; held print still appended only when a real notice
  drained), and `advance-phase.ts` (imported through `hook-state.ts` —
  print stays inside the `advanced` branch only).
- D9 — Re-export `renderHeldPrint` and `LiveHeldEntry` from
  `hook-state.ts` beside the existing `readLiveHeldFiles` re-export (L3:
  the facade callers import). `hook-state-tracking.ts` keeps importing the
  helper through its lazy `require('./step-commit')` (cycle: step-commit
  already imports this module).
- D10 — `held-files.ts` keeps printing `readLiveHeldFiles().lines` — every
  entry's full line — unchanged. Its header comment gains one line noting
  the automatic points print the grouped form.
- D11 — `invoke-contract.md`: the held sentence (line ~120) is updated so
  the automatic points print the grouped live list (one line per
  reason/step/skill group, ` (missing)` lines shown once) and
  `bun .claude/hooks/scripts/held-files.ts` prints every path's full line,
  silent when empty. That is the only doc affected.
- D12 — Named limit kept verbatim: reasons carrying error text
  (`freeze failed: <error>`, `<reason>; enumeration failed: <error>`) can
  make one group per distinct error; output grows with distinct groups plus
  newly missing paths, not with paths inside a group; no ceiling claimed.
- D13 — The `missing_at` value on entries returned by `readLiveHeldFiles`
  is authoritative: a first-read missing marker appears in `entries` even
  though the stored record gains `missing_at` only inside the mutation.
  `renderHeldPrint` keys off the returned entry's `missing_at` field, not
  off a second state read (pure helper, no I/O).

## Read-first

- `brief.md`, `design.md` (this leaf folder) — authoritative.
- `docs/reference-index.md` → `.claude/hooks/AREA.md`,
  `.claude/workflow/AREA.md` for area orientation (read on demand).
- `.claude/hooks/infrastructure/step-commit.ts` (lines ~595–694:
  `readLiveHeldFiles`, `LiveVerdict`, the full-line format).
- `.claude/hooks/infrastructure/hook-state-core.ts` (~665–678:
  `HeldFileEntry`, `held_files` map, `missing_at` shown-once semantics).
- `.claude/hooks/infrastructure/hook-state.ts` (~234: re-export site).
- `.claude/hooks/userprompt/userprompt-controls.ts` (~192, ~282, ~329–342:
  the two checkpoint print sites and `drainCompletionNotices`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (~996–1016:
  `takeCompletionNotices`, lazy require).
- `.claude/workflow/scripts/advance-phase.ts` (~1010–1035: print loop in
  the `advanced` branch).
- `.claude/hooks/scripts/held-files.ts` (reader, stays on `.lines`).
- `.claude/workflow/orchestrator/invoke-contract.md` (~120: held sentence).
- Tests: `.claude/hooks/tests/held-files.test.ts`,
  `.claude/hooks/tests/checkpoint-skip.test.ts` (C6 block ~748),
  `.claude/hooks/tests/step-commit-baseline.test.ts` (C3b ~340),
  `.claude/hooks/tests/harness/temp-project-root.ts`.
- `learnings/LESSONS.md` — relevant lessons applied below: leaf artifacts
  write to the registered checkout's issues tree (this file lives there,
  not the worktree); `bun test` needs `./` prefix on test paths;
  `Test-Change:` trailers are single-line per touched test file;
  `bun test` never runs process exit handlers (cleanup via `afterAll`,
  already the file convention).

## Interfaces

```ts
// step-commit.ts
export type LiveHeldEntry = HeldFileEntry & { path: string };
export function renderHeldPrint(entries: readonly LiveHeldEntry[]): string[];
// readLiveHeldFiles() returns { entries: LiveHeldEntry[]; lines: string[] }

// hook-state.ts
export { readLiveHeldFiles, renderHeldPrint } from './step-commit';
export type { HeldEntryInput, LiveHeldEntry } from './step-commit';
```

Consumers of `readLiveHeldFiles().entries`: `held-files.test.ts`
(`liveHeld()` helper) — type widens, no callsite change needed.

## File/criterion checklist

All units are serial: U2–U4 change callsites that consume the interface U1
introduces, and U2/U3/U4 each own a distinct test file. Each wave holds one
unit → serial-solo run: A implements the plan itself (implement-issue rule).

### U1 — helper, entry type, facade re-export (proves criteria 1, 2, 3, 4 core)

Owns:
- `.claude/hooks/infrastructure/step-commit.ts` — `LiveHeldEntry`,
  `renderHeldPrint`, `readLiveHeldFiles` return type.
- `.claude/hooks/infrastructure/hook-state.ts` — re-exports.
- `.claude/hooks/tests/held-files.test.ts` — new grouped-print block:
  - grouped invariance: state of N paths in one `(reason, step, skill)`
    group under `seed/` plus one path in another group; assert
    `renderHeldPrint(liveHeld().entries)` for N=3 and N=318 both give the
    same held-line count (group line + singleton full line + reader line),
    with the group line `held: <reason> — 3 paths under seed (step …)` /
    `— 318 paths under seed (step …)`.
  - notice-drain grouped print: same 318+1 state plus a pending
    `retired_completion_notices` record → `takeCompletionNotices(SESSION)`
    returns notice + group line + singleton + reader line, one `held:`
    group line with `318 paths under seed`.
  - singleton + no-reader-line: one seeded path → notice drain returns
    notice + exactly the today's-format full line (contains
    `commit <key>`), no `held-files.ts` mention.
  - no-shared-folder group: two paths in disjoint dirs (and/or a repo-root
    pair) sharing the key → `held: <reason> — 2 paths (step …, skill …)`
    with no ` under `.
  - missing pair: seed 4 paths under `miss/` plus one other path; delete
    two untracked; first `liveHeld()` marks both `missing_at` →
    `renderHeldPrint` emits two full ` (missing)` lines (never folded into
    the group count of the surviving two), and a second `liveHeld()` read
    drops them (existing pruning).
  - reader unchanged: same 318+1 state → `bun held-files.ts` prints every
    full line (count of `held:` lines = 319, singleton path and a seed
    path present), and no `full list:` line.
  - empty: `renderHeldPrint([])` → `[]` (and existing C6 assertions stand).

### U2 — checkpoint print sites (proves criteria 1, 2 at points 1–2)

Owns:
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint`,
  `handleCheckpointOverride`.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — one new test beside C6:
  seed 3 files under `checkpoint-hold/` same key + 1 singleton different
  key; APPROVE output contains `3 paths under checkpoint-hold`, the
  singleton's full line, `held-files.ts`; after resolving those holds,
  re-seed a 2-path group, `CHECKPOINT OVERRIDE: SKIP` output contains
  `2 paths under checkpoint-hold` and `held-files.ts`. Existing C6
  empty-list part already covers criterion 4 at both points.

### U3 — notice drain print site (proves criteria 1, 2, 4 at point 3)

Owns:
- `.claude/hooks/infrastructure/hook-state-tracking.ts` —
  `takeCompletionNotices` grouped append.
- No separate test file: covered by U1's new `held-files.test.ts` drain
  tests (its natural test file). Listed as its own unit for ownership of
  the production file only.

### U4 — advance-phase print site (proves criteria 1, 3, 4 at point 4)

Owns:
- `.claude/workflow/scripts/advance-phase.ts` — print loop.
- `.claude/hooks/tests/step-commit-baseline.test.ts` — new test beside
  C3b: advance `par-phase` with a 3-path group under `out-grp/` (same key)
  + one singleton (different key) + two deleted untracked siblings under
  `gone/` (same key): stdout contains `3 paths under out-grp`, the
  singleton's full line, two ` (missing)` lines, `held-files.ts`; a second
  advance (or a fresh read) shows neither missing path. New empty-list
  test: advance with empty `held_files` → stdout has no `held:` line.
- `.claude/hooks/scripts/held-files.ts` — header comment line only.
- `.claude/workflow/orchestrator/invoke-contract.md` — held sentence.

## Criterion → proof map

| Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 checkpoint (approve+skip), notice drain, advance | emitted `additionalContext`/stdout lines on real hook spawns and in-process drain | `bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts` and `held-files.test.ts` / `step-commit-baseline.test.ts` | minutes | any change to print helper, callers, or line format |
| 2 lone path, no reader line, no shared folder | rendered lines at drain + helper | `bun test --isolate ./.claude/hooks/tests/held-files.test.ts` | seconds | format decisions D5–D7 |
| 3 missing pair shown once | `missing_at` on entries, ` (missing)` lines, gone on second read | `bun test --isolate ./.claude/hooks/tests/held-files.test.ts` (advance point also in `step-commit-baseline.test.ts`) | seconds | liveness/prune or grouping changes |
| 4 empty list silent | `[]` return, no `held:` in outputs | same files; existing C6 checkpoint-empty + new advance-empty | seconds | print call wiring |
| 5 reader full list | reader script stdout, one line per entry | `bun test --isolate ./.claude/hooks/tests/held-files.test.ts` | seconds | reader script or `.lines` changes |

Conditions check against the criteria: (a) missing entries must never join
a group — break: delete the `missing_at` check in `renderHeldPrint` →
missing-pair and 318-group tests fail (group count swallows the missing
paths, ` (missing)` lines vanish); (b) a lone path keeps today's full line
incl. `commit <key>` — break: render groups without the path/commit fields
→ singleton assertions fail; (c) reader line appears iff a multi-path
group exists — break: unconditional append → singleton/no-group tests
fail; break: never append → 318 test fails; (d) no-shared-folder group
prints count with no folder — break: print ` under ` unconditionally →
disjoint-dir test fails; (e) empty list prints nothing — break: emit
reader line on empty → empty tests fail. Each is shown red at planning by
a temporary violating edit, discarded before the test commit, with output
recorded below.

## Red-first notes (recorded during plan.synthesis)

The planned tests were written, then the product change was applied
uncommitted so each condition break could be shown red; the tests are
committed first on the leaf branch, product second.

Intended red before product code (`bun test --isolate
./.claude/hooks/tests/{held-files,checkpoint-skip,step-commit-baseline}.test.ts`,
check `held-print-summary-tests-red2`):
- held-files.test.ts: `SyntaxError: Export named 'renderHeldPrint' not
  found in module '.../hook-state.ts'` — helper does not exist.
- checkpoint-skip.test.ts new test fails: approve output prints the old
  flat list (no `held: ... — 3 paths under checkpoint-hold` line).
- step-commit-baseline.test.ts new test fails: advance stdout prints
  `held: commit pending at phase close — out-grp/one.md ...` per-path
  lines instead of the group line.

Discarded-break reds, each a temporary edit of `renderHeldPrint` reverted
immediately after (`bun test --isolate ./.claude/hooks/tests/held-files.test.ts
-t <name>`):
- Condition (a) — missing joins a group (removed the `missing_at` skip):
  check `break-missing-joins-group`, C3 fails — `heldLines` length 2
  instead of 4; the four same-key entries collapsed into `4 paths`
  (asserted absent) and the ` (missing)` lines vanished.
- Condition (b) — singleton grouped like others (removed the
  `item.length === 1` branch): check `break-singleton-grouped`, C2 fails —
  `held: overlapping dispatch — 1 paths under lone ...` instead of the
  full `commit lone-key` line.
- Condition (c) — reader line unconditional: check
  `break-reader-line-unconditional`, C2 fails — `held-files.ts` present on
  a lone-path drain.
- Condition (d) — ` under ` printed with a fabricated folder: check
  `break-no-folder-clause`, C2 fails — `— 2 paths under root` instead of
  the bare count.
- Condition (e) — empty prints nothing: the `full list:` line is only
  appended when a group collapsed, so an empty input returns `[]`; the
  unconditional-append break above also covers this surface (the lone
  path's drain would have carried it, and the empty-input assertion
  `renderHeldPrint([]) → []` fails identically).

Post-break green: check `held-print-summary-tests-green3` — 48 pass,
0 fail across the three files.

## Doc checklist

- `.claude/workflow/orchestrator/invoke-contract.md` — held sentence (D11).
- `.claude/hooks/scripts/held-files.ts` — header comment (D10).
- No other agent or human doc is affected: `admin-project-status/SKILL.md`
  already names the reader and stays (design exclusion); AREA.md files
  describe modules, not this output form.

## Notes for review

- Brief/design agreement: none found; design wins where phrased tighter
  (entry type carries `path` — already true at runtime, now typed).
- 318-path tests write 318 real files and run two real git calls inside
  `readLiveHeldFiles`; that is the real boundary, seconds-scale.
- No model choice, no outside call, no credentials — `env_names` is empty;
  `akrogon status` shows no `Missing:` lines.
