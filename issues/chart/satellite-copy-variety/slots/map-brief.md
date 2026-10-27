# Opening map brief, slot B: satellite-copy-variety

You are consultant slot B for chart `satellite-copy-variety` in `/home/ivan/Work/infra/tamdoma/framework`. Write a blind opening map. Do not read `slots/map-A.md` or any other slot's file.

Reading rule: read process text by named section, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once. Sections you have not read, changed content and content lost to compaction stay readable. Name sections, never line ranges. The full source is allowed when the source is the subject of the work.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-copy-variety/INTAKE.md` in full: the operator's words and seven seed reports (#397, #398, #400, #407, #408, #409, #412).

Operator intent, verbatim: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer."

## Locks and context

- Visual design is owned by the handed-off issue `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/` (ISSUE.md and each leaf's brief.md and design.md). There, the model designs a whole-site package per site (chrome, one template per page kind, logo, favicon), pool profiles are removed, and rendered review compares every page kind. Templates bind writer output as `{{{body}}}`. This chart owns words, outlines, headings, nav entries and page naming, and the checks for them. Do not reopen that issue's decisions.
- Operator locks from that chart that apply here: no predictable patterns across a network ("All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."); no paid test runs ("let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."). Leaves prove work with hand-written inputs through real scripts.
- Contact pages carry a real form with no action (decided there). The no-reply note is being removed by leaf `contact-form-copy`.
- Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (writer and checker share one rule; model stages replay recordings or use labelled hand-written fixtures; no machinery inside a product leaf).

## Live surfaces to inspect (start here, go wider as needed)

- `.claude/skills/write-satellite-content/` (page-kind subroutines, `scripts/prepare-briefs.ts`, `scripts/verify-network.ts`)
- `.claude/skills/arch-define-entity/` (`data/editorial-identities.json`, `scripts/generate-persona.ts`)
- `.claude/skills/arch-differentiate-satellite-anatomy/` and `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-discover-providers/` (slug pools)
- `.claude/skills/test-audit-satellite-network/` (cross-site overlap checks)
- `learnings/LESSONS.md`

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-copy-variety/slots/map-B.md`, under 1500 words:
1. Current state, inspected, with path:line.
2. Material forks (K1, K2 ...): options with what each breaks or invites later, your pick and why.
3. Practitioner questions with sources (tier: practitioner, primary docs, inspected code, or model knowledge with the searches run).
4. Pitfalls over the work's lifetime (P1 ...) and what removes each.
5. Proposed split into leaves, with only real dependencies.
6. Questions for the operator.
