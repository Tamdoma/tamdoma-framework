# Design: producer-walk-check

## Binding decisions, verbatim

### System rules (blueprint-walk)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md), applying the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` as corrected by its rebuttal R2 and R3.

1. A phase consumes what an earlier phase of its walk produces. The fix is in the producer chain, never a one-run overlay or a hand-built handoff (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations are labelled synthetic (B).
4. One authority per shape: the receiving contract for dispatch inputs, producer declarations for `skill-dependencies.yaml`, one landing census for landing pages (A,B).
5. A leaf that changes a model procedure runs one real call through its consumer with existing capture machinery and re-records, never hand-editing a recording (standing design line 15, A,B).

### Walk sensor
Verbatim from [walk-sensor](../../../../chart/blueprint-walk/forks/walk-sensor.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The check covers every blueprint, read from the blueprint folders, never a hand list.
2. It adds the consumer-to-producer direction on each phase's effective route required inputs, using the same receiving-contract selection as admission and drafting. A declared upstream source must come from an earlier phase of the selected walk. Operator or business inputs and output destinations are their own classes (B). Mutually exclusive branches are never combined into one order (B).
3. A required input with no modelled source is listed by name and counted in the check's output, never passed silently and never reported as order proof (A).
4. Findings name the blueprint, phase, route, required key, intended producer and the broken edge (B).
5. The same leaf owns the combined producer-chain proof: blueprint-derived drafts through admission, the re-recorded landing prep and execution outputs through the real landing census and verifier, and those outputs through the landing composition consumer. It reuses the producer leaves' fresh recordings and adds no model run. No proof substitutes a campaign brief for a wireframe or fabricates an IA or writer manifest (B R2).
6. Rejected: (b) (A,B: a second authority that can drift), (c) (A,B: spends a walk to find a deterministic gap).

Dissent: none open.

### Other blueprint-walk decisions
Excluded: owned by the sibling leaves phase-capture, receiving-contract-draft, landing-copy-sequence, landing-census, landing-copy-verify, landing-composition.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the shipped blueprints and manifests, and the fresh landing recordings from landing-copy-sequence, landing-copy-verify and landing-composition, replayed through the real resolver, admission, census, writing checks and composition gates. The stages join through the input provenance each recording names (A,B).
- Synthetic, labelled: the four planted broken edges, the operator input, the output destination and the exclusive branches.
- No live run: it reuses the producer leaves' recordings.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/hooks/validation/validate-producer-consumer-bindings.ts` and `.claude/hooks/tests/producer-consumer-bindings.test.ts`, and a combined landing chain case in the existing client-voice-spine test.

Literal interfaces: violation codes `CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`, `SHARED_STATE_BINDING_INVALID` plus the new edge codes, the receiving-contract selector, `parseAllSelectablePhases`.

States and their consumers: the violation list and the unmodelled-input list. Consumer: the repo's checks.

Exclusions: fixing other blueprints' gaps it finds. A gap outside this chart, such as the landing variant bundle (`advertising-landing-page.md:747`), is recorded as a finding for the operator, not fixed here.

Dependencies: receiving-contract-draft, landing-copy-sequence, landing-copy-verify, landing-composition.

Open for the plan: which repo check runs this test, read from the destination's `checks`.
