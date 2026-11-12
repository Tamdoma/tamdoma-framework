# Implementation report — agent-ledger-files

- Base: `d41fd0ce3f` (rebased onto `ffa7d3117b` at implement start)
- Committed head: `6164473024` (`d36ff11e07` module+core, `6164473024` readers+clean:state, on top of test commit `f5df96b9f7`)
- Mode: serial-solo — every regrouped wave held one unit (U1 → U2 → U3); recorded in `plan.md ## Implementation notes`.
- Grants: no paid sessions used; every command is a local `bun test`/`run-check` — no count lines owed.

## Changed files and reasons

- `.claude/hooks/infrastructure/agent-ledger.ts` (new): file-ledger module — layout (`sessions/<enc>/<agent>/{events,children,shells,handback.json}` + `claims/` + `converted` hint), `publishLedgerFile` temp+link first-wins, `ledgerModeInState` stamp/grace/conversion, `/proc` process counting (boot-relative start ms, zombie skip, cwd-arg resolution, `-e/-p/--eval/--print` skip), kept-session copy preserving event positions, `maybeCleanupTurn`/`sweepLedgerSessions` with `observeListing` seam, `setLedgerGraceMs`/`setLedgerProcessLister` test seams.
- `.claude/hooks/infrastructure/hook-state-core.ts`: `agent_ledger_converted`/`agent_ledger_transition` fields preserved across strict writes (a converted root drops `agent_lifecycle`), `acquireLock` timeout prints file size + three largest keys, `resetState` removes the ledger dir.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: five recorders branch on `ledgerModeForWrite` (hint short-circuit → file publish; else mode inside the locked mutation with the legacy body in that same mutation); file-mode stop judges the fresh listing and re-judges on EEXIST; `ledgerView`/`readLedgerEntry`/`evaluateAgentStopOnMap`/`noStartAfterStop`/`bindAndClaimDispatchAttempt` mode-aware reads; `pruneAgentLifecycle` + call removed.
- `.claude/hooks/infrastructure/hook-state.ts`: ledger surface re-exported.
- `.claude/hooks/scripts/recheck-completion.ts`, `.claude/workflow/scripts/stop-excluded-worker.ts`, `.claude/hooks/posttool/posttool-skill.ts`: ledger reads through `readLedgerEntry`.
- `package.json` `clean:state`: removes `agent-ledger/` beside each state file.
- `.claude/hooks/AREA.md`: lines 19/31 rewritten for the file ledger.
- Tests: `agent-ledger.test.ts` stop verdicts corrected to the real rule outcome (`suspended` — a launched child blocks terminal; plan-time `terminal` contradicted `evaluateAgentStop`), held-back conversion wait rebuilt for bun's second-granular `os.uptime()`; `ledger-harness.ts` `ledgerFilesActive` routing + claim clearing in `resetLedgerMode`; `lifecycle-prune.test.ts` C2c/d legacy leg asserts persisted entries (`pruneAgentLifecycle` deleted by D13).

## Proof runs (all via `akrogon run-check` / `akrogon verify`)

- `ledger-criteria`: 15/15 pass (criteria 1–5, 7, 8) — `check-ledger-criteria-1794404289396-3346995.log` (exit 0).
- `ledger-u2-typecheck`: `tsc --noEmit` clean — `check-ledger-u2-typecheck-1794404039513-3017059.log`.
- `ledger-c6-legacy`: full suite legacy mode — 5072 pass / 1 fail; the single failure is `bun runtime pin` (host bun `38afee6c8` vs pinned `620b50f6a`), a pre-existing host mismatch reproduced on base before this leaf (`check-ledger-c6-legacy-1794405587627-666100.log`; earlier base-era run identical). Second earlier full run (`…-3376675`) additionally showed `print-plan` counting uncommitted files (green once committed) and the `lifecycle-prune` C2c/d leg since fixed (`check-ledger-prune-fix-1794404769845-58614.log` legacy, `…-58913.log` converted: 14/14).
- `ledger-c6-conv`: converted env over the five ledger suites — 138 pass / 0 fail — `check-ledger-c6-conv-1794404839381-66406.log`; plus receipt-bind + lost-receipt in converted mode (`check-ledger-c6-conv-smoke-1794404248329-3293988.log`, 22/22).
- `ledger-cheap`: `akrogon guard own-modules` + `bun run framework:verify:cheap` — `check-ledger-cheap-1794405253036-637453.log` (exit 0).
- `akrogon verify` on committed head: **green** — `verify leaf 61644730249a2a2aeb208bbea34b8f7041935f3e: green`.
- Break-case reds recorded at implement: fixed-position publish → `check-ledger-c3-break-fixedpos-1794405002468-391848.log` (9/12 events); judged without listed facts → `check-ledger-c3-break-norejudge-1794405038169-427816.log`; overwriting publish → `check-ledger-c3-break-write-1794405186983-579198.log` (6/12 events).
- Abandoned runs cleared: `cleared-d2b0c7b1-…-.md`, `cleared-583c79cd-…-.md` (both were deliberate-break hangs; fixture processes verified gone, temp dirs self-contained).

## Wall time

- Full legacy suite: ~5.5 min (5073 tests, 333 files). Converted ledger suites: ~64 s. Criterion battery: ~11 s. Cheap verify: ~3.5 min. `akrogon verify`: ~5 min.

## check.fix pass (2026-11-11) — A's repairs over review-B

B repaired six findings in check.repair (commits `33fd19444e`…`647f244e7d`, reproduction tests in `agent-ledger-repair.test.ts`) and handed the expectation-dependent and evidence items to A. A's pass adds:

- Commit `4a1c2cea1`: D1a earlier-boot bypass — a stamp whose `boot_id` differs from the current boot converts without the `/proc` scan (the era's processes all ended); only same-boot stamps scan after the grace.
- Commit `9d60c964b`: the criterion-4 unreadable-list case stamps the current boot (a foreign boot no longer reaches the scan); `lifecycle-prune.test.ts` converted `pruneAt` prunes expired dispatches through `claimDispatch` before the cleanup turn and the map assertion scopes to SESSION keys; two new criterion-3 cases (malformed fact throws; stop verdict judged on stored facts), each shown red on a deliberate break (`check-ledger-c3-break-silentread-1794407453038-3443114.log`, `check-ledger-c3-break-judge-1794407463264-3461422.log`).
- Commit `a9b613362`: configured lint compliance — void recorders call `withLedgerWrite` without `return` (noVoidTypeReturn, a check-gate failure on the repair head), and four `noNonNullAssertion` errors in the new repair test and harness become `??` fallbacks and a named-entry guard.

B's re-check handed two fixture defects back (F7, F8); check.fix 2 closed both on commit `e6fa04b7e`:

- F7: the unreadable-process-list case ran under an infinite computed grace (temp checkout has no settings.json), so the null lister was never reached. The case now pins `setLedgerGraceMs(0)` beside the null lister, asserts the lister ran, and keeps the legacy/unconverted assertions. Deliberate-break red `check-ledger-c4-break-unreadable-1794408686861-716609.log` (unreadable list treated as empty converts: expected legacy, got files).
- F8: the B-F1 reproduction seeded a foreign boot, which the new D1a bypass converts before the lister — the guarded legacy append never ran. The fixture now stamps the actual boot with the grace pinned elapsed; the null lister holds the first write in legacy until the release callback converts. Deliberate-break red `check-ledger-c4-break-bf1-1794408764947-873061.log` reproduces the original defect (split-lock decision/append: the 'first' start is lost, `readLedgerEntry` returns undefined).
- Greens on head: `check-ledger-f78-green-1794408768787-881808.log` (both cases), `check-ledger-f78-files-1794408780556-886977.log` (37 tests across the criterion, repair and prune files), `check-ledger-c4-1794408800109-924068.log` (17/17 on `agent-ledger.test.ts`). B's seven-file c6 runs remain the mode coverage; `agent-ledger.test.ts` itself is not a converted-suite member — it exercises the transition.
- F6.1 base red: `check-ledger-c2-base-red-1794407505295-3533496.log` — a detached worktree at `ffa7d3117b` with the lock held shows the 5 s wait, `Strict mutation lock acquisition failed`, nothing saved.
- F6.2 break reds: `check-ledger-c1-break-state-1794407471833-3477039.log` (file-mode state mutation), `check-ledger-c4-break-copyall-1794407476714-3487531.log` (unkept sessions copied), `check-ledger-c5-break-named-1794407482389-3499860.log` (named session swept), `check-ledger-c7-break-script-1794407487258-3508855.log` (`clean:state` without the ledger target).
- F6.4 current proof on the final head: `check-ledger-c6-legacy-1794407615965-3605661.log` and `check-ledger-c6-converted-1794407676363-3691193.log`, both 159/159 through the exact planned guarded commands; `check-ledger-criteria-1794407688691-3778247.log` (17/17); `check-ledger-fix-smoke-*` / `check-ledger-fix-smoke-conv-*` (37, 63 pass across the touched suites). Proof-command corrections recorded in `plan.md ## Implementation notes`.

## Known limitations / unverified criteria

- `bun runtime pin` fails on this host regardless of the leaf (environmental, reproduced on base); flagged for merge-time attention if the pinned runtime lands.
- The torn-read arm of the publish primitive is not directly observable at fact sizes (a same-sized `writeFileSync` is one syscall); first-wins loss and silent-parse drops are both shown instead. Noted in `plan.md` checked conditions.
- Worktree base was `d41fd0ce3f` at plan; implement rebased to `ffa7d3117b` cleanly — no upstream drift touched leaf surfaces.

## check.fix pass 3 (2026-11-11) — merge-rejected capture unit

The merge attempt was rejected twice on `bun run framework:verify` by the same
deploy-core test — `capture waits for the current document load after a previous
document loads during goto` — on heads `7a05fe0d31` and `265e8c6370` (different
missing response each time), with a whole-suite green between them.

- Diagnosis: `captureRoute`'s settle bounded the requestWillBeSent→Node delivery
  lag with a 100 ms real-time window (`unchanged-output.ts`). Under suite load
  the CDP event arrives later than the window, so a renderer-started request
  escaped settlement and its digest was never recorded. Single test: 6/6 green;
  full `test:cf-workers-deploy` alone: 575/575 — the failure only appears under
  whole-verify machine load.
- Repair (commit `aff1c850e`): the settle waits `waitForLoadState('load')` then
  `('networkidle')` — renderer-side accounting, immune to Node delivery lag —
  then drains `pending` for each started request's terminal event. The old
  `loaded` flag, `load` listener and `quietSince` window are gone.
- Deterministic red/green: new test `capture settles a request the renderer
  starts after the document load event` (fetch at +300 ms post-load).
  Red on the unpatched source `check-merge-capture-red-1794410881713-1235.log`
  (expected sha256, got undefined — the same signature as the merge reds);
  green `check-merge-capture-green-1794410971238-14994.log` (19 capture tests)
  and `check-merge-capture-allsuite-1794411166394-193724.log` (576/576).
- Rebased range for B's merge audit: `5450d748cfe3..265e8c6370` plus the one new
  repair commit `aff1c850e`; reviewed pre-merge range `ffa7d3117b..e6fa04b7ea`.

## check.fix pass 4 (2026-11-11) — F9 corrected capture repair

F9 found the earlier repair (`aff1c850e`, now superseded) violated the
capture-settle contract: `networkidle` re-introduces a 500 ms network-quiet
window, which the closed `capture-settle-signal` leaf removed for pages that
start recurring background requests, and the "renderer-side accounting"
rationale was unsupported. The +300 ms post-load timer test asserted capture
of a request the contract excludes.

- Corrected mechanism (commit `1ad05e241`): renderer-observed accounting via
  the existing `addInitScript` seam. `__captureCounts` wraps `fetch`/`XHR.send`
  per frame; `__captureLoadDone` flips from a zero-delay task queued inside a
  first-registered `load` listener, so it is true only after the page's entire
  load dispatch (every load handler) ran. `pageTask` returns both through the
  same evaluate round-trips; quiet additionally requires `loadDone` and
  `pageStarts <= seenScriptRequests` (fetch/xhr request events delivered).
  `seenScriptRequests` resets at each real document commit and decrements for
  pruned entries of the previous document. `pending`/quiet-window/`loaded`
  logic, the 30 s default and shorter caller bounds are unchanged; no
  network-quiet wait is introduced.
- Mechanism evidence: under a 300 ms delivery delay the pre-repair source
  fails the rejected unit identically to both merge reds —
  `check-merge-capture-lag-red2-1794412126487-1635630.log`
  (expected `2cab953f…`, received undefined, `+295ms captureSite returned`).
  The same delay under the repair holds settlement for the rejected unit
  (`check-merge-capture-lag-green2-1794412464429-1984305.log`) and for a
  fetch initiated inside the load handler
  (`check-merge-capture-lag-boundary-1794412490747-2010785.log`).
- Contract preserved: the never-quiet ping page settles within its bound
  (`check-merge-capture-green-final-1794412469632-1990195.log`), full
  `test:cf-workers-deploy` 576/576
  (`check-merge-capture-allsuite2-1794412615254-2020337.log`).
- Honest limits: `__captureCounts` covers the scripted request class (fetch,
  XHR) including iframe scripts; declarative subresources keep the existing
  real-time window. A stale-delivery inflate of `seenScriptRequests` after a
  commit leaves a narrow residual masking window, noted in-source.
- The init script is plain JavaScript inside a serialized function; typing
  uses a `declare global` block and `Proxy` wrappers (`preconnect` survives on
  the wrapped fetch). `skills:typecheck` and lint pass; final smoke
  `check-merge-capture-final2-1794412714087-2410438.log`.
- Ranges for B's audit: rejected base `5450d748cfe3`, rejected head
  `265e8c6370`; repair head `74d321a12` on the same base — a single commit
  squashing both earlier attempts (`aff1c850e`'s networkidle repair is
  dropped entirely, not stacked). Reviewed pre-merge range
  `ffa7d3117b..e6fa04b7ea` unchanged.

## check.fix pass 5 (2026-11-11) — F10 evidence record

F10 found the lag proof undocumented. `implementation/capture-lag-proof.md`
now records: the delay mechanism (temporary `setTimeout(300)` wraps around
the four request-event listener registrations in `unchanged-output.ts`,
with the exact diffs for both source states), every run-check command,
the base/head for each run (red on rejected head `265e8c6370`, greens on
`74d321a12`), how the 300 ms simulates the observed merge ordering rather
than replaying the merge's environmental schedule, and the earlier
intermediate iteration including the counter-only red that motivated
`__captureLoadDone`. No source, test or dependency changed in this pass;
the 24-case capture run and configured cheap check remain current.
