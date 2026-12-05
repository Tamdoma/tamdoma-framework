# Blind notes, slot B: leaf-commit (chart analytics-live-readback)

2026-12-03, framework main 7277b65be1, akrogon dbd2bc02cb7c.

## 1. Pick: 1a, no leaf

Reason:
- Every part of the lock's Done-when is now observed on main. The reference code shipped (`issues/closed/analytics-apply-port`, the five removed subroutines are gone, the four new scripts exist). Tests and gates pass (440/0). Under R2 the publish is the 2026-11-20 version 10, and the framework copy read it back clean on 2026-12-03 (`run: readback-only`, live 10, `matched: true`, no differences, no key event missing, seven GETs, no write).
- The chart skill already has the exit: `## Handoff` says a report the chart "finds already fixed" is listed in the review and closed with `akrogon close <owner/repo#n> --by <reason>`. Signpost 1a says the same. No new rule is needed.
- A leaf would change no framework behaviour. 1b and 1c exist only to get past `requireNonEmpty`. A commit written to satisfy a gate is form over function, and the operator's words for this session are "No stacking code on top of code".
- A second live run proves the same property again and spends the grant twice.

Cost:
- No merged commit and no lifecycle review record the readback. The record is the close comment plus the packed `direct/` logs.
- No replay of real Tag Manager storage stays in the test suite.
- The proof was run by the door alone. No second seat ran it.

## 2. Rejected

- 1b (anonymized replay leaf). The existing fake Tag Manager tests already cover the same behaviour: "a rerun after a successful publish only reads back" and "Google reordering parameters, adding defaults and leaving out notSet consent still matches". The new test would pass on main at once, so there is no red-first step. Anonymizing needs a one-off rewrite that must stay consistent across the import file, the desired state, the branch file and seven GET responses. One missed string (the client name inside `form_name`, an account number) breaks 5a limit 3. The leaf also needs a live rerun, and a client-side change to the container before that run fails the leaf for a reason the framework does not own.
- 1c (Buffalo's files, integrations fixture, raw recording). Breaks 5a limit 3 directly: client deliverables in framework fixtures. A and B already held this in the map (M6b). It also has every cost of 1b.

## 3. Evidence

| # | Tier | Source | Date | Says |
|---|------|--------|------|------|
| E1 | Door log, read by B, not re-run | `direct/guard.log`, `direct/guard.ts` | 2026-12-03 | `readback-only`, live 10, `matched: true`, empty differences, seven 200 GETs. The guard wraps the client after `createGoogleClient`, so the token refresh POST is not blocked (P2) and every later non-GET throws before sending. |
| E2 | Door log, not re-run | `direct/preflight.log`, `direct/tests-tail.log` | 2026-12-03 | Access ok, container and stream found. 440 pass, 0 fail. |
| E3 | Source read by B | `SK/scripts/apply-gtm-api.ts` `ensureKeyEvents` call, `ours`, the `readback-only` plan | 2026-12-03 | `ours` needs the signature and an empty `contentDiff`, so `readback-only` on live proves both halves. `ensureKeyEvents` runs first and would POST. The log shows no key event missing, so P1 did not fire. |
| E4 | Source read by B | akrogon `src/phase.ts` `requireNonEmpty` | 2026-12-03 | Throws "Empty leaf branch" at `check.review` and at the batch guard. A zero-commit leaf cannot merge. Confirms C's M6 point. |
| E5 | Process text read by B | chart-issues `SKILL.md` `## Handoff` (close sentence), `## Take` (proof sentence), `## Direct route` | 2026-12-03 | Already-fixed reports close at the review in every mode. "A proof counts only for the property it observed." Direct route is off under autopilot. |
| E6 | Repo state read by B | `issues/closed/analytics-apply-port`, file checks, `git log` on `apply-gtm-api.ts` | 2026-12-03 | Port landed. Main's script has changed since (last 51cec2ccdc, 2026-12-01), so main is no longer byte-identical to Buffalo's copy. The live run still converged, which is the stronger result. |
| E7 | Lock | `forks/seed-795.md` `## Taken`, `analytics-port/forks/live-clause.md` `## Taken` | 2026-11-20, 2026-11-22 | Done-when text. R2 is A's reading, not the operator's. Its 2a says #795 closes only after a framework live readback, which has now happened. |
| E8 | Existing tests, titles read by B | `SK/test/apply-gtm-api.test.ts` | 2026-12-03 | Readback-only rerun and Google-style storage are covered on the fake. |

## 4. Pitfalls and what removes each

- P-a. The close comment is the whole GitHub record. Removed by a reason that states: main SHA, date, container public ID (already in the issue body), `readback-only`, live version 10, `matched: true`, zero writes, and where the logs are.
- P-b. R1 ("the framework copy itself publishes") stays unmet. None of 1a, 1b, 1c meets it, and 5a limit 1 forbids a publish. Removed by naming R2 as A's reading in the close comment and in `## Autopilot` `- closed:`, so the operator can reopen with one line.
- P-c. The proof ran `runApply`, not the CLI entry. The live run did not observe `outputs.json` being written. Removed by recording this in the proof's `limits`. The CLI path is covered by tests ("the CLI applies the same blueprint scope as the import builder", the readback-only run summary). An unguarded CLI run is not needed and should not be added.
- P-d. Main moves before the close. Removed by closing at this handoff review and citing 7277b65be1, not "main".
- P-e. `direct/guard.log` holds Buffalo's GTM account number and GA4 property number, and `issues/chart` is tracked in the framework repo. Low confidence that this matters: these are chart logs, not fixtures, and the issue body already shows the container and measurement IDs. Removed by A checking what `akrogon pack` commits before appending `Closed`.
- P-f. The proof record must exist in the fork (`## Charting proofs`: command, inputs, identity reference, version, date, result, cleanup, limits). Without it the close has no charted evidence. Removed by writing that record before the review.

## 5. Questions the fork does not ask

- Q1. Does the close comment say that the publish half rests on reading R2? I would require it (P-b).
- Q2. Is a real-storage replay test wanted for its own sake, outside #795? My answer is no. If any slot wants it, it is a separate seed with its own outcome, not a reason to keep #795 open.
- Q3. Do #795's listed open items (stale `outputs.json` after a halt, duplicate POST after a timeout, the unmeasured `dest_ga` console import) get recorded anywhere when #795 closes? Signpost 2a keeps them out of this chart. The close comment should say they are not fixed by the close, so they are not read as done.
