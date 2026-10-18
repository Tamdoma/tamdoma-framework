# Review B: body-links

Date: 2026-10-17. Phase: check.review. Verdict: **fix**.

Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`.
Reviewed head: `ae64abcab66a0313143061486d3f0208eb171c89`.
Initial blind review. Debate is disabled, so no B position or rebuttal exists.

## Fixes

### F1: Criterion 1 lacks proof through finalization and network verification

Criterion 1 requires the full assigned parenthesized URL to survive **finalization and network verification**. The new test at `assemble-page.test.ts:639` runs assembly, reads the assembled page, then calls `assertClaimBindings` and `validateAnchorJudgments` directly. Neither `finalize-network` nor `verify-network` runs. The recorded-writer replay at `content-weaver-contract.test.ts:559` also stops after assembly, despite the design requiring that real producer case through finalization and network verification.

The untested boundary matters today: finalization independently reconstructs manifest links from the plan and written body (`finalize-network.ts:223`), and network verification independently compares those manifest targets against `bodyLinks` (`verify-network.ts:493`). The current tests can remain green if that manifest handoff drops or truncates the URL. The report's statement that these helper calls prove finalization and verification therefore exceeds the evidence. This blocks criterion 1's named outcome, not a preference for a larger test.

Add the missing case using the existing network fixture/runner in `verify-network.test.ts`, which already runs assembly → finalization → verification (the AC7.4 case at line 610). Exercise the assigned parenthesized URL, assert the exact full target and emitted anchor in the finalized manifest, and check that the actual verifier produces no repairs. Also carry the recorded writer body with its matching brief/evidence through the required stages as the design specifies. Keep synthetic variations labelled. Update the plan's proof command and report with the current passing run. This requires a missing case in existing machinery, not new proof infrastructure.

Trace: `check body-links-review-proof-surface: 0 implementation/check-body-links-review-proof-surface-1792270378509-644165.log` and `check body-links-review-boundary-docs: 0 implementation/check-body-links-review-boundary-docs-1792270387064-645782.log`, both read back with `akrogon log`.

## Verification and scope

- Read brief, design, plan, implementation report, affected diff, installed parser source, writer contract, finalize/verify phase docs, and downstream callers. Moving `scanPageLinks` to the same parser is necessary for assembly and remains within the planned fix. Pool/picker files are unchanged. No AREA.md changes or lesson removals occur.
- Existing latest-head evidence was read with `akrogon log`: `check body-links-criteria-files: 0 implementation/check-body-links-criteria-files-1792270131714-168686.log` (92 pass), `check body-links-suite: 0 implementation/check-body-links-suite-1792270150179-181234.log` (279 pass), and `check cheap: 0 implementation/check-cheap-1792270204297-266603.log` from `akrogon verify`. These runs follow the latest product/test edits. No planned runner was skipped or disabled. No redundant full-check rerun was needed.
- Read the pre-fix T1/T3 logs: assembly fails with the reported full planned URL in `dilutor_link_missing`, and `bodyLinks` truncates its destination before the fix. Latest-head green runs establish the reported parser repair. Negative removed/retargeted cases, image exclusion, footer/body order, and recorded golden link order pass.
- No documented behavior changed beyond the intended parser correction. The existing writer contract already requires Markdown dilutors. The finalize/verify docs confirm the real entry points missing from the proof above.
- Review inspection logs include `check body-links-review-context: 0 implementation/check-body-links-review-context-1792270359063-636400.log` and `check body-links-review-diff: 0 implementation/check-body-links-review-diff-1792270362127-638199.log`. An exploratory read used incorrect dependency/doc paths (`body-links-review-consumers`, exit 1); corrected paths were inspected in the subsequent successful reads. This was not a failed configured check.

## Test-Change trailers

Both changed test paths match `src/test-files.ts` in the installed akrogon source.

- `d7863ebc5`: `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts + content-weaver-contract.test.ts, brief criteria 1-4 for #289: a dilutor URL with balanced parens fails dilutor_link_missing because the link regex truncates at the first ')' (red: assembly and bodyLinks cases); removed/retargeted variants keep failing; recorded writer bodies and replay stay green as the keep-equal guard.` Combined path citation is clarified by the next commit's exact-path trailers. The source and observed reds support the added cases.
- `77dc15c4f`: `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts brief criteria 1 and 2: real assembly on a parenthesized dilutor URL reds today with dilutor_link_missing on the truncated target; removed/retargeted variants stay red.` Supported by the brief and red assembly trace.
- `77dc15c4f`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts brief criteria 3 and 4: bodyLinks image/footer/order asserts plus recorded-writer golden links and the recording replay as the keep-equal guard.` Supported by the recording provenance and golden link lists.
- `e2a59f762`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts real run output: the mixed body holds unplanned absolute links, so assertClaimBindings correctly throws OUTBOUND_LINK_UNPLANNED before any dilutor check; the claim asserts now use a body whose only link is the dilutor, and a retargeted paren URL expects DILUTOR_LINK_MISSING (missing is checked before outbound).` The changed assertions were introduced in this leaf. The mixed fixture includes unplanned absolute targets, and the live check order confirms the corrected expectation. No past regression assertion was weakened.

## Nits and operator actions

None.

## 2026-10-17 check.repair

Reviewed both initial reviews against unchanged head `ae64abcab66a0313143061486d3f0208eb171c89`. A records no Fixes. B's F1 is the only blocking finding. No product repair or test-expectation correction is required in this pass, and no operator action is open.

### Handed to A

- **F1:** Missing proof cases under brief criterion 1 and the design's real-good-case requirement. The check.repair exception assigns missing cases supported by existing runners/helpers to A. Reuse `verify-network.test.ts`'s `makeRepo`, `runScript` assembly/finalize dispatch, `runVerify`, and `readRepairs` (existing AC7.4 chain at lines 610–684). Add the labelled synthetic assigned-parenthesized-URL case and a recorded writer replay using its matching brief/body/evidence through all three stages. Assert the finalized manifest's full URL and emitted anchor, and empty repairs from the actual network verifier. Record the current command and results in the report. The plan now carries one dated implementation note for the missing required step.

Evidence: `check body-links-repair-triage: 0 implementation/check-body-links-repair-triage-1792270643427-727986.log`, read back with `akrogon log`, confirms the unchanged clean worktree and existing assembly/finalize/verify machinery. No code or tests changed, no commits created, and no unchanged proofs or configured checks were rerun. F1 remains open pending A's proof cases.

## 2026-10-17 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits, or operator actions.

Prior reviewed base/head: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` / `ae64abcab66a0313143061486d3f0208eb171c89`.
Handed-off base/head: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` / `c5170f53fd41edbd4dc422b212a0af33bb29f4fa`.

Computed the required range-diff independently. All five original commits are unchanged; only repair commit `c5170f53f` is added. Its diff adds two tests in `verify-network.test.ts` and changes no product code, fixture, existing assertion, runner, or check configuration. Worktree is clean.

F1 proof now exercises the actual exported assembly, finalization, and network verification entry points through the existing in-process runner, without mocking those units. The labelled synthetic case asserts the complete parenthesized URL and literal emitted anchor in the finalized manifest, the full placed URL, and empty verifier repairs. The real case copies all four recorded briefs/bodies/evidence files unchanged, assembles every page, finalizes the manifest, checks recorded dilutor placements, and verifies with empty repairs. Existing recorded golden links still independently pin anchor values and order. This closes both the criterion 1 boundary gap and the design's real producer replay requirement. No documented behavior changed in the repair; the phase documentation matches these entry points.

Evidence read back with `akrogon log`:

- `check body-links-recheck-diff: 0 implementation/check-body-links-recheck-diff-1792271020197-895180.log`: range-diff, repair diff, commit/trailer, clean status, reviewed head.
- `check body-links-recheck-wiring: 0 implementation/check-body-links-recheck-wiring-1792271027555-911181.log`: actual main dispatch and runner, phase contracts, clean diff check.
- `check body-links-f1-network-cases: 0 implementation/check-body-links-f1-network-cases-1792270950310-815320.log`: both new cases pass, 24 assertions.
- `check body-links-suite-rerun2: 0 implementation/check-body-links-suite-rerun2-1792270958864-816399.log`: 281 pass, 0 fail, current test content. This includes the earlier criterion proofs and the added network cases.
- `check cheap: 0 implementation/check-cheap-1792270993217-824512.log`: required `akrogon verify` check on the repaired head. Current passing evidence follows the final test edit. No redundant test/check rerun was needed.

Additional Test-Change trailer reviewed: `c5170f53f` — `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 1 and design real-good-case via review F1: two cases added on the existing network fixture/runner (AC7.4 chain), no existing expectation changed`. The exact path matches the test-file rule, and criterion 1, the design, and F1 support these added cases. Earlier trailer judgments remain unchanged. No reusable Nit is held.

## 2026-10-18 merge: stacked attempt red

Attempt: `270b8389-89d7-4805-90d3-7957ab3e89b4`.
Built-on/rebase target: `7d2e3b4153db3e63a3ab693d7914bdfacf02caf2`.
Tested stack top: `44d88056741d3774e4a942ae5e3eb1ed85c41861`.
Holder's prior reviewed head: `c5170f53fd41edbd4dc422b212a0af33bb29f4fa`.
Members: brand-override, preload-argv, page-draw-preview, file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range.

The command had already applied the stack. Confirmed clean worktree and exact recorded top, without fetching, rebasing, or committing. Ran `akrogon verify --attempt 270b8389-89d7-4805-90d3-7957ab3e89b4`: setup passed, required merge command exited 1, `verify merge 44d88056741d3774e4a942ae5e3eb1ed85c41861: red`.

Failing configured command exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept output: `verify verify: 1 implementation/check-verify-1792292005920-3698655.log`, read with `akrogon log`. The fast stage's hook selftest logged 4165 passing and 11 failing tests; the core stage did not run after the fast-stage refusal.

- **M1:** `handoff-schema-subroutine-contracts > leaf single-entry manifests resolve every touched subroutine declared keys` fails because `write-satellite-publish-cadence/phases/dry-run` requires `network_root`, while its manifest required keys are `["network_id"]`.
- **M2:** `proof extraction check > recorded pair passes with zero findings` reports `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo dev-extract-batch` and the corresponding `Complete: $19/mo` finding.
- **M3:** `real-cloudflare.test.ts leaves merge coverage with the reason recorded > test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path` fails because `wrangler-replay.test.ts` is absent from the configured test command.
- **M4:** Eight `unit-outcome-spine` cases fail at seeded-file verification for `satellite-update` and `rendered-review`, stages 1–4. Each reports a seeded SHA mismatch for its `satellite-network-config.json`. Stack commit `7c5bbe60f` changes those exact two recorded files to inline banned domains, while the stack diff does not update their recorded manifest hashes.

These are actual named failures with plausible/direct causes in the stack diff, rather than an unchanged-stack transient. No retry or known-red exception is justified. In particular M4 alone directly blocks this stack. No member-stack repair is allowed, so no product/test files were changed and no merge/push was attempted. Completion-owner briefs and available epic context were gathered before the ending, but no completion or broadcast is due on this red attempt.

Causal evidence: `check body-links-stack-fixture-trace: 0 implementation/check-body-links-stack-fixture-trace-1792292019917-3753486.log`, read with `akrogon log`, traces the changed bytes to the stack. The merge command's `check.fix` ending must record this rejected stack and restore the holder for an isolated merge turn.

Observed ending: `akrogon phase body-links check.fix --slot B --attempt 270b8389-89d7-4805-90d3-7957ab3e89b4` exited 0 and printed `stack red; holder turn restarts alone`. The holder remains in merge for a new isolated attempt. This is not a move to A's check.fix and no push occurred.

## 2026-10-18 merge: isolated attempt green

Attempt: `872db61a-1ec9-40dc-bcc9-60edbe5a2167`. Members: none.
Built-on/rebase target: `7d2e3b4153db3e63a3ab693d7914bdfacf02caf2`.
Tested head: `aad79ecc048ed942880dc608d2e9ebe21129a264`.

Confirmed the clean worktree at the applied top. Independently computed `git range-diff bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7..c5170f53fd41edbd4dc422b212a0af33bb29f4fa 7d2e3b4153db3e63a3ab693d7914bdfacf02caf2..HEAD`: all six reviewed commits are unchanged after rebase. No conflict resolution or merge repair was needed and no code changed during this pass.

`akrogon verify --attempt 872db61a-1ec9-40dc-bcc9-60edbe5a2167` exited 0. Setup and the full configured merge check passed: `verify verify: 0 implementation/check-verify-1792292812128-3764915.log`; `verify merge aad79ecc048ed942880dc608d2e9ebe21129a264: green`. Read the kept merge-check log through `akrogon log`. Both the fast and core verification stages completed. No advisory failures or new Nits.

Completion context gathered from the body-links brief, its ISSUE.md and the check-accuracy EPIC.md. Rebase/owner evidence: `check body-links-isolated-owner: 0 implementation/check-body-links-isolated-owner-1792292081847-3766911.log`, read back with `akrogon log`. The earlier red stack's members are excluded from this successful attempt.
