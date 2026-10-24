# Merged notes: withdrawn-offer

Sources: withdrawn-offer-B.md, withdrawn-offer-C.md, A's own reading of main bdf91be0b (2026-10-21).

## Q1 removal signal

- Removal-only delta with SubagentHandback in `removedNames` is `not-offered`, returned from `offerSignal` so the attribution loop still applies; latest own signal wins (later add, call or refused result) (A,B,C). Guard `removedNames` with the same `Array.isArray` check as `addedNames` (C). A delta removing only other tools is no signal (B,C).
- Both-names delta: `offered` (A,C) vs `unknown` (B). For `offered`: a recorded handback still satisfies it and a later own signal can still change it; `unknown` returns early from `resolveHandbackOffer` and suspends permanently even with a handback on the ledger (C, `evaluateAgentStopBefore`). For `unknown`: contradictory evidence should not assert availability (B). No observed instance (carries).
- Rejected: removal permanent over later signals; removal wins inside a both-names delta; wording match; exempting resumed children (A,B,C).
- Evidence: `effort-evidence.ts` `offerSignal`, `resolveHandbackOffer`; refused-handback Taken; seed #342 delta shape (A,B,C).
- Pitfalls: unattributed removal must stay `unknown`, removed by signalling inside `offerSignal` (B,C); add→remove→add and add→remove→call→refused sequences, removed by tests of those orders (B); fixture built from the seed's quoted shape, labelled seed-shaped since no real transcript exists here (B,C).
- Open: real harness transcript (B wants one before handoff; C accepts a labelled seed-shaped fixture); distinct `detail` text for withdrawal vs countermand vs refusal (C).

## Q2 stuck runs

- New stops only, frozen events and offers kept: resume each affected child, confirm its terminal stop in the ledger, then resume the parent, then `recheck-completion` (A,B,C).
- Rejected: recheck re-resolving frozen offers (whole-transcript read has no as-of bound, and child stored outcomes would still be suspended) (A,B,C); recursive reclassification without new stops; hand-editing ledger (A,B,C).
- Cost: two extra agent turns; a dead session gets no close path from this pick (B,C).
- Pitfalls: parent resumed before child terminal records another suspended stop, removed by ordering (B,C); harness may re-add the tool on resume, removed by a resume prompt telling the child to hand back if offered (C); consumer needs the framework update before resuming (C).
- Open: is dr-v-wellness still resumable, and is dead-session recovery in scope (B,C); resolver version stamp on frozen offers (C).
