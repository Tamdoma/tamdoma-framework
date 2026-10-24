# Withdrawn handback offer

## Question

Q1. When a worker's own transcript holds a `deferred_tools_delta` whose `removedNames` contains `SubagentHandback`, what offer signal is it, and how does it combine with other signals (including a delta that both adds and removes the name)?

Q2. How does a run already stuck on this case (stop events frozen with offer `offered`, children recorded `suspended`, as on dr-v-wellness content-review) reach a close the completion checks accept: by recheck re-resolving frozen offers from the same transcripts under the corrected rule, or only by new stops (resume the child, then the parent) judged under the corrected rule?

### Carries

- Lock, resumed-agent-completion/forks/refused-handback.md Taken: a refused SubagentHandback result is `not-offered`; latest own signal wins; matched on harness fields, never wording.
- Lock, completion-evidence-gate: a worker never offered SubagentHandback is not held to a handback; unfinished work is still refused.
- Code at main bdf91be0b: `effort-evidence.ts` `offerSignal` reads only `addedNames`; `resolveHandbackOffer` keeps the latest own signal and returns `unknown` for unattributed signal-shaped entries; `recheck-completion.ts` judges the stop "on the offer resolution frozen on its event"; `hook-state-tracking.ts` `evaluateAgentStopBefore` counts only child terminal stops recorded before the parent stop.
- No real transcript with a non-empty `removedNames` exists on this machine (rg over ~/.claude/projects, 2026-10-21); the delta shape is the one quoted in #342.

## Findings

Blind notes: [B](../slots/withdrawn-offer-B.md), [C](../slots/withdrawn-offer-C.md); merged: [withdrawn-offer-merged](../slots/withdrawn-offer-merged.md); rebuttals: [B](../slots/withdrawn-offer-rebuttal-B.md), [C](../slots/withdrawn-offer-rebuttal-C.md).

- Research Q1: better-than-training, `.claude/hooks/infrastructure/effort-evidence.ts` `offerSignal` and `resolveHandbackOffer` at main bdf91be0b, read 2026-10-21: only `addedNames` is read; unattributed signal-shaped entries resolve `unknown` with an early return. Lock refused-handback Taken: harness fields, latest own signal wins. Changed: the removal signal is placed inside `offerSignal` so attribution still applies (A,B,C).
- Research Q2: better-than-training, `.claude/hooks/scripts/recheck-completion.ts` `replaySuspended` judges the offer frozen on the stop event; `hook-state-tracking.ts` `evaluateAgentStopBefore` reads child stored outcomes before the parent stop, read 2026-10-21. Changed: recovery uses new stops only (A,B,C).
- No real transcript with SubagentHandback in `removedNames` on this machine (rg over ~/.claude/projects, 2026-10-21); the shape for that tool is the one quoted in #342.
- Research after rebuttals (A, better-than-training, real harness transcript `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7194f47b-fb9f-44af-a3f4-69ad45589a59.jsonl`, read 2026-10-21): one tool traced through `deferred_tools_delta` attachments shows add in `addedNames` (2026-10-16T11:09:10Z), removal in `removedNames` alone (14:36:29Z), and re-add in both `readdedNames` and `addedNames` (2026-10-18T12:24:18Z). So a re-add is caught by the existing `addedNames` read, and observed add/remove lists are disjoint. Same delta fields as the fixture in `fork-terminal-stop.test.ts`. Changed: the both-names case stays unobserved; the leaf fixture copies the real field set.

## Taken

A's pick (autopilot, 2026-10-21): 1a 2a.

1a: A `deferred_tools_delta` in the worker's own transcript whose `removedNames` array contains `SubagentHandback` is a `not-offered` signal, returned from `offerSignal` so the existing attribution rule applies (an unattributed one stays `unknown`). Latest own signal wins: a later addition, call or refused result changes it again. A delta with the name in both `addedNames` and `removedNames` is `offered`. A delta whose `removedNames` is missing, not an array, or names only other tools is no signal. Reason: the harness's own field-level evidence, the same class the refused-handback lock accepts, and it removes the whole offered-never-called-withdrawn class. Both-names as `offered` never excuses a handback (a recorded one satisfies it) and stays replaceable by a later signal. Rejected: 1b both-names as a new ambiguous state (adds a fourth state for an unobserved case); removal permanent over later signals; removal wins inside a both-names delta (could excuse a live obligation); removal only when no call was attempted (latest-signal order already covers it); wording match. Standing dissent B: both-names should stay ambiguous until the harness contract on overlap is known, and a real harness transcript should be obtained before claiming the lifecycle works.

2a: Already-stuck runs close only through new stops judged under the corrected rule: resume each affected child, confirm its terminal stop in the ledger, then each affected ancestor bottom-up, then `recheck-completion`. Frozen stop events and offers are never re-resolved or edited. Reason: stop events are recorded verdicts and `resolveHandbackOffer` has no as-of bound. Cost: one resume per affected child and per ancestor, more if the harness re-offers on resume (B). Rejected: 2b recheck re-resolving frozen offers; recursive reclassification without new stops; hand-editing the ledger.
