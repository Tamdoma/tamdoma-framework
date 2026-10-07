# accepted-residue merged round (A + B)

Sources: A research (skill-completion.ts:140-190, advance-phase.ts:479-485), B blind round slots/accepted-residue-B.md.

Key fact (A,B): a residue log skips verification gates (skill-completion.ts:156-160), so accepting residue never means gates passed.

## Q1 · May operator acceptance make named unfinished work count as settled?
- 1a (recommended, A,B) Yes, as a separate "accepted residue" outcome scoped to the named obligations, attempt, artifact revision, operator words verbatim, reason, date. Recorded by the orchestrator through the one guarded operator-decision script. Original failure, omitted work and cost stay visible. Cost: consumers must tell completed, accepted and retired apart.
- 1b (A,B) No; rerun until complete.

## Q2 · Which failures can be accepted?
- 2a (B recommended) Worker-reported residue only. HALT, Skill failure, context-delivery failure, failed verification, effort problems keep their own paths; skipped gates run before close; existing audit finding waivers (test-audit-design-impeccable SKILL.md:145-148) cover some quality findings. Cost: a wrong or false-positive gate still blocks until repaired.
- 2b (A recommended) Also a separately named failed quality gate or quality HALT, naming the failed check and affected obligations. Never acceptable: contract errors, missing required downstream inputs, missing evidence of what ran, context-delivery, execution and effort failures. Cost: needs a reliable split between quality verdict and broken contract; repairs_with gates must carry accepted repair obligations next to the original envelope, never an emptied envelope (advance-phase.ts:363-388); L02 criterion 9 revised for that.
  - A reason: known verifier false positives exist today (verifier-boundaries #166, #170; split-phase-gates will switch 16 gates on). Under 2a every false positive blocks the walk until a framework fix lands; the operator stated a preference for freedom with recorded decisions (selection Taken).

## Q3 · Does recording acceptance also try to advance?
- 3a (recommended, A,B) Record and, in the same checked operation, attempt the transition the phase category allows; report what still blocks. Ordinary phases need a new completion route since advance-phase.ts:481-482 refuses them today.
- 3b (B) Record only; separate instruction closes.

## Pitfalls (A,B)
Never delete failure_evidence, rewrite Coverage to complete, clear all signals or fake a success. Accepting one unit never accepts siblings or excluded variants. Old decisions void after re-entry or changed artifacts. Idempotent under concurrent accept/close/completion and reconciliation.

## Challenge check
- Q2 disagreement: B recommends 2a (narrow first), A recommends 2b (false positives are real today).
