# Slot B review — 2026-11-11

- Phase: `check.review`, initial blind review. No peer review read or peer contacted.
- Base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`.
- Reviewed head: `61644730249a2a2aeb208bbea34b8f7041935f3e`.
- Verdict: **fix**.
- Scope: all 23 changed files, brief, design, plan including implementation notes, implementation report, affected hook docs and reference index.

## Fixes

### F1 — Keep the legacy recorder body and mode decision in one locked mutation

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1734`, and all five recorder branches below it.

Actual source: two lifecycle hooks writing during the conversion window. A new-code hook can start after the transition stamp, find conversion blocked by an older process, and return `legacy` from `ledgerModeForWrite`. That mutation releases its lock before the recorder reacquires it for the legacy body. If the older process exits and another new-code hook converts in between, the first hook still appends to `agent_lifecycle` on the now-converted state.

Consequence today: the call succeeds but its fact is absent from the authoritative file ledger. It also recreates the removed key. This is event loss in precisely the in-flight conversion scenario of criterion 4 and violates design C3b and plan D3's requirement to decide the mode and execute the legacy body inside the same mutation.

Proof: the F1 schedule in the kept diagnostic below invokes two real `recordAgentStart` calls. At the first hook's lock release, a separate Bun process records the converting start. The original call then finishes its legacy write. Output: `converted:true`, `legacyFact:[{"kind":"start","at":1}]`, `authoritativeFact:null`.

Repair the shared mode/write operation for all five recorders. Add a regression at the recorder boundary that interleaves conversion between competing writes and requires both facts in the authoritative ledger.

### F2 — Recover a missing hint from the fresh persisted flag without taking the state lock

Locations: `hook-state-tracking.ts:1689`, `:1702`, `:1734`.

Actual source: a converting hook can end after committing `agent_ledger_converted` but before creating `agent-ledger/converted`. This crash boundary is why design C3c makes the state flag authoritative and the hint disposable. A reader can also hold a snapshot taken before that commit.

Consequence today: `ledgerModeForWrite` always takes the state lock when the hint is absent, even if the root is already converted. Under another state writer it waits and can lose the lifecycle fact. Both reader APIs trust their passed snapshot when the hint is absent, so they can report a known worker as unknown and select the wrong replay route. They do not perform C3c's fresh lock-free flag read.

Proof: convert and record an agent, remove only the hint, then read using a pre-conversion snapshot. F2 reports `staleSnapshotRead:null`. The next actual recorder makes `lockWrites:1`. This is the committed-flag/missing-hint state from C3c, not an unconverted root.

Use the fresh state flag before entering the legacy lock path and restore the hint from that flag. Cover the missing-hint state with a held state lock and with a stale reader snapshot. Hits criteria 2, 4 and 6, and binding C3c.

### F3 — Read surviving event positions after cleanup without renumbering or dropping the agent

Locations: `.claude/hooks/infrastructure/agent-ledger.ts:148`, `:182`; `hook-state-tracking.ts:1990`.

Actual source: criterion 5's explicitly required race, where a quiet session resumes after a cleaner has listed its old files. A recorder publishes the next position and the cleaner deletes only its previously listed files. The surviving positions can therefore start above zero. Design C4 explicitly says positions are names and a reader never assumes the lowest is zero.

Consequence today: `readLedgerFilesEntry` throws because it requires `position === array index`. `readLedgerMap` catches that error and silently drops the whole agent. Replay and stop rules lose valid facts. A subsequent stop can also target position zero from the empty map instead of the next position, invalidating stored indices and potentially entering an endless EEXIST retry after filling zero while another gap remains.

Proof: the F3 schedule publishes a start at position 1 immediately before the cleaner unlinks its listed position 0. Output: `positions:[1]`, `readError:"ledger has a gap at position 0 ..."`, `mapKeys:[]`. The new fact is physically on disk but unusable.

Preserve filename positions through the read/judgment API and next-position calculation. Do not treat every read exception as an absent agent. The existing cleanup test does not catch this: `sweepLedgerSessions` takes a second listing after `observeListing`, so that test keeps both the old and new event rather than exercising deletion of the old prefix. Hits criteria 3, 5 and 6 and design C4. Plan D6's gap rejection conflicts with the binding design and must not override it.

### F4 — Retry directory disappearance during the whole publication operation

Locations: `agent-ledger.ts:101-105`, `:128-135`; `hook-state-tracking.ts:1746`.

Actual source: a quiet existing session is listed for cleanup and starts recording again. Its already-existing empty event folder can be removed by the cleaner between the recorder's mkdir and temp-file creation. Similarly a parent can disappear between `mkdirLedgerDir`'s parent mkdir and child mkdir.

Consequence today: temp-file creation is outside the ENOENT retry handler, and the folder-creation helper only accepts EEXIST. A recorder throws ENOENT without saving its event. Recovery exists only for the later link call.

Proof: the F4 schedule seeds and ages an existing known agent with an empty events folder, then removes that folder at the recorder's temp-file creation boundary. Output: `publishError:"ENOENT"`, `eventSaved:false`.

Cover directory creation, temp creation and exclusive publication with the folder-vanished retry, while propagating other errors. This is the recorder/cleanup race required by criterion 5 and design C4/C7, not a new fallback requirement.

### F5 — An unreadable process stat cannot prove that the process ended

Location: `agent-ledger.ts:353-359`.

Actual scenario: criterion 4 explicitly requires staying unconverted when a possibly matching live process cannot be read. The real lister catches every error reading `/proc/<pid>/stat` and skips that PID. It also skips an unparseable stat before considering readable cmdline/cwd evidence.

Consequence today: an EACCES or another read error is treated as process exit. The gate can return `none`, convert and remove the old key while an old framework script is still alive. This defeats the safety condition required for in-flight commands and hooks.

Proof: F5 injects the named unreadable-stat condition at the filesystem boundary while retaining the actual production lister and gate. A listed candidate with EACCES on stat produces `listedProcessCount:0`, `gate:"none"`. This is an acceptance scenario named by criterion 4, so the injected permission condition is sufficient evidence without requiring a production permission incident.

Only a confirmed vanished process may be skipped. Keep unreadable/unparseable candidates unless other readable evidence proves they are outside the checkout. Add coverage for individual-process unreadability, not just failure to list `/proc`. Hits criterion 4 and design D1b.

### F6 — Complete the required proof evidence and record proof-command corrections

Locations: `plan.md` proof table and checked conditions; `implementation/report.md` proof runs; `.claude/hooks/tests/agent-ledger.test.ts` and its reader fixture.

This finding is about outcomes and verification explicitly required by the brief/design, not optional extra cases.

1. Criterion 2's claimed base red is an import failure at `convertForTest`, before the lock-holder or a recorder runs. Read-back of `check-ledger-c2-1794403200438-1751620.log` shows `Cannot find module '../../infrastructure/agent-ledger'`, 18 ms. It does not establish the required red-first outcome that the base waits for the state lock and saves nothing. Show that outcome using the existing recorder/lock-holder machinery without requiring the absent new module on the base.
2. Standing-design requires deliberate-break reds for criteria 1, 4, 5 and 7. The report and kept logs supply green runs, missing-module plan reds, and criterion-3 breaks, but no functioning-mechanism break for those four criteria. A missing import does not prove their assertions detect the broken behavior. Supply the required breaks and current green proofs.
3. Criterion 3's concurrent reader only calls `readLedgerMap`, which suppresses all entry-read errors. Thus malformed/partial JSON can be swallowed rather than make the reader proof fail. Its requirement to observe no partial fact needs a proof that detects that violation. The recorded overwrite break establishes lost facts, not the partial-read arm. Also the burst's static handback makes every stop terminal regardless of prior starts/stops, so it does not establish the promised judgment against each stop's earlier own events.
4. Criterion 6's planned guarded seven-file commands were replaced by a full legacy suite and split converted runs. The final legacy log is red on `bun runtime pin`, while `check-bun-pin-base-1794405592325-1058835.log` is empty and proves no base test execution. The report contains no old-command/new-command correction with reason and the same-cases/deliberate-break equivalence guard required by plan-issue's proof-command rule. Record a valid correction and current passing proof of the same seven suites in both modes. Do not expand this leaf into repairing an unrelated runtime pin.

Route the proof-command corrections and missing criterion cases/captures to A under the check.repair exceptions. Existing Bun runner, recorder fixtures and filesystem test seams already exist. No new proof machinery or operator action is needed.

## Verification evidence

All code remained unchanged and no commits were made.

- Local dependency setup: `check review-b-setup: 0 implementation/check-review-b-setup-1794405782723-1270881.log`. Ran the configured frozen install under the checkout install lock, then read the kept log with `akrogon log`.
- Final diagnostic: `check review-b-reachable-schedules: 0 implementation/check-review-b-reachable-schedules-1794406024071-1533411.log`, run `6db6d830-fb8e-45ab-b1d9-f9828d717f60`. Read back with `akrogon log`. This diagnostic deliberately prints observed faulty outcomes and exits zero. Its exit is not a passing acceptance test. F1 uses a separate Bun process. Filesystem spies schedule cleanup and unreadable-process conditions around the real recorders/readers, without replacing those functions. All sandbox state is removed in finally.
- Short final diagnostic excerpt: F1 authoritative fact null despite successful legacy write, F2 one lock acquisition and missing stale-snapshot read, F3 surviving position 1 rejected, F4 ENOENT and no saved event, F5 unreadable PID omitted and gate none.
- Earlier exploratory diagnostic logs (`review-b-races`, `review-b-schedules`) did not intercept Bun builtin calls and are not evidence. Subsequent `review-b-os-schedule`, `review-b-concurrency` and `review-b-final-schedules` confirmed F1-F5. The extra claim-race attempt in the latter two was not established and is not a finding. The final log above supersedes those attempts.
- Read existing 15/15 criterion green log `check-ledger-criteria-1794404289396-3346995.log`, converted 138/138 `check-ledger-c6-conv-1794404839381-66406.log`, converted receipt/lost-receipt 22/22 `check-ledger-c6-conv-smoke-1794404248329-3293988.log`, and 70/70 reader suites `check-ledger-u3-readers-1794405236277-617721.log`.
- Read criterion-3 fixed-position and stale-map break logs (`...391848.log`, `...427816.log`): they demonstrate event loss and loss of handback-aware judgment respectively. Read criterion-8 base red (`check-ledger-c8-1794403206310-1753302.log`): real lock timeout lacks size/key output, so that red-first proof is valid.
- Existing configured cheap verification log `check-cheap-1794405635704-1084990.log` is green on the reviewed head and uses the pinned runtime. No code changed, so the configured check set was not rerun. No merge checks or covered live/paid operations were launched. No grants/count lines are owed.
- No known-red agreement is given for the report's full legacy run: the cited empty base log cannot establish runner completeness or causal fit. F6 requests correction of that proof.

## Docs and live pointers

Opened `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md`, `.claude/workflow/AREA.md` and `docs/reference-index.md`. The changed documentation describes the new ledger location and clean:state behavior. `clean:state` removes root and workspace ledger folders. No other documented behavior changed.

One shell command extracted every backticked repository path from the changed AREA and tested existence from the repository root. All named source, entry-point and See-also paths exist, including the infrastructure files, enforcement directories, sandbox preload, fixture installer, hooks README, validation doc and workflow AREA. `.spec/`, `.spec/orchestrator/.hook-state.json` and the new ledger runtime paths are absent in this clean worktree, which is expected for generated runtime state and has no dead-pointer consequence.

## Test-Change trailers

Inspected `git log ffa7d3117b..HEAD --format=full` against `src/test-files.ts` in the installed akrogon source. Fixture and harness paths under `tests/` match its rule. All changed pre-existing test files have trailers. New files in f5df96b9f7 do not require old-test trailers.

Trailers in `f5df96b9f7`:

- `.claude/hooks/tests/lifecycle-prune.test.ts`: adaptation, C3 deletion, C2c/d trigger move, citing design C5/standing-design. Substantively authorized by the binding design. The deleted source-text check inspected the removed pruning function. Session-retention coverage remains in criterion 5.
- `.claude/hooks/tests/receipt-bind-retention.test.ts`: compare entries without synthesized updated_at, citing criterion 6. File mtimes replace legacy updated_at per C9, so that expectation adjustment has a source.
- `.claude/hooks/tests/pruned-child-replay.test.ts`: mode-aware seeds/reads, citing criterion 6. Storage adaptation preserves the replay assertions.
- `.claude/hooks/tests/fork-terminal-stop.test.ts`: event reads through the harness, citing criterion 6. Stop/order assertions remain.
- `.claude/hooks/tests/lost-receipt-replay.test.ts`: mode-aware seeds/reads, citing criterion 6. Replay routes and refusals remain asserted.
- `.claude/hooks/tests/stop-excluded-worker.test.ts`: mode-aware seed/delete/restore and converted flag preservation, citing criterion 6. Unknown-worker refusal remains asserted.
- `.claude/hooks/tests/phase-advance-replays.test.ts`: mode-aware seeds/edits, citing criterion 6. Order/replay cases remain.

Trailers in `d36ff11e07`:

- `.claude/hooks/tests/agent-ledger.test.ts`: suspended verdicts for a launched child, held-back conversion clock, claim reset. Sources are the actual child-not-terminal rule and Bun uptime granularity. The suspended verdict is correct for the fixture's unfinished child.
- `.claude/hooks/tests/harness/ledger-harness.ts`: claim reset and file-active routing, citing observed cross-test claims and split seed modes. These changes make the harness target the selected storage mode.
- `.claude/hooks/tests/lifecycle-prune.test.ts`: legacy entries persist after pruning removal, citing design D13. This expectation change is authorized by C3b's explicit removal of the per-entry cleanup. The trailer's phrase “existing expectations unchanged” is inaccurate but does not erase its cited reason.

No Test-Change trailer in `6164473024`, which changes no test-rule path.

## Operator actions

None.

## Nits

None retained. F1-F5 are concrete defects in named done scenarios. F6 is required verification evidence.


## check.repair — 2026-11-11

- Started at reviewed head `61644730249a2a2aeb208bbea34b8f7041935f3e`.
- Repair head: `190fa1d6f` (production changes through `647f244e7d`, then the F5 reproduction's boot input corrected in `190fa1d6f`).
- Read both initial reviews, the brief, design, plan including notes, and implementation report again. No design changes, live actions, paid launches, external resources or operator actions.
- Outcome: six reproduced defects repaired in separate test/fix commits. F6 and the expectation-dependent follow-through below remain for A. Criterion 6 converted mode is still red, so this is a `check.fix` handoff, not readiness for merge.

### Repairs and commits

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B-F1 | `33fd19444e` | `7cc5924deb` | All five recorders now execute their legacy body in the same strict mutation that decides the mode. Conversion cannot interleave between the decision and append. |
| B-F2 | `3fc023c5a7` | `a2c8892a52` | A missing hint checks the fresh persisted flag without the lock. Both reader APIs and all five recorders share that mode decision and restore the hint. |
| B-F3 | `662124e132` | `5f8f0171d8` | File reads retain dense event values plus their actual `event_positions`. Stop publication, pending-stop order, replay and bind/claim map between offsets and immutable file positions. Read errors are no longer all swallowed as absent agents. |
| B-F4 | `660b9a0c9b` | `95da1b51ba` | ENOENT retries cover parent/child mkdir and temp creation as well as the link. Other errors propagate. Publication temp cleanup uses force removal for an already-vanished temp. |
| B-F5 | `c5a8b30df5` | `0f006ac553` | A stat read error only skips a PID for ENOENT. Other unreadable/unparseable stats preserve a candidate with unknown start time and still inspect cmdline/cwd. Earlier-boot handling remains with A for the expectation-dependent reason below. |
| A-Fix1 | `51796498b0` | `647f244e7d` | Fresh directory/fact reads treat only ENOENT as disappearance. Event/handback/session races no longer throw into receipt drains and replay. A claim removed by the winning cleaner makes the loser skip. Other read/parse errors propagate. |

One reproduction test per behavior defect lives in `agent-ledger-repair.test.ts`. These schedule filesystem boundaries around actual production recorders/readers. They do not mock the recorders or judgment functions. No frozen criterion tests, assertions or fixtures were modified by B.

F1's first exploratory run used old event timestamps without a fresh session anchor, so conversion legitimately did not retain that session even after the first code change. Its reproduction was corrected by adding a fresh anchor to the fixture, without changing the assertion. The committed reproduction then failed before the production change and passed after it. Only the current-red/fixed logs below count for F1. The later F5 test-only commit uses the actual current boot identity instead of an arbitrary token, without changing its expectations. Its final regression run is current.

### Red-before / green-after evidence

All cited logs were read back with `akrogon log`. Each red below is a concrete reproduction of its named defect, not an unrelated check failure.

| Finding | Before fix | After fix |
|---|---|---|
| B-F1 | `check repair-b-f1-current-red: 1 implementation/check-repair-b-f1-current-red-1794406430500-1956775.log` | `check repair-b-f1-fixed: 0 implementation/check-repair-b-f1-fixed-1794406441706-1970744.log` |
| B-F2 | `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1794406463837-1992926.log` | `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1794406483025-2013254.log` |
| B-F3 | `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1794406520075-2053620.log` | `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1794406555908-2089781.log` |
| B-F4 | `check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1794406591912-2134815.log` | `check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1794406608672-2158489.log` |
| B-F5 | `check repair-b-f5-red: 1 implementation/check-repair-b-f5-red-1794406638741-2189421.log` | `check repair-b-f5-green: 0 implementation/check-repair-b-f5-green-1794406660612-2210995.log` |
| A-Fix1 | `check repair-b-a1-red: 1 implementation/check-repair-b-a1-red-1794406709454-2265221.log` | `check repair-b-a1-green: 0 implementation/check-repair-b-a1-green-1794406742121-2331354.log` |

Final current reproduction file: `check repair-b-regressions-final: 0 implementation/check-repair-b-regressions-final-1794407110381-2950155.log`, six passed, 34 assertions. Final production typecheck: `check repair-b-final-types: 0 implementation/check-repair-b-final-types-1794406816326-2467045.log`. The later test-only boot-input change does not alter production typecheck inputs.

Configured setup was run under the checkout install lock before proofs: `check repair-b-setup: 0 implementation/check-repair-b-setup-1794406261524-1775508.log`.

### Planned proofs on the repaired production code

Reran the plan's actual per-criterion commands, including their timeout and filter, and both complete guarded seven-file criterion-6 commands. No planned cases were disabled, filtered further or replaced. Tests/proof commands in the plan were authored by A, not B.

| Criterion | Kept result |
|---|---|
| 1 | `check ledger-c1: 0 implementation/check-ledger-c1-1794406791752-2428556.log` — 2 passed |
| 2 | `check ledger-c2: 0 implementation/check-ledger-c2-1794406792056-2429084.log` — 1 passed |
| 3 | `check ledger-c3: 0 implementation/check-ledger-c3-1794406796320-2429649.log` — 1 passed |
| 4 | `check ledger-c4: 0 implementation/check-ledger-c4-1794406796926-2439257.log` — 5 passed |
| 5 | `check ledger-c5: 0 implementation/check-ledger-c5-1794406797533-2440779.log` — 4 passed |
| 6 legacy | `check ledger-c6-legacy: 0 implementation/check-ledger-c6-legacy-1794406859562-2428645.log` — all 159 passed across the seven planned files |
| 6 converted | `check ledger-c6-converted: 1 implementation/check-ledger-c6-converted-1794406903852-2519593.log` — 158 passed, the C2c/d pruning case failed |
| 7 | `check ledger-c7: 0 implementation/check-ledger-c7-1794406797831-2442201.log` — 1 passed |
| 8 | `check ledger-c8: 0 implementation/check-ledger-c8-1794406803098-2442779.log` — 1 passed |

All seven non-C6 criterion runs passed, 15 tests total. This supplies planned acceptance proof for the six code repairs alongside their specific regressions. It does not close F6's required red-first/deliberate-break evidence, and does not claim converted C6 green.

### Converted C6 red, retry, and causal judgment

The converted seven-file command was retried unchanged on the same repaired production tree. `check ledger-c6-converted-retry: 1 implementation/check-ledger-c6-converted-retry-1794407021809-2696187.log` has 157 passed and two failures: the same C2c/d pruning assertion, plus `replay: not-offered fork-completion and deferred records rebuild from the judged stop` failing during setup because `convertForTest` unexpectedly returned `legacy`.

To separate the pruning failure from this repair, ran the exact same guarded seven-file converted command on the previously reviewed implementation `61644730249a2a2aeb208bbea34b8f7041935f3e`, in a temporary detached worktree with its own frozen dependency install. `check repair-b-c6-reviewed-head: 1 implementation/check-repair-b-c6-reviewed-head-1794407044218-2734217.log` completed normally with 158 passed and the same C2c/d assertion. Both reviewed-head and repaired logs name that real test and show the same retained session entry. This comparison is to the reviewed leaf head, not the default-branch base, so it is not a known-red cover or a default-branch-red filing.

C2c/d is a defect in this leaf's adapted test/fixture: it seeds an expired dispatch but never prunes that dispatch on the converted trigger. The dispatch still names `sess-prune`, so design C4 and criterion 5 require the session to be retained. The test also asserts the entire ledger map is empty even though its cleanup trigger records a new session. These assertions/fixture semantics require A's correction. The failure has a direct cause in the leaf's changed test, so it is not an unexplained environment red.

The additional retry setup failure exposes the earlier-boot gate conflict: `convertForTest` seeds a foreign boot with cutoff zero, but `ledgerModeInState` still invokes the process scan after grace passes. An unreadable start now correctly remains an unknown candidate under F5, so the scan may return blocked even though design D1a says no process from the earlier boot counts. The existing criterion-4 “unreadable process list” test itself seeds a foreign boot and expects legacy, contradicting D1a. Correcting this product path therefore requires correcting that existing expectation. B has not changed either that frozen assertion or the boot-epoch behavior. The final same-boot F5 regression is green.

The planned commands work as written. F6.4's missing current legacy proof is now closed by the 159/159 run. The converted mode remains red for the expectation-dependent issues above. No proof-command replacement was made by B. The old report's whole-suite runtime-pin failure is not used as acceptance evidence or given a known-red cover.

### Handed to A

- **F6.1:** Criterion 2 needs its actual held-lock/no-saved-fact base red. The existing recorder and lock-holder fixtures can run it. This is missing proof capture/command correction, and the missing-module red is insufficient.
- **F6.2:** Criteria 1, 4, 5 and 7 need the required deliberate-break red captures using the existing A-authored criterion tests and runner, followed by current green runs. This is missing proof capture.
- **F6.3:** Criterion 3 still needs a case/capture detecting a partial-read violation and judgment against earlier own start/stop events. The existing reader-loop and writer-loop fixtures can exercise these cases. Removing the blanket read catch prevents parse errors from being hidden, but does not supply the missing evidence.
- **F6.4 / C6 pruning:** Correct `lifecycle-prune.test.ts` C2c/d's converted fixture/expectations under criterion 5: the seeded dispatch still names the session, and the cleanup trigger itself remains in the ledger. Exception: an existing test expectation must change. The same failure is proven on the reviewed head above. Rerun the full planned converted seven-file command afterward and update the implementation report.
- **F5 / C6 boot-epoch follow-through:** Implement D1a's earlier-boot bypass in the conversion/process gate and correct the existing criterion-4 unreadable-list fixture/expectation to exercise a current-boot stamp. The final F5 reproduction already uses the actual current boot. Exception: this product correction requires an existing expectation correction that belongs to A. Rerun criterion 4 and both complete criterion-6 modes after that change.

No new proof machinery, unmerged dependency or operator action is required. All B-owned source and reproduction changes are committed. No configured full check or merge-check run is claimed for this handoff. Per check.repair, `check.fix` runs no `akrogon verify`; A must obtain the remaining proof before returning to B.


## check.review re-check — 2026-11-11

- Handed-off repair head: `190fa1d6f65364b683c0a45746154c7bd94bade3`.
- Current reviewed head: `a9b613362982bba3d5bb42488f2993930039e5cd`.
- Original leaf base remains `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`.
- Scope: A's three new commits `4a1c2cea1d`, `9d60c964b9`, `a9b6133629`, six changed files. The handed-off head is an ancestor. No check.fix branch refresh is recorded, so no rebase/range-diff reconciliation was needed. This is not a red-merge return.
- Verdict: **fix** for F7 and F8 below, both introduced by A's repair. No production defect was found in the earlier-boot bypass, the void-return lint correction, or the pruning fixture repair.

### Earlier findings

B-F1 through B-F4 and A-Fix1 remain implemented. B-F5's stat handling remains, and A's D1a bypass now correctly converts an earlier-boot root without scanning processes of a later boot. The previously failing converted pruning test now prunes dispatch state first and checks entries of its own session rather than counting the cleanup trigger's unrelated session.

F6.1's new base trace reaches the real base `recordAgentStart`, waits for the lock, and throws from `acquireLock` before mutation. Read `check-ledger-c2-base-red-1794407505295-3533496.log`. It replaces the earlier missing-module failure as the base red evidence.

F6.2's new break logs show the intended assertions failing: state bytes changed for criterion 1, an unkept session copied for criterion 4, a named session deleted for criterion 5, and a workspace ledger left behind for criterion 7. Read `check-ledger-c1-break-state-1794407471833-3477039.log`, `check-ledger-c4-break-copyall-1794407476714-3487531.log`, `check-ledger-c5-break-named-1794407482389-3499860.log`, and `check-ledger-c7-break-script-1794407487258-3508855.log`.

F6.3's added malformed-fact and changing-child-judgment cases detect the two deliberate breaks (`check-ledger-c3-break-silentread-1794407453038-3443114.log`, `check-ledger-c3-break-judge-1794407463264-3461422.log`). The existing burst still checks exact saved event counts, writer order and saved stop outcomes. The seven-file suites separately exercise resume/stop ordering, equal-at starts, frozen stops and later stops. These checks together address the original evidence concern. No requirement for one particular test shape is imposed.

F6.4's converted pruning failure is fixed. The earlier full-suite runtime-pin run and empty purported base proof are not acceptance evidence. No proof-command replacement is needed when the exact original planned commands run, as they now do. The implementation-note discussion of older superset runs does not replace current evidence.

### Current verification

A's exact C6 seven-file logs at 14:33/14:34 predate its final lint/harness changes. The 14:43 smoke run covers the criterion, repair and pruning files on that changed tree, but not the full C6 dependency set. B supplied the missing current run instead of reopening a finding solely for stale evidence.

After the configured frozen install under the checkout install lock (`check recheck-b-setup: 0 implementation/check-recheck-b-setup-1794408324529-309956.log`), reran both exact planned guarded seven-file commands on `a9b6133629`:

- `check ledger-c6-legacy: 0 implementation/check-ledger-c6-legacy-1794408388680-323082.log` — 159 passed, zero failed, seven files.
- `check ledger-c6-converted: 0 implementation/check-ledger-c6-converted-1794408388679-323166.log` — 159 passed, zero failed, seven files.

Read back both entire kept logs using `akrogon log`. The passing resume/order/replay/ended-session cases remain present. Neither mode is being covered by a known-red judgment.

Also read A's final `check-ledger-fix-smoke2-1794408199018-142437.log` (37 passed across criterion/repair/pruning suites), and configured `check-cheap-1794408221148-157950.log` (green on the committed current head, including lint and production typechecks). No source changed during this review. No reason existed to repeat the configured suite. `git diff --check` and the worktree status are clean.

### F7 — The repaired unreadable-list case returns before it reaches the process-list gate

Location: `.claude/hooks/tests/agent-ledger.test.ts:473`, changed by `9d60c964b9`.

Source/criterion: the brief's criterion 4 expressly requires withholding conversion when the process list cannot be read. This is the sole criterion test for that outcome. A changed its stamp from a foreign boot to the current boot so that D1a no longer bypasses the scan, but did not give the fixture a finite elapsed grace.

The temp project created by this test has no `.claude/settings.json`. `ledgerGraceMs()` therefore returns Infinity. The preceding held-process test restores its temporary grace override. With a same-boot cutoff of zero, `gracePassed` is consequently false. `ledgerModeInState` returns legacy before calling the null lister. The assertions pass even if the unreadable-list gate is removed, so the repair disabled the case's functional coverage of the named criterion.

Concrete trace on the current head, using the same temp-project/current-boot/cutoff-zero/null-lister setup and actual production mode function: `check recheck-b-unreadable-list: 0 implementation/check-recheck-b-unreadable-list-1794408415339-416013.log` printed the short diagnostic `{"grace":"Infinity","listerCalls":0,"mode":"legacy"}`. Read back with `akrogon log`. This diagnostic exits zero to report the observed condition, not to assert criterion success. Its temp project is removed in finally.

Fix the test setup so the grace really has elapsed, using the existing `setLedgerGraceMs` seam or a real finite fixture settings file, restore it afterward, and prove that the unreadable lister is reached. Rerun the case and show a deliberate removal of the unreadable-list guard makes the proof red. This is a bad test for an explicitly named done scenario, not a request for optional additional cases. No product behavior or locked design change is required.

### F8 — The earlier-boot bypass prevents the F1 regression from exercising a legacy append

Locations: `.claude/hooks/tests/agent-ledger-repair.test.ts:46` and `.claude/hooks/infrastructure/agent-ledger.ts:253`; introduced by `4a1c2cea1d`.

Actual source: the concrete B-F1 conversion race between competing lifecycle hooks. The existing regression was the fail-before/pass-after guard for that event-loss defect. It seeds `boot_id: 'old-boot'` and sets the lister to null to hold the first recorder in legacy mode until the lock-release callback converts.

After A's repair, that foreign boot immediately converts before the lister is consulted. The first recorder takes the file branch. The callback and assertions can still pass, but there is no legacy append after a separate mode decision, so the test no longer detects the proven B-F1 bug. The new bypass is correct product behavior. Its effect on this fixture is the defect introduced by the repair.

Trace: the current production code compares the foreign boot before the grace/list checks and returns files immediately. The regression's fixed old-boot stamp is visible at line 48, and the null-lister setup at line 53 is now unreachable for that mode decision. A's final smoke log still reports this test passing, which does not establish its original race. Existing criterion-4 tests check mode transitions directly but do not interleave two recorder writes across the legacy decision/append boundary.

Update this reproduction to a same-boot, elapsed-grace setup that first remains legacy on the controlled null lister and only converts at the release callback. Retain the original assertions, and demonstrate red again with the split-lock behavior before accepting its green run. This restores the required regression for a realistic event-loss Fix. The existing runner, filesystem scheduling and grace seam already support it.

### Test-Change audit for A's three commits

No test paths change in `4a1c2cea1d`.

`9d60c964b9` trailers:

- `.claude/hooks/tests/agent-ledger.test.ts`: current-boot unreadable fixture is authorized by D1a; new criterion-3 cases need no old-expectation source. The fixture's implementation defect is F7.
- `.claude/hooks/tests/lifecycle-prune.test.ts`: adding dispatch pruning and narrowing the count to SESSION is justified by the observed converted-mode failure and design C4/criterion 5. It preserves actual retention assertions.

`a9b6133629` trailers:

- `.claude/hooks/tests/agent-ledger-repair.test.ts`: lint-driven removal of non-null assertions does not hide a failed lookup, because `expect(entry).toBeDefined()` and `expect(entry?.startMs).toBeNull()` still fail for an absent candidate. Null lister output still leads to a failed lookup. The cited lint diagnostics explain the change.
- `.claude/hooks/tests/harness/ledger-harness.ts`: replacing a non-null assertion with an explicit missing-entry error preserves failure behavior. Its source is the configured lint rule and it does not change expected ledger facts.

Paths match the already-inspected `src/test-files.ts` test/harness rule. No missing trailers, unrelated source changes, added dependencies, test skips or runner filtering were found.

### Docs and disposition

Opened the hook AREA and runtime-layout documentation. A's repair changes no AREA or documentation paths and no documented behavior beyond implementing the already-bound earlier-boot rule. No new pointer listing is required for this repair diff.

F7 and F8 are the only blocking findings from this re-check. Both concern functional proof invalidated by A's repair, not older unreviewed scope. No Nits or operator actions are retained. No paid or covered live operation ran, and no grant count is owed. All review-owned terminals and temp state are cleaned up before moving.


## check.repair handoff — 2026-11-11

- Head unchanged: `a9b613362982bba3d5bb42488f2993930039e5cd`.
- Read the current skill/references, brief, design, plan, implementation report and latest B re-check entry again. The only open findings on this head are F7 and F8.
- Both findings concern proof fixtures and captures using existing tools. Neither requires a production-code repair, new machinery, a locked-design change, another leaf, live authorization or operator access. Under check.repair's explicit missing-case/capture rule, both belong to A.
- No source/test edits or commits were made. No tests were rerun because this pass changes no code, input, helper or proof command. Keep the current-head passing seven-file results from the previous re-check: legacy `check-ledger-c6-legacy-1794408388680-323082.log` and converted `check-ledger-c6-converted-1794408388679-323166.log`, both 159/159. These runs do not resolve F7/F8's invalid fixture paths.

### Handed to A

- **F7 — criterion 4, unreadable process list:** Correct the existing `agent-ledger.test.ts` case with a current-boot stamp and an explicitly elapsed finite grace. Existing tool: `setLedgerGraceMs`, restored in finally, plus `setLedgerProcessLister`. Its current null lister is never called because the temp checkout's missing settings make the grace infinite. Retain the legacy/unconverted outcome assertions, establish that the lister is reached, and capture a red when the unreadable-list refusal is deliberately broken. Then rerun the existing planned `ledger-c4` proof. Exception: the criterion lacks a valid case/capture that existing helpers can run.
- **F8 — criterion 4, original B-F1 conversion race:** Correct the existing `agent-ledger-repair.test.ts` reproduction to use the actual current boot and elapsed finite grace, with the initial null lister forcing legacy and the release callback switching to the empty lister to convert. Restore both seams afterward. Retain the saved-fact assertions, confirm the legacy branch is exercised before the callback, and capture red with the original split-lock decision/append behavior followed by green on the correct implementation. Existing tool: the filesystem scheduling already in that test and the same grace/lister seams. Exception: the regression lacks the valid case/capture for its named conversion outcome after D1a's repair.

### Cause and scope for the next pass

Both invalid fixtures share one cause: the earlier-boot shortcut and the elapsed-grace gate were changed or bypassed without preserving the conditions needed to reach the specific branch under test. The prior re-check searched the same null-lister pattern and found these two affected fixtures. In F7 the grace prevents reaching the list. In F8 the foreign boot prevents reaching legacy mode. Fix the fixture conditions, not the correct D1a product behavior. Separate commits/trailers should cite F7 and F8 and criterion 4. After the final fixture edit, current runs must cover each changed test and its dependencies.

No open operator actions or Nits. No paid or covered live launch, dependency install, temporary helper, terminal, full-check run or merge-check run occurred in this handoff pass. As required for `check.fix`, this move runs no `akrogon verify`.


## check.review final re-check — 2026-11-11

- Prior reviewed/handed-off head: `a9b613362982bba3d5bb42488f2993930039e5cd`.
- Reviewed head: `e6fa04b7ea6d09f6ee7f6e7213af7adf9aa1d05e`.
- Original leaf base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`.
- Scope: the single test-only repair commit `e6fa04b7ea`, two changed files. No branch refresh or red-merge return is recorded, so no range-diff or rejected-merge audit applies.
- Verdict: **ready**. F7 and F8 are closed. Earlier accepted production repairs and proofs remain in force. No new Fix, Nit or operator action is retained.

### F7 closed

The current-boot unreadable-list case now sets an elapsed zero grace, asserts that the actual controlled lister was called, retains its legacy/unconverted outcome assertions, and restores both test seams in finally. This removes the Infinity short-circuit identified in the prior review.

Read back `check ledger-c4-break-unreadable: 1 implementation/check-ledger-c4-break-unreadable-1794408686861-716609.log`: treating the unreadable list as empty makes the mode assertion fail, expected legacy but received files. The corrected case passes in `check ledger-f78-green: 0 implementation/check-ledger-f78-green-1794408768787-881808.log`, including the lister-reached assertion. The proof now detects the criterion-4 failure it names.

### F8 closed

The B-F1 fixture now uses the actual boot identity and an elapsed zero grace. Its first null lister therefore holds legacy mode until the lock-release callback switches to the empty lister and converts. Both grace and lister are restored. Original saved-fact assertions remain.

Read back `check ledger-c4-break-bf1: 1 implementation/check-ledger-c4-break-bf1-1794408764947-873061.log`: reinstating the original split-lock behavior loses the first start and the authoritative read returns undefined. The same corrected reproduction passes in `check-ledger-f78-green-1794408768787-881808.log`. This re-establishes the regression's original event-loss detection rather than merely making its assertions green.

### Current proof and configured checks

Read these kept logs with `akrogon log`:

- `check ledger-f78-files: 0 implementation/check-ledger-f78-files-1794408780556-886977.log` — 37 passed across the complete criterion, repair and pruning files after the fixture changes.
- `check ledger-c4: 0 implementation/check-ledger-c4-1794408800109-924068.log` — all 17 tests in the current criterion file passed on the committed repair head, including all five conversion cases.
- `check ledger-c4-conv: 0 implementation/check-ledger-c4-conv-1794408810225-939727.log` — all 23 criterion and repair tests passed on the current head.
- `check cheap: 0 implementation/check-cheap-1794408881145-1034250.log` — configured check green on the current committed head, including lint and production typechecks.

The previous re-check's exact planned seven-file C6 results remain valid: legacy `check-ledger-c6-legacy-1794408388680-323082.log` and converted `check-ledger-c6-converted-1794408388679-323166.log`, both 159/159. This commit changes neither those seven tests nor their source, helper, fixture, configuration, lockfile or command dependencies. The two edited test files are not C6 suite members. No ledger behavior changed, and no new dependency uncertainty requires repeating those runs.

Audited two extra exploratory reds in the artifacts rather than counting them as proof: `check-ledger-f78-smoke-1794408678158-702129.log` used a wrongly escaped filter and ran zero tests; its valid replacements ran the cases. `check-ledger-c4-converted-1794408825506-973006.log` injects TAMDOMA_LEDGER_CONVERTED into the transition criterion file itself, causing its legacy seed fixtures to write files before the conversion under test. That file explicitly exercises the unconverted-to-converted transition and is not one of the plan's seven env-switched C6 members. Four seed/precondition failures under that incompatible probe are not failures of a planned command, and were not introduced by this test-only repair. Neither red is presented as passing or given a known-red cover. The current default-transition tests and the actual planned converted C6 command are green.

The last source edit precedes the cited current green runs. No test skips, reduced case filters, runner changes or proof-command replacements are part of the repair. No new tests or full checks were run by B because the existing current logs supply the required evidence. The configured receipt is current, the worktree is clean, and `git diff --check` is clean.

### Trailer, docs and scope audit

`e6fa04b7ea` has a Test-Change trailer for each changed existing test path:

- `.claude/hooks/tests/agent-ledger.test.ts`: source F7, missing fixture settings caused infinite grace. The added finite-grace setup and lister-reached assertion correct that actual coverage failure without weakening the original outcome assertions.
- `.claude/hooks/tests/agent-ledger-repair.test.ts`: source F8, D1a bypass prevented the intended legacy append. Same-boot/elapsed-grace inputs restore the intended race and retain all original saved-fact assertions.

Both paths match the previously inspected akrogon test-file rule. The commit message and diff match those sources. No source module, dependency, helper, assertion deletion, documentation or AREA pointer changed. Opened hook AREA and runtime-layout documentation again. No documented behavior changed. No reusable Nit, lesson retirement, operator action, live/paid operation, grant count or temporary resource was introduced in this review.

All review findings are resolved. Request merge with verdict ready.


## Merge attempt 624e1211-0212-4ff3-b249-f3c352a35337 — initial red

- Wake: `red`, run `3d58f455-ef13-47b1-9ca1-c102305e41e0`.
- Applied rebase target: `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`.
- Prior reviewed head: `e6fa04b7ea6d09f6ee7f6e7213af7adf9aa1d05e`.
- Recorded top/tested head and current HEAD: `7a05fe0d3173e26b5469297d0c94be8813c9e940`.
- Current worktree clean. The command already applied this rebase. B has not fetched, rebased, committed, or pushed.
- Failing configured command, exactly: `bun run framework:verify`, name `verify` in the merge receipt.
- Read kept output with `akrogon log`: `implementation/check-verify-1794409407651-1316306.log`.
- One test failed: `capture waits for the current document load after a previous document loads during goto`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10333`. Its suite finished normally: 574 passed, one failed, 575 total. framework:verify:core exited 1 after 312.1 seconds. Other reported negative-fixture diagnostics are not additional failed tests.
- Short failure: desktop response hash expected `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined. The trace records `/loaded.txt?w=390` but no desktop loaded.txt request before page close.
- Cause judgment before retry: the leaf changes only agent-ledger/state/readers/tests, AREA and clean:state. The failing test, `captureSite` in dev-cf-workers-deploy's unchanged-output library, and its browser capture inputs are not modified by this leaf. The test exercises a real local HTTP server and two browser widths with an iframe-delayed load. No plausible causal change in the leaf diff was found. Take one retry on this unchanged top under the merge lifecycle red-with-no-cause rule. No known-red cover or passing status is claimed yet.
- Retry command: `akrogon verify --attempt 624e1211-0212-4ff3-b249-f3c352a35337`.

- Applied-rebase audit: `check merge-b-range: 0 implementation/check-merge-b-range-1794409547974-2065695.log`, read back with `akrogon log`, shows all 20 leaf commits equal across `ffa7d3117b..e6fa04b7ea` and `df3d5a85a9..7a05fe0d31`. No changed or added repair commit, conflict resolution, or lesson fixup appears in that range.
- Completion owner is standalone issue `hook-state-writes`; its `ISSUE.md` lists only `agent-ledger-files`. Read that owner index and its leaf brief for the eventual completion message. No completion or delivery is claimed while verification remains pending.


### Merge retry result — unchanged top

- Retry run: `e4a382fd-8a64-426a-bef3-8b2fde77454c`.
- Exact retry command: `akrogon verify --attempt 624e1211-0212-4ff3-b249-f3c352a35337`.
- Base/target remains `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`; tested HEAD remains `7a05fe0d3173e26b5469297d0c94be8813c9e940`. No source edit or commit occurred between the rejected run and retry.
- Kept result: `verify verify: 0 implementation/check-verify-1794409870862-2028295.log`; `verify merge 7a05fe0d3173e26b5469297d0c94be8813c9e940: green`. Read the kept log with `akrogon log` and confirmed that the same previously failing browser-capture test now passes. The complete configured merge command completed green.
- Disposition: initial run `3d58f455-ef13-47b1-9ca1-c102305e41e0` is **inconsistent**, not a leaf regression. Both red and green logs are preserved above. No known-red cover, default-branch filing or out-of-scope browser repair is needed for a green retry under the lifecycle rule.
- Proceed to `merged --check` using the green receipt for this exact attempt and head. No advisory failure or unresolved operator action is retained.

- `akrogon phase agent-ledger-files merged --slot B --check --attempt 624e1211-0212-4ff3-b249-f3c352a35337` returned `ok`. The current merge receipt and Test-Change gates accepted the tested top.
- Completion-owner index and the sole leaf brief were gathered. Broadcast sender dependencies are installed locally to its skill folder: `check merge-b-broadcast-setup: 0 implementation/check-merge-b-broadcast-setup-1794409930399-2692467.log`, read back with `akrogon log`.
- Final action is the lifecycle-owned tested-head push/completion under the same attempt. B has run no direct git push, changed no code at merge, and left no temporary helpers or open review Nits.


### Push race — lifecycle-owned rebase

The final merged call did not complete: it printed `rerun tested=7a05fe0d3173e26b5469297d0c94be8813c9e940 pushed=265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`. Main advanced before the fast-forward push. The command already placed the worktree on the new rebased head `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`. This is not a completed merge and no broadcast was sent. Follow the rerun protocol under the same attempt: verify the new tree, merged --check, gather briefs and merged again. No manual fetch, rebase or push is performed by B.

- New applied target: `5450d748cfe3fbec73a768dee6b44ec45ea937fb`; new tested head: `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`. The intervening main commit changes the fixture-weave recorder and its test, outside this leaf's surfaces.
- `check merge-b-rerun-range: 0 implementation/check-merge-b-rerun-range-1794409998286-2783284.log`, read back with `akrogon log`, confirms all 20 leaf commits are equal after this second command-owned rebase. The original attempt ID remains active.


### Second red on the same capture unit — repair ending

- Same merge attempt: `624e1211-0212-4ff3-b249-f3c352a35337`.
- New rejected verify run: `c0b1032f-f25c-4634-b976-c02a310733c1`.
- Rebase target/base: `5450d748cfe3fbec73a768dee6b44ec45ea937fb`.
- Rejected/tested head: `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`.
- Full merge invocation: `akrogon verify --attempt 624e1211-0212-4ff3-b249-f3c352a35337`.
- Failing configured command, exactly: `bun run framework:verify`. Its core stage is `bun run framework:verify:core`; the failing child script is `bun run test:cf-workers-deploy`.
- Kept result: `verify verify: 1 implementation/check-verify-1794410304536-2737134.log`; `verify merge 265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e: red`. Read back with `akrogon log`, including the failure context and completed suite totals.
- Same failing real test: `capture waits for the current document load after a previous document loads during goto`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10333`, 2944.99 ms. Its suite ended normally with 574 passed and one failed out of 575 tests. The overall core stage ended with its own exit code 1 after 313.2 seconds, not a kill, crash or timeout.
- Short output: expected loaded-response SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined. On this run the trace lacks the mobile `/loaded.txt?w=390` request after its current-document load, while the desktop `/loaded.txt?w=1440` request completes. The initial red missed the desktop response instead.
- Cause judgment: the capture unit remains untouched by the ledger diff and the intervening main commit. It has now failed twice in this held attempt with a whole-suite green on the old top between them. The old-top green cannot cover the new tree. No default-branch base reproduction was run, so no known-red cover or default-branch-red filing is claimed.
- Ending: merge-issue states “A second red on the same command or unit ends with” check.fix. Take that ending for this recurring unit rather than modifying a browser expectation at merge or repeatedly retrying until green. No B mechanical repair, test expectation change, proof-command change or direct push was made.

### Handed to A — reproduce the rejected unit narrowly

Work from rejected head `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e` and preserve the rejected base/head and failure evidence above in implementation/report.md. The repo-pinned Bun is available at `./node_modules/.bin/bun`. The narrow reproduction command to run through akrogon run-check is:

```sh
akrogon run-check --name merge-capture-repro -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for the current document load after a previous document loads during goto'
```

This is a proposed narrow reproduction, not a claim that B ran it. A must establish the cause and obtain the skill-required red-before/green-after evidence for a product repair, or record a justified proof-command correction under the equivalence rule. Do not rerun the whole merge suite from check.fix. B performs the complete merge verification again after review.

For the later repair/rebase audit, the last fully reviewed pre-merge range was `ffa7d3117b17b3c6384ed9091a095fc77e7688d3..e6fa04b7ea6d09f6ee7f6e7213af7adf9aa1d05e`. The handed-off rebased range is `5450d748cfe3fbec73a768dee6b44ec45ea937fb..265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`, proven unchanged through the two range-diff logs above. Record any refresh with exact old/new base and head SHAs in implementation/report.md.

No issue-complete/epic-complete line was printed, and no Discord message was sent. The first merged call returned a rerun rather than completion. The leaf remains unmerged. No operator action, paid launch or live proof cleanup is pending. Broadcast dependencies were only prepared locally. The review-owned verify terminal is removed after reading its completed output.

## check.review after merge repair — 2026-11-11

Verdict: **fix**. Reviewed only `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e..aff1c850e8b1dc6420915a763308a6d62b0df304`. The repair is one descendant commit, with no branch refresh or new main commits to separate. Base remains `5450d748cfe3fbec73a768dee6b44ec45ea937fb`. Earlier ledger findings remain closed and their unchanged proofs remain valid. No code was changed or committed by B.

### F9 — Capture repair restores the never-quiet timeout

Source: production join prep calls `captureSite` for live and candidate sites through `captureRoute`. The existing supported page class starts quick background requests every 400 ms. This is the real capture contract documented in `issues/closed/capture-load-wait/capture-settle-signal/brief.md` criteria 1 and 4 and its design's bounded coverage correction, and exercised by the existing deploy-core ping case. The repair adds `await page.waitForLoadState("networkidle")` at unchanged-output.ts:734, requiring a 500 ms quiet interval before any capture can finish. Such a page now fails the capture bound even though no request remains unfinished, blocking join prep. This defect is introduced by the repair.

Live reproduction on reviewed HEAD uses the exported `captureSite`, a real local HTTP server, real Chromium, an immediate answered `/ping.txt` fetch followed by answered fetches every 400 ms, and the supported `settleTimeout: 2000` option. No browser events or unit under test are mocked. Setup ran first under the checkout installation lock. Result, read back with `akrogon log`: `check recheck-b-never-quiet: 1 implementation/check-recheck-b-never-quiet-1794411398933-841562.log`. It fails at 390px with `capture did not settle ... within 2000ms; unfinished requests:` and an empty pending list. Server and browser close in finally, no proof file was created, and the completed B-owned terminal t172 was read and removed.

The reported 576-pass suite does not catch this regression: its existing ping fixture stops after 80 x 400 ms on mobile and supplies a 45-second bound. The kept current full-suite log shows that case taking 33178.25 ms, so it passes only after the ping train ends. The production default is 30 seconds, and a continuing train has no idle interval at any bound. Preserve the supported never-quiet outcome while repairing the rejected digest failure. Do not treat this regression as an unrelated pre-existing red.

The new +300 ms timer case cannot justify the changed settlement contract. The prior bounded-coverage decision explicitly excludes requests first started by a timer after settlement. Its red therefore demonstrates that previously excluded work is now included, rather than reproducing CDP delivery lag for an already-started load/response-chain request. A corrected proof must exercise the actual rejected mechanism and retain the never-quiet behavior. This requires A's test/proof judgment under the check.repair exceptions, rather than B changing an expectation during review.

The report and new comments also call networkidle renderer-side accounting immune to Node delivery lag. Inspected the installed primary implementation, `node_modules/playwright-core/lib/coreBundle.js`: `_inflightRequestStarted`/`_inflightRequestFinished` maintain a server-side set, and `_startNetworkIdleTimer` uses `setTimeout(..., 500)` at lines 24562–24570. The claim is unsupported by that implementation. It does not establish that the original merge race has been removed.

### Evidence and trailer audit

Read the red/green/full-suite logs through `akrogon log`: `check-merge-capture-red-1794410881713-1235.log` (new timer case red, old source on rejected head), `check-merge-capture-green-1794410971238-14994.log` (19 capture cases green), and `check-merge-capture-allsuite-1794411166394-193724.log` (576 cases green). The original current-document-load case passes in the green runs. These results are retained as observed, but the timer red is not a faithful reproduction of the rejected load/response-chain race. The implementation report should retain the exact rejected base/head and exact narrow red/green command arguments when repairing that evidence, as required for a merge-red return.

Configured cheap evidence is current and green: `check-cheap-1794411194808-453095.log`, read back with `akrogon log`. Its run follows the final source/test edits. No full merge check was run in review. Worktree and `git diff --check` are clean.

The sole new Test-Change trailer names `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and cites the two merge reds. Existing assertions were not deleted or weakened, but its added timer case widens the contract as described in F9 and does not prove the claimed cause. No AREA, lesson, dependency, lockfile, runner configuration or ledger source changed. Opened the deploy skill's live documentation and the capture module contract. No additional documentation change is needed beyond correcting the repair's unsupported settlement claims. No reusable Nit, operator action, paid/live operation or resource cleanup remains.

Request `check.repair` with verdict `fix` for F9. All earlier ledger findings stay resolved.

## check.repair handoff for F9 — 2026-11-11

HEAD remains `aff1c850e8b1dc6420915a763308a6d62b0df304`, base `5450d748cfe3fbec73a768dee6b44ec45ea937fb`, with a clean worktree. Reread the leaf brief, design, plan, report and latest B findings. F9 is the sole open Fix. Earlier ledger findings remain closed. No code edit, commit, additional test launch, live operation or operator action occurred in this pass.

### Handed to A

- F9: correct the added delayed-timer test's expectation/proof and its coupled capture repair. Exception: check-issue check.repair assigns “any correction of a test expectation” and needed proof-command corrections to A. The new case asserts mandatory capture of a timer first firing after the earlier settlement boundary, contrary to the existing bounded contract. A product-only correction would leave that incompatible expectation in place. The original merge-red mechanism still needs a faithful proof using the existing runner and browser helpers, not new machinery.

The handoff is concrete: retain request accounting without requiring network quiet, preserve the 30-second default and shorter caller bounds, and show the rejected current-document-load behavior plus the never-quiet page working. Correct or replace the added +300 ms timer case according to the existing capture contract, and cite that source in its Test-Change trailer. The current ping test's finite train and 45-second bound are not evidence that a continuing never-quiet page can finish. The real-browser F9 red is already kept in `check-recheck-b-never-quiet-1794411398933-841562.log`; no duplicate red was run on the unchanged head.

The narrow rejected-unit command is recorded in the earlier merge handoff above. Use that existing guarded Bun runner, `serveHttp`, the shared Chromium fixture and capture trace. Preserve exact commands/arguments, rejected base/head and repair base/head in implementation/report.md. Distinguish observed CDP delivery order from a hypothesis, and remove the unsupported renderer-side networkidle claim. A corrected proof must exercise the original load/response-chain boundary rather than widen capture to unrelated timer work. Run the affected capture proofs and configured checks after the final edits. The complete merge suite remains the later merge phase's job.

The scripts search finds one capture settle function and one networkidle wait in that function. No sibling capture path needs an independent patch. No separate B-owned fix can be accepted before A resolves the incompatible expectation/proof. No missing runner, pending cleanup or operator blocker prevents A from working. Move to check.fix.

## check.review F9 repair re-check — 2026-11-11

Verdict: **fix**, for F10 below. F9 is closed. Reviewed head `74d321a1248d73f79a9601e29cc5088fc8c198d9`, base `5450d748cfe3fbec73a768dee6b44ec45ea937fb`. The report now correctly says the previous capture attempt was replaced rather than stacked. At the start of review HEAD was `4e77055d712a838ce241fa1f05fff2429c50c45c`; it was then recreated as `74d321a124` with the same tree and parent `265e8c6370`. Compared the trees directly: no file difference. Reviewed the final head and confirmed it stayed unchanged through the proof below.

B computed the rewrite audit through run-check, then read its kept output: `check recheck-b-f9-range: 0 implementation/check-recheck-b-f9-range-1794412815326-2583184.log`, comparing `5450d748cf..aff1c850e8` with `5450d748cf..74d321a124`. All 20 ledger commits are equal. Only the rejected capture commit is replaced. Main contributes no repair changes. The repair changes only unchanged-output.ts and deploy-core.test.ts. Earlier ledger findings remain closed and their unaffected evidence remains valid.

### F9 closed and current evidence

The repair removes networkidle and restores the existing short settlement checks, 30-second default and caller-supplied bounds. Renderer load completion and fetch/XHR start counters supplement the existing delivered-request accounting. The invalid +300 ms timer expectation is replaced with a fetch actually initiated during load dispatch, which the existing capture contract covers. The ping fixture now completes before its recurring request train ends.

Read A's kept outputs through `akrogon log`: `check-merge-capture-lag-red2-1794412126487-1635630.log` (original rejected case fails), `check-merge-capture-lag-green2-1794412464429-1984305.log` (that case passes), `check-merge-capture-lag-boundary-1794412490747-2010785.log` (load-handler case passes), `check-merge-capture-green-final-1794412469632-1990195.log` (ping and load-handler cases pass), `check-merge-capture-allsuite2-1794412615254-2020337.log` (576 tests pass), and `check-merge-capture-final2-1794412714087-2410438.log` (two final smoke cases pass). These are observed test outcomes; the delayed-event setup cannot yet be audited for causal fit, as F10 explains.

The full-suite run preceded a final runtime edit from function wrappers to Proxy wrappers for fetch/XHR. B therefore ran current capture-related cases on final head, with setup first under the checkout install lock:

```sh
akrogon run-check --name recheck-b-f9-current -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t capture'
```

Result read back with `akrogon log`: `check recheck-b-f9-current: 0 implementation/check-recheck-b-f9-current-1794412920338-2670802.log`, 24 pass, 394 filtered, zero fail. It includes original rejected current-document-load case, new load-handler fetch, delayed chained fetch, recurring ping page, timeout behavior, redirects, navigation away, service-worker refusal, decoded bodies and URL/disk capture. The ping case completes in 337.26 ms rather than waiting over 32 seconds. The default-bound test still fails capture at its expected 30-second bound and passes its assertion. B's terminal t175 was read and removed after normal completion. No temporary proof files or server remain from that test run.

Configured cheap evidence is current and green: `check-cheap-1794412737630-2416548.log`, read back with `akrogon log`. Its prior typecheck-red log is superseded by the final edit and green configured check. Worktree and `git diff --check` are clean. B ran no full merge suite and changed no code.

### F10 — Merge-red reproduction is missing its command and delay implementation

The merge-red return requires the report to carry the reproducing/rerun commands with arguments and base/head, and B must judge the proof's causal fit. Pass 4 of implementation/report.md gives three delayed-delivery log names and says events were delayed by 300 ms, but supplies none of those commands, flags or the delay/preload implementation. The kept logs contain only Bun test output and assertions. The final test file does not contain the delivery-delay setup, and the implementation artifact listing contains no retained preload/proof source. Thus B cannot check what was delayed, whether capture production code and test assertions were left intact, or whether red and green used the same setup. A matching missing-digest assertion alone does not establish that equivalence.

This is material to accepting the replacement capture repair after the rejected merge, not a new product defect or a request for broader testing. F9's product regression is resolved. Supply the exact red/green commands and their inputs, retaining the delay script as an evidence artifact or including its complete source in the report. Tie each kept run to its actual base/head/source state, including the red on rejected head `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`, and distinguish a simulated delay from the observed merge trace. Existing output can be reused if that record can establish the unchanged setup and source states. Otherwise rerun the narrow existing proof after preserving its inputs. No full merge suite is required for this documentation/evidence correction.

### Trailer, scope and disposition

The final replacement commit has one Test-Change trailer for `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, citing F9 and the earlier bounded capture contract. It accurately explains replacing the invalid timer expectation with a load-handler request. Other prior expectations remain intact. Opened the deploy skill's documentation, capture module contract and prior capture-settle-signal design. No documented capture behavior needs widening. No AREA, dependency, lockfile, runner, ledger source or lesson changed. No reusable Nit, operator action, paid/live proof or cleanup obligation is retained.

Request check.repair with verdict fix for F10's missing merge-red proof record. F9 and all earlier ledger findings stay closed.

## check.repair F10 evidence handoff — 2026-11-11

HEAD is unchanged at `74d321a1248d73f79a9601e29cc5088fc8c198d9`, base `5450d748cfe3fbec73a768dee6b44ec45ea937fb`; worktree is clean. Reread the phase instructions, brief, design, plan, implementation report and latest B findings. F10 is the sole open Fix. F9 and earlier ledger findings remain closed. The current 24-case capture run and configured cheap check stay valid because no source, test or dependency changed. No test was repeated and no code was edited or committed in this pass.

### Handed to A

- F10: complete the missing delayed-event proof recording using the existing Bun runner, Playwright preload seam and capture tests. This meets check.repair's explicit handoff rule for proof lacking only a “case, capture or recording that the existing runner and helpers can run.” It is missing historical command/input evidence, not missing proof machinery or a product fix. B cannot reconstruct A's exact prior preload from the assertion output.

Preserve the full delay/preload source and exact red/green command arguments in implementation/report.md or a linked evidence artifact under implementation/. Name the source base/head for each run, including rejected head `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e` and repaired head `74d321a1248d73f79a9601e29cc5088fc8c198d9`. Explain which events the preload delays and how it leaves production capture logic and test assertions unchanged. Link the three already-kept lag proof logs and distinguish the simulated delivery schedule from the observed full-merge trace. If that evidence can be recovered faithfully, no rerun or source change is needed. Otherwise preserve the setup before rerunning only the narrow red/green proof, with setup and cleanup through the existing workflow. Do not run the full merge suite or change the accepted capture behavior merely to fill the record.

There is no independent B-owned repair, operator action, missing runner, paid/live launch or pending cleanup. Move to check.fix for this evidence-only handoff.

## check.review F10 record re-check — 2026-11-11

Verdict: **ready**. Base remains `5450d748cfe3fbec73a768dee6b44ec45ea937fb`; reviewed HEAD remains `74d321a1248d73f79a9601e29cc5088fc8c198d9`. No commit, source, test, fixture, helper, dependency, lockfile or runner changed since the last review. No refresh or new range-diff is needed. Reviewed only the added implementation report entry and its linked `implementation/capture-lag-proof.md`. Worktree and `git diff --check` are clean.

### F10 closed

The linked record identifies the actual injection as temporary source instrumentation at event-listener registration, not a preload. It includes both source patches: the original three request callbacks are delivered through 300 ms timers, and the repair's additional request counter listener receives the same delay. The request handlers, interception, capture judgment and digest assertions otherwise remain those of their respective source states. This controls delivery into capture's request accounting without replacing its verdict or synthesizing response records. The same browser fixtures and assertions still determine red/green.

The record identifies rejected source `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`, common base `5450d748cf`, repaired source and its intermediate iterations. The saved Bun executable, isolate/timeout arguments and test selectors establish the scope: the original rejected test is selected by the final `-t` argument, and the load-handler boundary is exercised separately. The record abbreviates the after-run source restoration command as `<restore>`; this is cleanup notation rather than an unidentified proof input or changed test command. The now-explicit patches and command arguments resolve the material equivalence question that F10 held open. No exact environmental timing replay is claimed or required: these are controlled delayed-delivery reproductions of the missing-digest failure class.

Read the kept outputs again through `akrogon log`: `check-merge-capture-lag-red2-1794412126487-1635630.log` reports the original rejected test failing its unchanged digest assertion on the original capture source with delayed delivery; `check-merge-capture-lag-green2-1794412464429-1984305.log` reports that same test passing with repaired capture accounting under the corresponding delay; `check-merge-capture-lag-red-1794411888773-1366856.log` and `check-merge-capture-lag-boundary-1794412490747-2010785.log` show the load-handler boundary red/green. These completed runs agree with the record's named cases and outcomes. The larger merge-red logs and rejected base/head remain recorded in the merge section above. This closes the missing proof-input record, without claiming that a hand-selected 300 ms schedule is the original machine-load schedule.

### Current verification and disposition

No proof input changed in this evidence-only pass. Reuse B's final-head capture run, read back again: `check-recheck-b-f9-current-1794412920338-2670802.log`, 24 pass and zero fail. Reuse the current configured cheap check, also read back: `check-cheap-1794412737630-2416548.log`, green. The previous full deploy-suite result is historical coverage before the final wrapper edit; B's later final-head capture run covers the changed capture behavior. The complete configured merge suite remains the next merge phase's responsibility.

F9 and all earlier ledger findings stay closed. No Test-Change trailer was added because no code or test changed; the replacement commit's trailer remains audited in the preceding review. No documented product behavior changed in this pass. No AREA, lesson retirement, operator action, live/paid operation, temporary resource or reusable Nit is held. B made no code edit or commit and ran no redundant tests. Request merge with verdict ready.

## Merge attempt 1ed15d39-e4bf-437b-8ba1-5dc4c8e77abc — red wake

Applied target/base: `a791482f0230999cb8e8fc7bb5c58f66a4a96173`; prior reviewed base/head: `5450d748cfe3fbec73a768dee6b44ec45ea937fb..74d321a1248d73f79a9601e29cc5088fc8c198d9`; rebased top and current HEAD: `38e75f1c57a0f261a6ad2fa2dc1890d93d62b541`. Worktree is clean. B has not fetched, rebased, committed or pushed. `check merge-b2-range: 0 implementation/check-merge-b2-range-1794414391828-815649.log`, read through `akrogon log`, shows all 21 commits equal after the command-owned rebase.

Rejected run `84d0738f-22b3-4acd-84f6-0986d3565e04` belongs to this attempt and top. Its configured command is exactly `bun run framework:verify`, invoked by `akrogon verify --attempt 1ed15d39-e4bf-437b-8ba1-5dc4c8e77abc`. Read kept output `implementation/check-verify-1794414343511-164427.log`. The overall core stage ended with exit 1 after 345.9 seconds. No missing or killed whole-suite run is being presented as complete.

Four named cases failed: storefront-evidence.test.ts's `image evidence records size, srcset choice, lazy state, bytes and remote flags` (srcset gallery image absent) and `scroll-0 evidence is identical with and without card measurement` (different captured evidence), and design-prep.test.ts's `a DONE plan-1 log raises the generation and legacy DONE site logs get cycle+revision ids pretool accepts` and `a site create on a legacy design, a redesign and a repair each emit a new id` (both hit the test's 5000 ms timeout; expected subprocess status 0, got 1). The meta-content suite ended 70 pass/2 fail out of 72; homepage design ended 218 pass/2 fail out of 220. These are the named failures, apart from duplicate summary lines.

The capture repair's entire deploy suite passed: 576 pass, zero fail. It includes the original rejected current-document-load case, the new load-handler fetch and recurring ping case. The new reds exercise the separate test-verify capture CLI and homepage design-prep CLI. Their test files, fixtures and capture/design implementation are untouched by this leaf. Inspected their imports and entry points and the pushed range; no plausible cause in the leaf diff was found. The two homepage cases finish by the runner's test timeout, so no base-cover completeness is claimed for them. Take the lifecycle rule's one retry of the configured command on this unchanged top. No known-red cover, default-branch filing or source repair is claimed.

Retry command: `akrogon verify --attempt 1ed15d39-e4bf-437b-8ba1-5dc4c8e77abc`.

### Unchanged-top retry green

Retry run `7b4c290f-b83c-43ba-9aba-0a8ad492620b` completed normally: `verify verify: 0 implementation/check-verify-1794414838960-871548.log`; `verify merge 38e75f1c57a0f261a6ad2fa2dc1890d93d62b541: green`. The invocation, arguments and scope are exactly the retry command above; base remains `a791482f0230999cb8e8fc7bb5c58f66a4a96173` and tested head remains `38e75f1c57a0f261a6ad2fa2dc1890d93d62b541`. No edit or commit occurred between runs. Read back the completed log with `akrogon log` and confirmed that all four previously failing cases now pass. Storefront coverage is 72/72, homepage design is 220/220, and the deploy capture suite is 576/576.

Disposition: rejected run `84d0738f-22b3-4acd-84f6-0986d3565e04` is **inconsistent**. Both logs are retained. No known-red cover or default-branch filing is claimed. The final green receipt covers the current rebased tree. The completed B-owned retry terminal t17s was read and removed. Proceed with merged --check under this attempt; no source repair, open Nit or operator action remains.

`akrogon phase agent-ledger-files merged --slot B --check --attempt 1ed15d39-e4bf-437b-8ba1-5dc4c8e77abc` returned `ok`. Gathered standalone completion owner `hook-state-writes` from ISSUE.md and its sole leaf brief. No broadcast has been sent yet. Final action is the lifecycle-owned push and completion on the checked top, with no direct git push or source mutation by B.
