# Review B — gate-runs-outside-hooks

Date: 2026-10-29
Slot: B
Phase: check.review (initial, blind)
Base: `06df22700d14236fc32b7358a25e769824d7944e`
Reviewed head: `2cb7e82b11fea43a48adaec3b5c3ac5c6ab294e7`
Verdict: **fix**

## Fixes

### F1 — Inspected non-unit files do not invalidate cached gate results

Location: `.claude/hooks/infrastructure/verification-gates.ts:517–524,549–554`, `.claude/hooks/infrastructure/residue-triage.ts:427–434`.

Real source: the declared `arch-create-analytics-config` gate `analytics-apply-output` reads `analytics-apply-branch.json` and `outputs.json` under the handoff's `deliverable_dir`. Ordinary phase handoffs do not carry `work.items`, so `problemRecordContext` records `artifacts: {}` for these inputs. The new executor skips any matching result with that empty fingerprint, and consume accepts it.

Reproduction at the real executor/consume boundary used the existing `scripts/fixtures/analytics-apply/configured-pass` and `empty-fail` fixtures, without altering gate declarations or scripts. Run the configured fixture, replace its outputs.json with the empty-fail fixture's outputs.json, then resume and consume the same attempt. The real gate independently exits 1 (`ANALYTICS_APPLY_INCOMPLETE`), but resume returns `ran: []` and consume returns `produced: [], failedGate: null, unrun: []`. The reverse also fails: after repairing a failed run with configured-pass outputs.json, the real gate exits 0 while resume keeps the old failed outcome.

Consequence today: changed analytics output can pass completion on obsolete evidence, and repairing an output cannot clear the same attempt's cached failure. This is introduced by the new reuse of stored runs, even though the old recorder also omitted these file hashes.

Required outcome: design Q3 build-binding correction binds runs to inspected artifact revisions; brief C2/C4 require current results and classify stale results as unrun. Bind the actual inspected non-unit revisions so changes invalidate both passed and failed cached results. Retain resumability for unchanged inputs.

Evidence, read back with `akrogon log`:
`check B-real-artifact-currency: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-real-artifact-currency-1793267488525-4110175.log`
This proof intentionally asserts the observed defect and exits 0. Its independent direct-gate checks return the opposite verdict to the cached result in both directions.

### F2 — Bare direct recordless completion retains no executable gate selector

Location: `.claude/hooks/posttool/posttool-skill.ts:275–280`, `.claude/hooks/posttool/skill-completion.ts:222–224,914–934`.

Real source: the direct PostToolUse path already exercised by committed `t9b-recordless-direct`, with a handoff and successful log but no admission record. Only the pinned deferred branch captures a gate_attempt. The ordinary recordless path calls completeDispatch without one.

Reproduction: replay that existing direct fixture with session `B-direct-session`, then inspect the hook notice and unknown problems. The notice is `verification gates unrun: gate-a, gate-b; run rerun skill test-gate-plain`. Neither problem retains session/window/opened_at or names an executable runner selector. Repeating that completion cannot consume results under an identity it never retains.

Consequence today: direct recordless work produces an unrun obligation without the executable recovery path C9 explicitly requires. The existing t9b only checks unknown presence and no progression, so it passes while omitting the selector requirement. The selector test t9 starts from a manually seeded pending-inline entry and does not cover this source.

Required outcome: retain the direct attempt selector and name the runner with skill as step, session, handoff window and opened_at, as brief C9 and design's direct-mode correction require. Plan D6's bare `rerun skill` branch does not satisfy that locked outcome.

Evidence, read back with `akrogon log`:
`check B-selector-and-write-boundary: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-selector-and-write-boundary-1793267564224-4120623.log`
Case `B-direct-selector` is red. The temporary proof reused the committed fixture and spawned the real PostToolUse script. Its assertion checks the executable command, not notice prose.

### F3 — Live attempt identity is not revalidated when results are written

Location: `.claude/hooks/infrastructure/verification-gates.ts:523–524`, `.claude/hooks/infrastructure/hook-state-tracking.ts:1630–1660`, `.claude/hooks/scripts/run-verification-gates.ts:137–193`.

Real source: the live runner executes outside the lease lock while completion and direct redispatch can claim and replace the same handoff's record. Those are existing claimDispatch and bindDispatchAgent transitions. The CLI resolves the live record once, and recordGateRun writes unconditionally under the saved triple after each potentially long gate.

Reproduction: admit a direct fixture through real pretool, launch the real CLI, wait until its first gate starts, claim its record and replace it through bindDispatchAgent. In the kept run, opened_at changed from 1793267563459 to 1793267563516 before the gate finished. The old runner still recorded both gate-a and gate-b under the removed identity and returned exit 0 with `gates recorded for attempt .../1793267563459`.

Consequence today: the runner accepts a live attempt that ceased to be valid during execution, publishes late evidence for it and continues the remaining scripts instead of refusing. Matching at consume prevents the replacement from consuming that triple, but does not implement the required write-time validation.

Required outcome: design Correction 2 explicitly requires the captured identity to be revalidated when results are written, extending brief C2's live-record refusal contract. Enforce that at the write boundary, while preserving the explicitly supported retained/recordless recovery mode.

Evidence: the same `check B-selector-and-write-boundary: 1` log above, read back with `akrogon log`, case `B-revalidate-write` red. No product files were changed by the proof.

## Verification

- Current criterion command, unchanged from plan: `bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`, **20 pass / 0 fail**. This run is after the latest t6 change and closes the report's stale initial criterion-run evidence gap. It does not cover F1–F3's missing conditions.
  `check B-criterion-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-criterion-current-1793267449244-4094514.log`
- Planned residue command has current implementation evidence, **55 pass / 0 fail**, covering the four exact files plan names. No later change touched those files or their product inputs.
  `check residue-verdicts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-residue-verdicts-1793267190574-3896427.log`
- Read the deliberate-break logs: B1 makes t5 red, B2 makes the rewritten t6 red, B3 makes t3 red. Each break was reverted. B2's earlier seeded test could not observe retirement-at-write; the report's t6 correction preserves C6's observable result and exercises the real writer. The subsequent B2 failure supplies its equivalence guard.
  `check B1-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B1-break-1793267127840-3866186.log`
  `check B2-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B2-break-1793267169177-3885438.log`
  `check B3-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B3-break-1793267187224-3894653.log`
- Read the retained final configured cheap log. It identifies reviewed head `2cb7e82b11fea43a48adaec3b5c3ac5c6ab294e7`, includes green hooks:typecheck and completed verification commands. No runner/configuration changes skip or disable the planned tests. The implementation's complete verify was not rerun without a code change.
  `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-cheap-1793267327152-4009724.log`
- No hook caller reaches executeVerificationGates. The two unbounded recovery callers invoke it before their lease-locked completion/drain paths. Attempt matching includes all three fields. Finished runs record per gate. Retirement moved to consume, with produced findings excluded. The seven gate-owning skill documents include the runner last-step command. No hook timeout changed.
- Temporary proof scripts, scratch state and base worktrees were cleaned up. The code worktree remains unchanged and at the reviewed head.

## Planned suite base red and intake

Exact planned command:
`bun test --timeout=300000 ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts`

Current head and its exact retry both report **58 pass / 1 fail**, with the same real test `lagging fork with persisted delivery reconciles without losing its delivery verdict`, at effort-evidence-reconcile.test.ts:282: `Received value must be a string: undefined`. The identical command on a detached, dependency-installed base worktree reports **57 pass / 1 fail**, with the same test and failure. Both runners completed. The base has one fewer test because the executor route test is new. The context-delivery classification branch and this assertion already exist at base; the matching result supports an existing fixture/cache isolation defect rather than a leaf regression. This is an auxiliary regression-suite base red, not a passing result or proof of any red done-criterion.

The implementation report's isolated/full-file green retries did not retry the three-file command with the same scope, so its `inconsistent` label is not established for that command. No proof command was changed or silently substituted in this review.

Read back all three logs with `akrogon log`:
`check B-gate-suites-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-gate-suites-current-1793267579286-4121388.log`
`check B-gate-suites-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-gate-suites-retry-1793267613444-4123655.log`
`check B-gate-suites-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/check-B-gate-suites-base-1793267673001-4126834.log`

Lifecycle seed-issue routing: root akrogon.yaml declares `Tamdoma/tamdoma-framework`; origin agrees. Two lookups (author @me since 2026-10-27, limit 20; keywords `reconcile persisted delivery`, limit 10; both states all) each failed 401 and were retried once with the same result. Creation was attempted once, without ambiguous retries:
`gh issue create -R Tamdoma/tamdoma-framework --title 'Combined hook suite loses persisted delivery verdict on compared base' --body-file -`
Configured gh authentication returned `HTTP 401: Requires authentication (https://api.github.com/graphql)`. No issue was created, and no authenticated account identity was available. This failed intake is recorded here as the lifecycle filing rule permits; it is not a product done-criterion blocker.
`check B-base-red-file: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-base-red-file-1793267735811-4134875.log`

Last operation: intake failed with HTTP 401; both issue searches also failed
Next: none intake not submitted because GitHub authentication was rejected

## Documentation and paths

Opened the behavior docs `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md`, the reference index and the changed skill instructions. The new documented consume-only/outside-lock behavior matches the wiring reviewed, subject to F1–F3.

One repository-root command listed every concrete path named in changed AREA.md with existence. Code, harness and linked doc paths exist, including the new relative scripts/run-verification-gates.ts. `.spec/` and `.spec/orchestrator/.hook-state.json` are absent runtime state on this clean worktree, not dead source pointers. No documentation Fix is justified by their absence.
`check B-area-path-list: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-area-path-list-1793267640970-4125354.log`

## Test-Change trailers

Listed trailers in `06df22700d14236fc32b7358a25e769824d7944e..HEAD` and applied the path rule in the installed akrogon source `src/test-files.ts`.

| Commit | Trailers and judgment |
| --- | --- |
| `164d02e270` | New gate-runs-outside-hooks criterion file. Its trailer describes the addition; no old test was changed. |
| `201d368db4` | Nine trailers name residue-gate-runner, residue-verdicts, residue-disposition-branches, residue-repair, verification-gates, subagent-stop-completion, gate-declared-type-binding, gate-route-binding and gate-route-binding-live-list. Their source is consume-only semantics and writer/retirement separation, which brief C1/C6 and plan D1/D3/D12 require. Registry cache resets preserve fixture resolution. The deleted recordRunnerUnknown test covers a surface explicitly removed by D12. Route-bound execution assertions moved to the real executor, preserving their earlier regression outcomes. |
| `a7c3c0ef2d` | Exact gate-runs-outside-hooks test path. t6 now calls the writer through the real executor because B2 could not fail the seeded form. The new B2 red and current green establish the reason and retained C6 result. |
| `c3afb61cec` | Nine exact `.claude/hooks/tests/*.test.ts` paths, citing `201d368db4`; supplies full path citations for the adaptations above. Metadata-only commit. |
| `2cb7e82b11` | Exact criterion-test path, citing t6 rewrite and B2 evidence. Metadata-only commit. |

The changed assertions have cited brief outcomes, and no planned test or runner input was filtered or disabled by the implementation. F1–F3 identify functional conditions the added criterion tests currently miss, not assertion-style preferences.

## Nits and operator actions

No deferred Nit. No product done-criterion requires an operator-only grant. No code commits or peer-review reads were made during this blind review.


# 2026-10-29 — check.repair

Repair base: `2cb7e82b11fea43a48adaec3b5c3ac5c6ab294e7`
Committed repair head: `8b350c2bfa3939692293a4a2d4511bba6bd45f01`
Disposition: **ready for merge**, with the auxiliary suite's independently confirmed base red retained below. Both initial reviews were read. Review A holds no Fixes. B's F1–F3 are repaired. No item is handed to A, and no product operator action remains.

## Repairs

| Finding | Red reproduction commit | Product fix commit | Result |
| --- | --- | --- | --- |
| F1 | `51af2e7741` | `8b350c2bfa` | Non-unit path arguments, evidence paths, gate declarations/scripts and the handoff receive revision bindings. Files, directory membership/bytes and missing paths invalidate cached pass and fail results. Consume, retirement and phase-close coverage use the same currency predicate. |
| F2 | `f67d798c11` | `bafb93ca1d` | The direct PostToolUse path captures an attempt selector, retains it with existing unrun problems and reuses it on recovery. The emitted shell-safe command executes, records the retained identity and the next completion consumes it without running scripts. No new identity store was added. |
| F3 | `758c6d3be4` | `f17ad0209b` | The executor captures the live claim state, validates before subsequent gates and validates identity/claim atomically inside recordGateRun's state mutation. A replaced, removed or newly claimed live attempt cannot publish its in-flight result. Explicit live CLI/recheck snapshots preserve the validation requirement across the initial read; retained recordless execution still works. |

Each Fix has one reproduction test committed while red, followed by its separate product commit. Each changed old test file has an exact-path Test-Change trailer naming the realistic source. No old expectation was changed. The existing criterion command, written before B's repair, passes on the repaired head, so acceptance does not depend only on B's added reproductions.

For F1, a directory fingerprint must exclude generated gate reports to avoid endless invalidation from their timestamps. The two actual report-producing skill files declare generated_artifacts. Astro's architecture gate explicitly includes the render-coverage report it reads through artifacts. Other declared filesystem inputs remain bound, including newly created or removed files. Dependency/install trees, Git metadata and environment files are not read as directory input bytes. These two declaration fields are the implementation of the existing inspected-revision requirement, not a new verification policy. Other gate-owning skills' path arguments use the same shared binding. Published-build binding remains conditional on dist use.

The plan received dated implementation-note lines for the three steps the brief/design already required. The brief and design were not changed. No paid or external fixture operation was needed. No proof command, test scope or runner configuration was corrected, skipped or disabled.

## Fail-before/pass-after evidence

All cited logs were read back using akrogon log.

F1, real analytics configured-pass/empty-fail output replacement, including failure-to-pass recovery:
`check B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F1-red-1793268540831-317003.log`
`check B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F1-green-1793268629762-415077.log`

F2, real direct PostToolUse notice, executing its named command and consuming the resulting runs:
`check B-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F2-red-1793268229751-108817.log`
`check B-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F2-green-1793268277649-171541.log`

F3, real runner overlapping the existing claimDispatch/bindDispatchAgent lifecycle transitions:
`check B-F3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F3-red-1793268347626-253491.log`
`check B-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F3-green-1793268383154-266715.log`

## Final verification

- Exact planned criterion command after the last code/test change and on the committed head: **23 pass / 0 fail**, including the original 20 cases and F1–F3.
  `check B-repair-criteria-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-criteria-final-1793268916398-558495.log`
- Exact planned four-file residue command: **55 pass / 0 fail**.
  `check B-repair-residue: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-residue-1793268718985-483081.log`
- The three affected declared-type/route-binding files: **41 pass / 0 fail**.
  `check B-repair-declared-routes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-declared-routes-1793268800738-517135.log`
- hooks:typecheck passed independently and again in configured verification.
  `check B-repair-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-typecheck-1793268634144-415532.log`
- akrogon verify on committed head: `verify leaf 8b350c2bfa3939692293a4a2d4511bba6bd45f01: green`. The retained cheap log was read back. No merge_checks ran.
  `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-cheap-1793268869114-520317.log`

The planned three-file gate-suites command and its exact retry each remain **58 pass / 1 fail**, with the same persisted-delivery assertion already reproduced on compared base 06df22700d14236fc32b7358a25e769824d7944e. That fixture declares no verification gates, and its failure precedes the repaired executor paths. The completed base run, same named failing test and unchanged assertion/classification path remain causally applicable. This is not described as green or inconsistent. The leaf's done-criterion command and configured checks pass.
`check B-repair-gate-suites: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-gate-suites-1793268722623-483080.log`
`check B-repair-gate-suites-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-repair-gate-suites-retry-1793268802158-516678.log`
`check B-gate-suites-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/check-B-gate-suites-base-1793267673001-4126834.log`
The prior lifecycle filing attempt for this same base defect remains recorded above as failed with HTTP 401; no issue creation or authentication change is claimed.

No deferred Nit or repeated repair finding remains. Scratch fixtures/processes are cleaned by the reproduction harness, and the code worktree is clean. Documentation/index files remain with A; this repair changes no existing prose claim.


# 2026-10-29 — merge (solo)

Attempt: `edafe8bd-5fda-4bef-9ba2-3a4f9df71578`
Prior reviewed/repaired head: `8b350c2bfa3939692293a4a2d4511bba6bd45f01`
Old base: `06df22700d14236fc32b7358a25e769824d7944e`
Fetched rebase target: `fcea18c2521792f916fe9596ee98c6331b13d7a1` (`origin/main`)
Resolved head: `08d1970f3cd88a60c018d1ac177c356f52c87d57`

The code worktree was clean before the solo rebase. One import conflict in effort-evidence-reconcile.ts was resolved by retaining upstream phaseIsHistory alongside this leaf's GateAttempt, executeVerificationGates and completeDispatchResult imports. The upstream history checks remain intact. No assertion or test expectation changed.

Ran `git range-diff 06df22700d14236fc32b7358a25e769824d7944e..8b350c2bfa3939692293a4a2d4511bba6bd45f01 fcea18c2521792f916fe9596ee98c6331b13d7a1..08d1970f3cd88a60c018d1ac177c356f52c87d57` before verification. It shows all 16 commits preserved, with only that import-context resolution differing. Read the log with akrogon log.
`check B-merge-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-merge-range-diff-1793269676602-1037411.log`

Ran the installed retired-lesson re-removal helper; it printed `none`, so no removal commit was needed. No live or paid proof was required.


## Merge verification red — handed to A

Attempt: `edafe8bd-5fda-4bef-9ba2-3a4f9df71578`
Rebase target: `fcea18c2521792f916fe9596ee98c6331b13d7a1`
Rejected/tested head: `08d1970f3cd88a60c018d1ac177c356f52c87d57`
Invocation exactly as run: `akrogon verify --attempt edafe8bd-5fda-4bef-9ba2-3a4f9df71578`
Configured merge command: `akrogon verify --attempt <id>`, resolved by the verification runner to the repository full verification (`bun run framework:verify`).
Repository entry: `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`.
Failing inner command exactly as configured: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`.

Result: `verify merge 08d1970f3cd88a60c018d1ac177c356f52c87d57: red`. The full runner completed. hooks:selftest reports **4728 pass / 15 fail** across 314 files; framework:verify:core then exits 1. This is separate from the previously recorded combined-suite base red. The new failures have direct causes in this leaf's consume-only and retained-session changes, so an unchanged-head full retry or known-red comparison would not be justified.

Read the complete kept log with akrogon log and inspected each distinct failing test's output:
`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-verify-1793269944544-1038260.log`

### Handed to A

- **M1 — Correct remaining execution fixtures/expectations for consume-only gates.** The source is existing hook-completion tests that never execute the external runner first. Their failure is a required merge-check blocker. This needs the check-issue exception for test expectation corrections, owned by A. Preserve each existing functional regression at the new runner/consume boundary, rather than weakening or deleting it.
- **M2 — Correct the deferred-progression expected record.** The source is the existing atomic put/take test's exact old object expectation, which contradicts this leaf's required retained session field. A owns this expectation correction.
- **M3 — Resolve the child-environment source-scan rejection.** The scanner flags the F1 reproduction's env({ CLAUDE_PROJECT_DIR: SOURCE_ROOT }) call because its textual five-line window cannot see env()'s existing spread and explicit sandbox-root binding. The helper already supplies both. A must resolve this failed required test while preserving actual child sandbox propagation, without weakening isolation or adding an output-wording test.

All 15 failing cases, grouped by their actual source:

| File | Cases / observed failure |
| --- | --- |
| `.claude/hooks/tests/deferred-gates-enable.test.ts:248,275` | Five cases: hook pends architecture-compliance, sitemap-shape, consent-lifecycle and schema-conformance on their functional breaks; hook follows the published build when it breaks. Expected pending gate ids, received undefined because missing outside-hook runs are now unrun. |
| `.claude/hooks/tests/gate-input-sources.test.ts:577,595,613,644` | Four cases: default tokens, satellite tokens, clean default completion/admission, targeted bound design_system_path. Expected inline `Gate "token-contrast" passed`, received GATE_UNRUN with an executable selector. |
| `.claude/hooks/tests/completion-result-notice.test.ts:119,213` | Two cases: gate failure on foreground and background dispatches. Expected GATE_FAILED, received GATE_UNRUN because the failing gate has not been run outside the hook. |
| `.claude/hooks/tests/dispatch-outcome.test.ts:266` | Failed verification gate records failure_evidence and skips progression. Expected `verification gate failed: always-fail`, received `verification gates unrun: always-fail; run ...recheck-completion.ts...`. |
| `.claude/hooks/tests/phase-advance-replays.test.ts:805` | Accept: failed gate record closes after CLI acceptance with bound repairs. Expected pending_verification_gate, received gate record carries failure_evidence with a recheck command. The fixture has not produced its outside-hook gate result. |
| `.claude/hooks/tests/effort-evidence.test.ts:615` | putDeferredProgression then takeDeferredProgression removes atomically. The returned record now also has `session_id: "sess-1"`; the exact old object lacks it. |
| `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts:152` | Explicit child project-root rebinds preserve or deliberately bind sandbox state. The source scan lists `.claude/hooks/tests/gate-runs-outside-hooks.test.ts:876` as an offender, despite the env helper binding the sandbox root. |

Short failing excerpts: `Expected to contain: "GATE_FAILED"`, `Received: "...GATE_UNRUN..."`; and deferred progression `+ "session_id": "sess-1"`.

A's reproducing commands must use run-check and the narrow failing files, never the configured merge suite. Suggested grouping, preserving the real file boundary and isolation:

`bun test --timeout=30000 --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/gate-input-sources.test.ts ./.claude/hooks/tests/completion-result-notice.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/effort-evidence.test.ts ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`

Split that into individual files or cases for the actual repairs. Record each red result on this rejected head before product repair; for a necessary proof-command correction instead, record its old/new commands, cause and equivalence guard under plan.synthesis. The actual rejected merge command, target, head, output and kept log are recorded above for the check.fix report and B's subsequent re-check.

No test expectation, runner configuration or product code was repaired during merge. The only code change in the pass is the recorded rebase conflict resolution. The worktree is clean at the rejected head. No merged check or push was attempted, and no completion broadcast was sent.


# 2026-10-29 — check.review after check.fix

Review base / rejected merge head: `08d1970f3cd88a60c018d1ac177c356f52c87d57`
Integration base: `fcea18c2521792f916fe9596ee98c6331b13d7a1`
Reviewed repair head: `fae564caa505a40387a954343112ba09b46f7096`
Scope: only the eight-file repair diff, one commit `fae564caa5`. The branch was not refreshed again, so no new integration range-diff was needed.
Verdict: **fix**

## Earlier findings

F1–F3 remain repaired. M1–M3's fixture/expectation changes address the red merge cases: execution now happens through the real executor or named runner before completion; the original functional gate assertions remain. The unbound-input case still exercises the real binder. M2 accounts for retained session data, and M3 preserves the child sandbox environment while satisfying the existing scanner. No test or runner was disabled, filtered by the implementation or removed. No new documentation claim or AREA.md change appears in this repair.

The attempted acceptance fix correctly identifies that an already consumed, accepted failed finding must remain closeable under brief C4's existing verdict semantics. However, removing the failed-outcome predicate unconditionally introduces F4 below. This is a new defect in the repair, not a re-review of unchanged implementation.

## F4 — A newly failed, unconsumed runner result can close under an older acceptance

Location: `.claude/workflow/scripts/advance-phase.ts:655–661` (`uncoveredRequiredGates`, deleted outcome predicate), in conjunction with the existing consume-only runner and checker acceptance guards.

Real source: the shipped `arch-create-analytics-config` gate `analytics-apply-output`, its `empty-fail` fixture and its actual `verify-analytics-apply.js` script. The supported selector-mode runner can rerun a claimed attempt after its filesystem inputs change. Until completion consumes that run, the runner deliberately writes no new checker finding. A prior accepted checker finding can therefore remain the only problem that close sees.

The proof reused phase-advance-replays' real hook/CLI fixture, loaded the production analytics gate file unchanged, linked its real scripts, and declared the gate's existing typed deliverable_dir input on the fixture skill. The phase name matches the production gate's declared analytics-apply-execute phase. The following steps used normal hooks and CLI commands, with no direct hook-state edits:

1. Admit and complete the gate dispatch, then run recheck-completion to execute/consume the real empty-fail analytics result (`ANALYTICS_APPLY_INCOMPLETE`).
2. Accept that checker finding through record-residue-acceptance, leaving the phase open.
3. Remove the real `analytics-apply-branch.json` from that fixture's deliverables, then run `run-verification-gates.ts --step analytics-apply-execute --session <session> --window <handoff> --opened_at <original>` without a subsequent completion replay.
4. The fresh attempt-bound run now fails with `ANALYTICS_APPLY_BRANCH_MISSING`. The retained checker problem still contains only the accepted, different `ANALYTICS_APPLY_INCOMPLETE` evidence. Run `advance-phase.ts --from analytics-apply-execute --gate-handoff <handoff>`.

Observed on reviewed head: exit **0**, `advance-phase: analytics-apply-execute -> done`. The expected refusal assertion fails. The operator accepted the earlier incomplete-output finding, not the new missing-branch failure. Current input revisions match the newly failed run, so the unconditional coverage predicate accepts it while the checker guard has no corresponding new finding to reject.

Consequence today: a user can close and advance a phase after a fresh blocking analytics failure using a valid older acceptance, bypassing completion's judgement of the new result. This violates brief C4's current-result/same-verdict close requirement and the design's separation between writing a run and consuming its verdict.

Required outcome: keep the accepted-current path for the same consumed failure, but refuse a different/new failed run that has not been consumed and accepted. Do not restore unconditional rejection of every failed run, which would reintroduce the acceptance bug A just found. No gate scripts should execute in the close or hook path.

Kept current proof (red), read back using akrogon log:
`check B-recheck-analytics-cli-only: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-recheck-analytics-cli-only-1793271164322-2144740.log`

To confirm introduction by the repair, the same CLI-only sequence was run with the exact prior advance-phase.ts source extracted from rejected head 08d1970f3c. Only its relative imports were rebased to the current source paths so the temporary entrypoint could execute; the close predicate was not edited. The selected prior entrypoint path is printed in the log. It exits **1** with `required gate analytics-apply-output ... has no run record in this entry`, and the refusal assertion passes. This is a focused comparison of the only production-code change in the repair, not a known-red/base-suite classification.
`check B-recheck-prior-analytics-direct: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-recheck-prior-analytics-direct-1793271202299-2158263.log`

Preliminary probes were not used as the source proof: one had an invalid absolute input path, and an environment-selected prior entrypoint was not propagated by run-check. The final current and directly selected prior entrypoint runs above use valid repo-relative input and normal CLI acceptance. All temporary scripts, fixtures and linked directories were cleaned up.

## Verification and repair evidence

The implementation report records the rejected merge command, its target/head and its 15-test failing output, plus the same narrow seven-file command and integration base/current head for its successful rerun. No proof-command substitution was made. Read back the following logs:

- Rejected-head reproduction: **137 pass / 15 fail**, all seven handed-off files.
  `check checkfix-merge-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-merge-red-1793270125141-1313551.log`
- Intermediate adapted fixtures before the production predicate repair: **151 pass / 1 fail**, specifically accepted failed gate close at phase-advance-replays.test.ts:821. The focused detail log confirms that case was still red. These runs precede the sole repair commit and establish the product defect A corrected, rather than only the initial outdated fixture failures.
  `check checkfix-repro-1: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-repro-1-1793270524303-1619673.log`
  `check checkfix-acc-detail: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-acc-detail-1793270527583-1633587.log`
- Same seven-file reproducer after the repair and commit: **152 pass / 0 fail**. All seven original file headers are present, and there is no skipped-case summary.
  `check checkfix-repro-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-repro-final-1793270616887-1664410.log`
- Exact planned criterion command after the latest test/helper change: **23 pass / 0 fail**.
  `check gate-runs-outside-hooks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-gate-runs-outside-hooks-1793270593385-1660177.log`
- B reran the exact planned four-file residue command because advance-phase.ts changed: **55 pass / 0 fail**. This retains evidence for refusal of missing/stale runs, unaccepted findings and unfinished records, but does not exercise F4's runner-only update after acceptance.
  `check B-recheck-residue: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-recheck-residue-1793270806705-1910242.log`
- Configured checks retain a green receipt on reviewed head fae564caa5. The cheap log identifies that head and base fcea18c252, and hooks:typecheck completes green.
  `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-cheap-1793270634409-1680997.log`

## Test-Change review

Commit fae564caa5 has seven exact-path trailers, covering completion-result-notice, deferred-gates-enable, dispatch-outcome, effort-evidence, gate-input-sources, gate-runs-outside-hooks and phase-advance-replays under `.claude/hooks/tests/`. Each cites M1, M2 or M3 and the reason documented in the prior red merge handoff. The changes preserve the existing behavioural assertions while moving execution to the required outside-hook boundary; the stored-session expected record and scanner-visible environment correction have concrete sources in that handoff. No unsupported test deletion or expectation weakening was found.

No additional Fix or deferred Nit is held. No operator action or external fixture was needed. The code worktree remains unchanged at the reviewed repair head; this pass makes no commits.

# 2026-10-29 — check.repair F4

Input head: `fae564caa505a40387a954343112ba09b46f7096`.
Repaired head: `b009099092e3a46417d4c02be8fcfc3ef82919b2`.
Integration base: `fcea18c2521792f916fe9596ee98c6331b13d7a1`.
Disposition: ready for merge. F4 is repaired. F1–F3 and M1–M3 remain resolved. No item is handed to A, no operator action gates this leaf, and no additional reusable Nit is held.

## F4 repair

The preceding coverage repair treated a fresh failed run as sufficient without matching it to the finding the operator accepted. It missed the supported runner-only update between acceptance and close. Close now derives that run's exact checker finding ID and requires its accepted-current disposition. Passed and legacy outcome-less runs retain their existing coverage rules. The existing finding-ID recipe moved into residue-triage.ts and is shared by completion and close, so the two readers cannot drift. No hook or close path executes a gate.

Searched every production gate_runs reader under .claude/hooks and .claude/workflow. advance-phase.ts is the phase-close coverage reader. The runner and executor check resumability, completion derives the finding, and tracking handles writes and consume-time retirement. No second close-coverage predicate was found. The search and clean final worktree are retained in B-F4-audit, B-F4-base-evidence and B-F4-final-state logs. One dated Implementation notes line records the missing exact-finding coverage requirement from brief C4 and the design's consume/verdict rules. No design decision changed.

Commits, in order:

1. `d88c68a61242f9756a339b12ff7fb04415c2018d` adds the one F4 reproduction to phase-advance-replays.test.ts. Its exact-path Test-Change trailer cites the shipped analytics gate and empty-fail deliverables. It uses normal admission, stop, runner, recheck and acceptance CLIs, with no direct hook-state edits. On the unfixed head, the different ANALYTICS_APPLY_BRANCH_MISSING result closes under the accepted ANALYTICS_APPLY_INCOMPLETE finding. The refusal assertion is red, expected exit 1 versus actual 0.
2. `b009099092e3a46417d4c02be8fcfc3ef82919b2` repairs product coverage separately. The same reproduction now refuses the unconsumed failure, then closes after recheck consumes it and the CLI accepts its own finding. The pre-existing accepted-failure close case also passes.

Final reproduction command, unchanged across red and green: `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts -t 'a different analytics failure'`. Earlier fixture probes used unsupported acceptance answer text and are not the reproduction evidence. The committed case uses the CLI's supported `good enough` answer.

`check B-F4-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-red-final-1793271516833-2360056.log`

`check B-F4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-green-1793271552734-2372147.log`

## Verification

All cited logs were read back with akrogon log. Tests and inputs did not change after these runs.

1. V1: Exact planned criterion command `bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`: **23 pass / 0 fail**. This includes the pre-existing C4 refusal and completion cases B did not author.
   `check B-F4-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-criteria-1793271592789-2398356.log`
2. V2: Exact planned four-file residue command: **55 pass / 0 fail**, including accepted findings, fresh failing reruns, artifact/build drift and close refusals. These existing planned proofs independently accept the repair.
   `check B-F4-residue: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-residue-1793271588528-2398359.log`
3. V3: Complete phase-advance-replays.test.ts with `--timeout=30000`: **42 pass / 0 fail**. Both the original accepted-failure case and the new F4 scenario pass.
   `check B-F4-replays: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-replays-1793271604051-2398357.log`
4. V4: `bun run hooks:typecheck`: green.
   `check B-F4-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-typecheck-1793271604779-2417745.log`
5. V5: `akrogon verify` on committed head b009099092: **green**, configured checks only. The cheap log records head b009099092 and base fcea18c252 and successful hooks typechecks. No merge_checks ran in repair.
   `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-cheap-1793271658581-2496059.log`

## Retained auxiliary base red

The exact planned three-file gate-suites command and its one exact retry remain **58 pass / 1 fail**, solely `lagging fork with persisted delivery reconciles without losing its delivery verdict`, effort-evidence-reconcile.test.ts:282, `Received value must be a string: undefined`. A fresh detached worktree at the current integration base fcea18c252, with the configured dependencies installed, ran the identical command to completion: **57 pass / 1 fail**, same named test and assertion. The one extra head test covers the executor route. This fixture declares no verification gates and fails before the repaired paths. This is the previously recorded auxiliary isolation defect, not green criterion evidence. Its earlier lifecycle intake failure remains recorded above as HTTP 401. No new issue or authentication change is claimed.

`check B-F4-gate-suites: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-gate-suites-1793271593453-2398354.log`

`check B-F4-gate-suites-retry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-gate-suites-retry-1793271617197-2444924.log`

`check B-F4-current-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-B-F4-current-base-1793271660135-2508380.log`

The base proof removes its temporary worktree in finally and confirms its path absent. Test fixtures are removed by their existing afterAll cleanup. git status is clean and git diff --check passes at the repaired head. No live resources, credentials, operator approval or external mutations were needed.

# 2026-10-29 — merge wake=red, attempt 05befb5a-f847-426a-886e-b095563f4daf

Command-applied rebase target: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`.
Prior reviewed head: `b009099092e3a46417d4c02be8fcfc3ef82919b2`, prior base fcea18c252.
Applied and tested top: `6c9a21e5060a44c32cb2dc89334e500f5742af4d`.
HEAD matches the supplied top, descends from the recorded target and has no uncommitted changes. B did not fetch, rebase or commit in this applied-top pass. The 19-commit range-diff preserves the leaf changes; its two context differences reflect transcript-position fields already supplied by the integration base.

The land-run verification `akrogon verify --attempt 05befb5a-f847-426a-886e-b095563f4daf`, run `706023fd-c93b-4915-a057-2aa7dc8d5f22`, completed red on that top. Its recorded configured command is exactly `bun run framework:verify`. The only failed test is `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`, at `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts:143` through line 110. Expected refusal included `Roboto`; actual rejection was `send: Target page, context or browser has been closed`. The satellite-network unit reports 184 pass / 1 fail. hooks:selftest reports 4792 pass / 0 fail across 316 files.

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-verify-1793272808903-3176449.log`

Read that log through akrogon log and inspected the browser test and the leaf's diff. The failure is a browser-lifetime interruption in font evidence capture. The leaf changes none of that test, its font/capture implementation, browser ownership, renderer, fixture fonts or package runner. The changed skill instructions and hook gate consumption do not run on this test's render/assertSiteFonts path. There is no plausible cause in the leaf diff. Under merge-issue Shared endings, B launched exactly one full unchanged-head retry with the same attempt. Its completed result follows below. No mechanical or expectation repair was made.

## Unchanged-head retry and base comparison

The exact retry `akrogon verify --attempt 05befb5a-f847-426a-886e-b095563f4daf`, run f9c760eb-c92c-44cf-9a52-28c2d5f0cf43, completed red on the same top 6c9a21e506. Its configured command remains `bun run framework:verify`. The original font case passed, and satellite-network finished 185 pass / 0 fail. hooks:selftest again finished 4792 pass / 0 fail. The actual failing unit is test:variant-parity, whose literal command is `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`.

Failure: `[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal`, followed by `Exited with code 1`. The native tail-reveal check observed opacity 0 when 1 was expected. The expected negative fixture is intended to fail only on its forced fallback path. The native path also failing invalidates that proof.

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-verify-1793273136969-3385154.log`

The remote-image `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` message in this log is an intentional negative control, not another failed unit. Inspected proxy-control.js: it injects a fetch, requires the child to exit 1, and then succeeds. The real remote-image run passes. The earlier commentary that counted this as a second failing suite is corrected here. No remote-image repair is requested.

Neither the parity implementation, fixtures, browser ownership nor package runner is changed by the leaf. B therefore ran the required `akrogon verify --attempt 05befb5a-f847-426a-886e-b095563f4daf --known-red`. It reused the completed red head run and compared base 66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a. The base command had an already completed green receipt d67f2763-7995-45b9-8ef4-9fce2903c5b4, reused under the same name and exact command text. The known-red operation exits **1**: `verify known-red 6c9a21e5060a44c32cb2dc89334e500f5742af4d: fail`.

Base log, read with akrogon log:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/consent-script-execution/implementation/check-verify-1793272516907-2947227.log`

The base runner is complete. Its parity self-test finishes green, including the fail-fallback-never-runs fixture. Satellite-network is 185/0 and hooks:selftest is 4768/0. Both base and head contain the same expected remote-image negative-control output. The head's real parity failure is absent on base, so the evidence does not support a known-red waiver. No base-red issue is filed, and no successful merge receipt is claimed.

## Handed to A — M4

M4: the full merge command remains red on the recorded top because the parity self-test's native reveal check also fails in the fail-fallback-never-runs fixture. Reproduce first with the narrow literal command above through akrogon run-check. The rejecting full run, arguments, base, head, output and logs are recorded here. Preserve the positive native-reveal and negative fallback outcomes when correcting the cause. If a runner/proof-command correction is necessary, use plan.synthesis's correction record and equivalence rule. Do not rerun the configured whole merge suite through run-check.

The initial font interruption did not recur on the exact full retry and is not an open repair item. B makes no code or test change in this merge pass. The worktree is clean at 6c9a21e506 and git diff --check passes. Under merge-issue Shared endings, the failed known-red comparison routes to check.fix with the current attempt. No push, merged gate or completion broadcast was attempted.

# 2026-10-29 — check.review after M4 check.fix

Rejected merge head and review base: `6c9a21e5060a44c32cb2dc89334e500f5742af4d`.
Reviewed head: `6c9a21e5060a44c32cb2dc89334e500f5742af4d`.
Integration base: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`.
Verdict: **ready**.

There is no repair diff, new commit, branch refresh, test change or Test-Change trailer in this pass. No new range-diff is required. The worktree is clean. F1–F4 and M1–M3 retain their prior disposition. No documented behavior changed and no AREA.md or lesson line changed.

## M4 disposition and proof

A ran the exact narrow reproducer B recorded: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Both complete runs on the unchanged rejected head exit 0. In each, the fail-fallback-never-runs fixture passes its native tail-reveal check and fails only the intended forced-fallback check, so the self-test accepts it. Existing negative controls remain present and execute. No assertion, fixture, runner configuration or proof command was changed, skipped, filtered or disabled.

Read both logs back with akrogon log:

`check checkfix-parity-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-parity-red-1793273447042-3646000.log`

`check checkfix-parity-red-2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-checkfix-parity-red-2-1793273512342-3769881.log`

The implementation report retains the rejected command, base, head and exact failing output, then the narrow command, unchanged head/base and green results. This meets implement-issue check.fix's explicit no-repair rule when the narrow reproducer is green. No product repair or proof-command correction was claimed or made, so no new red-first product evidence or correction record is required. The narrow result is inconsistent with the earlier loaded merge run; it does not turn that full run green. No new defect was introduced by this pass.

The unchanged criterion proof also passes **23 / 0**, using the exact planned command `bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`:

`check gate-runs-outside-hooks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-gate-runs-outside-hooks-1793273525250-3813767.log`

Configured checks have a completed green receipt d5e14e38-404a-4359-9450-49c27e116270 for this head and base. Read the cheap log and receipt: its scope is leaf, command `bun run framework:verify:cheap`, status 0. Its hooks typechecks pass.

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/implementation/check-cheap-1793273547662-3817337.log`

## Evidence qualification

The final implementation-report paragraph incorrectly calls A's akrogon verify run the same full framework:verify pipeline and says variant parity passed inside it. The retained receipt and log prove only the configured cheap checks; they contain no full merge-suite or parity invocation. That claim is excluded from this verdict. The required narrow reproducer and configured checks are separately proven above, so no required review evidence is missing. Full merge verification remains pending and belongs to the next merge attempt. B runs no merge_checks in review.

No additional Fix, unresolved Nit or operator action is held. No new proof is rerun because the source and inputs are unchanged and the required completed evidence is current. This review changes only review-B.md and makes no commit.
