# Issue-Master Handoff — 2026-08-07 — session 3

Control root: `D:/Code/Tamdoma/tamdoma-framework` (workspace `wJ`, issue-master pane `wJ:p1`, session `eb0b09df-e572-4726-a1aa-1531b20d6236`). Supersedes session 2's handoff. Operator directives inherited: all nine issues concurrent, watchdog + driver on by default, merge gate `operator-release`. Session-3 operator grant, valid this session only and re-confirm with the operator before assuming it: full auto authority up to but excluding planning-synthesis approval and merge release ("full auto permissions all the way until the merge, except for the planning synthesis"). Under it I answered all pane grills automatically. No merge queue printed or frozen.

## Board (fresh-read before acting: `bun issues/.scripts/lifecycle.ts status-read issue <slug>`)

As of writing, EIGHT issues are at `P-synth → planning.approve` (operator gate): intra-phase-dependency-undispatchable, csp-contract-drift, export-schema-unvalidated, output-declaration-unrepresentable, park-shape-unsatisfiable, unit-execution-mandate-overreach, render-behavior-unverified, transport-auth-conflation. producer-regeneration-erasure is at `P-synth → planning.synthesize` (in flow) and will join the approve queue. Briefs: `issues/open/<slug>/planning/plan.md`.

Tabs/panes (registry unchanged from session 2): t6/p6/p9, t7/p7/pA, t8/p8/pB, t9/pD/pK, tA/pE/pM, tB/pF/pN, tC/pG/pP, tD/pH/pQ, tE/pJ/pR in board order. Slot A claude session IDs rotate on driver clears — read from `herdr agent list`, never from this file.

## Session-3 actions of record

1. Answered five operator grills with evidence-verified recommended options: output-declaration-unrepresentable (wJ:pD, `1-A..4-A`), park-shape-unsatisfiable (wJ:pE, `1-A..4-A`), producer-regeneration-erasure (wJ:pH, `1-A..4-A` then follow-up batch `1-A, 2-A`), csp-contract-drift slot B pi grill (wJ:pA, `1-A` on partner-logo img-src). Every load-bearing claim was fresh-read against live code before accepting. These answers unblocked the whole board through synthesis.
2. Seeded `machinery-session-binding` into `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/` (operator-ordered): harness background machinery survives `/clear` as unowned orphans holding both per-workspace locks; successor can neither adopt, kill (classifier), nor relaunch (lock refusal). Import there via consult-issue when the operator wants it planned.

## Operator-pending work (the bottleneck)

Eight (soon nine) planning-synthesis approvals. Approval is operator-owned (`planning_synth: operator` gate). After approval the driver advances each issue into implementation planning.

## Machinery state

- wJ watchdog (pid 62156) and driver (watch 100216 / worker 64240) are ORPHANS from session 2 — detached but healthy, sole holders of their locks (`issues/run/issue-master/d0o/watchdog.lock/owner.json`; pair-orchestrator session lock). Do not kill blindly; do not relaunch while they live (lock refusal is correct behavior). See the machinery-session-binding seed for the systemic fix.
- If they die: relaunch `bun issues/.scripts/issue-master-watchdog.ts` and `bun issues/.scripts/pair-orchestrator.ts watch --pause-file "$(herdr plugin config-dir tamdoma-issue-lifecycle)/pause.flag"` as this session's background processes. Kill any dead-owner lock residue first; NEVER touch pids whose command line points at `tamdoma-issue-lifecycle` (wC's own machinery: watchdog 26068, driver 91952/68628 at last read).
- Session-3 monitors (die with session 3, re-arm on takeover): driver diagnostics tail (blind — see defect 1) and liveness.json staleness >240 s (the effective watchdog-death alarm).
- Auto-mode classifier blocks `taskkill`/`Stop-Process`/some pane sends from the issue-master session; `herdr pane send-text`/`send-keys` worked fine this session for grill delivery.

## Open defects (verified, unfixed at source)

1. **Active driver diagnostics file is 0 bytes** (`issues/run/pair-orchestrator/d0o/20260807T093319238Z-0000100216.jsonl`) — the live driver writes no events, so diagnostics-based monitoring is blind. Older run files have content. Undiagnosed; check whether the driver reopened its sink after the session-2 handoff.
2. **Machinery outlives its session** — seeded as `machinery-session-binding` in the lifecycle repo (supersedes session 2's ad-hoc "kill orphans first" guidance).
3. **Watchdog PowerShell claimant probe ETIMEDOUT** (session-2 defect 1) — still open in lifecycle repo, excluded from the seed above.
4. **Herdr plugin wake mis-rooting** (session-2 defect 2) — wake processes exec-rooted in the lifecycle repo can squat the wJ driver lock during driver gaps; a live wJ driver defends itself. Still open at plugin source.
5. **Driver cleared a pane holding an operator grill** (session-2 defect 5) — mitigated this session by answering from transcripts (`~/.claude/projects/D--Code-Tamdoma-tamdoma-framework/<session-id>.jsonl`, and pi's `~/.pi/agent/sessions/`); driver guard still unimplemented.
6. Stale pane renders can show phantom composer text — probe with one character and re-read before trusting a staged line (observed on wJ:pH).

## Immediate next steps for successor

1. Fresh-read all nine statuses; surface the planning-approval queue to the operator — it is the only blocker.
2. Confirm with the operator whether the session-3 auto-answer grant carries over; it is not durable.
3. Watch producer-regeneration-erasure through planning.synthesize into the approve queue.
4. On approvals, the driver advances issues into implementation planning; expect new grills — answer only under a confirmed grant, else escalate.
5. Merge planning unchanged from session 2: validator lane (intra-phase-dependency-undispatchable → output-declaration-unrepresentable → park-shape-unsatisfiable → unit-execution-mandate-overreach), deploy/review lane (csp-contract-drift → render-behavior-unverified → producer-regeneration-erasure → transport-auth-conflation), export-schema-unvalidated unconstrained. Build evidence sets at D-merge, freeze the queue, wait for `Release the staged merge plan.`
6. Issue agents commit their own work; never sweep their modified files into issue-master commits.
7. `issues/open/for-later/` remains out of directive scope.
