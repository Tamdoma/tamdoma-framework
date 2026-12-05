# Does #795 still need a leaf?

## Question

1. The door's read-only charting proof already ran framework main's `runApply` on Buffalo's live container with every write refused, and it read back clean. What happens to #795's remaining live clause? (1a) No leaf: the proof is the evidence, #795 closes at the handoff review with it under signpost 1a ("a report main already satisfies closes at the handoff review with evidence"), and the chart ends `Closed`. (1b) A lifecycle leaf reruns the same guarded readback and commits an anonymized replay test (synthetic IDs, real response shape) into `SK/test/apply-gtm-api.test.ts`, so its branch is not empty (C's M6a'). (1c) A lifecycle leaf commits Buffalo's three deliverable files, an integrations fixture and the GET recording with a replay test (C's M6a).

### Carries

- Lock: forks/seed-795.md `## Taken` (decision #795, Done when: "the framework ships the reference code below (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean"). The seed's non-blocking finding names readings R2 and R1.
- Reading R2 taken as A's under autopilot: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/forks/live-clause.md `## Taken` (the 2026-11-20 reference publish of version 10 counts; the framework copy must read Buffalo's live container back clean).
- Signposts (forks/signposts.md `## Taken`): 1a, 3a, 4a, 5a limits (1) only the approved Buffalo readback, no publish or GA4 change; (3) no client content enters framework fixtures; (5) GitHub closes with a comment allowed. Needs N5 and the N5 grant (buffalo-live-readback approved 2026-12-03).
- Map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/slots/map-merged.md M6, F4, P1-P3; map-rebuttal-B.md M6 and P1; map-rebuttal-C.md M6 (akrogon `src/phase.ts` `requireNonEmpty` refuses an empty leaf branch at `check.review`).
- Earlier base: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/leaves/buffalo-live-readback/ (brief, design, readiness).
- Charting proof observed 2026-12-03 by the door, framework main 7277b65be1, logs in /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-live-readback/direct/: `check-google-access.ts` access ok (`preflight.log`); `guard.ts` (`createGoogleClient` then `runApply` with POST and DELETE refused before sending) on a temp copy of Buffalo's three saved files returned `run: readback-only`, live version 10, `matched: true`, no content differences, no key event missing, seven GETs and no write attempted (`guard.log`); the analytics tests on main pass 440/0 and both self-tests pass (`tests-tail.log`). GitHub #795 is open, owned only by this chart.

## Findings

Notes: slots/leaf-commit-A.md, -B.md, -C.md (blind), merged in slots/leaf-commit-merged.md, rebuttals slots/leaf-commit-rebuttal-B.md and -C.md (2026-12-03).

Research: better-than-training · door charting proof, direct/guard.ts and direct/guard.log (2026-12-03T20:50Z, main 7277b65be1) · main's `runApply` read GTM-WM22RG2N back `readback-only`, live 10, `matched: true`, with every non-GET refused · the leaf's live act is already done; this turned the fork from "what does the leaf commit" into "does a leaf remain" (A,B,C).

Research: better-than-training · akrogon `src/phase.ts` `requireNonEmpty` (A,B,C) · a zero-commit leaf cannot reach `check.review` · rules out a leaf that only runs the readback.

Research: better-than-training · `SK/test/apply-gtm-api.test.ts` "a rerun after a successful publish only reads back" and the Google-style storage tests (A,B,C) · 1b's replay test would duplicate them and has no red-first step (B).

- B rebuttal 1 (adopted): `runApply` itself writes `outputs.json`; the live run did write it into the temp copy. The CLI adds only argument parsing, the pre-credential `outputs.json` removal, the run summary and the api-log append, and the limits say so.
- B rebuttal 2 and C rebuttal (adopted): the temp copy was kept, so `verify-analytics-apply.js` ran on the live `outputs.json` with no second live call.
- C pitfall 1 (adopted): the repo gates ran. `skills:typecheck` and `hooks:typecheck` exit 0. `hooks:verify` is red: `hooks:selftest` 6241 pass, 11 fail, all in `csp-spine.test.ts` (`SITEMAP_FINALIZER_STALE`), `deferred-gates-enable.test.ts` (same finalizer check) and `test-run-isolation*.test.ts`. A retry of those four files alone reproduces them; the working tree is clean outside `issues/`. None touches the analytics skill. Kept in direct/hooks-verify-red.log.

## Charting proofs

1. Read-only access. Command: `bun --env-file=<framework root>/.env .claude/skills/arch-create-analytics-config/scripts/check-google-access.ts --gtm-container GTM-WM22RG2N --ga4-property 423666683 --ga4-measurement G-XT58L4S378`. Identity: the Google account behind the framework `.env` `GOOGLE_OAUTH_REFRESH_TOKEN` (value not read). Version: main 7277b65be1. Date: 2026-12-03. Result: exit 0, `access: ok`, container and stream found (direct/preflight.log). Cleanup: none needed, reads only. Limits: proves read access and scopes, not a write.
2. Guarded live readback. Command: `bun --env-file=<framework root>/.env direct/guard.ts <temp copy of Buffalo's analytics-apply-branch.json, gtm-container-import.json, gtm-desired-state.json> <Buffalo .spec/shared/business/integrations/google-analytics.yaml>`; `guard.ts` builds `createGoogleClient()` (token refresh inside it), then runs `runApply` with a client that forwards GET and throws `GUARD_WRITE_REFUSED` on POST and DELETE before sending. Identity and version as in 1. Date: 2026-12-03T20:50:02Z. Result: exit 0, `run: readback-only`, published 10, live 10, `content_differences: []`, `key_events_missing: []`, `matched: true`, seven 200 GETs, no write attempted (direct/guard.log). Cleanup: none on Google; the temp copy stays in the session scratchpad only, outside the repo. Limits: the CLI wrapper's argument parsing, early `outputs.json` removal, run summary and api-log append were not run live (covered by `SK/test/` tests); reading R1, a publish by the framework copy, was not run (outside the grant, 5a limit 1).
3. Apply gate on the live output. Command: `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --deliverable-dir <the temp copy from 2, plus Buffalo's analytics-config.yaml>`. Date: 2026-12-03. Result: exit 0, `gtm-container-import: ok`, `analytics-apply-output: ok` (direct/apply-gate.log). Cleanup: none. Limits: local gate only.
4. Tests and gates on main 7277b65be1, 2026-12-03: the analytics `SK/test/` and the three hooks tests 440 pass, 0 fail (direct/tests-tail.log); `verify-gtm-import.js` and `verify-analytics-apply.js` self-tests pass; `skills:typecheck`, `hooks:typecheck` exit 0; `hooks:verify` red on 11 unrelated cases (Findings).

## Taken

A's pick under Full autopilot, 2026-12-03: 1a. Not operator words.

No leaf. #795 closes at this chart's handoff review with the charting proofs above as evidence, and the chart ends `Closed`. Decided by signpost 1a ("a report main already satisfies closes at the handoff review with evidence") and the operator's "No stacking code on top of code": every Done-when part holds on main under reading R2, so a leaf could only add a commit to pass `requireNonEmpty`. Rejected: 1b (duplicates existing tests, no red-first step, scrubbing risks client data, repeats a live call), 1c (breaks 5a limit 3). Supersedes A's earlier 2a in analytics-port/forks/live-clause.md (#795 closes when a framework live readback lands): the readback ran at charting, so no leaf carries it.

Binding for the close: the comment states R2 as A's reading and names R1 as not run; cites main 7277b65be1 and the date; cites only identifiers already in #795; says the report's Open items not delivered by analytics-apply-port stay open as stated; names the unrelated `hooks:verify` red. `akrogon pack` runs before `Closed`.

Consultant dissent standing: none (A,B,C hold 1a).
