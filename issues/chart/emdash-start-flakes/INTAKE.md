# Intake: emdash-start-flakes

## Scope

The emdash-kit local-dev tests around `startLocalEmDash` (`.claude/skills/dev-build-astro/test/emdash-kit/`, launcher in `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`) pass on their first run under full merge-verify load, so they stop showing in `akrogon flaky`. This reopens the 2026-11-19 emdash-start-deadline fix (chart full-suite-load-flakes), whose named test came back. Handed as A2 with capture-sw-settle (A1), under the operator goal "eliminate flaky tests as much as possible".

## Provenance

- Operator: door t1xr message 2026-11-29 (after the 48 h flaky analysis, items A1 and A2)

## Source: operator door message 2026-11-29

"yes, brief B and C on A1 and A2, and then create charts. We need to eliminate flaky tests as much as possible. Full autopilot mode. When you're done, run Akrogon next and notify the Watcher agent (w-framework)."

A2 as the door stated it in the reply the operator answered: "Reopen the start-up deadline work for F2." F2: "The Nov 19 fix for the local server start-up tests was meant to stop them failing under load. Tests in that same file flaked 5 times on Nov 24 and 25, and once more in this window ("listens on the requested origin…", Nov 28)."

## Agent findings

- Flaky definition used (akrogon `src/flaky.ts` `flips`): failed then passed on the same tree, the same patch in merge scope, or in the in-run rerun.
- emdash-kit flips (all merge scope), before and after emdash-start-deadline merged 2026-11-19T22:22Z (d12017a6a2):
  - 2026-10-27 emdash-test-contracts `(script) test:e2e:emdash-kit`; 2026-10-29 dilutor-rebalance `(unnamed) test:emdash-kit`; 2026-11-03 same-client-accounts `(unnamed) test:emdash-kit`; 2026-11-12 status-facts and pages-public-liveness `(script) test:e2e:emdash-kit`; 2026-11-19T19:27Z proposal-binding-scope "startLocalEmDash resolves after listen on 127.0.0.1 and localhost"
  - after the fix: 2026-11-24T01:09Z section-root-owns-band and 01:52Z checkout "startLocalEmDash rejects at its deadline and leaves no child on the port"; 2026-11-24T18:38Z page-data-derivation `(script) test:e2e:emdash-kit`; 19:48Z page-data-derivation "startLocalEmDash resolves after listen on 127.0.0.1 and localhost"; 2026-11-25T00:56Z contact-forms-take-a-message and 05:48Z unit-verdict-blocks "startLocalEmDash rejects at its deadline and leaves no child on the port"; 2026-11-28T17:44Z pagespeed-cause "startLocalEmDash listens on the requested origin when the project already has a server"
- The flip logs are gone (closed leaves, `akrogon log` answers `nomatch`). The one surviving emdash-kit red log, `issues/open/emdash-static-parity/production-compare/production-compare/implementation/check-verify-1795944611994-115455.log`, is a real red, not a flake: `createFixtureRoot: install failed ... lockfile had changes, but lockfile is frozen` (`@tailwindcss/vite` added), failing all startLocalEmDash cases in ~30-50 ms. It shows the cases share one fixture install path.
- Open leaf production-compare (emdash-static-parity) owns `dev-build-astro/kit/emdash/local-dev.ts` "(a production start beside `startLocalEmDash`, sharing its config writer)"; it merged 2026-11-29T09:50Z per merge-attempts.jsonl.
- Chart full-suite-load-flakes Off route: "A global `--timeout` on all `bun test` scripts: foreclosed by the operator 2026-10-10 (merge-gate load-flakes)."

## Source: operator, door message 2026-12-05 (semi-autopilot)

"when this is done, let's continue charting everything that I owe you from yesterday and before. This time semi-autopilot mode, I only want to focus on singposts, but make them detailed and precise, so I contribute to the pathway of all forks." and, after the handed list was shown, "ok, conitnue"
