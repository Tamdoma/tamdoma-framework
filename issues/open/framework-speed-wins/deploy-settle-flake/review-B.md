# Review B: deploy-settle-flake

Date: 2026-12-06. Phase: check.review. Verdict: ready.

Base: `d1eb01fc7788c92a819d1233239da5fef38db45c`.
Reviewed head: `b3ea2a1b63896a34d164f9e673c0627acc233fbd`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/deploy-settle-flake`.

## Findings

No Fixes or Nits. Reviewed the complete two-file diff, brief, design, plan and implementation report. The worktree is clean and `git diff --check` reports no whitespace errors. No code or test was edited during review.

## Behavior and gap decisions

- D1: The held first main-frame read supplies the actual shape of a pre-registration snapshot. The server sightings establish both the main registration request and the sibling rejection before releasing it. This reproduces the stale main-frame observation combined with the later iframe observation, rather than assuming that a rejected sibling alone proves the cause.
- D2: The serial settle loop reaches evaluate number two only after processing poll one. Firing the bound there, while holding that evaluate, prevents another snapshot from healing the missing registration.
- D3: Keeping the beacon response open makes the unfinished-beacon signature independent of request-finished event timing and prevents quiet settlement before the second poll.
- D4: The product-fix path was used. The forcing harness is unchanged between the recorded red and green runs. Its fabricated snapshot did not acquire a pending registration to manufacture the green result.
- D5: Only the existing named test changes. Its failure is the requested pre-fix record. No unrelated cases, new test files or proof machinery were added.
- D6: Dropping pending binding events makes the same test fail at the script-URL assertion, with a completed Bun failure summary rather than a hang. Restoring the product restores green.

Traced the production caller in `scripts/deploy-core.ts:2169-2170`: join prep captures both built trees through `captureSite`. Each route gets a fresh context. The new binding is installed before navigation and before the registration wrapper, and the ledger distinguishes calls before folding by fragmentless URL. Resolved still refuses, pending still prevents quiet settlement, and rejected still excuses an attach after the existing poll fence. The wrapper retains the native arguments and original promise. The deleted snapshot plumbing is replaced at every registration reader, including the settle-bound diagnostic. No timeout or retry changes occur.

Inspected the installed Playwright 1.63.0 implementation in `node_modules/playwright-core/lib/coreBundle.js`: context bindings are installed as init scripts, included before ordinary init scripts by `allInitScripts`, and Runtime binding events dispatch to the registered callback. The callback updates the ledger synchronously before returning. Existing page/frame polling and the attach fence remain in place.

## Criteria and verification evidence

Accepted the current recorded runs, read with `akrogon log`; no rerun was needed because the reviewed head, test and its helpers have not changed since those runs.

| Criterion | Evidence | Judgment |
| --- | --- | --- |
| C1 | `implementation/check-criteria-red-1796555243322-604354.log`, reconfirmed after rebase in `implementation/check-criteria-red-confirm-1796559979677-180074.log` | Completed exit 1. The message names `/rejected-beacon`, omits `/sw.js`, and fails the script-URL assertion before the product fix. |
| C2 | `implementation/check-criteria-green-single-1796562041930-431154.log`; `implementation/check-criteria-streak-1796562198983-446675.log` | Single run passes. All 20 streak iterations record one pass, with zero failures. The command keeps the planned exact title, file, isolation and timeout flags. |
| C3 | `implementation/check-criteria-plant-1796562128808-438820.log`; `implementation/check-criteria-plant-reverted-1796562135580-439521.log` | Dropped pending events produce a bounded failure in 262 ms. Reversion passes. The reviewed product contains the pending-event insertion. |
| C4 | Branch history: `83889fabe752ba1ba8e7d600f626dd7dbef5decb`, then `b3ea2a1b63896a34d164f9e673c0627acc233fbd` | Reproduction commit and both red records precede the product fix. |

`implementation/check-deploy-core-full-1796562172993-440484.log` records the planned full-file command on the final head: 266 pass, zero fail, 28.19 s. The changed case and the existing page-side-registration, held-task, response-drain and fresh-context cases all ran. No planned test was skipped, filtered out of that full-file run, or disabled by a runner/configuration change. The narrow criterion commands retain their planned title filter. No proof-command correction was needed.

## Required cheap check and known-red judgment

The required check is covered by the existing known-red result, not reported as green:

- Head receipt `6816d6a4-8d04-41b3-87f3-5b3439450543`: `implementation/check-cheap-1796562332130-451084.log`, exit 137.
- Same-command retry: `implementation/check-cheap-retry-1796562479990-487858.log`, exit 137.
- Base receipt `8519543e-0233-43a2-a6e7-0ee81a96ae7d`, comparing that head receipt against the reviewed merge-base: `implementation/check-cheap-1796562619864-523430.log`, exit 137.

Judgment agrees with the recorded `akrogon verify --known-red` pass. The nameless failure has the same cause on head and base: `test:satellite-fixture-network` reaches `WORKING_TITLE_TEST PASS sites=4` and then its package-script `timeout --signal=KILL 75s` kills that lane. No failing test title is logged. The enclosing Bun parallel runner is not killed: it waits for the remaining lanes, prints their completed results, and exits by its own verdict with `error: script "framework:verify:cheap" exited with code 137`. The other lanes complete, including skills typechecking. The head shows no failure absent from the base. The timeout wrapper and fixture-network code are untouched, and the leaf's capture implementation is not used by that lane. This is a timed-out child inside a completed runner, not an incomplete head/base command. All leaf-specific criterion proofs pass independently. No blocked check is claimed to have run.

The base red is already filed at https://github.com/Tamdoma/tamdoma-framework/issues/1025. No additional filing or repeat suite run is needed.

## Test-Change audit

The sole trailer in `<base>..HEAD`, on reproduction commit `83889fabe752ba1ba8e7d600f626dd7dbef5decb`, is:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts deploy-settle-flake plan: first poll never reaches the browser and completes with pre-registration state only after the server saw /sw.js and /rejected-beacon, the bound fires at the second poll invocation with no later merge possible, and the beacon response stays open — the logged red signature is forced deterministically and the test is red on the unfixed head as the criterion-1 record
```

Accepted against brief criteria 1 and 2, the plan's forcing decisions and the retained red output. The path is a changed test under the installed `src/test-files.ts` rule. No tests were added or deleted, so no new-file justification or deletion ledger applies. The product-fix commit changes no test path and owes no additional trailer.

## Documentation and operations

Read `docs/reference-index.md`, the deploy skill's documented join behavior and the capture contract at the top of `unchanged-output.ts`. No documented behavior changed. No AREA file, index pointer or lesson file is changed by the leaf. The fix preserves the documented refusal/settlement behavior and repairs its tracking. No reusable Nit remains to record as a lesson.

No paid sessions, external mutations, fixture grants or operator actions were needed in review.
