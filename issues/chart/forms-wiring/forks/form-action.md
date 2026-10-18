# Form action

## Question
Q-marker (#248): Gate 12 rejects the `{ literal: "formspark" }` marker that forms-provision prescribes.

## Findings
`candidate-binding.js:859`, `:869-873` check every literal action as a URL. `forms-provision.md:81-86` prescribes the marker. Action provenance checks separately (`action-check.js:80`) (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. The marker is accepted only before provisioning, on a form action with its submit binding. It resolves through the form-key and ready-receipt path by key and route. Final HTML and provenance require the real endpoint (A,B).
2. A link href of `formspark`, an unknown provider, an unready receipt and a final `action="formspark"` fail (B).
3. Rejected: a new typed binding (B: wider migration), whitelisting the word (A,B).
