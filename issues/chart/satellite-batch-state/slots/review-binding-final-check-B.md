# Final-shape check B: review-binding (round of 2026-11-24)

Four problems. R4 [corr] says what it must and matches the code. Paths are under `.claude/`. Facts marked (agent) came from my lookup agent and I did not re-read them.

## P1. R3 [corr B D6, C 2] makes two harnesses fail: they run prep and skip the review

- `workflow/scripts/run-satellite-update-replay.ts` dispatches `content-prep` (its objective names `prepare-briefs.ts`), then calls `advanceOrdinary(ctx, 'content-review', 'content-verify')` with no review session, on the first leg and on the update leg. It then runs `verify-network.ts`.
- `workflow/scripts/run-satellite-cadence-capture.ts` does the same on its update leg. Its first leg runs a real review session.
- Under R3, prep creates an empty record in those runs. No seal runs. R4's reader then returns every page as due at verify and at the build.
- Before this correction the fixtures held no record, so the reader returned "no record" and the harnesses were untouched.
- Evidence: better-than-training, repo code, 2026-11-24. Both scripts (the `content-prep` dispatch blocks and the `advanceOrdinary` calls around `content-review`).
- Consequence if built as written: the update replay fails at verify on both legs. The cadence capture fails on its update leg, after its paid first leg has run.
- Correction: R3 names both harnesses as part of the change. Each skipped review either becomes a real review or the harness runs the seal for it. R8 has no proof for this today.

## P2. R3: "the seal refuses when the file is absent" stops reviews on walks that never run prep

- `workspaces/seo/satellite-network/runbook.md` sends copy, body and claim defects to an entry at `content-review`. Both dilutor swap flows re-enter there too (agent). `content-review` is a declared entry phase. Prep does not run on those walks.
- A network that has not passed `content-prep` since the change holds no record. The seal is the last line of the lane's Exit (R2). If its refusal is a failing exit, the review cannot finish on that network.
- Evidence: better-than-training, repo text, 2026-11-24. `runbook.md` (the rework entry table). Operator, lock 8a.
- Consequence if built as written: every existing network loses the `content-review` rework route until a walk from `content-prep` runs. That applies the rule to old networks, against lock 8a.
- Correction: with no record the seal writes nothing, prints the same "no record" line as the reader and exits clean. R8's seal proof changes from "refuses on an absent file" to "writes nothing and exits clean on an absent file".

## P3. R2 [corr B D1]: the second condition cannot be met in today's code

- The condition is "a re-review is dispatched under the phase whose close consumes it". That phase is `content-verify`.
- The phase rule admits a skill only when it equals the phase's `skill` or its single `repairs_with` value (agent: `hooks/infrastructure/phase-actor.ts`). For `content-verify` those are `write-satellite-content` and `write-satellite-batch`. A `write-review-copy` handoff naming `content-verify` is refused (agent: `hooks/infrastructure/enforcement/rules/phase-sequence.ts`).
- The dispatch that works today names `content-review` as a returned-to phase (agent: `hooks/validation/validate-phase-sequence.ts`). An effort failure recorded under that phase does not block the `content-verify` close, because `workflow/scripts/advance-phase.ts` `pendingRefusals` skips failures whose phase is not the closing phase.
- Evidence: better-than-training, repo code, 2026-11-24. `pendingRefusals` read by me. The rest via agent.
- Consequence if built as written: R2 rests on a condition that `forks/review-loop.md` can only meet with a blueprint or rule change. If that fork picks the return dispatch, a blocked re-review's entries let verify pass.
- Correction: R2 states the condition as an open requirement on `forks/review-loop.md`, with its two ways to hold: `content-verify` admits `write-review-copy`, or the verify gate refuses while a review dispatch opened in this phase entry is blocked.

## P4. R7 [corr B D4, C 4]: a recorded path does not pin the brief's content

- `skills/write-satellite-content/scripts/verify-network.ts` writes each repair brief to `briefs/repairs/<slug>.json`, the same path on every round and every cycle, before the repair runs.
- A page assembled with a round-1 repair brief records that path. A later verify run overwrites the file. Until that repair is applied, the recorded path holds a brief the page was not assembled with.
- Evidence: better-than-training, repo code, 2026-11-24. `verify-network.ts` (the `atomicWrite` of the repair brief), `assemble-page.ts` (`dilutor_swap_pending`). Not run.
- Consequence if built as written: when a repair unit fails or never runs, a review edit of that page assembles with the unapplied brief. A swap brief then reports `dilutor_swap_pending`, which the reviewer cannot clear. It fails loudly, not silently. This is the same case I raised against "prefer", limited here to pages repaired before.
- Correction: R7 says the function returns the file now at the recorded path, and names the unapplied-overwrite case as a known refusal. Recording the brief's hash beside the path would turn it into one named error. That is an addition for A to weigh, not a requirement.
- R7 also leaves one thing unsaid: evidence with no recorded brief keeps the page brief, so a page swap-repaired before the change still fails review assembly until it is reassembled.
