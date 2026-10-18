# Brief: producer-walk-check

## What
The producer-consumer check covers every blueprint, read from the blueprint folders, and adds the consumer-to-producer direction: for each phase's route-required inputs, chosen as admission chooses them, a declared upstream source must come from an earlier phase of the selected walk. Operator inputs and output destinations are their own classes, and required inputs with no modelled source are listed by name and counted. The leaf also owns the combined landing chain proof. It consumes the settled contracts and fresh recordings of receiving-contract-draft, landing-copy-sequence, landing-copy-verify and landing-composition.

## Why
Every gap in this chart was found at dispatch, one run at a time. `validate-producer-consumer-bindings.ts` scans only three website blueprints (`:14`), starts from declared producer `consumers` (`:173`) and checks key presence, not order (`:144`, `:154`).

## Done-criteria
1. Every shipped blueprint passes, and the required inputs with no modelled source are listed by name with their count.
2. A missing producer, a producer only in a later phase, a wrong key and a wrong route each fail, naming blueprint, phase, route, key, intended producer and the broken edge.
3. A valid operator input and a valid output destination pass.
4. Mutually exclusive branches are never combined into one order.
5. Resolver drafts for advertising-landing-page copy-prep, copy-execution, copy-verify and composition-maps pass admission. The fresh prep and execution recordings pass the census and both landing writing checks, and the fresh copy-verify recording names that copy as its input. The fresh composition recording, which names that copy as its input, passes Gate 0 and Gate 12 replayed against the same census, with its planned pages and section order matching the census. No step uses a campaign brief as a wireframe or a fabricated IA or writer manifest (A,B).
