# Issue-Master Handoff — 2026-08-07 — session 7

Control root: `D:/Code/Tamdoma/tamdoma-framework` (workspace `wJ`, issue-master pane `wJ:p1`, session `6b1c4cd9-4828-43ec-a547-12b909df057b`). Supersedes session 6's handoff (deleted in this commit). Session 7 operated under the session-6 grants carried through the operator's "resume control-root work" instruction: standing issue-movement delegation (stall kicks, block-resolution dispatch, evidence-consistent grill answers) and the merger-tab unpark ownership. All grants are session-scoped — re-confirm before assuming any. Not granted: park-release phrase, `Release the staged merge plan.`, or the skill-internal session switches. No merger tab exists in `wJ` yet.

## Board (fresh-read before acting: `bun issues/.scripts/lifecycle.ts status-read issue <slug>`)

As of writing (~13:55Z): render-behavior-unverified and park-shape-unsatisfiable both `D-merge → merge.park`, verdicts merge-ready on both slots. csp-contract-drift, export-schema-unvalidated, output-declaration-unrepresentable, unit-execution-mandate-overreach all `C-fix → repair.execute` (driver-cycled; pA/pB/pK/pN working). producer-regeneration-erasure `C-ready → check.review`, second round running on both slots (`wJ:pH`, `wJ:pQ`). intra-phase-dependency-undispatchable `I-ready → implementation.execute` running long on `wJ:p9` (subagent implementing in the worktree). transport-auth-conflation `I-ready → fidelity.operator-direction`: audit attempt 3 returned `drift` (block-71508767 resolution widened planning-pinned surfaces); the `wJ:pR` grill was answered `1-B` — keep `env-resolver.ts`/`github-rest.ts` byte-unchanged, narrow D14's typecheck rooting, bounded-baseline precedent cited — answer consumed, pR working; expect implementation re-synthesis then a fresh audit. Verify the recorded direction before treating the step complete.

Tabs/panes unchanged from session 5/6: t6/p6/p9 (intra-phase-dependency-undispatchable), t7/p7/pA (csp-contract-drift), t8/p8/pB (export-schema-unvalidated), t9/pD/pK (output-declaration-unrepresentable), tA/pE/pM (park-shape-unsatisfiable), tB/pF/pN (unit-execution-mandate-overreach), tC/pG/pP (render-behavior-unverified), tD/pH/pQ (producer-regeneration-erasure), tE/pJ/pR (transport-auth-conflation). Verify against live `herdr agent list`. `wM` is a second ISSUE-MASTER workspace, not a merger.

## Session-7 actions of record

1. Answered the transport-auth-conflation operator-direction grill on `wJ:pR` with `1-B` (evidence: `implementation/a.md` fidelity-audit attempt 3; precedent: park-shape-unsatisfiable `1-A` and unit-execution-mandate-overreach block 8aaf1d68, both bounded-baseline resolutions declining scope expansion into unrelated pinned surfaces).
2. Recovered a silent-dispatch-omission (defect 3) after 13+ min of driver skipping tabs t8/tE while cycling others: guarded kicks `/consult-issue transport-auth-conflation slot a` → `wJ:pJ` (audit ran, verdict `drift`), `/check-issue export-schema-unvalidated slot a` → `wJ:p8`, `slot b` → `wJ:pB`. All verified working post-kick.
3. Fixed the watchdog-death machinery defect at source: `Get-CimInstance` process enumeration deterministically exceeds the 900 ms probe bound under load (two crashes this session; output with status 0 discarded solely for the timeout). Source commit `44d65e4` in `D:/Code/Tamdoma/tamdoma-issue-lifecycle` widens the bound to 5 s (retry preserved, self-test assertions updated, 8 suites green), deployed to 3 install roots, payload-refreshed into this repo.
4. Fixed `.claude/workflow/scripts/pull-init-issues-payload.ts` — it predated the sync CLI's command argument and failed with usage errors; now passes `payload-refresh`. Committed with the payload sync as `73583b66` (also stamped pending source-repo script updates: session-rotation-policy, run-status-transitions, merger-selection, and their self-tests).
5. Relaunched the watchdog twice (deaths at ~13:13Z and ~13:23Z pre-fix); current owner pid 38868 (started 15:30:11 local, post-fix code), liveness fresh. It is a harness-tracked background task of this session — relaunch on takeover.
6. unit-execution-mandate-overreach's operator-decision block 8aaf1d68 self-resolved on `wJ:pN` as `implementation-plan-amended` (bounded-baseline exception) without needing a grill answer; its re-audit came back faithful and execute completed into `C-fix`.

## Merge plan (unchanged lanes)

Deploy/review lane: csp-contract-drift → render-behavior-unverified → producer-regeneration-erasure → transport-auth-conflation (order load-bearing, all touch `.claude/skills/dev-cf-workers-deploy/**`). Validator lane: intra-phase-dependency-undispatchable → output-declaration-unrepresentable → park-shape-unsatisfiable → unit-execution-mandate-overreach. export-schema-unvalidated unconstrained. `gates.merge: operator-release` — nothing fires automatically. park-shape-unsatisfiable is parked merge-ready but its validator-lane predecessors are not at `D-merge`; hold it. When csp-contract-drift reaches `D-merge`: freeze the deploy-lane queue, create the merger tab in `wJ`, re-confirm the merger-tab unpark grant with the operator, then drive `/merge-issue <full-slug>` sequentially. `merge-drain.ts queue` listed render-behavior-unverified (releaseId queue-1143d867) before park-shape parked; regenerate before freezing.

## Machinery state

- Watchdog: pid 38868, post-fix code (5 s probe bound), session-7 background task — dies with this session.
- Driver: still the session-2 orphan (watch 100216 / worker 64240), diagnostics `issues/run/pair-orchestrator/d0o/20260807T093319238Z-0000100216.jsonl`, cursor ~d41. Dispatches sequentially with multi-minute cooldowns — give it ~8 min before diagnosing omission. Do not restart mid-flight without operator direction.
- Session-7 monitors (die with this session, re-arm on takeover): pre-existing board monitor (next_step transitions + pane settles) plus a scratchpad `board-watch.ts` (pi input-wait grill detection on all pi panes, liveness staleness >240 s, driver bench/error diagnostics). Several stale monitors from earlier sessions still fire duplicate liveness alarms — ignore alarms naming dead pids 21508/62156.
- Git: this repo `main` locally ahead of `origin/main` (~45+ commits); no push decision recorded. Source repo `tamdoma-issue-lifecycle` has uncommitted issue work plus unpushed machinery commits.
- Stamped `pane-send.ts` helper still absent; use the manual guarded send path (send-text → ANSI faint-aware verify → separate Enter).

## Known driver defects and recipes (cumulative)

1. **error-bench-deadlock** (seeded): `state-change-only` bench with settled panes → commit any control-root path outside `issues/open/` to trigger one-shot reverify.
2. **abandoned-delivery-selfblock** (NOT seeded): ≥2 `occupied-input` diagnostics with the driver's own invocation staged → ANSI-verify exact staged text → submit Enter only; empty composer = send nothing.
3. **silent-dispatch-omission** (seeded, in `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/`): recurred this session on tabs t8/tE. Driveable step, settled panes, live driver, no bench/diagnostics → triangulate per stall-triage, then guarded kick with the exact skill invocation. Allow ~8 min first — the driver's cooldown pacing looks like omission at 5 min.
4. Block-recovery re-dispatch can require the explicit block ID appended (`... block <id>`); the driver never supplies it. This session the driver's plain retries succeeded post-resolution, so treat the block-ID append as the recovery move after an observed refusal, not a default.
5. Recurring external blocker, not a driver defect: four pre-existing `issues/.scripts` compiler errors (ES2020 `String.replaceAll`, CommonJS `import.meta` ×2, `LoadOptions.maxAliases`) fail `hooks:typecheck`/`hooks:verify`. Operator precedent now applied three times (park-shape-unsatisfiable, unit-execution-mandate-overreach, transport-auth-conflation `1-B`): bounded-baseline exception, no scope expansion into pinned surfaces. A one-time machinery fix at the lifecycle-scripts source remains offered with no operator decision recorded.

## Immediate next steps for successor

1. Fresh-read all nine statuses; re-arm monitors; verify watchdog liveness (relaunch if dead — check `watchdog.lock/owner.json` pid against `tasklist`).
2. Verify transport-auth-conflation recorded the `1-B` direction and progressed to re-synthesis; if `wJ:pR` settled without a recorded direction, re-read the pane before any resend.
3. Watch the four `repair.execute` issues (csp-contract-drift, export-schema-unvalidated, output-declaration-unrepresentable, unit-execution-mandate-overreach) and producer-regeneration-erasure's second review through the driver; kick only per the defect-3 recipe with the ~8 min allowance.
4. intra-phase-dependency-undispatchable's execute on `wJ:p9` is long-running; check its worktree diff before assuming a stall.
5. When csp-contract-drift reaches `D-merge`: regenerate `merge-drain.ts queue`, freeze the deploy-lane order, create the merger tab, and re-confirm the unpark grant before driving `/merge-issue`.
6. Seeds awaiting operator import in `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/`: `machinery-session-binding`, `error-bench-deadlock`, `silent-dispatch-omission` (now committed there or still uncommitted — verify).
