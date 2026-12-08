# Review B: verify-pin-unlock

Date: 2026-12-04. Phase: check.review. Verdict: **fix**.

Base: `4726897681aa0f3478a50fa189bd500543b011eb`.
Reviewed head: `a652cd41a6b72d6edc49b2518300e6a4ab5bd196`.
Reviewed tree: `14ee34e4b760ef6ff4074b638bf05b965954eeda`.

Read the brief, design, plan and implementation notes, implementation report, affected test helpers and callers, staged runner, package scripts, hooks AREA/README, validation reference and reference index. Initial review was independent. No peer review was read. The diff changes only the two owned files, with no package or runner changes. No existing documented behavior changed, and no AREA.md changes require a path listing.

## Fixes

### F1 — The Formspark placement pin still rejects an on-demand move

Location: `.claude/hooks/tests/verify-aliases.test.ts:723–729`.

Real source: the existing `test:lead-trigger` package script invokes `.claude/skills/dev-build-astro/test/lead-trigger/run.js`. The site-build-test-audit brief explicitly consumes this leaf's list to let a runner leave verify while its file stays. The runner's actual PROJECTS specs feed this test's coverage expansion.

Reproduction on a scratch copy of the reviewed head: remove only the `test:lead-trigger` token from `framework:verify:rest-a`, keep its script definition and all files, and append the runner plus every `lead-trigger/e2e/*.spec.ts` file to `verify-on-demand.txt`. Run the full, unfiltered `AKROGON_BASE=HEAD bun run test:wiring-checks`. All list entries exist, the closure-preservation check passes, and only the Formspark attribution case fails. Its expected coverage is `["test:lead-trigger"]`, but actual coverage is `undefined` because the runner correctly left verify. Result: 371 pass, 1 fail, exit 1.

Evidence, read back with `akrogon log`:

`check review-b-on-demand-spec-pin: 1 implementation/check-review-b-on-demand-spec-pin-1796396158989-1405652.log`

Consequence today: a supported on-demand move of this real custom runner still turns wiring/cheap red, even when every affected spec is explicitly listed. The implementation gates this pin only on file existence, which covers deletion but excludes the on-demand state. This breaks the brief's stated outcome and design's Leaf architecture requirement that each named pin, including Formspark attribution, stop failing on an on-demand entry.

Repair: make this pin respect the supported on-demand state while preserving attribution checks for specs that remain in verify. Record this same full wiring scenario green after repair. Keep the unlisted-drop refusal red and ordinary wiring green. This scenario is not covered by the renderer-only on-demand proof.

## Verification

The report's committed head `9e3955f70bfba20c7fb516c984173d83f4316364` and reviewed head have the identical tree above. The later amendment adds the list's Test-Change trailer only. The leaf verify receipt `7cbe8fb6-882f-4b2b-a9d2-b520b21d2dea` records that tree and base, setup exit 0 and cheap exit 0. Read back the kept cheap log, including the 372-test wiring result. No planned check, test or runner configuration was skipped, filtered or disabled by the diff. No full-suite rerun was needed for an unchanged verified tree.

Read back the implementation criterion logs:

| Outcome | Kept log under implementation/ | Result |
| --- | --- | --- |
| Pristine control and staged stop | `check-proof-control-1796395418108-1320317.log` | 372 pass, exit 0, real staged-stop case passes |
| Renderer on demand | `check-proof-c1-1796395438141-1321167.log` | 372 pass, exit 0 |
| Renderer unlisted | `check-proof-c2-1796395456298-1322291.log` | Exit 1 naming `test:renderer-expectations` |
| Wiring file deleted | `check-proof-c3a-1796395495392-1325425.log` | 363 pass, exit 0 |
| Emdash script and harness deleted | `check-proof-c3b-1796395509631-1330566.log` | 372 pass, exit 0 |
| Nonexistent list entry | `check-proof-c5-1796395624578-1342439.log` | Exit 1 naming `no-such-file.ts` |

Also read back planning's c1/c3a/c3b failure logs, which show the expected original defects. Those runs precede implementation, while the green criterion runs follow the final fixture correction. No subsequent code/helper/list changes invalidate those runs.

Planning's `check-c5-red2-1796393187002-712838.log` contains only `exit=0`, so it does not establish a completed original wiring run. B filled that evidence gap with a fresh scratch copy of the reviewed base, the migrated valid list entry and the nonexistent path. The full unfiltered wiring invocation passes incorrectly on that base: 371 pass, exit 0. Paired with implementation's c5 exit 1, this establishes the validation change without changing product code.

`check review-b-c5-before: 0 implementation/check-review-b-c5-before-1796396201927-1407690.log`

B's scratch commands used tracked archives, fresh Git baselines and the installed node_modules, with no env files copied. The configured locked setup ran before B's dependency-using proof. Both commands completed with check lines, logs were read back, and EXIT traps removed the scratch directories. An explicit directory read found none remaining. No paid sessions, live operations or credentials were used. No incomplete B captures remain.

## Test-Change trailers

Range: `4726897681aa0f3478a50fa189bd500543b011eb..a652cd41a6b72d6edc49b2518300e6a4ab5bd196`. Both changed paths match `src/test-files.ts` because their path contains `tests`.

- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-pin-unlock leaf (lean-tests wiring 1a/2a/3a, leaf-review B U1-U3): pins must stop failing on a deletion or an on-demand entry while the wrongful-drop refusal and staged-runner cases stay unchanged`
- `Test-Change: .claude/hooks/tests/verify-on-demand.txt new test-data file added by the verify-pin-unlock leaf (design D1): the on-demand list the wiring test reads, seeded with the migrated cf-pages orphan entry; no existing expectation changed`

The first cites the brief/design and actual chart review U1–U3, which require the pin/list changes. The path-fixture rewrite and added sh-case follow plan D3; the correction preserves existing expectations. The second covers the new file and migration of the existing cf-pages exception. Both trailers have a valid source. No unrelated expectation changes or test deletions were found.

## Other findings

No additional Fixes, Nits or operator actions. No branch files were edited or committed during review.

## check.repair — 2026-12-04

Opening head: `a652cd41a6b72d6edc49b2518300e6a4ab5bd196`. Read both initial reviews before routing. No operator actions are open.

Routing before edits: A Fix 1 is B's code repair, accepted by A's unchanged `review-a-misplace` scenario and ordinary wiring. The product is this wiring test itself (plan D8); no permanent reproduction file is added. Replay the same full wiring command, moving only `test:meta-content-coverage` from direct core membership to rest-c. The broken head passes this deliberate misplacement; the repaired head must reject it with the existing placement assertion. The proof was authored by A, not B.

### Handed to A

- B F1, Formspark on-demand pin: code and its accepting proof go together. The only recorded proof exercising this supported on-demand state was authored by B in this leaf, so it cannot accept B's own code repair under check-issue's independent-proof rule. A must repair the pin and replay the recorded full wiring scenario plus its unlisted-drop contrast. B will review the repair.

### Repaired: A Fix 1

Commit: `e96d88224670b176d143fc2f7e21774ccb0a560d`.

Changed only the meta-content gate from `effectiveSteps(current, 'framework:verify')` to `reachableScriptNames(current.scripts, 'framework:verify')`. The existing helper includes composition aliases, so the existing assertions now run when this alias is wired. No assertion, scenario, case, runner or package script was removed or filtered. The commit's Test-Change trailer cites A Fix 1's actual misplaced alias and plan D4's closure-membership requirement. Plan D8 requires recorded scratch proofs for this test-as-product change rather than a separate permanent reproduction file.

Before: A's kept `check-review-a-misplace-1796396686521-1463795.log`, read back during this pass, shows the real meta-content alias moved to rest-c while ordinary wiring incorrectly passes (372 pass, exit 0). After: replaying A's unchanged plant and full `AKROGON_BASE=HEAD bun run test:wiring-checks` rejects that move at `test:meta-content-coverage direct core membership` (371 pass, 1 fail, exit 1). The ordinary unmodified tree still passes (372 pass, exit 0). Thus the deliberate broken placement turns the restored check red, while valid placement stays green. The assertion, command and plant are unchanged from A's proof; B's temporary helper only prepares the scratch checkout.

Rechecked all sibling presence gates and their current package bodies. Schema-version-bumps, the audit fixtures/unit halves and sb-hero-first-paint are executable steps. Meta-content is the sole composition alias among these gates, so no other code change is needed. No existing documented behavior changed.

### Current proof evidence

All rows below ran on committed head `e96d88224670b176d143fc2f7e21774ccb0a560d`. Every log was read back with `akrogon log`; paths are under `implementation/`.

| Check line | Exit | Outcome |
| --- | --- | --- |
| `check repair-b-setup: 0 check-repair-b-setup-1796397294341-1527884.log` | 0 | Configured setup under the Git-path install lock |
| `check repair-b-meta-misplace: 1 check-repair-b-meta-misplace-1796397308120-1528009.log` | 1 | A's misplaced alias is rejected by the restored placement assertion |
| `check repair-b-control: 0 check-repair-b-control-1796397327848-1531500.log` | 0 | Pristine wiring, 372 pass |
| `check repair-b-c1-retry: 0 check-repair-b-c1-retry-1796397381829-1540531.log` | 0 | Renderer moved on demand, 372 pass |
| `check repair-b-c2: 1 check-repair-b-c2-1796397397498-1542270.log` | 1 | Unlisted renderer rejected, names `test:renderer-expectations` |
| `check repair-b-c3a: 0 check-repair-b-c3a-1796397430354-1555357.log` | 0 | Wiring file and its argument/ignore references deleted, 363 pass |
| `check repair-b-c3b: 0 check-repair-b-c3b-1796397440327-1555869.log` | 0 | Emdash e2e script, lane token, spec and config deleted, 372 pass |
| `check repair-b-c4: 0 check-repair-b-c4-1796397448881-1556480.log` | 0 | Exact planned single-file command, 40 pass, real staged-stop case passes |
| `check repair-b-c5: 1 check-repair-b-c5-1796397458696-1556940.log` | 1 | Nonexistent list path rejected, names `no-such-file.ts` |

All proof inputs affected by the one-line test change were rerun. Criterion plants are unchanged from the plan. Fresh scratch preparation uses a tracked archive, a node_modules symlink and a fresh Git baseline, then the same package/list/file plants. The full command is `AKROGON_BASE=HEAD bun run test:wiring-checks`, except c4's planned `AKROGON_BASE=HEAD bun test ./.claude/hooks/tests/verify-aliases.test.ts`. Fixture preparation adds no acceptance assertions. No paid calls, credentials or live operations were used.

The first c1 attempt (`check repair-b-c1: 1 implementation/check-repair-b-c1-1796397344702-1534721.log`) ran all tests green, then failed removing the scratch `.git/objects` directory with `OSError: [Errno 39] Directory not empty`. This is incomplete success evidence, not a product failure. The run wrapper removed that scratch root; explicit reads confirmed its absence. Automatic Git GC/maintenance was disabled only inside new temporary fixture repositories, preventing background object writes during deletion. The same c1 command and plant then completed cleanly in the retry row above. This preparation-only correction changes no test, expected outcome or product input relevant to alias reachability. Existing control/misplacement evidence remains valid. No known-red cover was used.

Disposition: A Fix 1 repaired and independently proven. B F1 remains handed to A. The temporary preparation helper was removed and scratch absence checked before handoff. No leaf verify or merge suite runs for this `check.fix` move, as required by check-issue. No operator actions are open.

## check.review re-check — 2026-12-04

Verdict: **ready**. Both initial Fixes are closed. No new Fixes, Nits or operator actions.

Prior reviewed base: `4726897681aa0f3478a50fa189bd500543b011eb`. Prior reviewed head: `a652cd41a6b72d6edc49b2518300e6a4ab5bd196`. B's handoff head: `e96d88224670b176d143fc2f7e21774ccb0a560d`. Current reviewed head: `a1c9e261ed73c94359d3efde68dbf5f20a204554`, tree `1b17b4b08fd0a7160697a9518b8e4467cf536afb`, with the same base. No refresh/rebase occurred in the repair range. Reviewed only the two repair commits since the initial review, with A's new change isolated against B's handoff head.

### Findings closed

- **F1, Formspark on demand:** A's new reachability gate skips attribution only when the lead-trigger script is outside verify. The unchanged assertion still runs when the script is wired. B's original red scenario is now green in A's `check-fix-a-on-demand-spec-pin-1796398287251-1624608.log` (372 pass). A's unlisted contrast, `check-fix-a-unlisted-drop-1796398396753-1641030.log`, still fails via orphaned spec paths, including `formspark-wired.spec.ts` (371 pass, 1 fail). The actual refusal is by file paths; this is sufficient to prove the invalid drop is rejected. A's pristine `check-fix-a-control-1796398419318-1642022.log` has 372 pass. All three are full unfiltered wiring invocations on the committed repaired head and were read back with `akrogon log`.
- **A Fix 1, meta-content placement:** B's previously recorded repair remains unchanged by A. The independent misplacement proof and restored reachability gate remain valid, and the current pristine run executes the placement assertion successfully. No repair change touches that gate or its input scripts.

The repair changes only the existing test file, adding one closure guard and correcting its nearby comment. No planned test is deleted, skipped, filtered or disabled, and no runner/configuration is changed. The new guard leaves closure-preservation and list validation responsible for refusing unsupported drops. The hooks AREA and reference index remain accurate. No existing documented behavior changed and no AREA.md paths changed.

### Verification on the current head

The kept leaf receipt `9e8eae82-242b-4ad9-9103-a9bfe2722704` matches the exact head, tree and base above. Setup and cheap both exited 0. Read back `implementation/check-cheap-1796398497828-1644466.log`, including the current 372-test wiring result. No new verify run is needed for the identical verified tree.

B filled the remaining post-edit criterion proof gaps using the unchanged planned plants and commands. Every log below was read back with `akrogon log`. Paths are under `implementation/`.

| Check line | Outcome |
| --- | --- |
| `check recheck-b-setup: 0 check-recheck-b-setup-1796398624527-1705436.log` | Configured setup under the install lock |
| `check recheck-b-c1: 0 check-recheck-b-c1-1796398640802-1705694.log` | Renderer on demand, 372 pass |
| `check recheck-b-c2: 1 check-recheck-b-c2-1796398650606-1706236.log` | Unlisted renderer rejected, names `test:renderer-expectations` |
| `check recheck-b-c3a: 0 check-recheck-b-c3a-1796398660378-1706798.log` | Wiring-file deletion, 363 pass |
| `check recheck-b-c3b: 0 check-recheck-b-c3b-1796398679467-1707448.log` | Emdash script/harness deletion, 372 pass |
| `check recheck-b-c4: 0 check-recheck-b-c4-1796398689088-1710239.log` | Exact planned single-file command, 40 pass, real staged-stop case passes |
| `check recheck-b-c5: 1 check-recheck-b-c5-1796398699984-1711912.log` | Nonexistent list entry rejected, names `no-such-file.ts` |

These runs all use current committed head `a1c9e261ed73c94359d3efde68dbf5f20a204554`. Fixture preparation is the same tracked-archive/fresh-baseline approach used in B's repair, with automatic Git maintenance disabled inside scratch repositories. The actual proof commands and planted changes match the plan. Required red negative scenarios finished normally with their intended failures. No paid sessions or covered live operations were launched. All runs produced completed check records, the temporary preparation helper was deleted, and an explicit directory read found no recheck scratch directories remaining. No branch code was edited during this re-check.

### Repair Test-Change trailers

Both repair commits touch `.claude/hooks/tests/verify-aliases.test.ts`, which the test-file path rule covers. The initial commit's two trailers remain recorded above.

- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts review-A Fix 1 and plan D4: the existing placement assertion must reject moving test:meta-content-coverage from direct core membership into rest-c; use full closure reachability so composition aliases are included.`
- `Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-pin-unlock check.fix, review-B F1: the Formspark pin rejected the supported on-demand move of test:lead-trigger because it asserted coverage for a script no longer in the verify closure; the pin now skips when the script is out of the closure while still asserting attribution whenever it is wired`

Both cite real recorded failures and preserve the design's required behavior. No reusable Nit remains held by B. The repair is ready for command-owned merge.
