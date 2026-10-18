# Walk sensor

## Question
Q3: every gap in this chart was found at dispatch, one run at a time. What finds a phase with an unproduced or misnamed required input before a run?
- (a) Extend the existing producer-consumer check and its test.
- (b) Build a new blueprint linter or registry.
- (c) Keep relying on dispatch errors.

## Findings
`validate-producer-consumer-bindings.ts` scans only three website blueprints (`:14`), starts from declared producer `consumers` (`:173`) and checks key presence, not order (`:144`, `:154`) (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The check covers every blueprint, read from the blueprint folders, never a hand list.
2. It adds the consumer-to-producer direction on each phase's effective route required inputs, using the same receiving-contract selection as admission and drafting. A declared upstream source must come from an earlier phase of the selected walk. Operator or business inputs and output destinations are their own classes (B). Mutually exclusive branches are never combined into one order (B).
3. A required input with no modelled source is listed by name and counted in the check's output, never passed silently and never reported as order proof (A).
4. Findings name the blueprint, phase, route, required key, intended producer and the broken edge (B).
5. The same leaf owns the combined producer-chain proof: blueprint-derived drafts through admission, the re-recorded landing prep and execution outputs through the real landing census and verifier, and those outputs through the landing composition consumer. It reuses the producer leaves' fresh recordings and adds no model run. No proof substitutes a campaign brief for a wireframe or fabricates an IA or writer manifest (B R2).
6. Rejected: (b) (A,B: a second authority that can drift), (c) (A,B: spends a walk to find a deterministic gap).

Dissent: none open.
