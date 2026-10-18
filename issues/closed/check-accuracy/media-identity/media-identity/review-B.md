# Review B: media-identity

Date: 2026-10-17
Phase: check.review (initial, blind)
Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `350fc0ccceed3e825e4932d5d348939befea7764`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole five-file diff against the brief, design, plan and implementation report. Debate is off, so no B positions or rebuttal exist. No peer review was read.

## Contract review

- C1: the real `assignImageSlots` producer hashes staged reviewed bytes and writes its manifest to disk. The publisher consumes that unedited manifest, retains the otherwise unreferenced bundle member in closure, maps both the delivered path and original composition path to its URL, publishes exact bytes and rewrites the JSON value.
- C2: normalization accepts only a provenance-bound delivered path, directly or through a contained spec/project-relative candidate. No basename or hash lookup was added. Bundle byte verification and assigned-hash verification remain intact. Synthetic cases cover an unprovenanced identity, a recorded-hash mismatch and distinct same-basename assets. Existing CLI tests also reject absent bundle identities.
- C3: only a nonempty CUSTOM reviewed fill with unresolved bytes reaches the new throw. Its error contains page, section, slot and source path.
- C4: template placeholders retain pool selection and unfilled slots retain their existing gaps. The full assignment suite includes the new guard and existing template/unfilled cases.

The changed behavior's documentation was opened: `site-media-map.md` now names the verbatim reviewed `media_path` entry key. Its surrounding map/publish contract agrees with the implementation. Also checked the unchanged composition validator's path contract and bundle adapter's provenance contract. No `AREA.md` changed. No lesson line was removed.

## Verification evidence

Read back the retained evidence with `akrogon log`. All criterion proofs ran on the final head after the last source/test/helper changes. No planned check, runner, fixture or configuration was skipped, filtered beyond its planned command, disabled or changed. Existing test assertions were not changed or deleted.

| Evidence | Kept result |
| --- | --- |
| C1 before fix | `check c1-good-case: 1 implementation/check-c1-good-case-1792269737009-4082530.log` |
| C1 final head, exact planned command | `check c1-good-case: 0 implementation/check-c1-good-case-1792269951411-8289.log` (1 pass) |
| C2 before fix | `check c2-named-failures: 1 implementation/check-c2-named-failures-1792269739813-4084552.log` |
| C2 final head, exact planned command | `check c2-named-failures: 0 implementation/check-c2-named-failures-1792269954189-9195.log` (2 pass) |
| C3 before fix | `check c3-missing-bytes: 1 implementation/check-c3-missing-bytes-1792269742096-4086193.log` |
| C3 final head, exact planned command | `check c3-missing-bytes: 0 implementation/check-c3-missing-bytes-1792269954384-9293.log` (1 pass) |
| C4 final head, full planned assignment suite | `check c4-guard: 0 implementation/check-c4-guard-1792269955275-9487.log` (23 pass) |
| Full publisher regression suite | `check publisher-file: 0 implementation/check-publisher-file-1792269960291-10683.log` (29 pass) |
| Required configured checks through `akrogon verify` | `verify cheap: 0 implementation/check-cheap-1792269991967-12764.log` |
| Review diff and commit trailers | `check b-review-diff: 0 implementation/check-b-review-diff-1792270056749-38630.log` |
| Review consumers, path contract and test-file rule | `check b-review-boundaries: 0 implementation/check-b-review-boundaries-1792270069520-42882.log` |

The red runs demonstrate the original lookup failure and silent missing-byte drop. They are expected pre-fix evidence. Reused current green runs rather than repeating unchanged checks. Review inspection `b-review-proof-scope` exited 2 because an optional receipt-file glob did not exist, not from a test or product failure. Corrected inspection `check b-review-proof-scope-complete: 0 implementation/check-b-review-proof-scope-complete-1792270083133-46605.log` confirms a clean worktree, final commit times before proof runs, unchanged runner configuration and the existing named-rejection CLI test.

## Test-Change trailers

`src/test-files.ts` matches both changed existing test files. In `96edc7a12..HEAD`, commit `d63be08eb921e97563e2932f69fc7ed02b6eea88` carries:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts media-identity plan D1/D2 — real producer-to-reader case feeding image-slot-assign output unedited to the publisher, plus synthetic repo-relative named-failure and shared-basename cases.
Test-Change: .claude/hooks/tests/image-slot-assignment.test.ts media-identity plan D3 — missing-bytes named failure plus the template/unfilled guard proving the throw never crosses the CUSTOM-fill boundary.
```

Both sources match the plan and brief outcomes. The diff adds cases without weakening existing assertions. No other commit changes a matched test file.

## 2026-10-17 check.repair

Prior reviewed head: `350fc0ccceed3e825e4932d5d348939befea7764`.
Repair commit: `08ed1f258` (`docs(media-identity): distinguish missing reviewed media from unreadable input`).

F1 repaired. The script header now documents exit 0 on successful assignment, including gaps, and exit 1 with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<source_path>` when reviewed CUSTOM fill bytes are missing. The audit's Step 0 preserves that named halt and its context separately from unreadable-input `VALIDATION_BLOCKED`; its HALT list agrees. Runtime behavior and test expectations are unchanged.

Before evidence: `check b-f1-before: 0 implementation/check-b-f1-before-1792270127620-162311.log` captures both stale contracts, including `exit 0 always` and the unreadable-input-only exit-1 classification.
After evidence: `check b-f1-after: 0 implementation/check-b-f1-after-1792270138693-205774.log` captures the corrected contract and a passing `git diff --check`. Both logs were read back with `akrogon log`.

Planned proofs, authored before this repair, rerun after the committed header change:

- C1: `check b-repair-c1: 0 implementation/check-b-repair-c1-1792270147787-242753.log` — exact planned producer-to-reader command, 1 pass.
- C3: `check b-repair-c3: 0 implementation/check-b-repair-c3-1792270147748-242738.log` — exact planned missing-bytes command, 1 pass.
- C4: `check b-repair-c4: 0 implementation/check-b-repair-c4-1792270149159-242736.log` — full planned assignment suite, 23 pass.

These logs were read back. Setup ran under the configured installation lock first (`check b-repair-setup: 0 implementation/check-b-repair-setup-1792270143900-223490.log`). C2's publisher identity/hash inputs, test, fixtures and configuration did not change, so its previously recorded green proof remains valid. No new tests or changed expectations were needed for this documentation Fix. No test-file trailer applies to the repair commit.

No Handed to A items, operator actions or reusable Nits remain.

Required verification on committed repair head `08ed1f258beafd739dd24ed3b5c24bd013a38924`: `akrogon verify` passed, `verify cheap: 0 implementation/check-cheap-1792270202037-252804.log`; `verify leaf 08ed1f258beafd739dd24ed3b5c24bd013a38924: green`. Read back the kept check log. Final tree inspection confirms no uncommitted changes (`check b-repair-final-tree: 0 implementation/check-b-repair-final-tree-1792270189342-360703.log`). All Fixes are repaired. Requested next phase: merge.

## 2026-10-18 merge attempt 4159c051-f7f8-4eac-ac0d-7d6a66bd28ff

Applied stack: holder media-identity plus motion-probe-scroll, noindex-dist-root, body-links, brand-override, preload-argv, page-draw-preview, file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment and frozen-status-read.
Rebase target / built_on: `cd84da88317d8ea41a020832ad63d16d67e81ae1`.
Prior holder head: `08ed1f258beafd739dd24ed3b5c24bd013a38924`.
Tested stack top: `af53b0e48dbca33edd7ed0e842f8630e5c4dc0d6`.
Worktree matched the requested top and was clean. No fetch, rebase, commit or push performed by this seat.

`akrogon verify --attempt 4159c051-f7f8-4eac-ac0d-7d6a66bd28ff` exited 1:
`verify verify: 1 implementation/check-verify-1792287228888-550868.log`.
Read the kept log with `akrogon log`. The configured failing command, exactly as invoked, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The fast stage failed inside `hooks:selftest`, invoked as:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests
```

4165 tests passed and 11 failed. The core stage was consequently not run.

- R1: `prereq-fails.test.ts` / `test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path` expects the newly added `wrangler-replay.test.ts` in the package command, which omits it. The new file is in the pages-replay stack diff.
- R2: `validate-handoff-schema.test.ts` / `leaf single-entry manifests resolve every touched subroutine declared keys` reports `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. Cadence-inputs changes the input contract while this existing expectation still names network_root. Test expectation correction is outside merge-seat authority.
- R3: `writer-proof.test.ts` / `proof extraction check > recorded pair passes with zero findings` now exits 1 with `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and `blocks[2].heading=Complete: $19/mo`. The stack changes the extraction checker used by this real recorded proof.
- R4: eight `unit-outcome-spine.test.ts` failures across satellite-update and rendered-review stages 1–4 report seeded config SHA mismatches for `u7-update-net/satellite-network-config.json` and `u7-review-net/satellite-network-config.json`. Full identities and traces remain in the kept verify log.

Cause judgment: this is a red stack with concrete changed-input/checker/runner causes (R1–R3), rather than an unexplained unrelated red. No unchanged-head retry or known-red bypass applies. No repairs may be committed on a stack carrying members. Requested `check.fix` under this attempt to record the rejected stack and restart the holder alone, as the merge skill requires.

Observed phase result: `stack red; holder turn restarts alone`. The command rejected the batch and will restart media-identity without members. No completion line was printed, so no broadcast applies.

## 2026-10-18 memberless merge attempt b320cf66-829a-4938-a02e-11a02cfdcf63

Built on `cd84da88317d8ea41a020832ad63d16d67e81ae1`; tested head `b0e66cb65484284141f937d25f3049ae276601b4`. The command applied the holder alone with no members. Worktree clean, exact requested top confirmed. Six-file diff contains only the reviewed media-identity implementation and F1 documentation repair. No additional rebase, fetch or code change by this seat.

`akrogon verify --attempt b320cf66-829a-4938-a02e-11a02cfdcf63` passed:
`verify verify: 0 implementation/check-verify-1792288005434-614315.log`;
`verify merge b0e66cb65484284141f937d25f3049ae276601b4: green`.
The configured full `framework:verify` completed both fast and core stages, including the long browser capture suite. Read back the retained log with `akrogon log`. No advisory checks are configured. No mechanical repair or test expectation correction was needed.

Completion-owner context gathered from check-accuracy's EPIC.md and every leaf brief before the merge call. The earlier rejected stack's failures do not occur on this memberless verification.

`akrogon phase media-identity merged --slot B --check --attempt b320cf66-829a-4938-a02e-11a02cfdcf63` returned `ok`.
Final `merged` call exited 0 and printed `moved merged` and `deployed cd84da88317d..b0e66cb65484`. No `issue complete` or `epic complete` line was printed, so no broadcast applies. The leaf is merged.
