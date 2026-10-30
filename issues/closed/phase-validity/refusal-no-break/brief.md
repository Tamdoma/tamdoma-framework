# Brief: refusal-no-break

## What

A Skill dispatch refused by the `handoff-schema` admission rule is blocked with its existing code and block-ledger line and records no hard-break. Hard-breaks already stored with boundary `contract-input` block nothing anywhere a hard-break is judged.

## Why

#486: pretool-skill refused a `write-review-copy` dispatch with `skill-not-allowed-in-phase`. The refusal also recorded a never-acceptable `contract-input` hard-break, which only a completion of that same dispatch, or a same-skill, same-phase one, can replace. The skill can never run in that phase, and its handoff file was later deleted. `advance-phase.ts` refused the content-verify close after its gate passed, and the walk moved again only after a hand edit of `.hook-state.json`.

## Done-criteria

1. A Skill dispatch refused by `handoff-schema` (one schema refusal naming `skill-not-allowed-in-phase`, one `handoff-invalid`) is blocked with its existing code and appends its block-ledger line, and adds no `hard_breaks` fact and no hard-break triage problem (red-first: the base adds both).
2. With a stored `contract-input` hard-break fact and problem for phase P whose handoff file is absent, and otherwise passing close evidence, `advance-phase.ts --from P` advances (red-first: the base refuses naming the triage hard-break).
3. A stored, unreplaced `context-delivery` hard-break for phase P still refuses the same close, and still makes the attempt carrying it not clear for supersession.
4. (B,C) With a stored `contract-input` problem attributed to a clean completed attempt's dispatch, the active blocking report omits it and the attempt still counts clear for supersession; the same seed with boundary `execution` lists the problem and the attempt is not clear.
