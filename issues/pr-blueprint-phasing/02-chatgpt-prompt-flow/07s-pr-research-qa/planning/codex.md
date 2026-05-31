# Position

The QA phase should be explicit, sequential, and run in the ChatGPT UI after research is complete. This is not merely a renamed audit note. It is a second model interaction whose job is to challenge the completed `research-bundle.md`, especially the numbers, source logic, substitutions, limitations, and publishability of claims.

# Recommended Direction

Create `07s-pr-research-qa` as the blocking gate between research build and final deliverables. It should prompt ChatGPT with the finished research bundle and ask for a rigorous double-check. The prompt should require ChatGPT to inspect every numerical claim, formula, ranking, proxy assumption, source citation, and limitation, then return `approved`, `revise`, or `blocked`.

The QA result should be saved as `research-qa.md`. Final copy phases should require that artifact to say approved or explicitly proxy-approved. If QA says revise, the workflow returns to research build and reruns QA. If QA says blocked, the workflow returns to research or angle selection depending on whether the blocker is data availability, method weakness, or story crowding.

# Risks

- If QA stays inside the research prompt, ChatGPT may rationalize its own answer instead of reviewing it.
- If QA only checks prose, bad math can still become polished final copy.
- If QA blocks every proxy-based finding, the blueprint will be too brittle for real PR work.
- If QA approval is just a paragraph, downstream phases may misread uncertainty as permission.

# Simpler Alternative

Add a paragraph to the research prompt saying "double-check your numbers." I reject this because the operator explicitly wants the double-check after the research is done, and because a separate UI interaction creates a clearer artifact boundary.

# Checklist

- [ ] QA consumes `research-bundle.md`.
- [ ] QA runs in ChatGPT UI through browser-core.
- [ ] QA checks numbers, sources, method, proxies, limitations, and conclusions.
- [ ] QA emits `approved`, `revise`, or `blocked`.
- [ ] Final deliverables are blocked without QA approval.

## Detailed Planning Notes

This is the real guardrail against plausible but wrong data-led PR. The model can write a confident research bundle even when a denominator is wrong, a source is weaker than claimed, or a proxy has been treated like primary data. QA needs to force those details back into view.

The QA prompt should be adversarial but not impossible. It should ask ChatGPT to recalculate where the provided data allows recalculation, sanity-check where exact recalculation is not possible, and state uncertainty clearly. That distinction matters because some PR methods use public proxy data, and the QA should not pretend to know unavailable source fields.

The artifact should be operational. I would require a top-level status, then sections for number checks, source checks, method checks, limitations, required revisions, and final-copy permission. The phrase "looks good overall" should not count as approval unless the artifact status is explicit.

This phase should include the no-stop browser invariant too. QA can take time when the research bundle is long. The browser worker should keep watching, and if ChatGPT truncates or pauses, the next action is to ask it to continue or resume, not to stop it.

The operator checkpoint after QA should be brief but real. The operator should see whether the research passed, what changed, and whether final copy is allowed. That is the cleanest moment to decide whether to go forward or revise the research.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Rewritten after operator requested explicit post-research ChatGPT UI QA phase.

