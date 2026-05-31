# Position

Research build should be its own sequential issue before QA. The previous combined research/QA issue was conceptually close, but it still allowed one issue to own both producing and judging the research. Splitting them gives the workflow a cleaner chain: selected angle -> research bundle -> ChatGPT UI QA -> final deliverables.

# Recommended Direction

Create a fixed research prompt that runs in ChatGPT UI and consumes `selected-angle.md`. Its output should be `research-bundle.md`, not final copy. The prompt should force ChatGPT to pick the method that fits the approved angle, gather sources, disclose source access, run calculations or proxy analysis, and structure findings for downstream review.

The method must remain flexible. Some campaigns will produce an index or ranking. Others may produce a trend comparison, access gap, seasonal risk analysis, affordability contrast, or data-backed myth-busting angle. The stable requirement is not one formula; it is a source ledger, declared method, visible calculations or proxy logic, limitations, and structured findings.

# Risks

- If research build remains bundled with QA, ChatGPT may defend its own work instead of producing clean evidence for a later challenge.
- If research build also drafts copy, weak findings may become polished prose before anyone checks the numbers.
- If the method is too rigid, the blueprint will keep forcing "index" stories even when another data-led angle is stronger.

# Simpler Alternative

Keep one `research-qa` issue that both researches and audits. I reject that now because the operator explicitly wants QA after research is done, inside the ChatGPT UI.

# Checklist

- [ ] Research prompt consumes selected angle.
- [ ] Research prompt saves `research-bundle.md`.
- [ ] Bundle includes source ledger, method, findings, calculations/proxies, and limitations.
- [ ] No final copy is produced.
- [ ] QA remains a separate next issue.

## Detailed Planning Notes

The research build prompt should make ChatGPT slow down. It should ask what evidence would make the story publishable before asking for findings. It should force the model to name source types, identify ideal data, record what was actually accessible, and separate true calculations from proxy reasoning.

This phase should also preserve "failed research" as a valid outcome. If the selected angle cannot be supported by accessible data, the bundle should say so and name the blockers. That gives the QA phase something to inspect and gives the operator a clean decision point rather than a thin but confident draft.

The output should be structured enough for another prompt to interrogate. Tables are useful here: sources table, variable table, calculation table, findings table, limitations table. Narrative context is allowed, but the QA phase should not have to reverse-engineer the numbers from paragraphs.

I would keep the browser rule from earlier phases: do not stop ChatGPT while it is thinking. Research can take time, and the correct behavior is to continue watching or ask it to resume if it appears truncated.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written after explicit QA split.

