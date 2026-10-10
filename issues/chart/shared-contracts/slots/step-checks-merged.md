# Step checks: merged view, 2026-10-10

Sources: step-checks-B.md, step-checks-C.md, A's own research. HEAD b7ff45e46.

## Agreed

- M1 (A,B,C). `resolveEffectiveInputManifest` (validate-handoff-schema.ts:1319-1339) unions every route entry's required inputs, so dispatch demands values a later step makes. Replace it. Do not make inputs optional or exempt the deliverable directory.
- M2 (A,B,C). The current path-value provenance (:408-440) only covers `type: path` and fails on a missing key first (:1017-1020). #180's keys are object and string. It is replaced, not extended.
- M3 (A,B,C). Static finding when a route consumer needs a value no earlier entry of that route produces. #180: `execute` holds execute-api-sequence and declined-import, and neither makes `workspace_path`, `container_path` or `desired_state`. That is a blocking finding, not a hidden internal value.
- M4 (B,C). Blueprint phase `route:` is already checked (contracts-verify.ts:785-793, run at :1084). The fork's "unchecked" claim is stale. The gap is elsewhere.
- M5 (A,B,C). Branch applicability uses existing manifest `variants.when`. Prose skip lines cannot control admission.
- M6 (B,C). A produced value never comes from the caller's handoff or a leftover file.

## Disagreements

- X1. How a route marks a produced input.
  - (B) Explicit per-input availability field: external, or produced by a named earlier step and output. Name or tail matching cannot identify the exact producer.
  - (C) Derive it. An input is produced when an earlier entry of the same route lists the same key under its existing `outputs:` (202 files declare it, nothing reads it). No new keyword. Mismatched names surface as findings.
  - (A) Leans C: the route and `outputs:` already hold the fact, and a hand-kept marker can drift. B's ambiguity concern is met by a static finding when two earlier entries produce the same key.
- X2. Runtime check between steps.
  - (B) Validate each producer's declared outputs at the real step boundary, in both lanes, including inside multi-step scripts, before the consumer runs.
  - (C) No step hook. Files are checked by the reader loading the schema (reads-declaration 1a). Script values are typed returns. Nothing crosses a dispatch, so the validator has no role.
  - (A) Open. C covers files and script lanes. The inline lane (agent runs prose subroutines in order, common-boilerplate.md:61-92) has no typed return, which is B's case.
- X3. Blueprint prose dispatches (#183).
  - (C) Add phase `dispatches: [{skill, route}]` for every dispatch beyond the phase's own route, checked like `route:`. Scan the body for undeclared `route:` tokens. Delete the "no route entries, choose by deploy_action / local-plan" fallback in 39 skills. Each phase subroutine pins its one `deploy_action` value.
  - (B) Extend static checks to targets and dataflow. For empty routes, resolve and validate the concrete local plan before any real change. Does not propose deleting the fallback.
- X4. `verified_inputs`.
  - (B) Holds produced values only after they are produced and checked.
  - (C) Duplicates the validator's own existence check (:858-881). Out of scope here.
- X5. Resume reuse of completed steps (B Q3). Only B raises it. Proposed for Fog.
