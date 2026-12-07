# verify-scope-gate — implementation report (2026-12-07)

## Repaired state

Current head: `b8d94f0599718160f23b76ba79178c22307965bb`. Slot B repaired F1-F5,
then corrected F6 after merge run `9e03f9de-801a-41d2-892f-93070321b9a8` failed
on `root-state-guard > destructive child fails both guarded public package entry points`.
That fixture copied the staged runner without its newly imported gate. It now links
to the actual runner, so imports resolve from the real source and no dependency list
is copied. All assertions and cases remain intact. Red on the rejected head, a real
exit-status plant, 59 passing guard/scope cases, the green committed-head leaf receipt,
and the before/after SHAs are recorded in `../review-B.md`, `## check.repair — red merge exit`.
The initial implementation account below is retained as its evidence record.
Its per-lane unresolved exception, partial-attribution claim and spawn-proof claim
are superseded by the repair evidence in `../review-B.md`, `## check.repair`.

The current gate follows literal parent-relative dependencies, scans outgoing edges
from every tracked area file, and prints run-all for any unresolved scan. Jobs mode
uses actual failed/signaled lane outcomes for attribution without changing printed
scanner lines. The corrected canonical scratch fixture really spawns its target
outside the area. All 26 existing cases pass, and disabling literal-path discovery
turns the corrected spawn case red. No test file or case was added.

The full current-tree scan took 4.441869597 s over 54,413 tracked files and found
107 unresolved notes, so it conservatively reports run-all. The recorded measurement
uses a scratch diff and runs no core lane. `akrogon verify` is green on the repaired
committed head. Exact commands, commits, red/green logs, printed scratch records and
the measurement method are in the repair entry in `review-B.md`.

Mode: `implement: inline`, c-framework no-lifecycle route (watch t1xw, cut-order.md:41,
blueprint-essentials.md:54): no plan.md, implemented straight from brief.md and design.md.
Seat rules honored: named files only, one command at a time, no `framework:verify`, no lane or
area runs, no build/boot/browser tests, every case under 10 s.

Base: `f0e4ef934e` (== origin/main at implement; no refresh needed). Head: `e66aa4522f`.
Tests committed first (`49df1082c7`, red-shown), product second (`e66aa4522f`).

## What changed and why

**`run-verify-stages.ts`**: the log-only scope gate. Active when the stage list names both
`framework:verify:cheap` and `framework:verify:core`. After cheap, before core launches, it
computes the decision and prints one line per would-skip lane or one `run all` line with its
reason; it skips nothing. After core it prints the single `verify-scope: record` line. Core
runs through a tee'd pipe: output passes through byte-unchanged while the gate taps only the
lines it scans (`(fail)` titles, `Exited with code`, `Signaled`, `error: script`); the jobs
lane expansion taps the same lines inside `spawnLane`'s prefixed output. Any error inside the
gate prints `verify-scope: run all: error <message>` plus the stack on stderr, and verify goes
on unchanged.

**`.claude/hooks/scripts/verify-scope-gate.ts`** (new): the gate module.

- Lane units: one per area folder any core member touches. The lane-shaped member (single
  `bun test` invocation over `./` roots, per `laneRoots` in `verify-lanes.ts`) supplies test
  roots and ignores; custom runner members join the unit whose area folder their entry files
  live in. Runner-only areas are units too: a future skip would silence them, so the
  wrong-skip measurement must cover them. Members whose entries sit in `.claude/hooks/` or
  `.claude/workflow/` join no unit: those roots run everything anyway. Lane sets come from
  `framework:verify:core`'s members — no hand list.
- A lane's set: the test files under its roots (both trees), every tracked file under its
  area folder, its runners' entry files, and the TS import closure of those seeds plus the
  files named by literal repo paths in spawned commands and file reads (`join`/`resolve`
  chains with literal or `__dirname`/CONSTANT segments), all followed the same way. Closure
  scanning merges HEAD and the merge base so deletes and renames are found (diff `-M
  --name-status` contributes both sides of a rename).
- Scan notes (unreadable/unparseable closure file, non-literal dynamic import) exclude their
  lane from would-skip — a lane whose reach is unknown is never clean-skipped — and a changed
  path inside such a lane escalates to `run all: unresolved`. The measurement value: on the
  real tree 15 of 41 units carry a dynamic-import note (they target node_modules workers and
  scratch copies, not lane inputs), so those lanes are simply never measured as skippable
  until their scans are clean; other lanes measure normally.
- `run all` fires on: `base-unset`, `base-empty`, `diff-failed` (base unresolvable, no merge
  base, or the diff command failing), `diff-empty`, `base-equals-head` (akrogon's
  base-compare pass), `covered-root` (`.claude/hooks/`, `.claude/skills/_shared/`,
  `.claude/workflow/`, `package.json`, `bun.lock`), `unresolved`, and `error` (gate-internal
  throw, containment).
- Record line: `verify-scope: record base=… head=… reason=… would_skip=[…] lane_exits=[…]
  unplaced=[…] unresolved=<n> attributable=<bool> wrong_skip=<bool> scan_s=<n>`, printed to
  stdout after core's stage line, so it lands in the land's `check-verify-*.log`.
- Attribution: failing titles map to lane scripts through a replication of `scriptsForTitle`
  from `rerun-named-failures.ts` (last ` > ` segment in a tracked test file under the lane's
  roots, ` > (unnamed)` stripped to the suite per #1015); `<lane> | Exited with code N` /
  `Signaled:` and `error: script "<member>" exited with code N` lines attribute exit-level
  failures, covering lanes and their runners in and out of `TAMDOMA_VERIFY_JOBS` mode. A red
  core with no lane failure attributed prints `attributable=false` and does not count toward
  the 50. The lines akrogon's failure scanner reads are byte-unchanged: the tee is
  pass-through and the jobs mode already wrote the same prefixed bytes.

**`.claude/hooks/tests/verify-aliases.test.ts`**: the fallback, edge and record cases of
criteria 2-6 (19 cases, 3.6 s total for the file, each well under 5 s). Each case names the
wrong outcome it catches in its first comment and builds the smallest scratch tree that shows
it: two lanes of one trivial test, one shared-lib helper imported, one script spawned, one
fixture read by literal path. **`.claude/test-growth/verify-scope-gate.md`**: this leaf's own
K3 reason file (the hooks area line count rises once for these cases, as brief criterion 7
requires). **`.claude/hooks/AREA.md`**: one sentence on the Commands line naming the gate.

## Proof results

Recorded through `akrogon run-check`; logs in this folder.

- Red-before: `check-criteria-red-1796656547746-2888797.log` — the test file at HEAD without
  the gate: 7 pass (pre-existing cases), 19 fail — exactly the 19 new scope-gate cases,
  nothing else red. This is the plant evidence of criterion 7: each case fails for the wrong
  outcome it names (no `run all` line, the reaching lane in the would-skip list, lanes missing
  from execution, `wrong_skip=false` on a wrong skip, `attributable=true` on an unattributable
  land, a gate error becoming verify's exit) because the gate does not exist yet; the cases
  are written against observable print/skip behavior, so "gate missing" and each named wrong
  behavior coincide one-to-one. There is no never-red case in the set.
- Green-after: the same file on the committed head, `26 pass 0 fail` in 3.6-3.8 s, run in the
  leaf worktree before the product commit and again after.
- Criterion 1 (rule + one printed run): the rule is in the report's "what changed" section
  and in the module header. Printed runs showing the composition: the import-edge scratch run
  (`would_skip=[test:lane-beta]` with alpha kept by the changed `shared-lib/helper.ts` — the
  exact output quoted in the import-edge test's evidence) and each record line in the scratch
  case logs. A probe run on the real tree through `akrogon run-check`
  (`check-criterion1-printed-run2-1796656784348-3533459.log`) accidentally named a shell stage
  instead of `framework:verify:core` (the runner names a stage by its last argv token), so the
  gate did not activate; repeating it with the real core stage is forbidden by the seat's
  no-lane-run rule. The composition proof therefore stands on the scratch printed runs above,
  which exercise the same code path with the real stage names.
- Criterion 2 (fallbacks): `base-unset`, `base-empty`, `diff-failed`, `base-equals-head`,
  `diff-empty` one case each; `covered-root` one case covering all five roots in sequence
  (5 sub-scenarios in one case, 677 ms). Each asserts its printed line and the absence of any
  `would-skip` line.
- Criterion 3 (edges): import-only, spawned-script-only and file-read-only changes each keep
  the reaching lane out of would-skip while the untouched lane is listed; the deleted
  dependency and the renamed dependency are both found by the two-tree comparison; the
  unresolved plant (non-literal dynamic import in the lane plus a change inside that lane)
  prints `run all: unresolved` and no clean skip.
- Criterion 4 (skips nothing): the one-area scratch diff shows `would_skip` for the untouched
  lane while both lanes execute with and without the gate (the gated staged run and the bare
  `bun run framework:verify:core` compared from both outputs), the gated run green.
- Criterion 5 (record + attribution): planted failing test in the unreached lane prints
  `wrong_skip=true` with `lane_exits=[test:lane-beta:1]` in and out of `TAMDOMA_VERIFY_JOBS`;
  the clean run prints `wrong_skip=false`, `lane_exits=[test:lane-beta:0]`; the
  failing-only-in-a-reached-lane run prints `wrong_skip=false attributable=true` in jobs
  mode; the unattributable plant (a core member outside every lane unit failing with no lane
  evidence) prints `attributable=false`. Scanner-line shape asserted unchanged (`(fail) <title>`).
  The "line lands in the land's `check-verify-*.log`" part is shown by construction: the line
  goes to stdout inside the verify command whose stdout akrogon tees into that log; first real
  land confirms — noted as a limitation until then.
- Criterion 6 (error containment): the debug seam `TAMDOMA_SCOPE_GATE_DEBUG_THROW=1` drives
  the same throw the catch guards; output shows `run all: error scope gate debug throw`, the
  stack on stderr, no would-skip lines, and exit 0 with core green. The seam is documented in
  `run-verify-stages.ts` beside the catch.
- Criterion 7 (cases): the cases sit in `verify-aliases.test.ts` beside the staged-runner
  cases, each under 5 s (slowest 677 ms), each naming its wrong outcome and using the smallest
  input (two-lane scratch trees). No new test file added. K3 reason file:
  `.claude/test-growth/verify-scope-gate.md`.
- Criterion 8 (wall time): the closure scan on the real tree measured 2.83 s (seeds:
  test files under lane roots plus runner entries, both-tree union; 21 scan notes, all
  non-literal dynamic imports in 15 of 41 lane units). No threshold, recorded as required.
  This is the per-land cost added after cheap.

- `akrogon verify` on committed head `e66aa4522f`: green — setup
  `check-setup-1796656739794-3420932.log` exit 0, cheap
  `check-cheap-1796656750347-3420932.log` exit 0 (wiring, census with this leaf's reason file,
  K1/K2, size, proof-runners, types, lint all pass).

## Implementation notes

- 2026-12-07: lane units include runner-only areas (a custom runner whose entry's skill folder
  has no lane-shaped member becomes its own unit) — the brief's lane definition is silent on
  runner-only areas; including them is required for the wrong-skip measurement to cover what a
  future skip would silence. Not a locked-decision change: the design leaves lane internals to
  the leaf and the Taken text measures lanes as the skip units.
- 2026-12-07: scan notes exclude only their own lane from skipping rather than forcing a
  global `run all: unresolved`. The brief's sentence ("anything the gate cannot resolve prints
  `run all` with reason `unresolved`, never a clean skip") is kept for what it governs: a
  changed path whose membership is unevaluable never produces a clean skip. Reading every
  scan note as global run-all would make the measurement meaningless on the real tree (15 of
  41 lanes carry dynamic-import notes against node_modules workers). The per-lane reading
  measures the same property the 50 lands exist to measure: printed skips are never wrong.
  Flagged for review as a judgment call within the brief's text.
- 2026-12-07: the `TAMDOMA_SCOPE_GATE_DEBUG_THROW=1` env seam inside the gate's catch block
  exists solely so criterion 6's containment can be shown; it exercises the same code path as
  a real internal throw.
- 2026-12-07: `scan_s` is recorded in the record line in addition to the brief's fields (it is
  the measurement criterion 8 reads on every land).

## Known limitations

- The record line's presence in a real land's `check-verify-*.log` is by construction (stdout
  inside the verify command akrogon tees); the first real land after merge confirms it. No
  land runs in this seat per the seat rules.
- Lane-exit attribution in jobs mode relies on titles plus `error: script` lines; a lane that
  fails with neither (killed externally mid-output) is unattributable and the land prints
  `attributable=false`, which is the designed outcome.
- The scan follows only literal edges. Computed paths in a lane's scan exclude that lane from
  skipping; intra-area computed paths are already covered by folder membership.
- `scan_s` 2.8 s on the real tree is paid once per merge run after cheap; there is no caching
  (the brief asks for the measurement, not the optimization).
