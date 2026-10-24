# Review B: prep-assignments-obligation

Date: 2026-10-21. Phase: check.review. Verdict: ready.

Base: `38d00fdb821e40f729ed80d3bca7f95a2c085cee`
Reviewed head: `da6d0be8bcaf5c1ed966e587717fe71a88e0447c`

## Findings

No Fixes or Nits. All three done-criteria are covered at the real deliverable-verification boundary using the live write-content prep route declarations. Rewrite and full handoffs pass with only the published assignments; candidate-only completion fails naming the published file. Separate spec directories prevent inter-test file leakage. Existing assertions remain unchanged.

The product diff is exactly the two planned declaration edits. The candidate is no longer a completion obligation; init-manifest declares the published path through its required `spec_path` input, without ownership metadata. The registry skips absent declarations, unresolved placeholders remain failures, and the handoff parity validator still excludes resolved context paths. Shared promotion has no new ownership declaration. No verifier, runner configuration, planned test, batching or publishing behavior changed.

Read `docs/reference-index.md`, the hooks and skills area entry points, `.claude/docs/validation.md` Post-Skill Verification, write-content's prep/default routes, and both subroutine procedures. The declaration now matches init-manifest Step 4.5 and Rewrite Mode. No additional documented behavior changed. No AREA.md changed and no lesson line was removed. Debate is disabled, so no positions/rebuttal artifacts are expected.

## Verification evidence

Logs below were read through `akrogon log`. Paths are relative to this leaf.

- `check review-b-diff: 0 implementation/check-review-b-diff-1792577371817-336257.log`: clean worktree, reviewed head, complete three-file diff and commit trailers.
- `check criterion-tests-red: 1 implementation/check-criterion-tests-red-1792577131300-281141.log`: rewrite and full cases failed on the old declarations naming `_batch-assignments.candidate.yaml`.
- `check criterion-3-red: 1 implementation/check-criterion-3-red-1792577138198-291304.log`: candidate-only case failed because the old declaration wrongly passed verification.
- `check criterion-tests: 0 implementation/check-criterion-tests-1792577270137-328580.log`: final committed head, after the fixture isolation change and rebase, 23 pass / 0 fail. All three criterion cases ran. Candidate-only output names `.spec/writing/context/prep-obligation-candidate/unit-specs/_batch-assignments.yaml`.
- `check cheap: 0 implementation/check-cheap-1792577300720-328786.log`: implementation's configured `akrogon verify` run on the reviewed head is recorded green. Read the kept log, including `contracts: ok` and compliant skill/section scans.

The report runs the plan's full test-file command after the latest test/helper edit and runs configured checks through `akrogon verify`. No proof-command correction, test filtering in the final proof, skipped planned test, or runner change exists. Earlier red tests demonstrate the defect before the declaration fix. Existing current-head green evidence is sufficient, so no duplicate test run was needed.

## Test-Change trailers

Reviewed every commit in base..HEAD against `/home/ivan/.akrogon/current/src/test-files.ts` (the changed test path matches both its directory and basename rules):

- `4ba52175a`: `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts new prep-route obligation cases proving brief done-criteria 1-3, plus routeHandoff inputs typed Record<string, unknown>; no existing expectation changed`. Accepted: adds criterion coverage and carries the declared array input, without changing an old expectation.
- `da6d0be8b`: `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts each criterion case gets its own spec dir so the published file written by one case cannot satisfy another case's obligation; brief done-criterion 3 was falsely green against the shared dir, shown by the criterion-tests red rerun naming the leak`. Accepted: isolates new fixtures so criterion 3 actually has no published file. The current green run follows this edit.

## Operator actions

None. No live or paid action, grant, fixture cleanup, or required environment value applies.

## Merge ending: 2026-10-21

Attempt: `af7d4f74-f668-4de7-918f-de2820c8713f`. Rejected verify run: `9d72dcaa-6a35-4605-bf66-e84425f5535e`.
Rebase target/base: `38d00fdb821e40f729ed80d3bca7f95a2c085cee`.
Tested/rejected head: `da6d0be8bcaf5c1ed966e587717fe71a88e0447c` (unchanged from review).

`check merge-b-state: 0 implementation/check-merge-b-state-1792577656147-504413.log` confirms clean worktree, expected head and the same three-file diff; read back using `akrogon log`.

### F1: Published-path declaration breaks first-entry handoff admission

The live write-content prep route accepts the receiving extract-unit-specs inputs, including `spec_output_path`, without requiring the second entry's `spec_path`. `.claude/hooks/tests/thin-admission.test.ts:186` explicitly guards this contract. Adding `[spec_path]/_batch-assignments.yaml` to init-manifest makes `validateSubroutineOutputParity` substitute that second-entry declaration during admission, then refuse the unresolved placeholder before its context-path parity filter. Thus a valid prep dispatch is refused before it can produce the required published assignments. The new completion tests carry both inputs and miss this admission regression. My earlier review did not account for the first-entry admission contract.

The full configured merge check is red with eight hook test failures, all reporting this unresolved `spec_path`, including thin-admission and the default-route valid-handoff cases in `validate-handoff-schema.test.ts`. This is caused by the leaf's declaration edit, so the unrelated-red retry/known-red exception cannot clear the check. The repair needs product/contract judgment, not a mechanical merge fix. Preserve the existing admission behavior and the brief's published-file completion outcomes. Do not mask it by adding second-entry inputs to existing admission fixtures or changing their expectations without a real source.

### Rejected command and output

Land ran `akrogon verify --attempt af7d4f74-f668-4de7-918f-de2820c8713f`. Its failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log read through `akrogon log`: `implementation/check-verify-1792577632318-338790.log`, exit 1. Relevant output:

```text
error: Expected admission on the first entry contract: ["subroutine-output-placeholder-unresolved: write-content/prep/init-manifest outputs_written path [spec_path]/_batch-assignments.yaml still contains unresolved [spec_path]"]
(fail) write-content prep route does not require inputs only its second entry declares
4466 pass
8 fail
error: script "framework:verify" exited with code 1
```

The same log also contains failures in `test:remote-image` (`CONNECT cdn.shopify.com:443`) and the shared-browser parity test (child status 11). These are not attributed to this leaf. They do not remove F1 or make this run passing; the repaired head still needs the configured merge verification.

No code or test expectation changed at merge. No push attempted. Routing to A's check.fix with the rejected command, base, head and evidence above. A must record its repair and rerun evidence in implementation/report.md for B's re-check.

## Re-check after check.fix: 2026-10-21

Verdict: ready. F1 resolved. No new Fixes or Nits.

Prior reviewed/rejected head: `da6d0be8bcaf5c1ed966e587717fe71a88e0447c`.
Prior and handed-off base: `38d00fdb821e40f729ed80d3bca7f95a2c085cee`.
Reviewed repair head: `905eb1491c7a01939c14ec6bca249b14a524d0f7`.

`check review-b-repair-diff: 0 implementation/check-review-b-repair-diff-1792577868801-518847.log`, read back with `akrogon log`, confirms clean worktree and exactly one repair: init-manifest's declaration substitutes `spec_output_path` instead of `spec_path`. I independently ran `git range-diff 38d00fdb821e40f729ed80d3bca7f95a2c085cee..da6d0be8bcaf5c1ed966e587717fe71a88e0447c 38d00fdb821e40f729ed80d3bca7f95a2c085cee..905eb1491c7a01939c14ec6bca249b14a524d0f7`; the original two commits are unchanged and only `905eb1491` is added. The reported refresh was a no-op, with no main commits or conflict resolutions to review.

The key differs from the design's literal template, as explicitly recorded in the plan's implementation note. Judged by function, this preserves the chosen published-file obligation on the publishing step and the brief's three observable outcomes. `spec_output_path` is the receiving entry's required input and names the same directory in the recorded completion shape. Using it removes the admission regression without a verifier special case, additional mechanism or weaker expectation. Read the live declaration, `validateSubroutineOutputParity`, and `.claude/docs/validation.md` receiving-procedure admission contract. No additional documented behavior changed. No AREA.md or lesson file changed.

### Repair evidence

Read each kept log through `akrogon log`:

- `check checkfix-repro: 1 implementation/check-checkfix-repro-1792577771612-509361.log`: on rejected head, `bun test ./.claude/hooks/tests/thin-admission.test.ts -t 'write-content prep'` fails with unresolved `[spec_path]`. This reproduces F1 at admission.
- `check checkfix-repro: 0 implementation/check-checkfix-repro-1792577776560-509647.log`: repaired head, full `thin-admission.test.ts`, 7 pass, including the same previously failing prep case. The rerun broadens scope without dropping the reproducing case.
- `check checkfix-admission: 0 implementation/check-checkfix-admission-1792577793268-510302.log`: repaired head, `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'handoff-schema-subroutine-contracts'`, 128 pass, covering the other affected admission assertions.
- `check criterion-tests: 0 implementation/check-criterion-tests-1792577776731-509731.log`: repaired head, planned full deliverable-verification file, 23 pass. Rewrite and full prep pass without a candidate, and candidate-only completion fails naming `_batch-assignments.yaml`.
- `check cheap: 0 implementation/check-cheap-1792577838992-510818.log`: configured leaf `akrogon verify` recorded green on the committed repair head.

The implementation report retains the rejected merge run's base/head, command identity, failure diagnostic and log, plus the narrow reproducing command's red result and the repaired-head rerun commands/results. The full rejected command is recorded verbatim in the preceding merge entry. The narrow replay follows implement-issue check.fix's rule to use the narrowest recorded-runner command red on the rejected head. It is a product repair, not a proof-command correction. Current criterion proof follows the latest declaration change. Tests, fixtures, expectations and runner configuration are unchanged by the repair.

`905eb1491` changes no test-file-rule path and has no Test-Change trailer to assess. The prior two trailers and their accepted sources remain unchanged, as the range-diff confirms.

The old full merge run remains red evidence, not a passing receipt. Its unrelated remote-image/shared-browser failures are not cleared by this review; the merge attempt must obtain its own configured verification disposition. No operator action is open.
