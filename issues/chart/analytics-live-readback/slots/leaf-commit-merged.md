# Merged notes: leaf-commit

Sources: leaf-commit-A.md, leaf-commit-B.md, leaf-commit-C.md (blind, 2026-12-03, main 7277b65be1).

## Options

- 1a (A,B,C) No leaf. Close #795 at the handoff review with the door's charting proof; the chart ends `Closed`. Reason: every Done-when part holds on main under R2: port landed (issues/closed/analytics-apply-port), tests pass 440/0 with both self-tests green, guarded readback clean (readback-only, live 10, matched, 7 GETs, 0 writes). Signpost 1a and SKILL.md `## Handoff` ("finds already fixed") give the exit. Cost: no committed replay of real Tag Manager storage; the record is the close comment plus packed `direct/` logs; one seat ran the proof; R1 stays unmet.
- 1b (rejected A,B,C) Anonymized replay leaf. Duplicates "a rerun after a successful publish only reads back" and the likeGoogle storage tests (A,B,C), has no red-first step (B), scrubbing risks leaking client data under 5a(3) (B,C), and repeats a live call (A,B,C). C withdrew its map-stage M6a' now that the proof ran.
- 1c (rejected A,B,C) Commit Buffalo data. Breaks 5a(3).

## Evidence

- direct/guard.log, guard.ts, preflight.log, tests-tail.log (A,B,C).
- akrogon src/phase.ts requireNonEmpty: a zero-commit leaf cannot pass check.review (A,B,C).
- SK/test/apply-gtm-api.test.ts readback-only rerun and Google-style storage tests (A,B,C).
- createGoogleClient refreshes before the guard wraps the client (A,B).

## Pitfalls and removals

- Overclaiming close: the comment states R2 as A's reading, names R1 unmet because a publish is outside 5a(1), cites main 7277b65be1 and the date (A,B,C).
- Client data in the comment: cite only identifiers already in #795 (GTM-WM22RG2N, version 10) and the summary; no account or property numbers, no integrations note text (B,C).
- Gates not logged: run `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run hooks:verify` and `verify-analytics-apply.js` on the guard's outputs.json before the close (C). A adopts it.
- runApply, not the CLI, was run live: recorded in the proof's limits; CLI paths are covered by tests; no unguarded CLI run (A,B,C).
- Unpacked logs: `akrogon pack` before `Closed`, then `akrogon status --reports` into `## Left open` (B,C).
- Proof record: the fork gets a `## Charting proofs` record with command, inputs, identity reference, version, date, result, cleanup, limits (B).

## Open questions

- #795's Open items: the close comment says in one sentence that the items not delivered by analytics-apply-port stay open as stated, out of scope under signpost 2a (B Q3, C Q2). A adopts it.

## Where slots differ

- None on the pick. B and C each add close-evidence steps (above); no slot opposes them.
