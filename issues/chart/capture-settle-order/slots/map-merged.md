# Opening map, merged (A, B; C dropped: pi 403 client_attestation_denied, no map)

HEAD be6bb957cf, 2026-10-30. Sources: map-A.md, map-B.md beside this file.

## Verdicts

- #495 confirmed, narrowed to the "current document load after a previous document loads during goto" case (A,B). Post-fix red runs 35769d81 (10:48Z), 74191bf1 (16:30Z), 07b2d190 (19:39Z) on 2026-10-29, each green on retry, all on SHAs containing 8f093c9246; retained logs show /loaded.txt digest expected, undefined received (B, logs via readLog). The chained-delayed-response case has no flip after the fix (A,B). `akrogon flaky` prints the green end time and counts flips (B).
- #505 confirmed in mechanism (A,B): verdict bound to a hash of every page body, so any repair invalidates it; judge is session work with no memory of earlier verdicts; repairs group by site; writers see the colliding peer passage but not peers' replacements. A written stop exists only in prose (common-boilerplate.md HALT Protocol, two rounds per check per artifact) with no counter in verify or batch code (A,B); b6c428d8e6 removed the per-page limit citing that prose bound (A). No accept or disposition path for residual copy findings (A,B). Consumer counts not reproduced (B).
- #434 partly (A,B): no deleting actor or command found; Write/Edit already confined by validate-fork-scratch.ts (predates the report); Bash is the open lane.

## Charts

1. capture-settle-order (#495) (A,B). Destination: capture settles only after the current document's load and its load-started requests, at both widths, whatever order CDP events reach Node.
2. copy-judgment-convergence (#505) (A,B). Destination: one content-verify cycle reaches acceptance or an explicit operator decision within a bounded number of judged rounds.
3. #434 recorded only (B; A agrees after merge): a guard on shell text (A's draft option) is defeated by variables and expansions and would be form, not function (B F4); no actor identified; reopen when a real deletion trace exists. Recorded in capture-settle-order's INTAKE as handed work recorded only.

Independent; no blocked-by.

## Forks carried into charts

capture-settle-order
- Where "current document loaded" comes from: in-page document.readyState read by the existing pageTask round trip, deleting the event-ordered `loaded` flag (A); or prove the race with a trace first, then pick a document-bound boundary (B Q1/Q2). A's code reading: `loaded` resets only when the document `request` event reached Node before `framenavigated`; a late request leaves `loaded` true from the previous document (hypothesis, untraced).
- Proof: a controlled event-order regression plus the existing named case (A,B); no retries, no widened window, no serialised verify (B R1/R2).
- B: `startedSeq` is written but never read; a request that starts and finishes between quiet checks does not reset quietSince.

copy-judgment-convergence
- Policy: recurring blocking judgment, bounded judgment ending in an operator decision, or advisory judgment with the deterministic floor blocking (A,B).
- Scope: fixed finding set per round vs fresh whole-network review (B Q6; A option b).
- Repair ownership: per-site writers vs one owner per collision group (A,B).
- Carriers before new parts: HALT Protocol bound, operator_dispositions (gate-repairs.ts, today only development-render-verify and rendered_review), verdict findings and repair items (A,B).

## Differences

- #434: A drafted a Bash text guard; B: recorded only. Merged: recorded only.
- #495 proof order: A would pick the readyState fix from code reading; B wants a trace first.
