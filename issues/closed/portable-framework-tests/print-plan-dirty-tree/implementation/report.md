# Implementation report: print-plan-dirty-tree

Serial-solo run (one unit in plan.md); A implemented the leaf itself, no workers.

Base: `048383df93` (`AKROGON_BASE`, current `origin/main`; rebase was a no-op — branch already on tip).
Committed head: `089e6dee62`.

## Changed files

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `ReplayConsumerOptions` gains `allowDirtySource?: boolean` (absent = refuse); the `git status --porcelain` throw is skipped only when the option is `true`. Nothing else in the builder touched.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — the `main` print-plan branch's `createReplayConsumer(scratchDir)` now passes `{ allowDirtySource: true }` (:2437); the other three call sites (:1578 replay, :2192 trial `{ revision }`, :2336 record-snapshot) unchanged; header comment now names refusing modes (replay + trial, exit 2, provenance reason) and states `--print-plan` does not refuse.
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — one case `allowDirtySource builds a consumer from a dirty source at committed bytes` (plan-committed at `dc90acad5d`, `Test-Change:` trailer; amended trailer `dc90acad5d`).

## Commits

- `dc90acad5d` test: option case red-first (`Test-Change:` trailer).
- `089e6dee62` feat: option + print-plan call site + header comment.

## Commands run

- `akrogon run-check --name allowdirty-red -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts -t "allowDirtySource builds a consumer"` — planned red at plan time: exit 1, `dirty-worktree` thrown at satellite-replay-consumer.ts:185. `check allowdirty-red: 1` (check-allowdirty-red-1794607291781-2120314.log).
- `akrogon run-check --name consumer-tests -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` — exit 0, 10 pass including the option case and the unchanged refusal case. `check consumer-tests: 0` (check-consumer-tests-1794607377733-2205540.log).
- `akrogon run-check --name refusal-case -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts -t "dirty worktree throws"` — exit 0, default refusal holds. `check refusal-case: 0` (check-refusal-case-1794607403417-2226879.log).
- `akrogon run-check --name header-doc -- sed -n '20,30p' .claude/workflow/scripts/run-satellite-live-replay.ts` — header names replay + trial refusing and `--print-plan` not refusing. `check header-doc: 0` (check-header-doc-1794607403863-2227267.log).
- `akrogon run-check --name callsite-pin -- grep -n 'createReplayConsumer(' ...` — exactly one call carries `allowDirtySource` (print-plan :2437). `check callsite-pin: 0` (check-callsite-pin-1794607404532-2227744.log).
- Dirty clone setup: `git clone --shared /home/ivan/Work/infra/tamdoma/framework $SCRATCH/repo`, `checkout --detach 089e6dee62`, `bun install --frozen-lockfile --backend=copyfile`, then `sentinel-print-plan.txt` untracked, one line appended to `README.md` and `.claude/README.md` (` M .claude/README.md`, ` M README.md`, `?? sentinel-print-plan.txt`).
- `akrogon run-check --name print-plan-dirty -- sh -c "cd <clone> && bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts -t 'print-plan builds the recorded research inputs before planning'"` — exit 0, 1 pass in 15.4s on the dirty clone (test spawns the driver; `--print-plan` exit 0, prints the phase plan, scratch consumer released). Wall time ~15 s. `check print-plan-dirty: 0` (check-print-plan-dirty-1794607441607-2260247.log).
- `akrogon run-check --name replay-refusal -- sh -c "cd <clone> && bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir \$TMPDIR/ppdt-evidence-replay"` — exit 2, stderr `dirty-worktree: refusing to build a replay consumer from an uncommitted tree:` with the three status lines; no evidence dir/consumer created. `check replay-refusal: 2` (check-replay-refusal-1794607449873-2272246.log).
- `akrogon run-check --name snapshot-refusal -- sh -c "cd <clone> && bun ... trial --record-snapshot --evidence-dir \$TMPDIR/ppdt-evidence-snap2"` — exit 2, same refusal; `$TMPDIR/ppdt-evidence-snap2/consumer` absent (`freshEvidenceDir` creates the dir, refusal precedes the consumer build). `check snapshot-refusal: 2` (check-snapshot-refusal-1794607453073-2274134.log).
- `akrogon run-check --name conflict-error -- sh -c "cd <clone> && bun ... --print-plan --fixture-root /tmp/fx"` — exit 1, input conflict still an error on a dirty tree. `check conflict-error: 1` (check-conflict-error-1794607453418-2274600.log).
- `akrogon verify` in the leaf worktree on `089e6dee62`: `verify leaf 089e6dee6265056aa00c15dc78019f735c2d8776: green` (setup + cheap check logs kept as check-setup-1794607458300-2276383.log / check-cheap-1794607483587-2276383.log; cheap wall ~4 min).

## Done-criteria proof

- C1 (print-plan exits 0 + prints plan on the named dirty tree): PASS — `print-plan-dirty` run on the `--shared` clone of `089e6dee62` dirtied with the sentinel + modified `README.md` + modified `.claude/README.md`. Other input errors stay errors: `conflict-error` exit 1.
- C2 (replay + snapshot recording still refuse before any consumer; direct call without option still throws): PASS — `replay-refusal` exit 2, `snapshot-refusal` exit 2 with `consumer/` absent, `refusal-case` unit test green (call without the option throws `DirtyWorktreeError` naming the status lines).
- C3 (header comment names refusing modes and print-plan's exemption): PASS — `header-doc` shows the new comment.

## Refresh record

Fetch + `git rebase origin/main` before first unit and after commits: already on current tip, no rebase applied. Prior and new base `048383df93`; prior head `dc90acad5d`, final head `089e6dee62`.

## Limitations

- The dirty-clone proof setup (clone, install, dirty files) is an ad-hoc verifier step, not a committed test, per plan.md/design.
- With `allowDirtySource`, dirty edits to `TRAP_SOURCE` or the fixture network reach the print-plan consumer while it is labelled with HEAD's revision — recorded in design; print-plan writes no recorded evidence, only stdout.
- ~40 other callers/capture scripts do not pass the option; behavior unchanged (default refuse).
