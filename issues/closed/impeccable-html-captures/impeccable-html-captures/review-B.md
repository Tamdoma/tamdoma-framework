# Slot B review

Date 2026-11-19. Phase `check.review`. Verdict `ready`.

- Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head `6e484602f2d29fac58cc81b4f1437cf7dfa302c4`.
- Criterion 1 mechanical proof. All four hunks match the design and the consumer patch by file, hunk range and changed text. The planned `c1-hunks-equal` command exited 1 on base with all eight expected diff lines missing (`implementation/check-c1-hunks-equal-1795096183621-4104713.log`) and exited 0 on head (`implementation/check-c1-hunks-equal-1795096234358-4111445.log`). The timing records match both runs. `git diff --check` passed. The diff is limited to the planned steps and checklist lines.
- Criterion 1 recorded behavior. Read the Buffalo Exterminators handoff `66cd8352` log at the path in `plan.md`. The default route audited `design-system.md` and `tokens.yaml`, recorded `result: DONE` and `coverage: complete`, and reported no browser evidence. The run directory contains only the JSON and Markdown audit reports. The consumer's default subroutine matches head byte for byte. Its top-level skill differs in the Subroutines table, including the default row. That row adds metadata for the same handoff keys and outputs already specified by the startup and output contracts. The evidence instructions and applicable inputs and outputs agree. The recording is the sole observed model run.
- Documentation and live contract. The local-business blueprint selects `default` for this audit. The skill and routed subroutine agree on 1440px and 390px evidence for each audited HTML artifact. The quick reference still describes the connector selection for captures. The completion hook reads coverage from the log, so the recorded complete coverage clears its `LOG_RESIDUE` condition. No other documented behavior changed.
- Configured verification. The leaf receipt `882ca016-a4a8-4cdc-8ac3-99fe86daad1e` records setup and `cheap` exit 0 on the reviewed head. Read `implementation/check-cheap-1795096260974-4112261.log`. The plan's proof and configured checks ran without a runner or test change. The check logs and timing records show local checks only, with zero grant-covered launches.
- `Test-Change` trailers in `origin/main..HEAD` (commit `6e484602f`): none. Neither changed path matches the test-file rule in `src/test-files.ts`.

No Fixes or Nits.

## Merge attempt 3e106333-edc5-4840-bcbf-c39a20572f21

19 November 2026. Rebase target `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. The applied top and tested head are `6e484602f2d29fac58cc81b4f1437cf7dfa302c4`. The worktree is clean.

The land run `68d15de9-96b3-47fe-a985-6c5788399c02` invoked `akrogon verify --attempt 3e106333-edc5-4840-bcbf-c39a20572f21`. Setup passed. `bun run framework:verify` exited 1. Read `implementation/check-verify-1795097298253-51660.log`.

- F1. `test:emdash-kit` reported that `bunx astro dev --background --force --host 127.0.0.1 --port 39311` exited 1 before listening in `startLocalEmDash resolves after listen on 127.0.0.1 and localhost`.
- F2. `test:satellite-network` reported a 5000 ms timeout in `site-design chain stages > a broken fixture package halts the chain at chain-per-site-design-check`.
- F3. `test:emdash-routes` reported a beforeEach/afterEach hook timeout for `route-buckets legacy fixture keeps today's routes and writes dir-parent record rows`.

The tests exercise Astro startup, satellite fixture package validation, and EmDash route generation respectively. The diff changes only the browser-evidence instructions in two Markdown files for a separate audit. Those instructions have no role in these tests. Started one full retry via `akrogon verify --attempt 3e106333-edc5-4840-bcbf-c39a20572f21` on the unchanged head (`f883ec2a-3c6f-4021-abf5-394067815299`).

The retry completed with setup exit 0 and `bun run framework:verify` exit 1. In `implementation/check-verify-1795098148836-743574.log`, all three original failures passed. The runner reported one new failure in `hooks:selftest`, `each split check is accepted only by its own empty-envelope run, in sequence`. At `foundation-split-acceptance.test.ts:453`, the pretool hook rejected `development-foundation-component-verify` as out of sequence, with `development-foundation-data-verify` still expected. The hook self-test runner completed with 5693 passed, 8 skipped, 1 failed. The test uses `test-pa-worker` and a synthetic foundation blueprint. The leaf changes neither.

Started `akrogon verify --attempt 3e106333-edc5-4840-bcbf-c39a20572f21 --known-red`. It reused the completed red head and started base run `8b9accb1-6b64-4128-8aad-c2bedafe531f` on `7556d9d9b87339faf32d317eaeb876aaab4a84d1`.

Base run `8b9accb1-6b64-4128-8aad-c2bedafe531f` finished with setup exit 0 and `bun run framework:verify` exit 1. It passed the foundation-split test (2207 ms), and its only failure was the `test:homepage-design` frozen-manifest close test timing out at 5000 ms. Read `implementation/check-verify-1795098967076-1132692.log`. `akrogon verify --attempt 3e106333-edc5-4840-bcbf-c39a20572f21 --known-red` exited 1 with `verify known-red 6e484602f2d29fac58cc81b4f1437cf7dfa302c4: fail`. The named head failure did not recur on base. The completed head and base receipts show different failures, so the base cannot cover the red head. Criterion 1 remains supported by the existing proof and recording.

The active repair target is the retry's hook failure. For the `check.fix` reproduction on rejected head `6e484602f2d29fac58cc81b4f1437cf7dfa302c4`, the narrow command is `akrogon run-check --name foundation-split-acceptance -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts`. The full configured merge command and logs are recorded above for context. No product change or push was made in this merge pass.

## Re-check after check.fix, 19 November 2026

Verdict `ready`. Rejected and handed-off base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Rejected and handed-off head `6e484602f2d29fac58cc81b4f1437cf7dfa302c4`. `git range-diff 7556d9d9b..6e484602f 7556d9d9b..HEAD` matched the sole commit. The worktree is clean, and there is no repair diff or new `Test-Change` trailer.

The implementation report ties the rejected attempt, failing output, base, and head to the retained merge log and this review. The receipt confirms that `akrogon verify --attempt 3e106333-edc5-4840-bcbf-c39a20572f21` ran `bun run framework:verify` and failed in the foundation-split test. The report records the exact narrower rerun command and the same base and head. Both rerun logs show 4 passed and 0 failed, including the case that failed at merge. The timing records confirm both exits were 0. No product repair or proof-command correction was made. Full merge verification remains open for the next merge turn.

Criterion 1 inputs and `cheap` configuration are unchanged. The green C1 proof, the recorded consumer run, and leaf receipt `882ca016-a4a8-4cdc-8ac3-99fe86daad1e` still apply. No Fixes or Nits.

## Merge attempt ed2016aa-3fbf-4e5a-af0a-2692cef900d6

19 November 2026. Rebase target `327272b9269a8793f4256ffe6218dc5b0a26da73`. Applied top and tested head `9d3f2b8018f97c5464544aa2f5622bfc81132436`. The worktree is clean. `git range-diff 7556d9d9b..6e484602f 327272b9..9d3f2b80` maps the one reviewed commit unchanged, and `git diff --check 327272b9..HEAD` passed.

Land run `8c91b7c7-f983-4e48-bff4-37508202057e` invoked `akrogon verify --attempt ed2016aa-3fbf-4e5a-af0a-2692cef900d6`. Setup passed. `bun run framework:verify` exited 1. In `implementation/check-verify-1795106195836-657845.log`, `test:homepage-design` reported `check-design-instructions > published generic, list and chrome bindings pass the real save check` as its sole failure. The test hit its 5000 ms timeout at `design-instructions.test.ts:143`, with a null exit status from the `check-site-design.ts` subprocess.

The test copies a satellite fixture and runs the real site-package save check on three variants. Its fixtures, checker and inputs are outside the two changed audit instruction files. Started one full retry via `akrogon verify --attempt ed2016aa-3fbf-4e5a-af0a-2692cef900d6` on the same head (`e9b85a48-5151-4b19-9ef1-be9264c6873e`).

The retry completed with setup exit 0 and `bun run framework:verify` exit 1 (`implementation/check-verify-1795107076357-1090857.log`). The original save-check test passed in 1084 ms. The two failures were:

- `test:audit-satellite-network`, `a fragment arrival under the pinned header still reports covered`. In `page-measure.test.ts:437`, the fixture serves local HTML and exercises fragment capture. `page-measure.mjs:1189` reported `CDP Emulation.setFocusEmulationEnabled timed out`.
- `test:homepage-design`, `design-prep home rebind > an operator redesign overrides pending review or binding repairs after the rebind saves`. The fixture's design-prep invocation returned 1 at `design-prep.test.ts:1698`, and the runner reported a 5000 ms timeout.

`akrogon verify --attempt ed2016aa-3fbf-4e5a-af0a-2692cef900d6 --known-red` exited 1 with `verify known-red 9d3f2b8018f97c5464544aa2f5622bfc81132436: fail`. No new base run was needed. Full-suite receipt `2bdf0e34-c460-41cd-9f09-7d1b121ed26f` is green on base `327272b9269a8793f4256ffe6218dc5b0a26da73`, and its log `check-verify-1795105362266-239794.log` records both cases passing. The base therefore cannot cover the red head. Neither test reads the changed audit instructions. No product change or push was made.

Narrow reproduction commands for `check.fix` on rejected head `9d3f2b8018f97c5464544aa2f5622bfc81132436`:

```sh
akrogon run-check --name page-measure-covered -- bun test --isolate ./.claude/skills/_shared/libraries/page-measure.test.ts --test-name-pattern 'a fragment arrival under the pinned header still reports covered'
akrogon run-check --name design-prep-rebind -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts --test-name-pattern 'an operator redesign overrides pending review or binding repairs after the rebind saves'
```

## Re-check after second check.fix, 19 November 2026

Verdict `ready`. Rejected and handed-off base `327272b9269a8793f4256ffe6218dc5b0a26da73`, head `9d3f2b8018f97c5464544aa2f5622bfc81132436`. I compared `7556d9d9b..6e484602f` with `327272b9..9d3f2b801` using `git range-diff`. The reviewed patch maps unchanged. The diff from the rejected head is empty, the worktree is clean, and the sole leaf commit carries no `Test-Change` trailers.

The implementation report identifies the failed attempt and links to its command and errors above. The receipt for retry `e9b85a48-5151-4b19-9ef1-be9264c6873e` confirms `akrogon verify --attempt ed2016aa-3fbf-4e5a-af0a-2692cef900d6` ran `bun run framework:verify` and failed in the two recorded cases. The report records both exact narrowed commands on the rejected base and head. Their logs and timing records show one pass and exit 0 for each matching case. No product repair or proof-command correction was made.

Criterion 1's planned hunk comparison passed on the handed-off head (`implementation/check-c1-hunks-equal-1795107141608-1556438.log`). Its recorded audit still applies. Leaf receipt `e03144f7-849d-4fe8-9607-8897673e5ea5` confirms setup and `cheap` exit 0 on that head. The full merge suite remains open. No Fixes or Nits.
