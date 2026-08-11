# HANDOFF 2026-08-11 session8

## Mission

One issue remains: csp-contract-drift. intra-phase-dependency merged this session. No standing release authority carries forward; `gates.merge: operator-release` (`issues/config.yaml`) still stands — on dual merge-ready, stage the frozen queue and obtain the operator phrase.

## Board (state at handoff, ~16:3xZ — fresh-read before acting)

| Full slug | Phase | Run status | Tab |
| --- | --- | --- | --- |
| csp-contract-drift | C-fix | `repair.execute` — second repair cycle dispatched to slot B after split verdict (`a: merge-ready`, `b: not-yet-merge-ready`) | wJ:tV (A wJ:p1A, B wJ:p1B) |

intra-phase-dependency: merged to main (merge commits `984dcd57`, `9cfb8ca3`; tip advanced past `0be0233d`); worktree deregistered, branch deleted, issue folder removed, broadcast sent; retired tab/panes/agents reaped; leftover disk directories deleted with operator approval. The merger pane self-advanced `merge.shared-logic-hold` → `merge.execute`, treating session7's re-driven `/merge-issue` as the release — recorded in its final report with the two-fresh-full-tier-runs ordering lesson (any rebase invalidates the recorded gate entry; record `hooks:verify` last, merge with no rebase after).

## Session8 Interventions

1. **Rotation**: driver and watchdog relaunched `--session-owner` for session `1cdf7eab`; cooperative handover retired both session7 predecessors cleanly.
2. **Machinery fix landed (pair-evidence-absent wedge)**: a transient Herdr registry blip during a phase-boundary clear (claude pane mid-`/clear` has no registered `agent_session`) benched csp-contract-drift as a non-retryable error bench, which `errorBenchHolds` releases only on a control-root HEAD advance — indefinite on quiet main. Fixed at source: `benchOnError` now grants `pair-evidence-absent` refusals the existing one-shot cooldown retry (`tamdoma-issue-lifecycle` commits `62cda06` fix + regression self-test proven to fail without it, `8a3a801` payload refresh). Deployed to 3 install roots; framework stamped via `payload-sync --into`. Immediate unblock was a driver restart (bench map is in-memory).
3. **Stamp-races-driver lesson**: `payload-sync --into` a repo with a live driver triggers the driver's source-reload, which can crash on a half-stamped tree (`pathContentDigest` export missing mid-copy). Recovery: wait for the stamp to finish, relaunch the driver. Prefer stamping while the driver is stopped.
4. **Split-verdict wedge recurred and remedied**: check cycle ended `a: merge-ready`, `b: not-yet-merge-ready` with `next_step` stuck at `check.review`; driver narrated "idle on stale step — both slot verdicts are recorded". Applied `bun issues/.scripts/lifecycle.ts status-write issue csp-contract-drift repair.execute`; driver immediately dispatched repair-execute to slot B. **Open machinery defect**: the reducer maps no settled split verdict to repair (`reducer-stage-policy.ts:263` area); fix deliberately deferred while the reducer is mid-drive on the live issue — land it after csp-contract-drift merges, with a regression self-test.
5. **Merger composer hazard**: wJ:p1P held a staged, unsubmitted `/merge-issue csp-contract-drift` (wrong phase). The `ctrl+u` clear was permission-blocked; any guarded pane-send clears the composer before staging, so it self-resolves on the next legitimate send — but verify the composer is clean before any manual Enter in that pane.

## Machinery State

- Driver and watchdog are session-owned by `1cdf7eab` and die/rotate with it. **Successor must relaunch both with `--session-owner`** (`pair-orchestrator.ts watch --session-owner --pause-file "$(herdr plugin config-dir tamdoma-issue-lifecycle)/pause.flag"` and `issue-master-watchdog.ts --session-owner`); cooperative handover handles live predecessors. The current driver runs the stamped code with the pair-evidence-absent fix.
- Merger: wJ:t13 / wJ:p1P, idle after the intra-phase-dependency merge; composer hazard above.
- Session-guarded monitors owned by `1cdf7eab` (csp verdict watch) retire with this session; the successor's driver plus stop-hook wakes cover the same signals.
- Pause flag absent. Stale transport-auth-conflation footprint row noise persists (`stale-merged-footprint` seed, source repo).

## Next Actions

1. Monitor csp-contract-drift's repair-execute to settle, then the fresh dual-slot check cycle. If a settled split verdict wedges `next_step` at `check.review` again, apply intervention-4's status-write remedy.
2. On dual merge-ready, stage and freeze the queue, print it, and obtain operator release (no standing authority).
3. After csp-contract-drift merges: land the reducer split-verdict routing fix (intervention 4) and consider making error benches release on lifecycle-state change generally; both with regression self-tests, source-first, then deploy + stamp.
4. Resolve recurring analyzer-config blocks `resume-source` on the `quality-config-sync` debt precedent.

## Environment Notes (carried forward, still true)

- Guarded pane-send: `echo '<line>' | bun D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/.scripts/pane-send.ts <pane-id> --enter`; composer clear grammar is `ctrl+u` (may be permission-blocked in auto mode — escalate to operator).
- This shell's `rg` replaces matched text with the literal string `ln` in output — use `grep` for evidence reads.
- Slot A pane scrollback truncates (~35 lines); recover from `~/.claude/projects/D--Code-Tamdoma-tamdoma-framework/<session-id>.jsonl`.
- `herdr agent start` can refuse a genuinely idle git-bash pane with `agent_pane_busy` indefinitely; manual in-pane launch + automatic detection is the proven fallback.
- Socket API on Windows: named pipe `\\.\pipe\` + `HERDR_SOCKET_PATH` value; raw `net.createConnection` fails ENOTSOCK.
- Background `sleep`-chained polls are blocked by the harness; use Monitor or `run_in_background` until-loops.

## Uncommitted Git State (operator-owned, do not commit)

Extensive operator-owned working-tree state remains (issue folders, `issues/run/` telemetry, config edits, and freshly stamped `issues/.scripts` updates from this session's payload-sync). Session8 commits touch only this handoff rotation.
