# Review B: test-run-isolation

Date: 2026-12-02. Phase: check.review. Verdict: **fix**.

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`.
Reviewed head: `f95cdf5818c37e84a97a1a60fc9168608b5bd250`.
Reviewed tree: `c4f4c5750f3a9126b2234b033b3cf60910ab9e0f`.

Read the brief, design, plan, implementation report, affected source and proof files, reference index, hooks AREA and testing guide. Reviewed the whole initial diff independently. No peer review read. No code edits or commits in this pass.

## Fixes

### F1: Re-exec kills browser cleanup helpers before their work finishes

Location: `.claude/hooks/tests/harness/spec-sandbox-preload.ts:29`.

Real source: the repository's existing `browser-owner.test.ts` cases launch real headless Chromium and deliberately kill or exit their owner lanes while the test runner remains alive. The detached reaper must survive that owner long enough to terminate the browser and remove its runtime directory. The first case also keeps a second browser owner alive to verify independent cleanup. These are existing real browser integration tests, not handcrafted inputs.

Trace: a plain root `bun test` now enters the preload's re-exec with `--no-orphans`. When the test kills an owner lane, Bun kills its detached reaper immediately, during the test. The browser-owner tests then wait for runtime directories that no surviving helper will remove. The implementation report records the same causal probe: reaper alive before lane kill, dead 1.5 seconds after it.

Consequence today: the planned plain multi-file invocation of `run-with-root-state-guard.test.ts` and `browser-owner.test.ts` fails three existing tests and leaves runtime directories until test teardown. Its kept run ends normally with **50 pass / 3 fail**, after **373.31 seconds**. The same browser-owner file under explicit `--isolate`, which skips the new re-exec, passes **5 / 0** in **14.57 seconds**. The configured cheap check also passes those browser tests because its script explicitly supplies `--isolate`.

Evidence, read with `akrogon log` from `implementation/`:

- `check obs3-detached-multifile: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-obs3-detached-multifile-1796215927916-2532281.log`.
- `check obs3-browser-isolate-only: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/implementation/check-obs3-browser-isolate-only-1796216821695-2665825.log`.

Short failing excerpt: `runtime dir ... still present after 120000ms; live reapers: 0`.

Contract hit: design Q1-c explicitly requires that the three detached-child sites pass under re-exec. Its accepted rationale concerns a child outliving the **run**, while this helper only needs to outlive its owner **during the still-running test**. The brief's alternative observation statement says killed **at run end**. Neither statement accepts killing required cleanup mid-test. Calling the suites observations does not remove this concrete regression, and a green scripted lane does not prove the changed plain invocation.

Required outcome: preserve these existing owner-death cleanup cases under the plain invocation while retaining criterion 2c's guarantee that no test runner survives killing the outer runner. If that requires changing a locked design decision, route the decision through A rather than treating the failure as accepted residue. Use the existing browser-owner cases as acceptance evidence. The report's claim that its fallback covers this behavior must be corrected with the repair or an authorized decision change.

## Verification assessment

Reused kept evidence because the reviewed head has exactly the same tree as the verified `7c9bb7657be74257f209aa8c783b12c6319ad3bf`. The final commit only supplies a trailer. No paid launches or covered operations ran during review. No fresh suite was necessary to establish F1.

All paths below are under the leaf's `implementation/` directory and were read using `akrogon log`:

| Criterion | Kept evidence | Assessment |
|---|---|---|
| 1: fresh state in both file orders | `check-crit1-final-1796220696005-700362.log`, exit 0, 1 pass | Both orders exercised by the unchanged proof. Corrected proof also shown red on the unfixed preload in `check-crit1-red-after-correction-1796215462943-2508452.log`. |
| 2: status, filter, kill, explicit modes, plain script | `check-crit2-final2-1796220711406-700477.log`, exit 0, 8 pass | Planned cases execute. Kill proof observes the rerun before killing the outer runner. |
| 3: git ceiling | `check-crit3-final2-1796220711578-701600.log`, exit 0, 1 pass | Both control and in-worktree TMPDIR arms execute. Read the red planning log `check-crit3-git-ceiling-1796210427448-4179052.log`, where git incorrectly succeeds. |
| 4: six disposal sites and green worker run | `check-crit4-final2-1796220715561-701719.log`, exit 0, 7 pass | Six injected throws and the real green-run count are covered. The later lint-only S3 edit is separately covered by `check-repair-probe-emdash-1796220796002-737378.log`, exit 0, 1 pass. Read representative original red logs for the three-root green leak and the slowFixture throw. |
| 5: exit-handler comment | Direct source read | Correctly states node/plain Bun scope and exclusion of bun test. |

The report overstates the chronology when it calls every `*-final*` run a run on committed `7c9bb7657b`: those runs precede the lint repair. This does not leave a proof gap because the later S3-only probe covers the only subsequently changed proof input. No proof file or helper changed after those runs.

Configured checks: `issues/verify-runs.jsonl` records run `50ea54b7-297a-4156-8b14-f359bf785a38`, base above, SHA `7c9bb7657b`, tree equal to the reviewed head, setup 0 and cheap 0. Read `check-cheap-1796220844097-738658.log`; its browser-owner lane passes with the explicit isolation flags. The earlier leaf-caused lint failure was repaired, and the clean receipt covers that repair. No known-red cover was used. No planned test or runner configuration was skipped, filtered away, or disabled by the implementation diff.

The report records all five requested observations. F1 is the material defect exposed by the detached-child observation. Timing and TMPDIR corrections in the report do not change acceptance scope.

## Test-Change trailers

Listed from `d26110e93704474a205e8c2e7d4213433b8c2ebc..HEAD` and checked against the path rule in installed `src/test-files.ts`:

| Commit | Exact trailer path | Cited source and judgment |
|---|---|---|
| `17fcd86c04` | `.claude/hooks/tests/test-run-isolation.test.ts` | Worker mismatch: module-top chdir remains visible in its own file. Accepted correction to cross-file criterion-1 proof. `check-u1-crit1-1796215179633-2425422.log` shows the old assertion failing despite isolation. Corrected proof is red on the unfixed preload and green after. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | Design Q3-a / #987. Root disposal restructure, existing assertions retained. Accepted. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` | Design Q3-a / #987. Protected module boot, existing assertions retained. Accepted. |
| `3e463418fc` | `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts` | Design Q3-a / #987. Protected require and boot, existing assertions retained. Accepted. |
| `bc7c915794` | `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | Design Q3-a / #987. Protected boot and root drain after workers stop, existing assertions retained. Accepted. |
| `bc7c915794` | `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` | Design Q3-a / #987. Dispose on config-edit throw, existing assertions retained. Accepted. |
| `7c9bb7657b` | `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | Leaf lint repair. Split assignment expressions into statements, no expectation change. Later unchanged S3 proof passes. Accepted. |
| `f95cdf5818` | `.claude/hooks/tests/harness/spec-sandbox-preload.ts` | Design Q1-c/Q2-b. Trailer supplies the citation for the earlier product-harness edit in a test-matched path. Correct citation and coverage, subject to F1's behavioral finding. |

The four new proof/helper paths were added during planning, before product changes. No existing regression assertion was deleted or widened. The library comment path is outside the test-file path rule.

## Documentation and remaining findings

No documented behavior changed in the existing hooks AREA usage claims. The root preload remains the sandbox entry point and root invocation remains required. No AREA file changed, and no lesson line was removed. No additional blocking findings or Nits. No operator-only action is required for this review.

## check.repair — 2026-12-02

Head remains `f95cdf5818c37e84a97a1a60fc9168608b5bd250`, with a clean worktree. Re-read both initial reviews, brief, design, plan, implementation report and skill references. A records no Fixes. B's F1 is the only Fix to route. A's N1 describes the same mid-run reaper death but defers it; F1 remains blocking for the concrete existing integration failure and the contradicted Q1-c requirement documented above. A's remaining Nits receive no repair work.

### Handed to A

- **F1 — locked design decision / recorded choice exception.** Q1-c expressly locks `--no-orphans` while requiring the detached-child sites to pass under re-exec. The kept real browser run contradicts that choice's stated compatibility premise. A must weigh that evidence and resolve the conflict, preserving the brief's outer-runner kill guarantee. Dropping the flag without replacing that guarantee, bypassing re-exec for these files, or relaxing the existing browser cleanup assertions does not satisfy F1. The unchanged browser-owner cases provide the real integration acceptance boundary; any replacement runner-kill mechanism also needs current criterion-2c proof, whose present witness is tied to `--no-orphans`. This is not a missing-machinery or operator-access stop.

No Fix repaired by B, no commits, no code or test changes, no live operations and no paid launches. Existing evidence remains applicable to the unchanged head. No verification run for this handoff, as the check.repair rule requires none for a `check.fix` move. Requested destination: `check.fix`, slot A.
