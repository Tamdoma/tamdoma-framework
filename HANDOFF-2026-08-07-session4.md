# Issue-Master Handoff — 2026-08-07 — session 4

Control root: `D:/Code/Tamdoma/tamdoma-framework` (workspace `wJ`, issue-master pane `wJ:p1`, session `7b2191a4-0fda-4660-b85a-926f9cc65b84`). Supersedes session 3's handoff. Operator directives inherited: all nine issues concurrent, watchdog + driver on by default, merge gate `operator-release`. Session-4 operator decisions: approved all nine planning syntheses (delivered as `approved, move the issue` to every slot-A pane); renewed the auto-answer grant (answer pane grills automatically with evidence; planning-synthesis-class approvals and merge release stay operator-owned). Both are session-scoped — re-confirm with the operator before assuming either.

## Board (fresh-read before acting: `bun issues/.scripts/lifecycle.ts status-read issue <slug>`)

As of writing: unit-execution-mandate-overreach and render-behavior-unverified at `I-ready → implementation.execute`; intra-phase-dependency-undispatchable, csp-contract-drift, export-schema-unvalidated, output-declaration-unrepresentable, park-shape-unsatisfiable, producer-regeneration-erasure at `I-synth → implementation.synthesize`; transport-auth-conflation at `I-draft → implementation.rebuttal.round2.classify`. No operator gate pending.

Tabs/panes unchanged from session 3: t6/p6/p9 (intra-phase-dependency-undispatchable), t7/p7/pA (csp-contract-drift), t8/p8/pB (export-schema-unvalidated), t9/pD/pK (output-declaration-unrepresentable), tA/pE/pM (park-shape-unsatisfiable), tB/pF/pN (unit-execution-mandate-overreach), tC/pG/pP (render-behavior-unverified), tD/pH/pQ (producer-regeneration-erasure), tE/pJ/pR (transport-auth-conflation). Verify against live `herdr tab list` labels; slot A claude session IDs rotate on driver clears — read from `herdr agent list`.

## Session-4 actions of record

1. Delivered all nine planning approvals via the guarded send path (send-text → faint-aware ANSI verify → separate Enter); all nine advanced into implementation planning.
2. Restarted the wJ watchdog as THIS session's background process after the session-2 orphan (pid 62156) died: new pid 21508, holds `issues/run/issue-master/d0o/watchdog.lock/owner.json`, liveness healthy. The watchdog is no longer session-orphaned; the driver still is (watch 100216 / worker 64240, session-2 orphans, sole lock holders — do not kill blindly, do not relaunch while alive).
3. Diagnosed and unstick-recovered four driver deadlocks (below). Seeded `error-bench-deadlock` into `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/` (operator-ordered).
4. Committed run-state bookkeeping several times (a8e6361b, 928a5158, d7d5f0ac, fcb5efb7) — doubling as the sanctioned bench-reverify trigger.

## Driver defects and recovery recipes (verified this session)

1. **error-bench-deadlock (seeded, lifecycle repo)**: transient command-error benches get `resumePolicy: state-change-only` with no cooldown retry (`retryable` only for "dispatch stopped without progress", `pair-orchestrator/pair-iteration-bench.ts:55`). A pair whose panes are settled at bench time deadlocks. RECOVERY: commit any control-root path outside `issues/open/` (run-state bookkeeping is the natural vehicle) — triggers the one-shot `reverify` resume (`pair-iteration-bench.ts:166`). Occurred 3× (unit-execution-mandate-overreach, render-behavior-unverified, park-shape-unsatisfiable); recovered each time.
2. **Abandoned-delivery self-block (NOT yet seeded — operator has not ordered it; suggested slug `abandoned-delivery-selfblock`)**: when `agent prompt` stalls (`agent_prompt_stalled`, pi produced no state change in 5000 ms) the invocation stays staged in the composer, and every later driver dispatch classifies its own leftover text as `occupied-input` (visible in the diagnostics stderr field) and re-benches forever; commit-reverify does NOT clear it. RECOVERY: confirm the diagnostics stderr shows `{"kind":"occupied-input","body":"<exact intended invocation>"}` at least twice, verify the staged line via ANSI read (exact text, no `[200~`, no faint), then `herdr pane send-keys <pane> enter` — submit only, never retype. Occurred once (export-schema-unvalidated, wJ:pB); recovered.
3. Driver `herdr pane read` calls fail intermittently under nine-pair load while identical manual reads succeed 5/5 — load-local to the driver process, root cause out of scope of the seed.

## Machinery state

- Watchdog: pid 21508, session-4-owned, healthy. If it dies (known risk: PowerShell claimant-probe ETIMEDOUT, session-2 defect, still open): kill dead-owner lock residue under `issues/run/issue-master/d0o/watchdog.lock/`, relaunch `bun issues/.scripts/issue-master-watchdog.ts` in background. NEVER touch pids whose command line points at `tamdoma-issue-lifecycle` (wC's machinery).
- Driver: session-2 orphan (watch 100216 / worker 64240), healthy, actively writing diagnostics to `issues/run/pair-orchestrator/d0o/20260807T093319238Z-0000100216.jsonl` (session-3 defect "0-byte diagnostics" cleared itself). Restarting it under a live session would also fix orphan ownership but risks the wake mis-rooting lock squat (session-2 defect 4, still open) during the gap — do not restart mid-flight without operator direction.
- Session-4 monitors (die with this session, re-arm on takeover): driver-event tail of the diagnostics jsonl (bench/resume/error narration), liveness.json staleness >240 s (watchdog-death alarm). Both fired correctly this session.
- Herdr library drift: the referenced stamped `pane-send.ts` helper does not exist in `issues/.scripts/`; use the manual guarded path.

## Operator-pending work

None. Next gates: implementation-synthesis fidelity audits auto-approve after the configured audit (`Authorize faithful implementation synthesis for execution.` is the only automatable approval phrase); dual merge-ready verdicts auto-advance to `D-merge`; merge dispatch stays operator-released.

## Immediate next steps for successor

1. Fresh-read all nine statuses; expect implement-issue executions in worktrees for the `I-ready` issues and new grills/permission dialogs — answer under a confirmed grant only (re-confirm; grants are session-scoped).
2. Watch the driver-event stream for the two defect signatures above; apply the matching recovery recipe.
3. Merge planning unchanged since session 2: validator lane (intra-phase-dependency-undispatchable → output-declaration-unrepresentable → park-shape-unsatisfiable → unit-execution-mandate-overreach), deploy/review lane (csp-contract-drift → render-behavior-unverified → producer-regeneration-erasure → transport-auth-conflation), export-schema-unvalidated unconstrained. Build evidence sets at D-merge, freeze the queue, wait for `Release the staged merge plan.`
4. Issue agents commit their own work; never sweep their modified files (`issues/open/**`) into issue-master commits — run-state commits stage `issues/run/` only.
5. `issues/open/for-later/` remains out of directive scope.
6. Seeds awaiting operator import in the lifecycle repo: `machinery-session-binding`, `error-bench-deadlock` (both uncommitted in `issues/open/`, matching convention).
