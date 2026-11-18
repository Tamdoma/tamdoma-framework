# Review B: finalize-single-writer

Date: 2026-11-18. Phase: `check.review` (initial, blind).

Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Reviewed head: `dfc655671f70f2dda20193504afe18a5f2622a64`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/finalize-single-writer`.
Verdict: **fix**.

## Findings

### F1 — Fix: criterion 2's printed assembly-command proof is missing

Location: `.claude/skills/write-satellite-content/test/finalize-network.test.ts:780-793`.

Brief criterion 2 explicitly requires running the printed command for a retained keep-set page with both drafts and observing finalize complete. The test checks that stderr contains `assemble-page.ts` and the two draft basenames, then independently constructs `specPath` and calls `assembleMain([specPath, bodyPath])`. It never takes the assembly arguments from the printed halt. Unlike the manifest-unit test, this recovery test does not execute the recovery it claims to prove.

Consequence today: the green C2 record proves assembly with fixture-authored arguments, but leaves the required printed-command recovery unverified. Reversing the two printed arguments would preserve every current stderr assertion and the independent successful assembly. This is the missing observable outcome in criterion 2, not a request for another optional case or a claim that the current product command is broken.

Required correction: use the assembly command emitted by the retained-page halt as the argument source for the existing `runMain(assembleMain, ...)` call, then retain the successful finalize assertion. Keep the case at the existing boundary and rerun the planned finalize test file after the edit. The existing runner and fixture already support this proof. Under check.repair's missing-case rule, this item belongs under `Handed to A`.

No other blocking defect found. No Nits or operator actions.

## Verification evidence

Read the brief, design, plan, implementation report, readiness, configured checks, all six changed files, and the affected finalize and entry documentation. Traced the preflight through `selectedPageSlugs`, prep's `unitFor` and round/dispatch construction, `batch-lane.ts rewrite`, worker assembly, and outcome recording. The halt precedes `loadSite`, sync and writes. The printed rewrite arguments match the existing prep and batch interfaces. Finalize no longer imports or calls assembly. Both blueprint entry lists change together.

The following kept logs were read through `akrogon log`; paths below are relative to this leaf's `implementation/`:

| Evidence | Recorded result | Kept log |
| --- | --- | --- |
| C1/C2 red before | 14 pass, 2 fail, both new halt cases received exit 0 | `check-c1-halt-recovery-1794959321176-2205723.log` |
| Intermediate implementation | 15 pass, 1 fail, retained halt lacked the `site/slug` label; final code supplies it | `check-c1-halt-recovery-1794959443618-2350282.log` |
| C1/C3 and finalize suite, C2 subject to F1 | 16 pass, 0 fail | `check-c1-halt-recovery-1794959455340-2356304.log` |
| C4 red before | 6 pass, 1 fail, content-writing entry refused | `check-c4-entry-1794959324122-2209090.log` |
| C4 entry | 7 pass, 0 fail | `check-c4-entry-1794959458275-2358434.log` |
| C4 blueprint validator | All reported probes pass | `check-c4-blueprint-1794959459391-2358795.log` |
| C5 content-review rerun | 3 pass, 0 fail | `check-c5-satellite-1794959463712-2359770.log` |
| C5 voice | 188 pass, 0 fail | `check-c5-voice-1794959483128-2364701.log` |
| C5 expected-work | 7 pass, 0 fail | `check-c5-expected-1794959467631-2361034.log` |
| C5 negative batch | 5 pass, 0 fail | `check-c5-negative-1794959468562-2362221.log` |
| Configured cheap via implementation's `akrogon verify` | Recorded `verify cheap: 0`; completed command output, no failing checks | `check-cheap-1794959520797-2377274.log` |

The proof commands match the plan, with its stated reuse of the finalize-file run for C1/C2/C3/C5. No proof-command correction was recorded or needed. The tests were committed in `4d744da6b1ccfd3bfc0375b93ed99fee9143e2ed`; the only later commit changes product code and docs, not tests or their fixture helpers. The successful finalize run follows the observed intermediate product correction. No runner, package, lockfile, test filter or configuration changes skip the planned proofs. Existing evidence was reused; no review check or covered operation was launched. No paid/live stage, grant counts, missing env, or abandoned review run applies. F1 remains a material proof gap despite the green suite.

## Test-Change trailers

In `f6d78babaae90643224328b13a5a95ee9bab769d..HEAD`, commit `4d744da6b1ccfd3bfc0375b93ed99fee9143e2ed` carries:

```text
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts — brief criteria 1-3/design D8: the unstamped-assembly and EVIDENCE_UNCOMMITTED cases pinned the second-writer behavior being removed; replaced with the halt-before-write + rewrite-recovery and retained-page group proofs
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts — brief criterion 4/design D6: EXPECTED_ENTRIES hand-copied pin dropped for a subset property; added the explicit content-writing entry case
```

Both changed existing files match installed `src/test-files.ts`. The first trailer's source is supported by brief criteria 1-3 and plan D8: the removed assertions required finalize's assembly, which this leaf explicitly removes. The second is supported by design's standing-design interpretation and criterion 4: the hand-copied entry list is replaced by a functional subset check, all declared entries are still exercised, and content-writing gets a dedicated entry test. No unsupported expectation change found. F1 concerns the replacement proof's missing connection to the printed command.

## Documentation and scope

Opened the reference index and skills area, the finalize subroutine, worker skill, blueprint Entry section, runbook and unchanged content-review lane. Recovery documentation agrees with the changed behavior and the current prep objective. The runbook's pre-existing incomplete entry enumeration is explicitly excluded by plan D5 and does not invalidate the named recovery route. No `AREA.md` or lesson file changes exist in the reviewed diff. No additional documentation defect identified. The worktree remained clean at the reviewed head.

## Dispatch

`akrogon phase finalize-single-writer check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## 2026-11-18 check.repair

Read both initial reviews against unchanged head `dfc655671f70f2dda20193504afe18a5f2622a64`, plus the current brief, design, plan and implementation report. A recorded no Fixes. B's F1 is the sole Fix and remains present: the retained-page case independently constructs assembly arguments instead of consuming the printed command.

No product repair, new proof machinery, operator action or live operation is needed. No code was changed or committed, and no tests were rerun on the unchanged head. A's N1/N2 remain deferred Nits, not repair items. No B-owned Fix remains after the handoff below.

### Handed to A

- F1 — Criterion 2 lacks the printed retained-page assembly-command case. Existing tools: `runMain`, `assembleMain` and the retained-page fixture in `.claude/skills/write-satellite-content/test/finalize-network.test.ts`. Extract the assembly arguments from the halt's printed command, execute them with the existing runner, retain the successful finalize assertion, and rerun the planned finalize-file proof after the change. Exception: check-issue's rule assigning a criterion's missing case/capture/recording to A when existing helpers can run it.

`akrogon phase finalize-single-writer check.fix --slot B` returned `moved check.fix` (exit 0). No verification runs apply to this handoff-only pass.

## 2026-11-18 check.review after check.fix

Prior base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Prior reviewed head / repair base: `dfc655671f70f2dda20193504afe18a5f2622a64`.
Reviewed repaired head: `27fee32e0a2eaf2c4616533817f041c96b8e2a80`.
Verdict: **ready**.

Reviewed only `dfc655671f..27fee32e0a`, the single test-only repair commit. No branch refresh or rebase is reported for check.fix, and no main commits enter this repair diff. Product, helpers, fixtures, config and documentation are unchanged. Opened the unchanged finalize recovery document against the repaired test boundary. No documented behavior changed in the repair.

F1 is resolved: the retained-page case finds the halt's assembly command and passes its final two tokens into `runMain(assembleMain, ...)`, then asserts assembly and finalize succeed. The successful run therefore exercises the printed spec/body arguments instead of independently reconstructing them. The existing missing-draft case and halt-before-write assertions remain. No defect introduced by the repair was found. No new Fixes, B-held Nits or operator actions remain.

Read back the repair logs through `akrogon log` (paths relative to `implementation/`):

- `check f1-break: 1` — `check-f1-break-1794959812376-2497488.log`: 15 pass, 1 fail. Reversing only the printed assembly arguments makes the retained recovery fail `ASSEMBLY_INPUT_INVALID` because assembly receives the body as its brief. This deliberate break verifies the new connection to the printed command.
- `check f1-halt-recovery: 0` — `check-f1-halt-recovery-1794959839029-2503535.log`: 16 pass, 0 fail, including both retained cases and manifest rewrite recovery after restoring the printed order. This current run supersedes the earlier finalize-file proof.
- Reported `verify cheap: 0` on `27fee32e0a` — `check-cheap-1794959870340-2505579.log`: configured checks completed with no failures. The repair's only test edit is present in the green run; no later helper, fixture or test changes exist.

The proof uses the planned finalize-file command without changing its scope or filters. Prior green evidence for the other criteria remains applicable because their inputs are unchanged. No proof-command correction, known-red judgment, paid/live operation or review rerun was needed.

The repair adds this trailer to the already recorded initial trailers:

```text
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts — check F1: criterion 2 required the printed command run; the case now takes its assembly arguments from the halt line instead of reconstructing them (deliberate-swap red proven)
```

The path matches the installed test-file rule. F1 and brief criterion 2 support this change to the recovery input source. No existing assertion is weakened or removed.

The worktree is clean. `akrogon phase finalize-single-writer merge --slot B --verdict ready` returned `moved merge`.
