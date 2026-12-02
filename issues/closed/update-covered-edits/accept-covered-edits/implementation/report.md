# Implementation report: accept-covered-edits

Base: `62a67b1670a48179bf694700b76396d29fef9635` at implement start. Refreshes: first refresh a no-op; second refresh 2026-12-01 rebased onto `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` (cf-workers rollback leaf landed meanwhile) — clean rebase, no conflicts, no overlap with the leaf's files. Prior head `f8abb45ea8`, new head `0e4790223c`. Committed head: `0e4790223c4d78bdb1a40e464cde9b2822bd6a54`. Delegated run, one wave = U1 + U2 in parallel (disjoint owned paths, no shared test resource).

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — D1-D7: `FRAMEWORK_UPDATE_ACCEPT` read after `parseArgs` with `--check` exclusivity; no-marker exit after `readMarker`; `readAcceptedEdits` parse/validation (shape, blank-after-trim reason, local-edit membership, dedupe) after `planUpdate`; `remainingEdits` filter; exit-2 gate keyed on `remainingEdits` with the exact guidance when `plan.localEdits` is non-empty and bare `SEED_LINE` otherwise; commit body `Took the release for covered local edits:` sorted `<path>: <reason>` lines ahead of `Overwrote local edits:`. Commit `0e4790223c` (worker U1's `566860806d`).
- `.claude/skills/admin-factory-update/SKILL.md` — description and `## Flags` name the variable as an environment variable exclusive with `--check`; `## Stopped runs` points at the stop output. Commit `c72351506e` (worker U2's `458e00bb26`).
- `.claude/docs/commands.md`, `.claude/docs/getting-started.md` — stopped-run text points at the stop output instead of seed-then-overwrite as the whole story. Same commit.
- `.claude/docs/llm-context.md` — unchanged per plan D13 (its one-line mention stays accurate).
- Test files were all committed at planning in `f4bb13ae98`; no test written or edited during implement, no reproduction test (no unplanned bug found).

## Worker wave records

- W1/U1 `ace-u1` (`t4pf`), worktree `accept-covered-edits-u1` at `0ba213d1f3`, commit `566860806d` → cherry-picked `f8abb45ea8` → rebased `0e4790223c`. All brief fixtures green incl. release-runner delegation; typecheck green. Two environmental retries the worker reported were transient (run-check land wait; missing node_modules in the fresh worktree fixed with `bun install`, gitignored). Worktree removed.
- W1/U2 `ace-u2` (`t4pg`), worktree `accept-covered-edits-u2` at `0ba213d1f3`, commit `458e00bb26` → cherry-picked `50aea3ae9e` → rebased `c72351506e`. Docs check green. Worktree removed.

No mismatch returns, no cherry-pick conflicts, all worker worktrees removed.

## Commands run with results

All criterion proofs on the committed head `0e4790223c` (post-refresh), each through `akrogon run-check`:

- C1/C3 — `proof-c1c3-accept-runs`: exit 0, all three cases ok (partial-stop lists only B and writes nothing; full accept writes release bytes with reasons in the commit body and no overwrote section; `--overwrite` mix lists A under the took-release header and B under the overwrote header). `implementation/check-proof-c1c3-accept-runs-1796138701990-2068341.log`.
- C2/C4-validation — `proof-c2c4-validation`: exit 0, all cases ok (not-a-local-edit, blank and whitespace-blank reasons, shared-root-stop entry refused, `--check` exclusivity, unreadable file, invalid JSON, no-marker exact line), every refusal writing nothing. `implementation/check-proof-c2c4-validation-1796138706346-2069253.log`.
- C4 — `proof-c4-stop-text`: exit 0, exact stderr equality: guidance naming `FRAMEWORK_UPDATE_ACCEPT` and both commits when local edits are listed; bare `SEED_LINE` for the shared-only stop; mixed list ordered edits-then-shared with guidance. `implementation/check-proof-c4-stop-text-1796138706753-2070188.log`.
- C5 — `proof-c5-release-runner`: exit 0, both cases ok: pre-leaf runner (pinned at `62a67b1670`) delegates, first run exits 2 listing both edits; second run with the variable exits 0 with the banner, release bytes in place, reasons in the commit body — env forwarding across the pre-leaf delegation boundary proven end to end. `implementation/check-proof-c5-release-runner-1796138711100-2071266.log`.
- C1 deliberate break — `proof-c1-deliberate-break`: exit 1 as required. Mutation: `!accepted.has(p) || true` in `remainingEdits` (the dropped accept filter the brief names), reverted immediately after. Red output: `partial accept: accepted path still listed` — the accepted path reappears in the exit-2 list exactly as the brief's break predicts. `implementation/check-proof-c1-deliberate-break-1796138717749-2077341.log`.
- Regression surface — `proof-regression-fixtures`: exit 0 for `lifecycle-edits`, `retirement`, `root-gitignore`, `root-package-conflict`, `root-package-keep`, `release-runner`, `consumer-path` unchanged (verbatim `SEED_LINE` inside the guidance keeps every `includes` assertion). `implementation/check-proof-regression-fixtures-1796138725979-2082310.log`.
- Docs check — `proof-u2-docs-verify`: exit 0 (variable named in all three docs, no `--accept` anywhere). `implementation/check-proof-u2-docs-verify-1796138731115-2088784.log`.
- Typecheck — `proof-typecheck` (`bun run skills:typecheck`): exit 0. `implementation/check-proof-typecheck-1796138739139-2088855.log`.

Checks: `akrogon verify` on committed head `0e4790223c` — setup 0 (`check-setup-1796138746548-2092638.log`), cheap 0 (`check-cheap-1796138776257-2092638.log`), `verify leaf 0e4790223c…: green`. No `merge_checks` run here: the land run owns them.

Wall times (timings.jsonl, leaf scope): verify setup 0.8 s + cheap 29.7 s; typecheck 7.9 s; regression batch 3.2 s; criterion fixture proofs 0.3-0.6 s each. No command is sized hours or unknown; the c5 proof's size estimate in plan.md (minutes) measured subsecond-to-seconds in practice because synthetic repos are tiny and local — the plan's size is corrected to seconds here for the reviewing seat.

## Environmental events

- `akrogon run-check` twice waited on `framework/trigger-build-variables` land holding the repo lock (A's own u2 verification, and one worker retry). Per the lifecycle rule this is no failure; every waited command ran green after the land ended.
- A first `u2-docs-verify` invocation produced no check line inside its tool timeout while blocked on that land wait; no capture pair was written (the run never started the command). The rerun green is `proof-u2-docs-verify` above; nothing was abandoned mid-command, so no `cleared-*.md` is owed.

## Known limitations and unverified criteria

- Criterion 6 is a model-choice criterion: function checks only (non-blank reasons enforced and tested; commit-body record shape tested). The agent's coverage judgment quality on a real consumer stays unproven by design; the reviewing seat reads the stop text and SKILL.md against forks/update-local-edits.md.
- The criterion-5 fixture's comment calls the pin "the leaf's merge-base"; the pin `62a67b1670` is correct and stable as a pre-leaf runner generation regardless of the post-refresh base, so no correction was made.
- No criterion is otherwise unverified; no credentials required (`readiness.yaml` empty, no grants, nothing paid — worker model launches are the seat's own harness sessions, no paid test stages).

No lesson found. No `Implementation notes` needed beyond plan.md: no implementation-only constraint surfaced that the plan did not already pin, and no locked-decision replacement occurred.

## Repair round 1 (check.fix, 2026-12-01)

Reviewed base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`, reviewed head `0e4790223c4d78bdb1a40e464cde9b2822bd6a54`. Handed-off head `0599a68f2e0be5b6cd9156b19e40e57ebc590edf`; base unchanged (fetch during the pass showed no main movement, so no rebase was needed).

### Plan corrections (recorded in plan.md before code)

- D6 corrected (F1 both reviews): guidance keys on `remainingEdits.length > 0`, not `plan.localEdits.length > 0`; the original trace was wrong because accepted edits disappear from the output list.
- D1 corrected (B-F3): an explicitly empty variable is invalid input, exit 1 `FRAMEWORK_UPDATE_ACCEPT is set but empty` ahead of the no-marker gate; exclusivity keeps precedence under `--check`.
- D4 corrected (B-F2): `handleUnfinishedOp` and the index-empty check move to after accept validation and before the refusal print, so invalid input exits before the first mutation. Marker-read safety verified: `.claude/installed-release` is consumer-side only, never in a release tree (`git ls-tree` empty), so a paused merge never touches it.
- D8 corrected (B-F4): the criterion-5 fixture moves into `test/framework-history/` (in `RELEASE_DROPS`, so it stops shipping to consumers) with a `requirePinned` SKIP guard; the proof command path is corrected in plan.md with equivalence evidence (same case set and assertions, only import depth and pin guard differ).

### Reproduction evidence (red before the fix, on the reviewed head)

- `check repair-red-stop-text: 1 implementation/check-repair-red-stop-text-1796140800391-2761670.log` — mixed-after-acceptance stderr still carried the accept guidance against the expected bare seed line.
- `check repair-red-validation: 1 implementation/check-repair-red-validation-1796140801673-2794865.log` — empty-variable `--check` exited 0 instead of 1.
- `check repair-red-paused-merge: 1 implementation/check-repair-red-paused-merge-1796140824080-2812580.log` — blank-reason refusal left `MERGE_HEAD` destroyed (before=<sha> after=null).

### Commits

- `eb1b98c66d` — reproduction test cases (red-first, with Test-Change trailers).
- `2a8ed9f784` — fixture relocation into framework-history (incomplete, see below).
- `6a50d20abf` — the runner repair (worker `ace-fix-r1`, brief-3, cherry-picked from `3b90a31b85`): empty-variable gate, `remainingEdits` keying, validation before mutation. Worker worktree removed after cherry-pick.
- `0599a68f2e` — relocation completion: commit `2a8ed9f784` captured the bare rename only because its `git add` silently failed on the not-yet-existing old pathspec under `2>/dev/null`; the import-depth fix and `requirePinned` guard stayed unstaged until this commit. Every repair proof ran against the working tree, which always carried this exact content, so no proof is invalidated. The `RM` half-staged state was visible in `git status` at the time and I misread it as fully staged; lesson noted for the reviewing seat.

### Proofs on the repaired head (all exit 0)

- C1/C3 `check repair-c1c3-accept-runs: 0 implementation/check-repair-c1c3-accept-runs-1796141687789-3084509.log`
- C2/C4 `check repair-c2c4-validation: 0 implementation/check-repair-c2c4-validation-1796141688691-3273511.log` — all 12 cases including the three empty-variable cases and the paused-merge case
- C4 stop text `check repair-c4-stop-text: 0 implementation/check-repair-c4-stop-text-1796141689144-3274604.log` — mixed-after-acceptance now prints the bare seed line
- C5 (moved fixture) `check repair-c5-final: 0 implementation/check-repair-c5-final-1796141974886-3385808.log` on the final head `0599a68f2e`
- Legacy transition `check repair-transition-single: 0 implementation/check-repair-transition-single-1796141704417-3276235.log` — the pause/abort path preserved through the reorder
- Regression batch `check repair-regression-batch: 0 implementation/check-repair-regression-batch-1796141715539-3280819.log` — lifecycle-edits, retirement, root-gitignore, root-package-conflict, root-package-keep, release-runner, consumer-path (an earlier mis-shaped single-bun invocation `repair-regression-fixtures` ran only the first file; superseded by this batch, not relied on)
- F4 portability `check repair-f4-portability-2: 0 implementation/check-repair-f4-portability-2-1796141785287-3288721.log` — release projection of the lane head built with `buildReleaseCommit` in a disposable clone, installed into a consumer with unrelated history and no framework objects: pin absent, `bun install` 0, full shipped suite exit 0 with 62 passed / 0 failed and exactly one `SKIP framework-history: folder absent` line. Probe script lived in `$TMPDIR` and is deleted; the log is the record.
- Typecheck `check repair-typecheck: 0 implementation/check-repair-typecheck-1796141805961-3318021.log`

### Verify and events

- `akrogon verify` on committed head `0599a68f2e`: setup 0, cheap 0, `verify leaf 0599a68f2e…: green` (`check-cheap-1796142069311-3412905.log`). No merge_checks run here: the land run owns them.
- Inconsistent red recorded: the first verify on this head reported cheap red inside `test:analytics-config` (`the CLI applies the same blueprint scope as the import builder`, a test whose files this leaf never touches); one retry of the same command ran green (`check repair-cheap-retry: 0 implementation/check-repair-cheap-retry-1796142030114-3392457.log`), and the rerun verify is green, so the check is recorded inconsistent with both logs rather than filed as a base red.
- A stray pre-existing `git stash` entry on main (`955 port, ownerless-reports`) exists in the shared stash; never touched, never mine.
- No paid sessions, no grants, no credentials used this pass.

## Repair round 2 (check.fix, 2026-12-01)

Prior reviewed base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`, prior reviewed head `19cd7af140da561ace010fd85448f0dc4d939a0c`. Base moved during the pass: refresh rebased cleanly onto `a249cef7bad0038b7d7cf28eccff28ca9b23962e` (the incoming commits touch pagespeed integrations only, disjoint from every leaf surface). Handed-off head `e7de1d8b2f0f0de84ca77675449b28441b39d1ba`.

### Plan corrections (recorded in plan.md before code)

- D1 corrected again (B-F3 remainder): the empty gate moves below the marker read and the no-marker gate — criterion 4's missing-marker diagnosis outranks the empty input for any set variable in a markerless consumer. Exclusivity keeps parse-time position; marker-bearing consumers still get the empty diagnostic before any file read.
- D4 corrected (B-F5): the round-1 assumption that the marker read is stable across the merge abort was wrong — `git merge --autostash` stashes a dirty tracked marker and the abort restores it. Validation stays ahead of mutation exactly as round 1 pinned, and a post-abort marker re-check runs immediately after `handleUnfinishedOp` and the index check: malformed restored bytes exit 1 with the unchanged legacy refusal `Installed marker is not a 40-hex SHA`; a valid but changed value (or absence after presence) exits 1 with `Marker changed during the merge abort: rerun /admin-factory-update`; matching bytes proceed. Runs without the variable are covered too — the F5 reproduction uses none.

### Reproduction evidence (red before the fix, on the round-1 head)

- `check repair2-red-validation: 1 implementation/check-repair2-red-validation-1796142915613-4048441.log` — markerless-empty printed `set but empty` instead of the missing-marker diagnosis.
- `check repair2-red-autostash: 1 implementation/check-repair2-red-autostash-1796142935046-4055875.log` — the ordinary update exited 0 and clobbered the malformed marker the autostash restored (`exit=0 ... marker-intact=false`), matching B's probe exactly.

### Commits

- `c5f94d65c5` (rebased `4747583635`) — round-2 reproduction cases with the corrected markerless-empty expectation, Test-Change trailer.
- `cc18a6e018` (rebased `e7de1d8b2f`) — the runner repair (worker `ace-fix-r2`, brief-4, cherry-picked from `9663b5f152`): empty gate below the no-marker gate, post-abort marker re-check. Worker worktree removed after cherry-pick; the diff was validated against the brief line by line before cherry-picking.

### Proofs on the rebased committed head (all exit 0)

- C1/C3 `check repair2-rebased-c1c3: 0 implementation/check-repair2-rebased-c1c3-1796143857401-498590.log`
- C2/C4 `check repair2-rebased-c2c4: 0 implementation/check-repair2-rebased-c2c4-1796143856982-497353.log` — all 13 cases including markerless-empty and autostash-marker
- C4 stop text `check repair2-rebased-c4: 0 implementation/check-repair2-rebased-c4-1796143857830-498967.log`
- C5 `check repair2-rebased-c5: 0 implementation/check-repair2-rebased-c5-1796143862789-499843.log`
- Pre-rebase supplementary proofs (same tree content pre-rebase): legacy transition `check repair2-transition-single: 0 implementation/check-repair2-transition-single-1796143720337-431729.log`, regression batch `check repair2-regression-batch: 0 implementation/check-repair2-regression-batch-1796143723283-432843.log`, F4 consumer portability `check repair2-f4-portability: 0 implementation/check-repair2-f4-portability-1796143796606-444150.log` — the rebase touched none of their inputs (the incoming delta is pagespeed-only), so they stand under the implement-end rerun rule.
- `akrogon verify` on committed head `e7de1d8b2f`: setup 0, cheap 0, `verify leaf e7de1d8b2f…: green` (`check-cheap-1796143826793-476577.log` is the pre-rebase receipt; the post-rebase verify is the receipt on this head). No merge_checks: the land run owns them.

No paid sessions, no grants, no credentials used this pass.

## Repair round 3 (check.fix, 2026-12-01)

Prior reviewed base `a249cef7bad0038b7d7cf28eccff28ca9b23962e`, prior reviewed head `e7de1d8b2f0f0de84ca77675449b28441b39d1ba`. Base moved again during the pass: refresh rebased cleanly onto `b1633dcc79d03ae5147a5bb31f184dde4d1f832b` (the incoming commits touch pagespeed tests and the claim-number-reader only, disjoint from every leaf surface). Handed-off head `fef2c31fd6bac8fdb2b314c7ee87fe92df0ddee8`.

### Plan correction (recorded in plan.md before code)

- D1 corrected (B-F6): the empty-input validity is generation-invariant, so the gates must run in the process that first reads the environment. `runReleaseRunner` moves below the no-marker and empty gates — order is now reserved prints, marker read, no-marker gate, empty gate, delegation. A delegating parent validates before handing control; the markerless diagnosis survives because a markerless consumer with a same-generation incoming runner never delegates.

### Reproduction evidence (red before the fix, on the round-2 head)

- `check repair3-red-empty-delegation: 1 implementation/check-repair3-red-empty-delegation-1796145004950-1062198.log` — the current updater selecting the pre-leaf release explicitly with `--overwrite` and an empty variable delegated first and exited 0 with the delegation banner, overwriting the local edit.

### Commits

- `712f46cc10` (rebased) — the round-3 reproduction case in the framework-history fixture, Test-Change trailer.
- `a606c141b6` (rebased `fef2c31fd6`) — the runner repair (worker `ace-fix-r3`, brief-5, cherry-picked from `65a1d0c512`): one line moved, `runReleaseRunner` below the gates. Diff validated against the brief before cherry-pick; worker worktree removed after.

### Proofs on the rebased committed head (all exit 0)

- C1/C3 `check repair3-c1c3-accept-runs: 0 implementation/check-repair3-c1c3-accept-runs-1796145315693-1123499.log`
- C2/C4 `check repair3-c2c4-validation: 0 implementation/check-repair3-c2c4-validation-1796145315280-1122210.log` — all 13 cases
- C4 stop text `check repair3-c4-stop-text: 0 implementation/check-repair3-c4-stop-text-1796145316130-1123978.log`
- C5 `check repair3-c5-release-runner: 0 implementation/check-repair3-c5-release-runner-1796145316544-1124569.log` — all three cases including the new empty-delegation case
- Legacy transition `check repair3-transition-single: 0 implementation/check-repair3-transition-single-1796145327675-1126189.log`
- Regression batch `check repair3-regression-batch: 0 implementation/check-repair3-regression-batch-1796145330910-1128318.log`
- F4 consumer portability `check repair3-f4-portability: 0 implementation/check-repair3-f4-portability-1796145408773-1138557.log` — no-fetch consumer, pin absent, full shipped suite green
- Typecheck `check repair3-typecheck: 0 implementation/check-repair3-typecheck-1796145339544-1132658.log`
- `akrogon verify` on committed head `fef2c31fd6`: setup 0, cheap 0, `verify leaf fef2c31fd6…: green`. No merge_checks: the land run owns them.

No paid sessions, no grants, no credentials used this pass.

## Red-merge continuation (check.fix after merge exit red, 2026-12-01)

Rejected merge run `97e81677-0f0c-4cb0-b7cb-556b56b493e9`, attempt `a0d29c50-54e6-4f08-a47f-5c3a96a15bb4`, base `b1633dcc79d03ae5147a5bb31f184dde4d1f832b`, top `fef2c31fd6bac8fdb2b314c7ee87fe92df0ddee8`. Recorded failing output: `bun run framework:verify` exit 1 (`implementation/check-verify-1796146249380-1212524.log`) — three units red: the write-lane reachability test, an offline Wrangler timeout, and the EmDash sitemap offer test.

B's check.repair turn judged and repaired: F7 (the leaf had removed the literal `/seed-issue` command from the update skill's docs, breaking the unchanged write-lane contract) was leaf-caused and repaired by B in `9b4d4aebf5` with before/after evidence (`check-merge-red-b-recovery-doc-before/after`); the offline Wrangler timeout was inconsistent; the EmDash offer test was judged main-caused and intermittent, dispositioned for the operator.

This pass: refresh rebased the lane onto `b95225d7e519d8fc6523a868b0c423a6744078cd` — main had since landed `dev-build-emdash` commits touching exactly the offer-hub machinery that test exercises. Handed-off head `65252910b1401ad454748848f19d08976e62110c`.

### Reruns of the reproducing commands on the rebased head

- Write-lane (the leaf-caused unit, B's repair included): `check merge-rerun-write-lane-2: 0 implementation/check-merge-rerun-write-lane-2-1796147978869-2332850.log` — green. An earlier invocation without the `./` path prefix matched no files (`merge-rerun-write-lane`, exit 1, harness note, not a test result; superseded, not relied on).
- EmDash offer test (the intermittent unit): `check merge-rerun-emdash-offer: 0 implementation/check-merge-rerun-emdash-offer-1796148021290-2333790.log` — green on the refreshed base. Whether the intermittent is cured on main or merely passed this run is not provable from one run; either way no uncovered red remains on the current head, so no `failed` stop is owed by this pass. A future red recurrence in a later merge attempt is for that attempt's review to judge with fresh evidence.

### Proofs on the rebased committed head (all exit 0)

- C1/C3 `check mergefix-c1c3-accept-runs: 0 implementation/check-mergefix-c1c3-accept-runs-1796148041172-2342396.log`
- C2/C4 `check mergefix-c2c4-validation: 0 implementation/check-mergefix-c2c4-validation-1796148040753-2341237.log`
- C4 stop text `check mergefix-c4-stop-text: 0 implementation/check-mergefix-c4-stop-text-1796148041577-2342772.log`
- C5 `check mergefix-c5-release-runner: 0 implementation/check-mergefix-c5-release-runner-1796148041940-2343223.log`
- F4 consumer portability `check mergefix-f4-portability: 0 implementation/check-mergefix-f4-portability-1796148111425-2346562.log` — rerun because the rebase changed main-side content the probe exercises
- `akrogon verify` on committed head `65252910b1`: setup 0, cheap 0, `verify leaf 65252910b1…: green`. No merge_checks: the land run owns them.

No repair commits this pass — B's `9b4d4aebf5` (rebased `65252910b1`) carried the only leaf-caused fix; no proof-command correction was needed. No paid sessions, no grants, no credentials.

### Slot B re-check evidence

Rejected run `97e81677-0f0c-4cb0-b7cb-556b56b493e9` ran `bun run framework:verify` at base `b1633dcc79d03ae5147a5bb31f184dde4d1f832b`, head `fef2c31fd6bac8fdb2b314c7ee87fe92df0ddee8`. The write-lane test failed with “Expected factory update recovery to name the seed-issue path.” The same named case independently failed on the rejected head. [Merge output](check-verify-1796146249380-1212524.log) [Narrow red](check-merge-red-b-recovery-doc-before-1796146385210-1746503.log)

Independent reruns from the leaf worktree at base `b95225d7e519d8fc6523a868b0c423a6744078cd`, head `65252910b1401ad454748848f19d08976e62110c`.

- `akrogon run-check --name review-b-merge-recovery-doc -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t '^framework patch documentation stays bound to reachable lanes and snapshot update recovery$'` exited 0 with the named test passing. [Write-lane rerun](check-review-b-merge-recovery-doc-1796148238407-2394554.log)
- `akrogon run-check --name review-b-merge-recovery-emdash -- bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts -t '^a later published offer is committed to the served-route record and listed in the sitemap$'` exited 0 with the named test passing. [EmDash rerun](check-review-b-merge-recovery-emdash-1796148269876-2394555.log)
