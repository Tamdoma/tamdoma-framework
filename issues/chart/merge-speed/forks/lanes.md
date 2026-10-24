# Fork: lanes

Question: how is the rest work laid out so core's wall drops?

## Findings

- Core's wall equals rest-a's: 200-209 s in 12 green merge logs, 192 s idle (A,B,C).
- Merge basis: rest lists sum to about 487 s; width 3 floors near 162 s whatever the layout; width 4 near 122 s, where cf-workers-deploy (111-115 s) sets core (C).
- Longest ordered rest work: emdash-kit unit then e2e, about 88.5 s; test:variant-parity 54.3 s (B).
- Options: O1 three lists, mocked waits removed and factory-update moved, about 162/151/161 s (B). O2 four lists, rest-a split in two and test:variant-parity moved, core about 115-131 s (C O1). O3 one list run by a bounded pool, longest first, new runner (A, C O2).
- A pool at equal width saves only scheduling slack; its gain is no hand balancing (C). It adds spawn, failure aggregation and order-pair logic (B).
- Sources: slots/map-*.md, slots/rebut-*.md; framework package.json `framework:verify:rest-*`.

## Taken

O2 (operator, 2026-10-20, "o2"): four rest lists, rest-a split in two and test:variant-parity moved out of rest-b; lists stay hand-kept `bun run --sequential` scripts, no new runner. Reason: the most wall time for a list edit only. The pool's main gain, no hand upkeep, is partial because longest-first ordering needs durations kept by hand or read from logs, and the pool would be machinery needing its own prerequisite leaf (standing design). Operator asked what O3's upkeep means before choosing; answered with `.claude/hooks/scripts/run-verify-stages.ts` (120 lines) as the size reference. A pool stays available if the lists drift again.
