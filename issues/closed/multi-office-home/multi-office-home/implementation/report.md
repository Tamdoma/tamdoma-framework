---
slug: multi-office-home
phase: implement
slot: A
date: 2026-11-19
base: a8cf0aa879f53ae39a8791b62cfa6dd5e9843953
head: fc2a096cde726c5ceca733175c2392df9169f47d
mode: subagents, wave 1 with two units
---

# Implementation report: multi-office-home

## Refreshes

1. Start of pass: fetch + rebase onto `origin/main`, branch already current. Base `1b553644e`, head `f874bcf9a`.
2. After the last unit: base `1b553644e` -> `a8cf0aa87`, head `eb4fd0c6f` -> `fc2a096cd`. Clean rebase, no conflict.

## Commits (on the lane after the last rebase)

- `test(ia-spine): three-office / may hold one office landing [mo-c1]`: planning test, `Test-Change` trailer.
- `fix(arch-create-ia): / may hold one office landing beside home at any office count`: U1, worker commit `76b43f909`.
- `docs(arch-create-ia): / may hold one office landing on a multi-office site`: U2, worker commit `4e53b5e18`.
- `docs(arch-create-ia): example Decisions line cites an operator record`: A's one-line repair to U2 (below).

## Changed files and reasons

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (U1, D1, D2): `sharingAllowed` takes the entry. A new branch accepts `/` + `gbp_landing_page` + exactly `home` and one `city/*`. The `city/*` regex is now a local `isCity` shared by `cityPages` and the new branch. The existing branches are unchanged.
- `.claude/skills/arch-create-ia/kit/contracts.md` (U2, D4): a new Local bullet holds the `/` landing rule, the Decisions record and an example line. Keyword Cells says `/` holds the landing cell when it is also an office's landing page.
- A's repair: U2's example line said Buffalo's live landing URL in the records is `/`. The recorded Buffalo records list `/locations/buffalo-ny` as live, and #704 was an operator decision. The example now cites an operator record (`goals/homepage-buffalo.md`).
- No other doc is affected (plan D5).

## Proof (all on head `fc2a096cd` unless stated)

| Criterion | Command | Result |
|-----------|---------|--------|
| 1 | `akrogon run-check --name mo-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "mo-c1"` | 1 pass. `check mo-c1: 0 .../implementation/check-mo-c1-1795056082401-3628115.log` |
| 1, deliberate break | The route test was dropped from the D1 branch temporarily, then restored with `git checkout` | Red at `ia-spine.test.ts:2699` (`offRoot`): `check break-route-real: 1 .../implementation/check-break-route-real-1795056107275-3637121.log` |
| 2 | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | 132 pass, 0 fail, 18.1 s. `check ia-spine: 0 .../implementation/check-ia-spine-1795056100683-3628399.log` |
| 2, recordings unchanged | `akrogon run-check --name ia-recordings-unchanged -- sh -c 'git diff --exit-code "$AKROGON_BASE" -- .claude/hooks/tests/fixtures/ia-spine && echo unchanged'` | `unchanged`. `check ia-recordings-unchanged: 0 .../implementation/check-ia-recordings-unchanged-1795056100937-3636542.log` |
| 3 | Read by the reviewing seat: `contracts.md` Patterns per Scope Local, line 87, and Keyword Cells, line 230 | Not run. A reading criterion |
| checks | `akrogon verify` | `verify leaf fc2a096cde726c5ceca733175c2392df9169f47d: green`, 24 s |

Worker runs (on the worker commits before the pick):
- U1: red before the edit, `check u1-mo-c1-red: 1 ...check-u1-mo-c1-red-1795056010894-3607400.log`. Then `u1-mo-c1: 0`, `u1-ia-spine: 0` (132 pass), `u1-lint: 0`, `u1-typecheck: 0`. Logs in `implementation/`.
- U2: `check u2-diff: 0 ...check-u2-diff-1795056021546-3609401.log` (one file changed).
- After the U1 pick: `check pick-u1-mo-c1: 0 ...check-pick-u1-mo-c1-1795056066033-3624060.log`.

## Known limitations

- The older single-city-key `home` + `city/<c>` branch still accepts that pair on any route (D2, brief: every other rule unchanged).
- No script checks the business records or an operator record before `/` holds an office landing (D7, held dissent C).

## Unverified criteria

- Criterion 3 is a reading criterion for the reviewing seat.
- That a later IA run writes the Decisions line stays unproven until the Buffalo IA rerun, the operator's call.

No grants, no paid or live calls, no test edits after planning.
