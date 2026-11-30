# Intake: capture-sw-settle

## Scope

The dev-cf-workers-deploy capture test "capture rejects naming a registered service worker and settles every handler" (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`) passes on its first run under full merge-verify load, so it stops showing in `akrogon flaky`. Handed as A1 in a two-item list with emdash-start-flakes (A2), under the operator goal "eliminate flaky tests as much as possible".

## Provenance

- Operator: door t1xr message 2026-11-29 (after the 48 h flaky analysis, items A1 and A2)

## Source: operator door message 2026-11-29

"yes, brief B and C on A1 and A2, and then create charts. We need to eliminate flaky tests as much as possible. Full autopilot mode. When you're done, run Akrogon next and notify the Watcher agent (w-framework)."

A1 as the door stated it in the reply the operator answered: "Chart F5 as a flaky-test leaf. It's the only test that keeps repeating." F5: "The deploy test "capture rejects naming a registered service worker and settles every handler" has flaked 5 times since Nov 24, twice in this window. No fix has ever targeted it."

## Agent findings

- Flaky definition used (akrogon `src/flaky.ts` `flips`): a test that failed and then passed on the same tree, the same patch in merge scope, or in the in-run rerun, with no code change.
- Flips of this test (akrogon flips over `issues/verify-runs.jsonl`, read 2026-11-29T14:41Z), all merge scope:
  - 2026-11-24T01:52Z checkout
  - 2026-11-24T19:48Z page-data-derivation
  - 2026-11-25T05:40Z verify-reviews-repairs
  - 2026-11-28T23:31Z variety-pair-carry
  - 2026-11-29T09:41Z motion-frontmatter-out
- Test added 2026-06-11 (7f4f180038). No leaf, chart or seed names it. Its red logs are gone: the five leaves closed and their implementation logs are not on disk or in a readable archive (`akrogon log` answers `nomatch`), so the failure text must be reproduced.
- The test uses the shared lane browser (`sharedCaptureBrowser`), registers a service worker, holds `/hold` open, and then calls `expectNoUnhandledRejection()`. The neighbouring test sets `setTimeout(() => releaseBody(), 5000).unref()` as a timer fallback.
- Week-old fixes (full-suite-load-flakes, merged 2026-11-19; verify-flake-repairs, 2026-11-11) did not touch this file's capture tests.
