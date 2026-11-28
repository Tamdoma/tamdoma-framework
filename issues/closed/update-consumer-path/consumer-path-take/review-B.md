# Review B

2026-11-26 · Initial check.review

- Base `5c6a01bc14f1a11d1760487965fce835bb553587`
- Reviewed head `f694f3b19f1af4bafcf081b2b3161cc51d1f9101`
- Verdict `fix`

## Fixes

### F1. A release handoff writes to stdout on exit 1 or 2

A consumer running its installed updater against a release with updated updater scripts goes through `runReleaseRunner` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:788–824`. The parent writes the handoff banner to stdout before it knows the outcome, inherits the release runner's stdio, and propagates its exit code. The reviewed parent forwarding to a release with a differing copy of the reviewed script returned 2 with a banner on stdout and the path and seed line on stderr. After an unstaged edit, the same handoff returned 1 with a banner on stdout and the dirty refusal on stderr. This breaks criterion 5 on the normal release update path. The existing handoff fixture uses a stub and expects child stdout on exit 7, so it does not prove the stream contract. Exercise the real delegated CLI and preserve argument and status forwarding.

Trace `check review-b-proofs: 1 implementation/check-review-b-proofs-1795689534685-499708.log` (first two records). The same file's later exit 1 came from the deliberately altered test copy described under F3. `check review-b-boundary: 0 implementation/check-review-b-boundary-1795689487462-498572.log` also shows the initial base-to-reviewed-release upgrade. Its parent already shipped with the banner on stdout, so that observation identifies the rollout boundary separately from the reviewed parent's reproducible defect.

### F2. A failed dependency install leaves Bun output on stdout

`runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:733–750` inherits both streams from `bun install --frozen-lockfile`. A consumer with missing `node_modules` and a failing local `postinstall` script reached the real Bun install through the reviewed updater. Exit 1 left the Bun banner and lifecycle progress on stdout and the install error and recovery command on stderr. Bun prints the banner itself. This breaks the brief's stderr-only rule on every non-zero updater exit and design decision 3a. The existing install failure fixtures verify the recovery line on stderr but allow stdout on failure.

Trace `check review-b-boundary: 0 implementation/check-review-b-boundary-1795689487462-498572.log` (`real-bun-postinstall-failure`).

### F3. Stop and dirty-refusal proofs miss unstaged writes to tracked files

The new criterion 1 and 4 cases call `assertTreeUnchanged` at `.claude/skills/admin-factory-update/test/consumer-path.fixtures.ts:67` and `:234`. For tracked regular files, `snapshotInventory` records the index blob and mode, without reading the worktree file (`test/fixture-harness.ts:149–166`). In a temporary copy, a deliberate worktree-only write to tracked `docs/keep.md` immediately before exit 2 and one overwriting the unstaged edit at `custom/p.md` immediately before exit 1 both left the whole consumer-path fixture green. The cases therefore miss the "writes nothing" part of criteria 1 and 4. Compare the tracked worktree contents before and immediately after the stop and refusal, including the pre-existing dirty bytes, and show the cases failing on those breaks.

Trace `check review-b-write-proof: 0 implementation/check-review-b-write-proof-1795689554345-502327.log`. An earlier trial that wrote the claimed path during the exit-2 stop did fail later in case 1 because the next `--check` sees the new dirt. That incidental check does not see changes to unchanged tracked paths and case 4 has no later invocation. Both trials used temporary copies and left the reviewed head untouched.

### F4. The root refusal fixture no longer checks stdout for preview output

In `.claude/skills/admin-factory-update/test/root-check.fixtures.ts:191`, case D switches the negative assertion for `shared:`, `write:` and `local-edit:` from stdout to stderr. A consumer with an edited managed `CLAUDE.md` block invoking `--check` must get exit 1 before any preview, per design decision 3a and the existing fixture contract. A deliberate stdout `write:` leak on that branch passed the changed case and failed with the original stdout guard restored. Criterion 5 needs empty stdout here. Keep the refusal text on stderr and check stdout independently.

Trace `check review-b-root-check: 0 implementation/check-review-b-root-check-1795689599899-504246.log`. The `Test-Change` source covers moving the refusal-text assertions. It supplies no change to the pre-existing absence requirement.

## Verification

- The marked planner rows match D1–D3. The equality and clean-add rows run before the widened row. Dirty refusals still precede preview and exit-2 stops. The marked retirement rows and the markerless planner branch are unchanged. The root fetch-merge shim inherits the two streams. The hook imports library helpers. `replay-consumer.ts` now splits stderr and retains its exit-2 and path-membership checks. That replay was reviewed by inspection as specified in the design.
- `check impl-suite: 0 implementation/check-impl-suite-1795689280553-421790.log` records 65 passed, 0 skipped, 0 failed and all six consumer-path case labels on the reviewed head. `check plan-red-suite2: 1 implementation/check-plan-red-suite2-1795688874698-379779.log` records 64 passed and the six intended failures in the new fixture file against the old behavior, including the old refusal and the doubled stream write. The fixture files, fixture harness, runner configuration, package scripts and lockfile did not change after the current green proof. The logs demonstrate the planned behavior at the fixture boundary, subject to F1–F4.
- Implementation's configured `akrogon verify` receipt is green for the reviewed head, with `implementation/check-setup-1795689312838-475778.log` and `implementation/check-cheap-1795689332189-475778.log`. I read both kept logs and the planned suite and red logs. `git diff --check` was clean. No paid operation or live consumer checkout was used.
- The updater skill's Stopped runs section documents newly claimed consumer paths and the `--overwrite` behavior. The linked skills area, testing guide, command reference and getting-started instructions resolve. The command reference and getting-started page describe the generic stop and recovery accurately. No changed `AREA.md` or lesson entry.

## Test-Change trailers

The following 39 trailers from `c9e48edaa0` cover every changed path matching the installed `src/test-files.ts` rule. `f694f3b19f` changes only the product and skill prose and carries no trailer.

I read the fixture diff and checked the stream moves against design decision 3a. Positive checks preserve their refusal, stop and recovery conditions, with F4 covering the separate negative assertion. The rewritten consumer-path cases supersede expectations that contradicted criteria 1–5. The old sequential-failure premise is obsolete and the direct-jump retirement branch still runs in `history-read-retired-path.fixtures.ts`. F3 records the new proof gap. The genesis deletion removes a false second-SHA check. The earlier red log `implementation/check-plan-red-suite-1795688644693-343461.log` shows the real Git error naming one genesis SHA, and the base fixture manufactured a second by concatenating the duplicate streams. The remaining check still verifies the production genesis and ignored environment override. The replay stream change is directly required by the design.


- Test-Change: .claude/skills/admin-factory-update/test/check-mode.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/check-output.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/clashes.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/consumer-path.fixtures.ts rewritten into the six per-criterion cases of brief criteria 1-5; per-case failure collection so one run shows every case red
- Test-Change: .claude/skills/admin-factory-update/test/genesis.fixtures.ts stop-text reads move to stderr; second-commit assertion dropped: it passed only via the doubled write repeating the genesis SHA
- Test-Change: .claude/skills/admin-factory-update/test/history-read-refusals.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/install-failure-differing-lock.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/install-failure-equal-lock.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/install.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/marker-atomicity.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-adopted-then-retired.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-adoption.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-consumer-authored.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-crlf.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-execbit.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-failed-adoption.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-first-parent.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-main-only.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-shallow.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/markerless-two-paths.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/recovery.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/replay-consumer.ts runAdoption reads the exit-2 stop list from stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/reserved-marker.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/retired-unresolved.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/retirement.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-check.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-claude.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-markerless.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-package-fields.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-package-keep.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-package-owned-name-marker-backed.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-package-owned-name-markerless.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/root-worktree.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a
- Test-Change: .claude/skills/admin-factory-update/test/scale.fixtures.ts updater stop-text reads on non-zero exits move from stdout to stderr per stream decision 3a

## 2026-11-26 check.repair, slot B

Reviewed both initial results for `f694f3b19f1af4bafcf081b2b3161cc51d1f9101`. Slot A recorded ready with no findings in `implementation/review-A.md`. The two fixture corrections below leave the updater unchanged during this pass.

- F3 fixed in `b52aadde22`. Criteria 1 and 4 require zero writes. The old cases checked the index and inventory, so the same fixtures passed after deliberate unstaged writes to `docs/keep.md` on exit 2 and to the dirty `custom/p.md` on exit 1 (`implementation/check-review-b-write-proof-1795689554345-502327.log`). The corrected cases also compare the tracked worktree diff immediately before and after the invocation. Both cases fail on the same respective writes in `check repair-b-f3-break: 1 implementation/check-repair-b-f3-break-1795690055548-518664.log`. The normal dirty case still runs with and without `--overwrite`.
- F4 fixed in `2544a7fbdb`. The old case D checked stderr for preview lines and allowed stdout. The same case passed with a deliberate stdout preview leak (`implementation/check-review-b-root-check-1795689599899-504246.log`, first record). Criterion 5 and design decision 3a require empty stdout on exit 1. Case D now checks that separately and keeps the stderr assertions. The same injected `write:` line fails in `check repair-b-f4-break: 1 implementation/check-repair-b-f4-break-1795690055306-518665.log`.

`check repair-b-suite: 0 implementation/check-repair-b-suite-1795690164546-520585.log` ran the planned `bun run test:factory-update` on `2544a7fbdbd7aa09c3414ae9278ee7148fd89ca9`. All 65 fixture files passed, including both corrected files and all six consumer-path cases, with zero skips or failures. The runner and case list stayed the same. `git diff --check` passed.

## Handed to A

- F1. Release handoff stdout on exit 1 or 2 requires an updater change and a real delegated CLI proof. The existing stub checks forwarding and expects stdout from exit 7. No unchanged proof checks the required streams on this path. The diagnostic on the reviewed parent in `check-review-b-proofs` isolates a repairable failure independently of the banner already emitted by a previously shipped parent.
- F2. Failed Bun installs leaving stdout requires an updater change and a proof with the real installer. Existing install fixtures check exit 1 and recovery text without checking stdout. The reproducible lifecycle-script failure is recorded in `check-review-b-boundary`.

## 2026-11-26 check.review after check.fix, slot B

- Base `5c6a01bc14f1a11d1760487965fce835bb553587`
- Prior reviewed head `f694f3b19f1af4bafcf081b2b3161cc51d1f9101`
- B repair handoff `2544a7fbdbd7aa09c3414ae9278ee7148fd89ca9`
- Reviewed head `0b13fb2302fde12e807ddcc313c1cabe5332fe75`
- Verdict `fix`

The base is unchanged and the handoff commit is an ancestor of the repaired head. I inspected the two commits beyond the handoff and confirmed the earlier fixture corrections remain intact.

### F1 remains open. An explicit older release ref still duplicates the stop

The documented `framework:update [<release-ref>]` accepts an older release SHA. `parseArgs` passes the explicit ref to the installed updater, and `runReleaseRunner` at `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:792` hands off whenever the target's guarded updater differs. It compares script contents without requiring a newer release. The repair moves its own banner to stderr and still inherits the child's stdout and stderr. A consumer on the repaired updater who targets an older guarded release gets that release's duplicated failure text through both streams.

The local CLI reproduction installed the repaired generation, published the real base updater from `5c6a01bc14` as the preceding release, and invoked that SHA with a committed edit at a shipped path. It exited 2 and printed `docs/keep.md` and the seed line once on each stream. This is a fixed parent delegating to an older child, distinct from the already-shipped parent boundary. It directly violates criterion 5 and design decision 3a. A successful `--check` for the same ref also showed that moving the banner unconditionally changes its stream on exit 0, where the brief keeps output on stdout. Cover the documented explicit-ref path, check exact non-zero output and preserve success streams, argument forwarding and exit status. The new same-generation test demonstrates the parent banner move for the two non-zero exits. Its stop assertion checks presence, so the report's claim that it proves one copy is stronger than what it asserts.

### F5. Capturing the installer with default stdio closes its stdin

In `runInstall` at `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:733`, the repair removes `stdio: "inherit"` and leaves `spawnSync`'s default stdin pipe without input. A consumer's root `package.json` can run a `postinstall` that reads input supplied by the caller, and the updater reaches that script through the real Bun installer when `node_modules` is missing. With the same local fixture and piped confirmation, the previous updater read the input and finished the update with exit 0. The repaired updater gave the script EOF, failed the install with exit 1, and emitted the staged-change recovery command. The stream correction therefore prevents an update that previously succeeded. Restore stdin forwarding while keeping the failed install's stdout empty and add the CLI regression proof.

Trace for F1 and F5 `check recheck-b-stream-boundaries: 0 implementation/check-recheck-b-stream-boundaries-1795692152154-690336.log`. The diagnostic exit 0 records the child statuses and streams. It is distinct from the child updater results.

## Verification

- F2's original failed-install diagnostic now stays off stdout. The real install fixture is red at the pre-fix product in `implementation/check-checkfix-red-inst-1795692050127-686031.log` and green in the repaired suite. F5 records a new regression in the same code. F3 and F4 remain green.
- The F1 same-generation case was red before the product repair in `implementation/check-checkfix-red-rr-1795692045756-685527.log` and is green afterward. The reproduction tests exercise the real updater and Bun installer.
- `check checkfix-suite: 0 implementation/check-checkfix-suite-1795691957595-616939.log` is the planned `bun run test:factory-update` on the repaired head. All 65 fixture files passed with zero skips or failures, including the new release-runner case and the updated install case. No runner or configuration change filtered their execution.
- The report records a green `akrogon verify` on the repaired head. Kept setup and cheap results are `implementation/check-setup-1795691987495-669912.log` and `implementation/check-cheap-1795692006643-669912.log`. The repair diff passed `git diff --check`. The diagnostics used local temporary repositories and no live consumer.
- The repair diff changes the handoff and install stream behavior. I checked the updater skill's explicit release-ref command and the command reference's install description. No changed area or lesson file.

## Test-Change trailers for the repair

- Test-Change: .claude/skills/admin-factory-update/test/release-runner.fixtures.ts reproduction for F1 in review-B.md: the release handoff prints its banner to stdout on the child's non-zero exits, contradicting stream decision 3a empty-stdout-on-non-zero; traced in implementation/check-review-b-proofs-1795689534685-499708.log
- Test-Change: .claude/skills/admin-factory-update/test/install.fixtures.ts reproduction for F2 in review-B.md: a failed bun install leaves bun banner and progress text on stdout, contradicting stream decision 3a; traced in implementation/check-review-b-boundary-1795689487462-498572.log

Both trailers in `5b1dfe049b` cite the review's real traces and decision 3a. The release-runner fixture adds a real same-generation case and preserves the existing forwarding, guard, and legacy cases. The install fixture adds the required empty-stdout assertion and reads the recovery-line diagnostic from stderr. The product-only commit adds no test trailer.

## 2026-11-26 check.repair round 2, slot B

Reviewed the latest B findings on `0b13fb2302fde12e807ddcc313c1cabe5332fe75`. Both require product changes and new acceptance coverage.

- F1 repeated because the prior repair changed the parent's banner and left the delegated streams inherited. It assumed a fixed parent could only delegate to the same or a newer generation. The optional explicit release ref reaches older guarded runners through the same function. I searched the updater and its wrapper for the delegation guard, `runReleaseRunner` call sites and child spawn. There is one handoff implementation. The legacy fetch-merge wrapper forwards its streams, so both CLI entry points share the fix. The existing fixtures cover same-generation delegation and a child without the guard. They leave the older guarded child and successful delegated stream placement untested. The stdout-only exit-7 stub's forwarding checks can stay while its expected stream follows criterion 5 and decision 3a.
- F5 comes from the only applying install call, `runInstall`, spawning Bun with the default piped stdin. I checked the install fixtures and their updater spawn helper. The existing lifecycle-script test proves a script executes, without sending caller stdin or observing script input. The earlier observational run confirmed that the prior updater completed and the repaired one failed with the same input. The failed-install empty-stdout assertion still applies.

Red on the current head, using the real CLI in temporary repositories:

- `check repair-b-f1-older-ref-red: 1 implementation/check-repair-b-f1-older-ref-red-1795692295230-695638.log` used the base updater from `5c6a01bc14` as the older guarded release. Exit 2 still leaked the stop list to stdout. The successful preview emitted its banner on stderr.
- `check repair-b-f5-install-stdin-red: 1 implementation/check-repair-b-f5-install-stdin-red-1795692295168-695639.log` supplied input to the installed updater. The real `postinstall` received EOF and the updater exited 1 instead of completing.

## Handed to A

- F1. Repair the delegated CLI's stream handling and add a real explicit-older-ref regression proof that checks the stop lines once on stderr, empty stdout on failure, and stdout on successful preview. Preserve argument forwarding and exit status. No unchanged proof covers this path.
- F5. Preserve caller stdin when invoking Bun and add a CLI fixture proving the lifecycle script reads it and the update completes. Keep the failed-install stderr behavior. No unchanged proof exercises input forwarding.

## 2026-11-26 check.review after check.fix round 2, slot B

- Base `5c6a01bc14f1a11d1760487965fce835bb553587`
- Prior reviewed and handed-off head `0b13fb2302fde12e807ddcc313c1cabe5332fe75`
- Reviewed head `35c086b10c7eb4c02eeca539ccc19979be0f1e41`
- Verdict `fix`

The base is unchanged and the prior head is an ancestor. I reviewed the two repair commits and checked the evidence on their exact heads.

### F6. Failed delegation discards unique installer diagnostics

On any non-zero child exit, the new branch in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:839` forwards only captured stderr. An explicit older release ref can run a real updater that inherits the Bun install streams. A consumer's failing root `postinstall` can write its diagnosis to stdout while Bun writes only the script failure and exit status to stderr. In this case the two streams contain different information. The repair report says all failure text is on stderr. The real installer path contradicts that claim.

I targeted the published updater from `5c6a01bc14` from each of the previous and repaired parents, using the same committed manifest and release contents. A root lifecycle script emitted `Cannot build assets: generated input missing` on stdout and exited 1. The previous parent exposed that line once on stdout. The repaired parent exited 1 with empty stdout and omitted the detail entirely from stderr. Only Bun's generic script failure, the updater error and its recovery command survived. This removes the reason a consumer needs to fix the install and breaks the brief and decision 3a requirement to emit failure text once on stderr. Preserve unique child diagnostics on stderr, retain exactly one copy of legacy duplicated stop and refusal lines, and keep stdout empty on failure. The revised exit-7 stub writes directly to stderr and thus cannot detect losing a stdout-only marker.

Trace `check recheck-b-delegated-install-detail: 1 implementation/check-recheck-b-delegated-install-detail-1795693651041-784058.log` compares the two parents against the same actual older updater and fails the exact diagnostic-line assertion.

## Confirmed repairs and verification

- F1's earlier older-ref stop, dirty refusal and success preview now have the expected streams. F5's caller input reaches Bun in the fixture and through a delegated install. I verified both with `check recheck-b-r2-original-paths: 0 implementation/check-recheck-b-r2-original-paths-1795693677598-787298.log`. The older-ref probe used the actual archived base updater rather than rewriting the current script. F6 is a separate regression from the new child-output handling.
- I reproduced the missing kept red logs on the exact test-first commit `6e1f8685b3`. `check recheck-b-r2-release-runner-red: 1 implementation/check-recheck-b-r2-release-runner-red-1795693651283-784059.log` fails the older-ref preview assertion. `check recheck-b-r2-install-stdin-red: 1 implementation/check-recheck-b-r2-install-stdin-red-1795693651147-784060.log` fails on postinstall EOF.
- `check checkfix2-suite: 0 implementation/check-checkfix2-suite-1795693541618-731322.log` is the planned factory update suite on the committed reviewed head. All 65 fixtures passed, including the new older-ref and installer stdin cases and the earlier F2–F4 proofs. The runner and configuration are unchanged, with zero skips or failures. The report records `akrogon verify` green on the same head, with kept setup and cheap logs `implementation/check-setup-1795693549619-767324.log` and `implementation/check-cheap-1795693568802-767324.log`.
- I checked the updater skill's explicit release-ref usage and the command reference's install behavior against the repair. The repair changes no area or lesson file. `git diff --check` passed. All diagnostic runs used temporary local repositories.

## Test-Change trailers for round 2

- Test-Change: .claude/skills/admin-factory-update/test/release-runner.fixtures.ts reproduction for the round-2 F1 in review-B.md: an explicit older release ref delegates to a generation writing failure text to both streams, traced in implementation/check-repair-b-f1-older-ref-red-1795692295230-695638.log; the exit-7 stub marker moves to stderr because decision 3a drops child stdout on non-zero exits, contradicting the old stdout expectation
- Test-Change: .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts reproduction for F5 in review-B.md: piped default stdin gives the root postinstall EOF where the inherited stdin completed the update, traced in implementation/check-repair-b-f5-install-stdin-red-1795692295168-695639.log
- Test-Change: .claude/skills/admin-factory-update/test/fixture-harness.ts spawnRunner gains an input option so the stdin reproduction can pipe the probe line; no existing behavior changed

The older-ref and stdin trailers cite the real earlier failures and the stream decision. The exit-7 stub still checks the forwarded status, arguments and guard on stderr. Its trailer's rationale for dropping all child stdout overstates the stream decision, as F6 demonstrates. The harness trailer accurately describes passing optional input to the same spawn boundary, with current callers unchanged.

## 2026-11-26 check.repair round 3, slot B

Reviewed F6 on `35c086b10c7eb4c02eeca539ccc19979be0f1e41`. The red reproduction `check recheck-b-delegated-install-detail: 1 implementation/check-recheck-b-delegated-install-detail-1795693651041-784058.log` ran this head and the prior parent against the same older guarded updater from `5c6a01bc14`. An unchanged root package manifest triggers real `bun install` with a failing `postinstall` when `node_modules` is missing. The script's diagnostic was once on the old parent's stdout. The current parent exits 1 and loses that line from both streams.

The existing delegated cases cover the banner, duplicated stop and refusal in an older runner, and arguments and status forwarding. The exit-7 stub emits its marker on stderr. The existing failed-install fixture calls the updater directly. None requires a delegated failure to preserve a diagnostic received only on the child's stdout. The F1 stop and refusal and F5 stdin proofs still apply.

## Handed to A

- F6. Repair the non-zero child-output branch and add a red-first regression proof through the real delegated installer. The failure must return exit 1 with empty stdout and show the lifecycle diagnosis once on stderr alongside the existing recovery text. Keep one copy of the older updater's mirrored failure text, and preserve the already-proven older-ref and stdin behavior. The fix requires both a code change and an acceptance test.

## 2026-11-26 check.review after check.fix round 3, slot B

- Base `5c6a01bc14f1a11d1760487965fce835bb553587`
- Prior reviewed head `35c086b10c7eb4c02eeca539ccc19979be0f1e41`
- Reviewed head `0c64f004569e1784aa03c90712646338140cfc30`
- Verdict `ready`

F6 is resolved. The repaired parent forwards child stdout-only lines to stderr on a non-zero exit and emits one copy of the older child's mirrored failure lines. It retains the child exit status, inherited stdin and success streams. The new fixture uses a shipped postinstall script file, so the echoed command does not contain its diagnostic and cannot satisfy the assertion.

- `check recheck-b-f6-test-first: 1 implementation/check-recheck-b-f6-test-first-1795694519204-868414.log` ran the committed fixture from a temporary archive of `884419b185` and reproduced zero copies of the diagnosis on stderr.
- `check recheck-b-f6-actual-release: 0 implementation/check-recheck-b-f6-actual-release-1795694518924-868413.log` used the actual archived updater from `5c6a01bc14` as a chronological older release. The reviewed parent returned exit 1 with empty stdout, the lifecycle diagnosis, the updater failure and the recovery command each once on stderr, no commit, and the current marker preserved.
- The planned `bun run test:factory-update` on the reviewed head passed 65 fixtures with zero skips or failures in `check checkfix3-suite: 0 implementation/check-checkfix3-suite-1795694429802-816952.log`. The log includes the new delegated install case, the older-ref and stdin cases, and the earlier fixture corrections. The suite runner and its configuration are unchanged. The report records green `akrogon verify` on the same head, with `implementation/check-setup-1795694434199-852324.log` and `implementation/check-cheap-1795694453256-852324.log`.
- The prior head is an ancestor and the base stayed the same. `git diff --check` passed. The command reference and the skill's release-ref and failure behavior remain accurate. The repair touches no area or lesson files. There are no open findings.

## Test-Change trailer for round 3

- Test-Change: .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts reproduction for F6 in review-B.md: a delegated failing install drops unique diagnostics the older-generation child emitted only on stdout, traced in implementation/check-recheck-b-delegated-install-detail-1795693651041-784058.log

The trailer in `884419b185` names F6 and cites the real delegated install trace. It adds one case to the existing installer fixture and preserves all prior assertions.
