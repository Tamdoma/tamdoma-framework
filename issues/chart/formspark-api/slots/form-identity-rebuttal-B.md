# Form identity rebuttal, Slot B

Date: 2026-10-08. Disagreements only.

## M2: one per offer is today's binding, not a universal limit

M2 contradicts M1 if it means an offer can never declare two purposes. My recommendation is one form per declared purpose within each offer, with one lead form shared across variants as today's case. Current assembly reads one offer intake ID and supplies it to each form-bearing page (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:92-104`, inspected 2026-10-08). That proves today's reuse rule, not a reason to override the proposed purpose rule. Record M2 as the current single-purpose example. Do not impose a separate one-form-per-offer maximum.

## M7: settle retirement before handoff

I disagree with leaving the retirement contract for the implementer to decide in the leaf. Finalize replaces matching `(action, source)` entries and preserves unmatched entries (`.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md:62-64`, inspected 2026-10-08), so changing a route adds a declaration and retains the old one. Preserving a provider ID does not settle which old binding may be removed. My notes explicitly require settling any new retirement contract before handoff (`issues/chart/formspark-api/slots/form-identity-B.md`, part 4, R4, 2026-10-08). The chart skill also requires that no material question remain for the implementer to guess (`/home/ivan/.codex/skills/chart-issues/SKILL.md`, Take, read 2026-10-08). Settle the exact superseded-source input and removal boundary during charting, or explicitly defer rename handling and state its limit. The leaf can implement that decision.
