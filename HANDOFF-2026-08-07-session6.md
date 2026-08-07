# Issue-Master Handoff — 2026-08-07 — session 6

Control root: `D:/Code/Tamdoma/tamdoma-framework` (workspace `wJ`, issue-master pane `wJ:p1`, session `e2159d38-e101-4e21-a20d-18c0b3e84d53`). Supersedes session 5's handoff (deleted in this commit). Session-6 operator grants (all session-scoped — re-confirm before assuming any): (1) answer pane grills with best evidence — exercised on `wJ:p6` and `wJ:pM`, both `1-A`; (2) "keep the intra-phase-dependency issue moving, along with the rest" — standing issue-movement delegation covering stall kicks, block-resolution dispatch, and evidence-consistent grill answers; (3) "all issues have to go through the merger tab when they get unparked" + "you need to control the merge unparking as well" — issue-master owns unpark mechanics through a merger tab, driving `/merge-issue` one full slug at a time with postcondition verification; the successor stated this interpretation (release when eligible, no separate release phrase) to the operator, who did not object. No merger tab exists in `wJ` yet — create/designate one at release time. Not granted: park-release phrase, `Release the staged merge plan.`, or the skill-internal session switches.

## Board (fresh-read before acting: `bun issues/.scripts/lifecycle.ts status-read issue <slug>`)

As of writing (~12:50Z): render-behavior-unverified `D-merge → merge.park` (deliberate; first release waits for csp-contract-drift). csp-contract-drift, export-schema-unvalidated, transport-auth-conflation at `I-ready → implementation.execute` (slot-B panes working; transport-auth-conflation execute was issue-master-kicked after its attempt-2 audit returned faithful). intra-phase-dependency-undispatchable `I-ready → fidelity.audit` running on `wJ:p6` (block-recovery sequence — every slot-B step required the block ID appended, see defect 4). park-shape-unsatisfiable `I-ready → fidelity.audit` pending; slot A `wJ:pE` working on the operator-directed planning amendment (bounded four-diagnostic hooks baseline, grill answered `1-A`), then refreshed synthesis (slot B) and re-audit. unit-execution-mandate-overreach `I-ready → block.resolve` (block 8aaf1d68, route operator-decision, same hooks-baseline cause; block-qualified resolution dispatched on `wJ:pN`, working — expect a grill; answer with the bounded-baseline exception per the park-shape precedent). producer-regeneration-erasure `C-fix`, block 3072b8a2 resolved 12:47Z with `resume_step: fidelity.audit` — dispatch slot A `wJ:pH` when `wJ:pQ` settles. output-declaration-unrepresentable `I-ready → block.resolve` (block 18754ed4, route plan-amendment: 18 subroutine-output-parity mismatches vs shipped anti-ai-design-smell target); `wJ:pK` still working — intervene only after settle.

Tabs/panes unchanged from session 5: t6/p6/p9 (intra-phase-dependency-undispatchable), t7/p7/pA (csp-contract-drift), t8/p8/pB (export-schema-unvalidated), t9/pD/pK (output-declaration-unrepresentable), tA/pE/pM (park-shape-unsatisfiable), tB/pF/pN (unit-execution-mandate-overreach), tC/pG/pP (render-behavior-unverified), tD/pH/pQ (producer-regeneration-erasure), tE/pJ/pR (transport-auth-conflation). Verify against live `herdr agent list`. `wM` is a second ISSUE-MASTER workspace, not a merger.

## Session-6 actions of record

1. Recovered transport-auth-conflation from a silent-dispatch-omission recurrence (defect 3): attempt-2 `fidelity.audit` kicked to `wJ:pJ` → faithful; then kicked `implementation.execute` to `wJ:pR` with the config-derived grammar `/implement-issue transport-auth-conflation` (execute prompts carry no slot; see `issues/config.yaml` → `prompts`).
2. Answered two grills `1-A`: intra-phase-dependency-undispatchable staging-boundary defect (implementation-plan repair, `wJ:p6`) and park-shape-unsatisfiable hooks-baseline direction (`wJ:pM`, pi input-wait exception). The pM run recorded the legal operator-direction token; slot A must apply the planning amendment (dispatched on `wJ:pE`).
3. Drove intra-phase-dependency-undispatchable's full block-recovery chain manually: fidelity.repair and implementation.synthesize each refused the driver's plain invocation and required `block 33ca8c62-8b73-4422-8d75-bfaaf3b4b032` appended; audit now running on `wJ:p6`.
4. Relaunched the watchdog after the session-4 process (pid 21508) died (liveness 289 s stale, lock residue already gone): internal background `bun issues/.scripts/issue-master-watchdog.ts`, new owner pid 26888 holds `issues/run/issue-master/d0o/watchdog.lock/owner.json`, liveness fresh.
5. Corrected a session-5 misdiagnosis: the "staged text" on `wJ:pE` was a Claude autosuggest ghost (SGR faint `ESC[2m`), not operator input. Always ANSI-classify before treating composer text as staged.
6. Dispatched block resolution for unit-execution-mandate-overreach (`wJ:pN`, block-qualified).

## Merge plan (unchanged lanes)

Deploy/review lane: csp-contract-drift → render-behavior-unverified → producer-regeneration-erasure → transport-auth-conflation (all touch `.claude/skills/dev-cf-workers-deploy/**`; order load-bearing). Validator lane: intra-phase-dependency-undispatchable → output-declaration-unrepresentable → park-shape-unsatisfiable → unit-execution-mandate-overreach. export-schema-unvalidated unconstrained. When csp-contract-drift reaches `D-merge`: freeze the deploy-lane queue, create the merger tab in `wJ`, and drive `/merge-issue <full-slug>` sequentially per the session-6 unpark grant above — never `mergeunpark` or `drain --merger` for an issue-master order. `merge-drain.ts queue` currently lists only render-behavior-unverified.

## Machinery state

- Watchdog: pid 26888 (session-6-launched, harness-tracked background task of session `e2159d38…`; dies with it — relaunch on takeover).
- Driver: still the session-2 orphan (watch 100216 / worker 64240), diagnostics `issues/run/pair-orchestrator/d0o/20260807T093319238Z-0000100216.jsonl`, cursor ~d38. Do not restart mid-flight without operator direction.
- Session-6 monitors (die with this session, re-arm on takeover; `jq` absent — use `grep`/`sed`, self-test extraction first): (1) driver diagnostics tail filtered `"kind":"(bench|resume|error)"` OR `"narrationKind":"(bench|error)"`; (2) liveness.json staleness >240 s; (3) board watch diffing every issue's `next_step` plus `wJ` pane states every 30 s — this is the primary settle/dispatch trigger.
- Git: local `main` still ~42+ commits ahead of `origin/main`; no push decision recorded.
- Stamped `pane-send.ts` helper still absent; use the manual guarded send path (send-text → ANSI faint-aware verify → separate Enter).

## Known driver defects and recipes (cumulative)

1. **error-bench-deadlock** (seeded): `state-change-only` bench with settled panes → commit any control-root path outside `issues/open/` to trigger one-shot reverify.
2. **abandoned-delivery-selfblock** (NOT seeded): ≥2 `occupied-input` diagnostics with the driver's own invocation staged → ANSI-verify exact staged text → submit Enter only; empty composer = send nothing.
3. **silent-dispatch-omission** (seeded, in `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/`): driveable step, settled panes, live driver, no bench/coverage/diagnostics → triangulate per stall-triage, then guarded kick with the exact skill invocation.
4. Block-recovery re-dispatch requires the explicit block ID appended; the driver never supplies it and its plain retries are refused. Applies to EVERY slot-B step in a recovery sequence until the block closes.
5. Recurring external blocker, not a driver defect: four pre-existing `issues/.scripts` compiler errors (ES2020 `String.replaceAll`, CommonJS `import.meta` ×2, `LoadOptions.maxAliases`) fail `hooks:typecheck`/`hooks:verify` and have now blocked park-shape-unsatisfiable, unit-execution-mandate-overreach, and producer-regeneration-erasure. Operator precedent: bounded-baseline plan exception (park-shape `1-A`). A one-time machinery fix at the lifecycle-scripts source was offered to the operator; no decision recorded.

## Immediate next steps for successor

1. Fresh-read all nine statuses; re-arm the three monitor classes; verify watchdog liveness (relaunch — it died with session 6).
2. Drive pending settles: producer-regeneration-erasure `fidelity.audit` on `wJ:pH` once `wJ:pQ` settles; output-declaration-unrepresentable block 18754ed4 once `wJ:pK` settles; expect and answer the unit-execution-mandate-overreach grill on `wJ:pN` (bounded-baseline exception per precedent).
3. Watch every intra-phase-dependency-undispatchable and recovery-sequence dispatch for defect-4 refusals; append the block ID and re-send.
4. Freeze the deploy-lane queue when csp-contract-drift reaches `D-merge`; unpark per the session-6 merger-tab grant, re-confirming it is still honored in the new session.
5. Seeds awaiting operator import in `D:/Code/Tamdoma/tamdoma-issue-lifecycle/issues/open/`: `machinery-session-binding`, `error-bench-deadlock`, `silent-dispatch-omission` (uncommitted).
