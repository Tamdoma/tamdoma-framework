# Brief: phase-capture

## What
One capture entry builds a stage's handoff from the real handoff resolver draft for a named blueprint and phase, adds only operator values recorded with the case, and launches a session only when the draft is RESOLVED. A MISSING or AMBIGUOUS draft stops before launch, naming the unresolved fields (A,B). Recorded upstream artifacts are staged into the consumer before launch. The landing capture script runs its stages through this entry, so any phase of the advertising-landing-page walk, and a website composition phase, can be captured by name through the existing session launcher and consumer (A).

## Why
`capture-landing.ts` hand-builds its handoffs and substituted the campaign brief for `wireframe_path` (`capture-landing.ts:360`, `:405`, `:422`, recorded in `landing/happy/meta.json:14`), so its recordings hid the producer gaps (#259, #273). receiving-contract-draft, landing-copy-sequence, landing-copy-verify and landing-composition each need a fresh real run made through the corrected walk, and standing design forbids a leaf extending capture machinery to prove its own product. This leaf delivers that machinery.

## Done-criteria
1. Capturing the advertising-landing-page research phase drafts its handoff through the resolver and records a real session with capture command, revision, date, session id, blueprint, phase and the operator values used.
2. A draft left MISSING or AMBIGUOUS stops before any session starts, naming the unresolved fields (A,B).
3. Every required key in a captured handoff comes from the resolver draft or the recorded operator values. No stage builds a required input by hand.
4. Existing landing recordings and the tests that replay them keep their results.
