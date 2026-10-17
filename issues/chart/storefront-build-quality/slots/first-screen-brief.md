# First screen: blind fork notes (B and C)

Write your own blind notes on one fork of the storefront-build-quality chart. Follow the fork-notes definition in the "Blind peer exchange" section of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question). Do not read other slots' notes for this fork.

## Fork
`/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/first-screen.md`: Does the first-screen check hard-fail or report, and at which viewport?

Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/INTAKE.md`, section "Source: Tamdoma/tamdoma-framework#204" and the operator note "Source: operator 2026-10-10".

## Related forks and locks
- Carries: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` (Taken).
- Taken in this chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/href-gate.md` (deterministic dist-wide link check, blocks only a proven-missing target).
- Still open in this chart, and may reuse whatever rendered-page check this fork sets: `forks/remote-images.md` (#202) and `forks/card-link.md` (#203) in the same folder.
- Lock: every blocking check names the defect it prevents and one valid variation it accepts where it lives, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md` Taken 1.3.

## Verbatim operator corrections
- 2026-10-16, this chart: "elid, dumb it down. What's the cost of this? Deterministic or probabilistic? Costs? Speed?" For every option, state whether it is deterministic or model-judged, its model cost per build where a recorded figure exists, and its time per build (measured, or labelled an estimate).
- 2026-10-16, agent-latitude: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out. In the past we had a lot of issues with all these tests that were just blocking progress all the time because they were constantly blocking everything simply because something was not properly done in a deterministic way."

## What to settle
Whether the ecommerce product page gets a phone first-screen requirement, where it lives (blueprint, wireframe or design phases, component contracts), and whether a rendered check at a phone viewport blocks or reports. Name the existing render machinery a check would use (render verification phases, browser tooling, blepsis if present) by path and line, and the viewport and chrome assumptions (browser bars, promo bar, cookie banner, long titles, variant pickers, sticky buy bar as a valid variation). Say whether the same rendered check could serve #202 and #203.

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/first-screen-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/first-screen-C.md`
