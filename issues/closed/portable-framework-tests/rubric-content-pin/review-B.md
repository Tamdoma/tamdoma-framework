# Review B: rubric-content-pin

Verdict: ready. No Fixes, Nits or operator actions.

Base: `048383df936e0e4031a137472ba9aef0713990dc`.
Reviewed head: `9e72d8b9fcd341c060a063afebc505115a09ae82`.

Reviewed the brief, design, complete plan, implementation report, affected source and recording docs, workflow/reference index, live rubric and test-file classification rule. Initial review was independent. No peer review was read. No code was changed or committed.

## Behavior and criteria

- C1: the pin reads current rubric bytes and compares content IDs for every recording, with no commit resolution. The kept depth-1 clone run passes with `97d9a9ebb51d` absent; the ordinary checkout run also passes. The plan uses this worktree for the ordinary checkout scenario.
- C2: wrong or missing IDs produce collected failures rather than stopping at the first recording. The negative case changes one rubric byte and checks every scratch recording is named, plus re-derive guidance and the fixed `rubric_blob` reference. The pin assertion uses that same helper and guidance.
- C3: the four evidence diffs add only `rubric_blob`; `source_revision`, `re_derived`, model output and rubric bytes are unchanged. A live `git hash-object --no-filters` read gives `c3b6e4e18895dad26b9838b61fb03c225b0f9c43`, matching every added field.
- C4: the shared exported `gitBlobId` hashes git's byte-length framing and raw bytes. `runKind` reads the consumer rubric before calling its launcher and retains the ID through evidence writing. The seam test mutates that rubric during launch and proves the pre-launch ID survives; extraction-review omits the field. Moving fixture copying into `main` preserves production call order and keeps direct test calls from overwriting recordings. All callers were checked.

The four recording READMEs describe the content pin and preserve historical re-derivation provenance. No `AREA.md`, rubric, package script, runner configuration or lesson changed. No new configured test requirement was introduced, matching the design exclusion.

## Verification evidence

Existing evidence was read back with `akrogon log`; no rerun was needed. All 15 leaf check starts have completed check-end records in `issues/timings.jsonl`. There are no covered operations or paid launches (`grants: []`).

- `check rubric-pin-tests: 0 implementation/check-rubric-pin-tests-1794607683583-2413751.log`: four criterion tests, 20 assertions.
- `check unit-outcome-proof-full: 0 implementation/check-unit-outcome-proof-full-1794607687461-2414408.log`: all 46 tests pass, 332 assertions, including the four criterion tests and existing replays.
- `check c1-depth1-clone-pin: 0 implementation/check-c1-depth1-clone-pin-1794607704626-2416502.log`: cloned `f2a550be196aafea1f6bc5d04f17b488afac998f`, confirmed the dangling object absent, then passed the pin and related cases.
- `check cheap: 0 implementation/check-cheap-1794607732232-2420246.log`: configured required check run through `akrogon verify`; timing records confirm exit 0. The implementation report records the green verify result on `f2a550be196aafea1f6bc5d04f17b488afac998f`.

The final `9e72d8b9` commit is empty. `git diff --quiet f2a550be196aafea1f6bc5d04f17b488afac998f HEAD` succeeds and the working tree is clean, so no test, helper, fixture, config or lockfile changed after these green runs. Planned proof cases remain present, with no filtering or disabling of a planned case. Test-name/path corrections in the plan select the intended test rather than zero tests; the full-file green run independently includes every case.

Read the kept pre-implementation missing-export reds and the negative-helper sabotage reds. They establish red-before/green-after and deliberate-break detection. The restored helper is the version exercised by the later full-file green run. No unrelated red requires known-red treatment.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` classifies both the test file and every changed recording fixture file as tests. These are all trailers in `048383df936e0e4031a137472ba9aef0713990dc..HEAD`:

`2d810372e1bfc8bfa57622fbec8d6a2f7acc2da7`:

```text
Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts rewrites 'recording revisions pin the current rubric' into 'recording rubric_blob pins the current rubric' plus rubricPinFailures/pinFailureText helpers, and adds the wrong-or-missing naming, gitBlobId agreement, and runKind rubric_blob tests per rubric-content-pin criteria 1-4
```

Accepted: criteria 1-4 explicitly replace revision resolution with the content pin and require the new failure and writer behavior. Existing replay assertions are retained.

`9e72d8b9fcd341c060a063afebc505115a09ae82`:

```text
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/README.md naming rubric_blob as the pin field (rubric-content-pin criterion 2 instruction)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/evidence.json gains rubric_blob c3b6e4e18895dad26b9838b61fb03c225b0f9c43 (rubric-content-pin criterion 3)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/README.md naming rubric_blob as the pin field (rubric-content-pin criterion 2 instruction)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/evidence.json gains rubric_blob c3b6e4e18895dad26b9838b61fb03c225b0f9c43 (rubric-content-pin criterion 3)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/README.md naming rubric_blob as the pin field (rubric-content-pin criterion 2 instruction)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/evidence.json gains rubric_blob c3b6e4e18895dad26b9838b61fb03c225b0f9c43 (rubric-content-pin criterion 3)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/README.md naming rubric_blob as the pin field (rubric-content-pin criterion 2 instruction)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/evidence.json gains rubric_blob c3b6e4e18895dad26b9838b61fb03c225b0f9c43 (rubric-content-pin criterion 3)
```

Accepted individually: each evidence addition is required by criterion 3, and each README correction follows criterion 2 and design's named documentation changes. These trailers describe the fixture edits in the preceding product commit `f2a550be1`; the final empty commit changes no proof inputs. No recording output or existing replay expectation was rewritten without its brief outcome.

## Disposition

Ready for the command's aggregate review decision. No reusable Nit or new lesson was identified.
