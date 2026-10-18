# Review B

Verdict: ready

Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `a9172643cee8dfc8eb57fdd7bce47abe6d9bc2fe`
Scope: whole initial diff, blind review. No debate artifacts are expected (`debate: no`).

## Findings

No Fixes or Nits. The FAQ projection copies the parsed section H2 into `heading`. Both callers of `splitTitleDescription` (`list-items` and `process-steps`) receive the bold-first split. The period remains in the title, body bold markers are stripped as before, and colon/em-dash/plain fallback logic is unchanged. The synthetic golden exercises criteria 1–4 through the real CLI rather than mocking extraction.

The spine test runs that CLI against the existing writer manifest, recorded writer copy and recorded stage-2 composition, compares both emitted files byte-for-byte, and passes the emitted project to `verify-composition-coverage.js`. Inspection confirms that reader locates the emitted services JSON and validates composition membership, keys and entries. This covers criterion 5. Stage-6 recordings remain untouched. Raw blocks retaining source Markdown are existing behavior, separate from the projected item fields.

## Documentation and scope

Read the reference index, section-shape contract and unchanged `kit/contracts.md`. The TS contract and its Markdown mirror both describe the new section-heading projection. No additional documented behavior needs updating. No AREA.md changed. No lesson removal, runner configuration change, skipped planned test or unrelated product change appears in the diff.

## Verification evidence

Existing evidence is current: tests were committed in `2681c8f964e710a7cc2798a50352815d25dca382`, product code and the old electrical golden were committed in the reviewed head, and both green criterion runs and the cheap verification run followed that final change. Read the kept logs with `akrogon log`. No rerun was needed because the reviewed code is unchanged and the evidence is complete.

- E1. `check synthetic-fixture-red: 1 implementation/check-synthetic-fixture-red-1792269480692-3913774.log`. Pre-fix output lacks FAQ heading and keeps the bold lead-in/body together, demonstrating the regression test fails before the fix.
- E2. `check synthetic-fixture: 0 implementation/check-synthetic-fixture-1792269665134-4029467.log`. Planned `bun run test:extract-template-family` passes including the synthetic case and updated existing FAQ golden.
- E3. `check spine-golden: 0 implementation/check-spine-golden-1792269666720-4032982.log`. Planned `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` passes, one test and four assertions.
- E4. `verify cheap: 0 implementation/check-cheap-1792269722020-4046834.log`, reported by `akrogon verify` on the reviewed head. Read the complete log and confirmed the configured lane ran without a failed command. Existing lint warnings/infos are nonblocking.
- E5. `check review-B-contract-trace: 0 implementation/check-review-B-contract-trace-1792269771647-4105121.log` and `check review-B-proof-inspect: 0 implementation/check-review-B-proof-inspect-1792269779698-4110938.log`. Kept inspection of projections, callers, contracts, fixture runner, consumer wiring, commit dates and configured commands.

## Test-Change trailers

`<target>..HEAD` has one trailer, on `a9172643cee8dfc8eb57fdd7bce47abe6d9bc2fe`:

> Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/electrical.json golden gains faq.heading per done-criterion 1

Accepted. The path matches `src/test-files.ts` via its `test` segment. Brief criterion 1 explicitly requires the formerly missing FAQ heading, and the fixture's writer section is `Electrical FAQs`. The sole existing-test change adds that exact field. Other test/fixture paths in the diff are new files and need no trailer.

## Merge attempt 2026-10-18: stack red

Attempt: `a73b01cb-8069-4b46-b984-731aa3063835`.
Rebase target / built_on: `8ce4ac0ff79fbf3278d369ba076964e9fa386fdb`.
Tested stack head: `09e86e2f3297e4e82c4baf39c8bbb713682345c9`.
Holder plus 16 members, matching the supplied prompt and state batch. Worktree was clean at that top. No fetch, rebase, edits, commits or push performed by B.

`akrogon verify --attempt a73b01cb-8069-4b46-b984-731aa3063835` exited 1: `verify merge 09e86e2f3297e4e82c4baf39c8bbb713682345c9: red`.
Kept evidence: `implementation/check-verify-1792283602680-3115531.log`, read using `akrogon log`.

Failing configured merge command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The `hooks:selftest` lane reports 4148 passes and 10 failures. Its failures have plausible direct causes in stacked changes, so the unrelated-red retry / known-red route does not apply:

- F1. `handoff-schema-subroutine-contracts > leaf single-entry manifests resolve every touched subroutine declared keys`: `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The cadence-inputs member migrates the handoff contract to network_id while the existing test still expects network_root.
- F2. `proof extraction check > recorded pair passes with zero findings`: the real check-extracted-entries invocation returns 1 for `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo dev-extract-batch` and the corresponding `Complete: $19/mo` heading. The extracted-entries member changes the invoked reader (373 added / 34 deleted lines). This is a recorded producer-to-reader regression requiring diagnosis by the owning repair pass, not a test-expectation correction at merge.
- F3. Eight `unit-outcome-spine` cases for satellite-update and rendered-review fail `seeded file sha mismatch` for their satellite-network-config.json files. The cadence-inputs member changes those exact seeded files without updating the seed metadata that materialize checks before replay. The resulting stages 1–4 cannot execute.

Causal trace retained as `check merge-B-red-trace: 0 implementation/check-merge-B-red-trace-1792283656898-3172374.log`; changed-file scope retained as `check merge-B-cause-scope: 0 implementation/check-merge-B-cause-scope-1792283649063-3170971.log`. Completion briefs were gathered in `implementation/check-merge-B-completion-briefs-1792283571323-3133605.log` and owner context in `implementation/check-merge-B-owner-briefs-1792283582298-3144767.log`. No completion or broadcast is warranted on this red attempt.

Requested ending: `check.fix --slot B --attempt a73b01cb-8069-4b46-b984-731aa3063835`, which resets a stack with members and restarts the holder alone rather than moving it into repair.

Actual phase result: `stack red; holder turn restarts alone` (exit 0). No merge occurred. This pass ends here.

## Solo merge attempt 2026-10-18: green

Attempt: `5394a52d-504d-4f45-b3fc-23f40ab17031`.
Built on: `8ce4ac0ff79fbf3278d369ba076964e9fa386fdb`.
Tested head: `99543924cacc11e2309d0a0a41d8b70a02b46e71`.
The batch has no members and contains only this leaf's 11-file diff. Worktree clean. No manual rebase or repair was needed.

`akrogon verify --attempt 5394a52d-504d-4f45-b3fc-23f40ab17031` exited 0, reporting `verify merge 99543924cacc11e2309d0a0a41d8b70a02b46e71: green` and `verify verify: 0 implementation/check-verify-1792284414205-3177718.log`. Read the kept log using `akrogon log`; the extraction fixtures and complete integration suite pass. No advisory commands are configured. Existing nonblocking lint diagnostics remain. The earlier stack failures do not occur on this memberless head.

Merge preflight returned `ok`. Completion owner briefs gathered before landing. Final phase command exited 0 and reported `moved merged` and `deployed 8ce4ac0ff79f..99543924cacc`. No `issue complete` or `epic complete` line was emitted, so no broadcast was due.
