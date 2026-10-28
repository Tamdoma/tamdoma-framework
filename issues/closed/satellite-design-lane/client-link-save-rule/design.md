# Design: client-link-save-rule

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q5 (A's pick).** One rule definition: audit-core's link payload decision (routes, count, placement, target, text) becomes a pure exported function over the link plan, sitemap and route HTML. The audit calls it on dist; check-site-design calls it on the pages it just rendered in memory. The designer's site-design unit tells the designer where the link plan places the client link. Reason: writer and checker share one rule; save fails where build would. Rejected: triple-brace regex, unconditional binding, renderer-appended footer, a renderer-side second rule (A's blind idea, dropped). Dissent: none.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q1-Q4, Q6; locks B-frozen, B-built, B-contact.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs check-site-design.ts on fixture site packages with real link plans, and the audit's per-site check on fixture dist pages; one rule, two adapters, each tested at its real boundary. No machinery.

## Leaf architecture

Owned: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkLinkPayload` decision ~:1082-1164 extracted into an exported pure function; the audit adapter reads dist and calls it), `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` `checkPackagePagesRender` (calls the rule on in-memory rendered pages), `.claude/skills/_shared/scripts/check-site-design.ts` (reports it), `design-satellite-homepage/subroutines/units/site-design.md` and `design-prep.ts` spec writer (placement fact), tests.

- The rule keeps today's audit semantics (routes, counts, placement, target, anchor text, sitemap-driven scope). Open for the plan: where the extracted function lives so both the audit and the renderer import it without a cycle.
- Excluded: renderer-appended footers; an unconditional binding requirement.
