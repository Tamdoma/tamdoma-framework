# Implementation report: pagespeed-lab-pool

Serial-solo run (one unit in the only wave per plan.md), no workers.

## Base, refresh, head

- Opening base: `62a67b1670` (origin/main at plan time); opening head: `2b6783c1d7` (planning test commit).
- Refresh 2026-12-01: fetched origin, rebased onto `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`; no conflict (intervening main commits do not touch the three owned files); test commit replayed as `13fbf18abb`; patch re-verified applying cleanly after the rebase.
- Final base: `15ff5c808d`; committed head: the tip after the product commit below.

## Changed files and reasons

1. `13fbf18abb` `integrations/tests/pagespeed.test.ts` — planning-pass test commit (patch test hunks + criterion cases), unchanged by implement.
2. `ffe3386c99` `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md` — the port applied byte-for-byte from `issues/chart/ownerless-reports/slots/955-port.patch` (`git apply --include` over the two product files). Byte-for-byte evidence: post-image blob ids `5260100053c02dd818e66af6e343cade80b04ccf` (collect.ts) and `209e669c2c926d0e6cb1a61ed6242db76daf0291` (README.md) match the patch's index lines exactly. No deviation, no added code, no new abstraction: the locked-decision means held, so nothing was replaced.

No other file changed; no test written or edited in implement; no `Implementation notes` constraint needed appending (the plan already carried the one calibration note); no lesson found.

## Docs

`integrations/pagespeed/README.md` updated by the port itself (+6 lines, as the plan named). No other doc goes stale: the diff changes collect's internal scheduling only, and no other doc describes it (plan.md's doc audit confirmed at implement: `integrations/docs/*` cover the contract, `test-audit-technical-seo/SKILL.md` mentions only doctor/setup).

## Commands and proofs

All on committed head `ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7` over base `15ff5c808d`; all sizes seconds, wall time as logged.

- Criterion 1+2 — `bun test integrations/tests/pagespeed.test.ts -t 'at most six URLs'`: `check pi-proof-c1c2: 0` — maxInFlight exactly 6 over 7 URLs, sameUrlOverlap false, 70 PSI fetches, slots closed.
- Criterion 3 — `-t 'field pass starts before the lab pass ends'`: `check pi-proof-c3: 0` — firstCrux.start before lastPsi.end, both files strict-parsed in shape.
- Criterion 4 lab quota — `-t 'in-flight calls finish'`: `check pi-proof-c4quota: 0` — in-flight chains finished, no new lab call, field pass complete.
- Criterion 4 uniform quota reporting — `-t '429 marks only that API'`: `check pi-proof-c4uniform: 0` — retry waits and quota reporting as designed, field completion assertions green.
- Criterion 4 lab hold — `-t 'a lab hold starts no new URL'`: `check pi-proof-c4labhold: 0` — no new URL, fail after both passes settle, no write after return.
- Criterion 4 field hold — `-t 'a field hold lets the lab pass complete'`: `check pi-proof-c4fieldhold: 0` — lab complete, then collect fails.
- Unchanged-behavior umbrella — `bun test integrations/tests/pagespeed.test.ts` (whole file): `check pi-proof-fullfile: 0` — 52/52 pass, 758 expect() calls, ~3 s.
- `akrogon verify` on the committed head: `verify setup: 0`, `verify cheap: 0`, `verify leaf ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7: green` — receipt written; run `6d03a6db-940f-4959-a978-d67154942760`.

Red-first evidence for the new cases lives in the planning pass (plan.md `## Red evidence`); implement added no test, so no new red proof was due.

## Known limitations

None. No criterion unverified; no paid or live calls involved (all proofs stubbed fetch over recorded responses, per the design interpretation). No merge_checks run — the land run owns them.

## Handoff note

The design's door note: the main checkout's three files were stashed at handoff (`git stash push` naming them), so nothing of the port waits in the main checkout for the autostash to restore.

## check.fix round 1 (2026-12-01): F1 repair

Finding: review-B.md F1 — a PSI retry still sleeping when a sibling exhausts its 429 ladder fired a new request after the quota stop, consuming quota and overwriting the slot with `measured` (criteria 3 and 4). Reproduced by B's probe `check-review-b-psi-retry-after-quota` and confirmed red by A's reproduction `check fix-red-repro: 1` (`slotCalls(about mobile)` expected 1, received 2) on head `ffe3386c99`.

Repair commits:

- `171c6989a4` reproduction test committed first, red on the unfixed head: `a retry waiting when quota exhausts starts no new request and its slot stays resumable` — deterministic orchestration (FIFO-ordered first responses, the second 10 s sleep gated until url1's ladder exhausts, gate released after a 100 ms real-time wait). `Test-Change:` trailer cites B's probe as the realistic source. One helper addition: `installRuntime` accepts an optional `sleepImpl`, additive only.
- `a7a00d8e6c` product fix: `callApi` accepts an optional `stopRetry` predicate consulted before every retry fetch (`attempt > 0`); the lab pool passes `() => quotaHit`. A waking retry ends as quota without a new request; in-flight responses and the CrUX pass are untouched (CrUX passes no predicate). First fetches need no check — they are atomic with the worker's own `quotaHit` check in the same microtask. README amended: the stop trigger is exhausted retries, a waiting retry is never sent, and a retried-success 429 does not stop the pass.

Proof after repair, all on head `a7a00d8e6ce7f3ee69d0ac6e3e6ac22a2a8444a6` over base `15ff5c808d`:

- Reproduction green: `check fix-green-repro: 0` (195 ms).
- Whole file green: `check fix-fullfile: 0` — 53/53 pass, ~2.7 s.
- Criterion proofs rerun: `check fix-proof-c1c2: 0`, `check fix-proof-c3: 0`, `check fix-proof-c4quota: 0`, `check fix-proof-c4uniform: 0`, `check fix-proof-c4labhold: 0`, `check fix-proof-c4fieldhold: 0`.
- `akrogon verify` on the committed head: `verify cheap: 0`, `verify leaf a7a00d8e6ce7f3ee69d0ac6e3e6ac22a2a8444a6: green` — receipt written; run `2a90bb9b-23a3-4144-8952-a1d66596dbde`.

Refresh: branch already based on current origin/main `15ff5c808d` at both refresh points; no rebase moves. No proof-command correction; no criterion unverified.

## check.fix round 2 (2026-12-01): F1 round-2 repair

Finding: review-B.md round-2 F1 — the round-1 fix published `quotaHit` in the worker continuation, two microtask ticks after the terminal 429 was classified inside `callApi`; a sibling retry waking in that window read the stop unset and fired (B's same-turn probe `check-review-b-same-turn-quota`). F2 (test-timing defect) was repaired by B in `8dea7769a9` and is preserved.

Repair commits:

- `3eff52a969` reproduction test committed first, red on the then-current head (`a7a00d8e6c` + B's F2 fix): `a retry resuming in the quota-classification turn starts no new request` — deterministic orchestration with no wall-clock dependence: url1's terminal 429 body read and url2's retry sleep are each held on a test promise, then resolved in one synchronous pair (text first, gate second), placing url2's wake inside the classification turn before the worker continuation could publish. Red evidence: `slotCalls(about mobile)` expected 1, received 2. `Test-Change:` trailer cites B's same-turn probe.
- `012ff8f4fa` product fix: `callApi` takes a `QuotaStop` object (`isStopped`, `publish`); the terminal-429 branch publishes inside the classifying continuation itself, so the stop is set before any continuation that follows classification can run — no interleaving can reopen the window. `runPsiSlot` and the pool thread the object; CrUX passes none. The same commit finalizes the reproduction's expectations for url3: its instant mobile completes inside the held window, making its desktop first fetch legitimately in flight at the stop — it finishes (measured, 1 fetch) while its retry must not fire; the trailer records that the defect's red was reproduced with `publish` removed (url2 mobile 2 vs 1).

Proof after repair, all on head `012ff8f4fab27bf4ac3f0e9b6b368ea16e21ef8f` over base `15ff5c808d`:

- Same-turn reproduction green: `check fix2-proof-sameturn: 0`.
- B's F2-corrected case green: `check fix2-proof-gated: 0`.
- Whole file green: `check fix2-proof-fullfile: 0` — 54/54 pass, ~3.5 s.
- Criterion proofs rerun: `check fix2-proof-c1c2: 0`, `check fix2-proof-c3: 0`, `check fix2-proof-c4quota: 0`, `check fix2-proof-c4uniform: 0`, `check fix2-proof-c4labhold: 0`, `check fix2-proof-c4fieldhold: 0`.
- `akrogon verify` on the committed head: `verify cheap: 0`, `verify leaf 012ff8f4fab27bf4ac3f0e9b6b368ea16e21ef8f: green` — receipt written; run `21cddf3a-a693-4421-bddf-792d96f84f0a`.

Refresh: branch already based on current origin/main `15ff5c808d` at both refresh points; no rebase moves. No workers (single interdependent unit, A wrote the tests). No proof-command correction; no criterion unverified.

## check.fix round 3 (2026-12-01): red merge exit, reproducing command green

Red-merge record (from `review-B.md`): merge run `f6d466b8-2969-4987-937c-4091fed3d16d`, attempt `df83d00e-c639-4006-bef7-015855df6606`, rejected top `f3e8361c1ab4aa635c19680e776c86404521b969`, land base `23162c44c96739942bba14afff98dd7305821a87`. The recorded failing output: `bun run framework:verify` reported a 5000 ms timeout in `recorded cadence chain replay (criterion 7) > the recorded proposal commits through the real engine and real ledger consumers`.

Reproducing command (narrowest, per B's record): `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts -t 'the recorded proposal commits through the real engine and real ledger consumers'`.

- B already ran it on the rejected head green (353 ms, `check-review-b-merge-red-cadence-test`); A reran it in this pass on the same head: `check fix3-repro-cadence: 0` — 1 pass, 395 ms. Green again: no repair needed per the red-merge rule.
- The merge-red cause is main-caused, confirmed by B: the cadence test's flake in the full suite plus a pre-existing dispatcher defect (`rerun-named-failures.ts` discards `test:drip-cadence` because of its `&&` setup steps, unchanged from the land base — `package.json:148`). Neither is in this leaf's diff (three pagespeed files only, confirmed by B's range-diff). The dispatcher defect is a main repair outside this leaf, per B's judgment.

No commits this round (green reproducing command, no repair). Proof on the rebased head `f3e8361c1ab4aa635c19680e776c86404521b969` over base `23162c44c96739942bba14afff98dd7305821a87`:

- Whole file green: `check fix3-proof-fullfile: 0` — 54/54.
- Criterion proofs rerun: `check fix3-proof-c1c2: 0`, `check fix3-proof-c3: 0`, `check fix3-proof-c4quota: 0`, `check fix3-proof-c4uniform: 0`, `check fix3-proof-c4labhold: 0`, `check fix3-proof-c4fieldhold: 0`; regression cases `check fix3-proof-sameturn: 0`, `check fix3-proof-gated: 0`.
- `akrogon verify` on the committed head: `verify cheap: 0`, `verify leaf f3e8361c1ab4aa635c19680e776c86404521b969: green` — receipt written; run `33d2a1cf-b489-4c45-97fc-b7b3723e6397`.

Refresh: the opening refresh found HEAD already the land-rebased top `f3e8361c` over `23162c44c9` (the land run's rebase had replayed all seven commits unchanged); a second `git fetch` confirmed origin/main unchanged during this pass. Prior reviewed base `15ff5c808d`, prior reviewed head `012ff8f4fa`; handed-off base `23162c44c9`, handed-off head `f3e8361c1a` (replay-rebased, no content change).
