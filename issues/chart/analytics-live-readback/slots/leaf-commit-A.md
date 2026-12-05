# Slot A notes: leaf-commit

## Pick: 1a, no leaf; close #795 at the handoff review with the charting proof

Reason: the leaf's whole live act has already happened, by the same code (main's `runApply`), the same identity (framework `.env` keys), the same target (GTM-WM22RG2N, property 423666683) and the same write refusal the draft leaf named. It returned `readback-only`, version 10, `matched: true`, seven GETs, no write. The decision's three Done-when parts now hold on main under reading R2: the port landed (issues/closed/analytics-apply-port), the tests and self-tests pass (440/0), and the live readback is clean. Signpost 1a says a report main already satisfies closes at the handoff review with evidence. Cost: the evidence lives in the chart (`direct/guard.log`), not in a committed test; reading R1 (the framework copy itself publishes) stays unmet and is named in the close comment and pass-end line, since a publish is outside the grant (5a limit 1).

## Rejected

- 1b: the replay test would exist only to make the branch non-empty. `SK/test/apply-gtm-api.test.ts` "a rerun after a successful publish only reads back" already proves `readback-only`, `matched: true` and zero writes on the stateful fake, so a synthetic replay duplicates it (standing design: no vanity tests; delete duplicates). It also repeats a live call that already ran.
- 1c: commits Buffalo's deliverables and container content into framework fixtures, against 5a limit 3.

## Evidence

- better-than-training · door charting proof 2026-12-03T20:50Z, main 7277b65be1, `direct/guard.ts`, `direct/guard.log` · readback-only, live 10, matched, no write attempted.
- better-than-training · `apply-gtm-api.ts` `runApply` (main) · it removes and rewrites `outputs.json` itself; the CLI block only parses `--deliverable-dir`, `--integrations-path`, `--blueprint`, then calls `runApply`, so the unguarded CLI run adds no live property (P3).
- better-than-training · `google-api/index.ts` `createGoogleClient` · the token refresh runs inside `createGoogleClient` before the wrapper exists, so the guard does not block its own login (P2).
- better-than-training · akrogon `src/phase.ts` `requireNonEmpty` · an empty leaf branch cannot reach `check.review` (C's M6 point), so "a leaf that commits nothing" is not an option.
- better-than-training · `SK/test/apply-gtm-api.test.ts` "a rerun after a successful publish only reads back".

## Pitfalls

- `ensureKeyEvents` POSTs a missing key event before the plan (P1): removed, the guard refused every non-GET and none was attempted; both key-event lists were GETs returning 200.
- A close that overclaims: removed by a close comment that states R2, cites the proof log facts (no client content beyond the IDs already in the report) and names R1 as not run.
- Live drift after close: not a Done-when property; the Done-when asks one clean readback, not a standing monitor.

## Question the fork does not ask

None material. The close comment's wording is A's at the handoff review.
