# Slot B review

Date 2026-11-22. Verdict **fix**.

Base `01569d27e7c221be005f4dea80df7bfb3678646c`. Reviewed head `d1de88893699c0dd9d63712cfaaade3d97327a54`. The worktree was clean.

## Fixes

- **F1. The committed Buffalo projection retains raw tool output.** Criterion 1 and the design require blanked text from Buffalo record `8e7cf6e0-1ef3-47aa-ba05-eee9585bb847`. I reran the documented capture into a temporary directory and compared it byte for byte with the committed fixture. Fixture lines 32, 171 and 174 carry string `toolUseResult` values identical to the source transcript entries, matched by UUID. One contains client identifiers and another contains a local path. The capture at `.claude/hooks/tests/fixtures/effort-from-transcript/capture-projection.ts:163` copies scalar results directly and spreads structured results, while the classifier needs only the handback success shape. Regenerate the projection from an allowlist and ensure the raw fixture in test commit `fbfc5de729` stays out of the landing history. The fixture's README currently says all text is blanked, which the capture contradicts.
- **F2. Reconcile can complete a newer attempt at the same handoff.** `pretool-skill.ts:498` admits a new dispatch into the handoff window and `hook-state-tracking.ts:349` replaces the completed record there. This is the same supported retry shape exercised in `step-commit-retry-ownership.test.ts:155`. After attempt A blocks on effort, an operator can retry that handoff as B, then reconcile A while B is live. `effort-evidence-reconcile.ts:233` resolves B by path alone and submits A's deferred log to B's completer. An unclaimed B can lose its own completion claim. A claimed B can be finalized without observing B's transcript. The follow-on writes, including closing the output window, use B's record. Criterion 5 requires re-reading and updating the same dispatch. Bind the drain to the stored attempt identity before any live-dispatch write. Use that same identity for gate execution and consumption. For the documented slash-rooted handoff spelling, the gate executor currently receives the raw path at `effort-evidence-reconcile.ts:212` and the live completer consumes the normalized key from `skill-completion.ts:228`. `gateRunCurrent` requires exact equality, so a successful gate cannot drain this mismatch. Cover both a same-handoff replacement and a slash-rooted handoff with a blocking gate.
- **F3. Normal TaskStop replay can refuse before re-reading effort.** The installed `SubagentStart` hook (`.claude/settings.json:236`, `subagentstart-lifecycle.ts:26`) creates a ledger entry for a regular fork. TaskStop completes through `posttool-taskstop-skill.ts:155` without a SubagentStop ledger event, as the design states. For a mismatch deferral in this shape, `recheck-completion.ts:453` takes the ledger branch merely because the start entry exists, then `:308` refuses with `no recorded stop for agent`. Even a transcript ending in its own successful handback never reaches the classifier. Criterion 5 and D3 require this replay to recover without rerunning the skill. `reconcile-effort-4` seeds no lifecycle events, so it exercises only the ledger-free branch. Prove the printed command on a TaskStop-shaped attempt with a start and without a stop.
- **F4. The printed recheck appends an unlinked evidence record.** On the passing deferred replay path, `recheck-completion.ts:521` delegates the append to `recordEffortEvidence`. At `skill-completion.ts:797` that writer hardcodes `supersedes: null`. The resulting `cli-replay` line cannot identify which prior mismatch it supersedes; the reconcile CLI already writes the previous record ID. Criterion 5 calls for a superseding record from each command. `reconcile-effort-4` checks the status, source and dispatch ID, which all pass with a null link. Require the previous record ID at this CLI boundary.
- **F5. A mismatch notice omits the mismatch when ordinary gates are unrun.** A normal pinned fork such as `design-satellite-homepage` on its `network-plan` route has a blocking verification gate in its checked-in `verification-gates.json`. The stop hook consumes gates and can see no attempt-bound run. `skill-completion.ts:426` selects the gate outcome before it reaches the mismatch notice. Existing `subagent-stop-completion.test.ts:683` exercises this combined state and expects `GATE_UNRUN` while independently asserting an effort mismatch. The delivered notice gives the operator only the gate issue and command. Criterion 3 requires the mismatch to be visible in that notice. Keep the gate refusal and cover the mismatch and executable command together.
- **F6. The planned hook verification has stale red evidence.** `implementation/check-effort-verify-1795369166015-2781606.log` exited 1 and still runs the previous `effort-c` expectation plus the previous `pretool-skill-resume-gate` and phase-aware residue assertions. All three changed in the reviewed head. The report claims these files now pass, but its split test invocations have no retained current logs, and the green `cheap` receipt excludes `hooks:selftest`. The kept full-suite run also has two unrelated unnamed setup timeouts, with no cited base logs to verify the report's attribution. The planned `bun run hooks:verify` needs current kept evidence or a recorded proof-command correction with the same relevant cases and the equivalence evidence required by plan.synthesis.

## Verification

- Ran the planned three-file command on the reviewed head via `akrogon run-check`. `check review-b-effort-criteria: 0 implementation/check-review-b-effort-criteria-1795370333203-2692993.log`, read back with `akrogon log`, shows 60 pass and 0 fail. The focused run covers those proof files. F6 covers the separate planned `hooks:verify` run.
- `git diff --check` passed. The branch contains the red-first test commit and the product commit. Product search found no remaining hook-payload effort readers or legacy reason/field writers.
- Read back the plan's original red logs `check-effort-c134-taskstop-1795363084437-2174911.log` (1, 3, 4), `check-effort-c2-subagentstop-1795363104905-2190536.log` (2) and `check-effort-c156-rereads-1795363093587-2184408.log` (5, 6) via `akrogon log`. Each fails its named criterion cases. Later implementation red logs for C1–4 also exist.
- `akrogon verify` receipt `05c88293-c0c7-415f-b2c8-238336575344` identifies the exact reviewed head, scope `leaf` and exit 0. Read back its `implementation/check-cheap-1795369741363-1787117.log` (green, includes hook typecheck).
- Compared the current planned cases with each criterion. C1 tests the TaskStop hook with the Buffalo projection; F1 concerns the projection itself. C2 invokes the SubagentStop hook with an off-pin payload. C3 covers mismatch and replay notice with no blocking gate; F5 covers the missing condition. C4 is covered at the rule and real PreToolUse boundaries. C5's reconcile test asserts supersession, state cleanup and live outcome, and the existing wrong-effort test leaves the failure open. The printed-command test omits the TaskStop ledger shape and the evidence link (F3–F4). C6 covers the final-reply tail at reconcile, with the stored-message write also asserted in the SubagentStop handler test.
- Read `docs/reference-index.md`, `.claude/hooks/AREA.md` and `.claude/workflow/orchestrator/invoke-contract.md` for completion, gate, and replay behavior. No existing documented behavior needs a text change. The new fixture README discrepancy is included in F1. No AREA or lesson file changed.
- Readiness has no grants. The kept run records show local proof commands only, with no paid or live operations. The implementation's abandoned full-suite run has its `cleared-ef675ede-8c1d-467e-bf50-bb3e7ddc3b98.md` record. The completed red log is the pre-fix run covered by F6.

## Test-Change audit

Compared `origin/main..HEAD` against the installed `src/test-files.ts` path rule. All 15 trailers name exact changed existing paths. The three added fixture files need no trailer.

| Commit | Path under `.claude/hooks/tests/` | Judgment |
| --- | --- | --- |
| `fbfc5de729` | `effort-evidence-reconcile.test.ts` | C5–6 support the new stored-mismatch proof cases. F3 and F4 identify gaps in the printed-command case. |
| `fbfc5de729` | `effort-failures.test.ts` | C1, C3 and C4 support the projection replay, deferral and notice, and cross-spawn test changes. |
| `fbfc5de729` | `subagent-stop-completion.test.ts` | C2 supports the new off-pin SubagentStop payload case. |
| `d1de888936` | `effort-evidence.test.ts` | The brief's field removal invalidates the hook-level fixture and its old expectations. |
| `d1de888936` | `effort-guard.test.ts` | The brief's deletion of the hook-level input invalidates its two classifier cases. |
| `d1de888936` | `effort-failures.test.ts` | C3–4 support the deferral assertion and removal of tests for the deleted cross-spawn rule, including its former allow exceptions. Separate verification-gate coverage stays. |
| `d1de888936` | `effort-evidence-reconcile.test.ts` | C5–6 support a real fork fixture, its context prompt, and the live completion assertion. The extra unclaimed-completer evidence record follows the current path. |
| `d1de888936` | `dispatch-outcome.test.ts` | The brief removes the input field; outcome assertions stay. |
| `d1de888936` | `fork-terminal-stop.test.ts` | The brief removes the input field; terminal assertions stay. |
| `d1de888936` | `phase-advance-replays.test.ts` | The brief removes the observed record field; replay assertions stay. |
| `d1de888936` | `phase-aware-residue.test.ts` | C4 supports deleting old effort admission assertions; non-effort and reconcile assertions stay. |
| `d1de888936` | `pretool-skill.test.ts` | C4 supports exit 0 with the unrelated effort failure still present. |
| `d1de888936` | `residue-gate-runner.test.ts` | The brief removes the input field; the gate assertion stays. |
| `d1de888936` | `subagent-stop-completion.test.ts` | The trailer cites C4, which concerns spawn admission. C3 explicitly supplies the source for the revised mismatch notice, including the positional-no-log case. |
| `d1de888936` | `subagent-stop-handler.test.ts` | C3 and C6 support changing the no-deferral assertion to the deferred log and stop message. |

## 2026-11-22 check.repair

Both initial reviews examined `d1de88893699c0dd9d63712cfaaade3d97327a54`. A's F1 and B's F1 describe the same recorded fixture.


### Slot B repairs

- **F2** Test `c75465a837`, fix `8080bfc0cf`. The deferred drain compares the retained session, opening time and tool call with the record at the canonical window key. Gates use that key. Completion rechecks the attempt under the lease lock after gate execution. A replaced attempt no longer sends its old log through the new attempt's completer.
- **F3** Test `da4702c121`, fix `92d9cdcbfb`. A start-only ledger can use the existing handback transcript proof when attributable TaskStop evidence was recorded at or after its latest start.
- **F4** Test `dd04703078`, fix `acb88829bf`. Deferred CLI replay records the prior evidence ID in `supersedes`.
- **F5** Test `05182800bd`, fix `45079b876e`. The `GATE_UNRUN` notice includes the effort mismatch detail and keeps the gate's executable recheck command.

The review-head reproduction run `check repair-effort-red: 1 implementation/check-repair-effort-red-1795371734051-3412660.log` showed four failures, one for each fix. The replacement was claimed while the slash-rooted attempt stayed blocked, TaskStop replay refused with `no recorded stop`, the replay evidence link was null, and the unrun-gate notice omitted the mismatch. Read back with `akrogon log`.


Repaired head `45079b876eef4e66d62d4af23fdd794f94978e51`.

- `check repair-effort-green: 0 implementation/check-repair-effort-green-1795372607796-1267462.log`. The planned three-file command passed all 62 cases, including the four reproductions, and `bun run hooks:typecheck` exited 0.
- `check repair-effort-replay-compat: 0 implementation/check-repair-effort-replay-compat-1795372618394-1291640.log`. All 76 cases passed in `gate-runs-outside-hooks.test.ts` and `phase-advance-replays.test.ts`, including a still-mismatched replay keeping its deferral and phase close after verified replay.
- Both logs were read back with `akrogon log`. The worktree is clean and `git diff --check` passed.

### Handed to A

- **F1 (both reviews)** is a correction of the committed C1 capture. Use the existing `capture-projection.ts` and the README's Buffalo source to regenerate it with raw tool text removed. Preserve the handback result shape needed by the TaskStop proof. Replace the raw fixture in the branch's test commit so it cannot enter landing history, and keep current red-first and green evidence.
- **F6** needs current kept evidence for the planned `bun run hooks:verify` or A's proof-command correction under plan.synthesis. Record the prior command, its replacement, the reason, the equivalent cases and the fail-first evidence if correcting it.

## 2026-11-22 re-review after check.fix

Prior base `01569d27e7c221be005f4dea80df7bfb3678646c` and repaired head `45079b876eef4e66d62d4af23fdd794f94978e51`. Handed-off base `89f8eb7d5f9d8984545425ed45d5b048daf37918` and reviewed head `98bb1b3d3bf2178fb1ab74dfd865b874e82f8876`.

- The range comparison pairs all ten commits. The nine product and B repair patches match their prior versions. The change in test commit `7ee81b03b9` is confined to the capture script, the regenerated projection, and the two effective `Test-Change` trailers that cite F1. Git's parsed trailers cover all 12 changed existing test paths across the range.
- **F1.** The fixture contains 283 entries. Its three scalar tool results are blanked, and the actual structured result contains only the blanked message and successful handback flag. The projected tail still carries the correlated handback result and terminal flag. The original raw-fixture commit `fbfc5de729` is outside the reviewed ancestry.
- **F2–F5.** The range comparison preserves the fixes and reproductions. All four regression cases passed in the current full hook suite.
- **F6.** The planned `bun run hooks:verify` retry exited 0 in `implementation/check-effort-verify-fix2-1795374477592-1220223.log`, with 5,595 hook selftests, 23 parity tests, and 345 wiring tests passing. The preceding `check-effort-verify-fix-1795373840640-3275210.log` exited 1 with two timeouts that passed on the same-command retry, so that result is inconsistent. Both logs were read with `akrogon log`. Runner configuration is unchanged by the leaf. The green run's `b98c698d71` and the review head share tree `600c5b1917e343d80846ff23333885122cf1689d`. The trailer rewrite is the only difference between their ranges.
- The green leaf receipt `f0136cfa-25a5-40b5-8405-f7a6dc1d81b4` has exit 0 and the same tree. Read back its configured `cheap` log `implementation/check-cheap-1795375632393-2167603.log`. The worktree is clean, and `git diff --check` passed.
- No documented behavior changed. The fixture README's capture command and terminal contract still match. No paid, model, or live operations were used.
- `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1795376259750-4131956.log` records the commit pairing.
- `check review-b-capture-audit: 0 implementation/check-review-b-capture-audit-1795376259556-3608.log` reproduces the committed projection byte for byte from the README source. All ten branch commits carry the same sanitized blob.
- `check review-b-sanitized-red-first: 1 implementation/check-review-b-sanitized-red-first-1795376273112-3603.log` confirms C1 and C4 fail as intended on the rebased test-only commit `7ee81b03b9`. TaskStop still reports `mismatch` and the unrelated spawn gets an `effort-failure` block. Both cases pass in the green suite. The temporary checkout was removed. All three logs were read back with `akrogon log`.

Verdict **ready**. F1–F6 are closed.

## 2026-11-22 check.repair after red merge exit

Land run `15e2dead-abe0-49d6-becf-7e0a34a43488` for attempt `7ae10339-0532-4f89-9e96-752f8f4e1871` ran `bun run framework:verify`. The receipt records base `fc1283fb2e5a01f654f373b4b27b2d3d725f1f06` and top `4b2832e741c896b0d7aa3cce380817a16ee05f54`. The worktree is at that top. The merge exit carries no separate refusal or base-verdict ID.

- `check verify: 1 implementation/check-verify-1795380401122-3211070.log` completed with one failed case in `test:satellite-network`. Read back via `akrogon log`. The child for `chain recorded audit > a missing recording set refuses with the capture command` stopped with a null exit code after the test's 8-second watchdog. The runner reported 208 passes, one skip and one failure. The nested child logged startup without an assertion result.
- The leaf patch leaves the satellite chain test, its fixture runner, its linked-repo harness and the test command untouched. The range comparison from reviewed head `98bb1b3d3b` to the land top pairs all ten leaf commits with identical patches. An earlier land log for `walk-gates-carry-phase`, `check-verify-1795379788168-2028621.log`, passed this case in 7.61 seconds under the same 8-second watchdog.
- The narrow recheck on the unchanged land top ran `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t 'a missing recording set refuses with the capture command$'` with the runner's original watchdog. `check merge-red-chain-audit: 0 implementation/check-merge-red-chain-audit-1795381572624-187958.log` passed the case in 3.69 seconds. Read back via `akrogon log`. The adjacent `repair-round-bound` candidate built on the same base also passed it in 5.62 seconds during full verification, in `check-verify-1795381005187-126383.log`.
- Disposition **inconsistent**. The exact case passed on the unchanged top, and the patch and logs show no leaf cause or separate reproducible main failure. The worktree is clean. Return the existing commit to merge.

## 2026-11-22 check.repair after second red merge exit

Land run `a50f2fe1-f38c-4ab4-83ce-dbffcb9c3fa3` for attempt `7a4caa15-f0e9-4f5e-a4d5-6f1aa608d851` ran `bun run framework:verify` on base `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875` and top `679ed14359459e9c9e9d828f25eaa973481d70c8`. The worktree is at that top. The merge exit has no separate refusal or base-verdict ID. The range comparison against the first land shows all ten leaf patches are identical.

- `check verify: 1 implementation/check-verify-1795382790019-2829214.log` records two failed units. Read back via `akrogon log`. The previous missing-recording case passed in 6.14 seconds in this land.
- **Satellite replay deadline.** `test:satellite-network` failed `the recorded-pass chain test enforces its measured deadline`. The child actually passed in 21.22 seconds and returned 0, where the watchdog proof expected nonzero. Main commit `793f363567` raised the replay watchdog from 15 to 34 seconds in `chain-evidence-replay.test.ts`. `chain-timeout.test.ts:47` still supplies 15,000 ms to the helper. Its injected checker sleeps 17 seconds, so the current 34-second watchdog allows the replay to pass. These test files and their runner are outside the leaf patch. This is a regression on the new main base.
- **Hero first paint.** `test:sb-hero-first-paint` reported `[FAIL] gate case hidden-scroll-io: exit 0` after the checker reported both viewports OK. The hero fixture and its command are outside the leaf patch.
- Ran the exact watchdog assertion on the recorded land top with `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts -t 'the recorded-pass chain test enforces its measured deadline$'`. `check merge-red-chain-deadline: 1 implementation/check-merge-red-chain-deadline-1795383462744-403736.log` reproduced the expected-nonzero assertion failure. The replay child passed after 22.59 seconds and exited 0. Read back via `akrogon log`. This confirms the main regression outside the full landing run.
- The narrow available hero command, `bun run test:sb-hero-first-paint`, passed on the same top, including `hidden-scroll-io`. `check merge-red-hero-first-paint: 0 implementation/check-merge-red-hero-first-paint-1795383604134-433139.log`, read back via `akrogon log`. Disposition **inconsistent** for that fixture result.
- Disposition **main red** for the replay watchdog. The tracked main still contains the 15-second proof input and the 34-second runner limit. Recover after the watchdog proof and runner use the same deadline and the focused test passes. The leaf worktree is clean and the ten reviewed patches are intact.

## 2026-11-22 re-review after main-red recovery

Recovered base `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875`, rejected top `679ed14359459e9c9e9d828f25eaa973481d70c8`, reviewed head `5b218f2f7ba4d39e659b3ef8dc39889c2ea724ce`, tracked main `1e5c405049606e95dee096df860dd8dda77774a3`. The repair diff adds one commit and changes one test input. Its `Test-Change` trailer cites the original main change and failing deadline.

- The rejected land run `a50f2fe1-f38c-4ab4-83ce-dbffcb9c3fa3` ran `bun run framework:verify` and exited 1. The exact watchdog test reproduced on the rejected top, with the child exiting 0 in `check-fix-red-chain-deadline-1795384861860-124140.log`. At the reviewed head, both assertions passed in `check-fix-chain-deadline-green-1795386272425-2919040.log`. The recorded-pass probe ended in 36.58 seconds. The previously intermittent hero check passed on the rejected top.
- The planned hook verification passed at the reviewed head in `check-fix-hooks-verify-1795387463297-172832.log`, including 5,610 hook selftests. Configured `cheap` passed on that same SHA in receipt `a286aef8-64f7-4e67-85f8-1c0d3b3340e7` and `check-cheap-1795388101169-2963492.log`. Read back the cited logs with `akrogon log`. The worktree is clean and the repair diff passes `git diff --check`.
- **F7. The recovery commit conflicts with the fix already on main.** Main commit `f0c8cf52de` makes the replay and its watchdog proof read the same deadline from `chain-test.ts`. The recovery commit replaces the old argument with a separate numeric literal at `chain-timeout.test.ts:47`. Applying just that recovery commit to tracked main with `git merge-tree --write-tree --name-only --merge-base=679ed14359 origin/main HEAD` reports a content conflict at the proof. This blocks landing and retaining the branch line would restore the duplicated setting that caused the failure. Refresh the leaf on tracked main, keep its shared deadline implementation, and omit the now-redundant recovery edit. The full-range merge preview also identifies a separate overlap with main in `hook-state-tracking.ts` for the refresh to resolve.

Verdict **fix** for F7.

## 2026-11-23 check.repair for F7

Fetched `origin/main` at `1e5c405049606e95dee096df860dd8dda77774a3`. Rebased the ten reviewed leaf commits from `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875` and prior head `5b218f2f7ba4d39e659b3ef8dc39889c2ea724ce` to head `2e02cda0208405a1550d341375bc2f632448f087`.

- **F7.** Dropped the superseded leaf commit `5b218f2f7b` during the rebase. Main's `f0c8cf52de` supplies the shared deadline to both the recorded replay and watchdog proof. The isolated merge preview previously conflicted in `chain-timeout.test.ts`. After the rebase, `git merge-tree --write-tree --name-only origin/main HEAD` exits 0 and returns reviewed tree `27bcae6861a568904b85386460782b38b990877f`. The leaf diff contains no satellite-network changes.
- The only rebase conflict was the import from `hook-state-core.ts` in `hook-state-tracking.ts`. Kept main's `BUSINESS_RECORD_AMEND_SKILL` and the leaf's `hardBreakKey`. The rest of each change applies independently.
- `git range-diff bbc90fb60..5b218f2f7b 1e5c405049..2e02cda020` pairs all ten reviewed commits. The import resolution is the only modified patch and the superseded deadline commit is the only omission. The sanitized Buffalo fixture retains its prior blob. The worktree is clean and `git diff --check` passed.
- `check repair-f7-criteria: 0 implementation/check-repair-f7-criteria-1795388760139-603469.log` passed all 62 planned effort tests and both watchdog tests on the rebased head. The recorded-pass watchdog proof finished in 37.12 seconds with the shared 34-second deadline.
- `akrogon verify` receipt `d9f470a8-79dd-46ea-b882-052a1ec6203d` is green for the rebased SHA and tree. `check-cheap-1795388726458-603852.log` passed the configured leaf check. Read both cited check logs with `akrogon log`.
- `check repair-f7-hooks: 0 implementation/check-repair-f7-hooks-1795389448255-603413.log` passed the planned `bun run hooks:verify` command. Read back via `akrogon log`.
- Main advanced to `9f7c505bc67603261555d941ec2c229bff147e6d` during verification. The final merge preview against tracked main still exits 0. F7 is closed. Return the rebased head to merge.
