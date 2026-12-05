# Review B: stop-refusal

2026-12-04, slot B, initial `check.review`. Verdict: **fix**.

Base: `87591dd71310911267dfd847daef0a34e339ca2a`.
Reviewed head: `4861f21e380529dd7ec0cc2fef94c9c28b4b7381`.

Read the brief, design, complete plan and implementation report, the shared lifecycle/ponytail/lesson rules, reference index, hooks AREA, hooks README and validation docs. Reviewed the whole branch diff independently without reading or contacting the other review seat. No branch files changed or commits made.

## Fixes

### F1: reply-first refusal and completion disagree, and the proof accepts NO_LOG

Locations: `.claude/hooks/infrastructure/exit-refusal.ts:120`, `.claude/hooks/posttool/subagentstop-skill.ts:216`, `.claude/hooks/posttool/skill-completion.ts:280`, `.claude/hooks/tests/stop-refusal.test.ts:402`.

Source and trace: criterion 1 and the plan's explicit reply-line scenario describe a handoff worker returning `DONE\nLog: <fresh alternate path>` while the declared path is absent. The new refusal reads that reply and allows the exit. The stop caller then supplies the reply as `terminalEvidence`, but handoff completion resolves its log from `ctx.toolOutput`, which the caller never supplies. It therefore selects the absent declared path and records NO_LOG. Sharing the resolver function does not share the actual input.

Consequence today: a worker with the required fresh reply-selected log exits without refusal but finishes blocked as NO_LOG. The new test reports success because the handler returns `completed` after both passed and blocked completions. This violates criterion 1's reply-first completion contract and leaves its planned successful-completion proof false.

Existing final-head evidence already demonstrates the failure: `check lane-regression-batch: 0 implementation/check-lane-regression-batch-1796347792670-3614515.log` prints `returned-no-log` for `refusal-replyline.md` immediately before marking the reply-line case passing.

Confirmed with the existing case copied under `$TMPDIR`, with imports made absolute and one added assertion that the dispatch's `completion_outcome` is `passed`. No product change, fixture change or scenario change. Ran the single case through `bun test --isolate --timeout=30000 --test-name-pattern 'reply whose Log:' <temporary-copy>`:

`check review-B-reply-completion: 1 implementation/check-review-B-reply-completion-1796348224677-3704235.log`

Result: expected `passed`, received `blocked`, with `returned-no-log` naming the declared path. Read the kept log back with `akrogon log`; removed the temporary test afterward. This is a leaf done-criterion failure, so known-red coverage cannot accept it.

Required repair: carry the intended reply-first log resolution through actual stop completion and make the proof assert the saved successful outcome/log, rather than only the handler return. Preserve the existing HALT/status handling and handed-back exclusions.

### F2: a stale reply-selected log produces an instruction for the wrong file

Location: `.claude/hooks/infrastructure/exit-refusal.ts:123`.

Source and trace: criterion 1 explicitly applies staleness to the log selected from the reply before the declared path. For a delivered handoff worker whose `Log:` line selects an existing stale alternate file, `resolveExistingSkillLogPath` selects that alternate file and `isStaleLog` rejects it. The checker then discards the selected path and always sets `unmetLogPath` to the declared path. Both hooks use that value in their refusal instruction.

Consequence today: the worker is told to update a different file, even when that declared file is already fresh. Following the instruction leaves the selected log stale, so another refusal consumes the cap without resolving its stated obligation. This violates criteria 1/2's refusal naming the unmet log and the design's requirement that the refusal name the actual unmet obligation.

Kept diagnostic on the reviewed head, using a valid fingerprinted worker prompt, fresh declared log and stale reply-selected log:

`check review-B-resolved-log: 0 implementation/check-review-B-resolved-log-1796348149104-3701262.log`

The diagnostic exits 0 because it prints the observations. Read back with `akrogon log`:

- Context delivery: `ok`.
- Shared completion resolver selects `/.spec/testing/logs/reply.md`, stale `true`.
- The refusal instead says to write `.spec/testing/logs/declared.md`.
- Rewriting that declared file leaves the same unmet obligation.

All diagnostic files were created under `$TMPDIR` and removed in `finally`. Required repair: when the selected existing file is stale, name that file in the refusal. Add a proof that following the instruction clears this stale-log obligation.

## Verification assessment

Read back the kept planning-red logs, both final leaf-test logs, both regression-batch logs and the configured cheap-check log with `akrogon log`. Recorded results: stop suite 20/0, gate suite 12/0, regression batches 171/0 and 149/0. The final regression batch runs the corrected tests on the committed head. The report's green `akrogon verify` receipt is for this head and its cheap log identifies this base/head. No planned suite was skipped or disabled by the diff. No full-suite rerun was needed for review. The only fresh failing run is the focused F1 criterion proof above.

The recorded tests and code cover terminal/HALT/stale refusals, ledger suppression and lease refresh, first-prompt binding including the two-heading recording, ambiguity exclusions, counter persistence/cap/failure/reset, the offer wait, shell notice statuses and TaskStop closure, and JSON-only stdout. Existing replay tests retain the completed-only transcript verdict. Existing handback/shell-stall tests exercise the unchanged suspension and notice path reached after the cap. The reply-selected success claim is rejected under F1.

No live or paid operations were launched or required. No operator actions or Nits.

## Test-Change trailers

Listed all `Test-Change:` trailers in `87591dd713..HEAD` and checked the changed-path rule in akrogon's `src/test-files.ts`.

- `d84f689914`: `.claude/hooks/tests/hook-syntax.test.ts` — new hook added to the critical list, no existing expectation changed. Both critical and entrypoint additions match the hooks README's new-hook loading contract and plan D12. Accepted.
- `4861f21e38`: `.claude/hooks/tests/stop-refusal.test.ts` — capture moved to the required stdout surface, reply-line case corrected to the planned alternate-log scenario. The capture correction is supported by criterion 5. The colon matches the existing resolver, and the alternate path matches the written plan. Those fixture corrections are valid, but the case's outcome assertion does not prove its claim, as F1 demonstrates.
- `4861f21e38`: `.claude/hooks/tests/handback-refusal.test.ts` — same capture correction, assistant-only second-shell lookup, and reply-line colon. The old lookup matched command text inside the first prompt instead of an assistant launch. These changes establish the two-shell and reply-first scenarios required by criterion 2. Accepted.

The planning commit adds the two new files and carries `Test-Coverage: new`; it does not change an old test file requiring a `Test-Change:` trailer. No other old test paths changed.

## Documentation and path review

The affected behavior is documented in `.claude/hooks/AREA.md`; its added hook and shared-rule references exist and describe the implemented gate/cap. Opened the linked hooks README and validation doc. They introduce no additional stale behavior claim for this change.

Listed every path named by the changed AREA in one shell command from the repository root, resolving abbreviated hook filenames to their actual locations. All source/index pointers exist, including `userprompt/typed-entry.ts`, `tests/harness/run-hook.ts`, the new pretool hook and the new infrastructure rule. The absent `.spec/` paths are generated runtime state, `<module>.test.ts` is a naming template, and `src/data/` refers to a generated site's build inputs, not a hooks source pointer. No dead source pointer finding. No lesson files changed in the branch.

## Disposition

Request `check.repair` with verdict `fix` for F1 and F2. Both require product changes and proof that the current tests do not provide; apply the repair skill's ownership split before editing.

## check.repair — 2026-12-04

Read both initial reviews, the current brief/design/plan/report and the check-issue rules again. HEAD remains `4861f21e380529dd7ec0cc2fef94c9c28b4b7381`; the worktree is clean. Review A contains no Fixes and no operator actions. Its N1/N2 are deferred concerns and require no repair work.

Routed before editing under the skill's code-and-proof ownership rule. F1's existing reply-line test accepts a blocked completion; the review's temporary stronger assertion is B-authored and cannot serve as unchanged acceptance proof for B's code repair. F2 has no existing case asserting the stale alternate path or recovery after writing the named file. Both therefore need product changes paired with acceptance-proof changes by A.

No product or test files changed, no commits made, and no new proof runs needed. Existing review evidence remains applicable to the unchanged head. No configured verification runs for this `check.fix` handoff, as the skill requires.

### Handed to A

- **F1:** align reply-first refusal with actual stop completion and strengthen the reply-line case to assert the saved passed outcome and selected log. Exception: code change plus changed acceptance proof, with no unchanged proof covering the repaired behavior. Use the existing stop test harness and the kept failing `review-B-reply-completion` evidence above.
- **F2:** name the selected stale file in the refusal and prove updating that named file clears the obligation at the two exits. Exception: code change plus a new acceptance case, with no unchanged proof covering the repaired behavior. Use the existing stop/gate harnesses and the kept `review-B-resolved-log` trace above.

A must keep each Fix's reproduction and repair commits separate, show red before and green after, preserve the locked outcomes and exclusions, and update any plan claim the repair shows false. No new proof machinery or live action is needed. B will review the repair diff.

## Re-check after check.fix — 2026-12-04

Verdict: **ready**. F1 and F2 are resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `87591dd71310911267dfd847daef0a34e339ca2a` / `4861f21e380529dd7ec0cc2fef94c9c28b4b7381`.
Handoff base/head: `d95c90b973a29261b486297d3ef6136a25efee9e` / `d37d1f5fc9631ef4458fa2749e695528c2cfee65`.

Re-read the skill and references, brief, design, complete plan, updated implementation report and this review. Computed the required range-diff myself:

`git range-diff 87591dd71310911267dfd847daef0a34e339ca2a..4861f21e380529dd7ec0cc2fef94c9c28b4b7381 d95c90b973a29261b486297d3ef6136a25efee9e..d37d1f5fc9631ef4458fa2749e695528c2cfee65`

`check review-B-repair-range: 0 implementation/check-review-B-repair-range-1796350381775-196405.log`

Read the log back with `akrogon log`. All six previously reviewed commits are unchanged by the rebase. Only three added commits require repair review: `2f7512c43a` (acceptance tests), `83e8a3834d` (F1), `d37d1f5fc9` (F2). Reviewed their entire four-file diff. Main's added commits are outside the repair review.

### Findings closed

- **F1 resolved:** completion now passes `toolOutput ?? terminalEvidence` to the shared resolver, so fork replies and refusal use the same reply-first input. Verification receives a copy with only `outputs.log_path` replaced by the selected log. This also removes the second rejection of the absent declared log, while preserving other handoff outputs, route/unit obligations and the existing verification machinery. HALT/status handling still reads the same evidence. The strengthened test checks the persisted `completion_outcome` is `passed` and carries no NO_LOG evidence. Its final kept output shows deliverable verification passing for the alternate-log case.
- **F2 resolved:** a stale existing selected file is now the reported unmet path. The absent-file case retains the declared path. The two added cases exercise the real stop/gate handlers with a fresh declared log and stale alternate log, assert the alternate filename is named, then refresh it and prove successful completion or silent gate admission. The stop-side case also asserts the persisted passed outcome.

### Evidence accepted

Read back each following log through `akrogon log`:

- `check cf-red-stop: 1 implementation/check-cf-red-stop-1796348652567-3748729.log` — the strengthened F1 case fails with persisted `blocked`; the new F2 stop case fails because the refusal names the declared file. Other cases still run.
- `check cf-red-gate: 1 implementation/check-cf-red-gate-1796348652880-3748984.log` — the new F2 gate case fails on the wrong filename. Other cases still run. These are the broken-product reproductions before repair, with no manufactured mutation needed.
- `check cf-rebased-leaf-tests: 0 implementation/check-cf-rebased-leaf-tests-1796350313176-177613.log` — 34 pass, 0 fail on the handed-off head, after the latest test/helper/product changes. Both complete planned leaf files run, including the three repaired scenarios and all existing exclusions.
- `check cf-regression-full: 0 implementation/check-cf-regression-full-1796350203650-148979.log` — 270 pass, 0 fail across nine files after both repairs. Rebase changes are confined to the Pages deployment lane, its schema test and an additional `test:cf-pages-deploy` script argument. They change none of this direct Bun regression command's tests, helpers, fixtures or configuration, so its evidence remains applicable.
- `verify cheap: 0 implementation/check-cheap-1796350338638-178117.log` — the report records a green `akrogon verify` receipt for `d37d1f5fc9631ef4458fa2749e695528c2cfee65`; the kept cheap output identifies that head and base `d95c90b973a29261b486297d3ef6136a25efee9e`, with typechecks and configured checks completed successfully.

No proof command was weakened, skipped or disabled. No additional product test rerun was needed in this review. `git diff --check` passes and the worktree remains clean. No paid/live operations were run.

### Trailers and documentation

Listed the trailers in the current base-to-head range. The earlier trailers retain their initial judgments because range-diff proves their commits unchanged. New commit `2f7512c43a` carries both required `Test-Change:` trailers: the stop-file strengthening cites F1/F2's observed failure, and the gate-file addition cites F2 and preserves all existing expectations. Both are supported by the red logs above and criteria 1/2. Accepted.

Reopened the hooks AREA, hooks README and validation documentation and traced the verification call through `posttool-core.ts` and deliverable verification. No AREA or index changed in the repair. No further documented behavior change beyond the required reply-first resolution and stale-file naming. No reusable Nit held by B requires a lesson entry.

Request `merge` with verdict `ready` on the handed-off head.
