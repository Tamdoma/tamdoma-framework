# Card link: blind fork notes (B and C)

Write your own blind notes on one fork of the storefront-build-quality chart. Follow the fork-notes definition in the "Blind peer exchange" section of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question). Do not read other slots' notes for this fork.

## Fork
`/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/card-link.md`: One link per card?

Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/INTAKE.md`, section "Source: Tamdoma/tamdoma-framework#203" and the operator note "Source: operator 2026-10-10".

## Related forks and locks
- Carries: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` (Taken).
- Taken in this chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/href-gate.md` (deterministic dist-wide link check, blocks only a proven-missing target) and `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/first-screen.md` (finished-site review measures on its existing 360x800 capture and its agent judges; a confirmed defect is repaired before deploy; a later rendered check reuses that capture visit with its own measurement).
- Also Taken: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/remote-images.md` (pattern plus a measurement in the same finished-site capture visit, judged by the review agent, no blocking static gate). This is the last open fork of the chart.
- Lock: every blocking check names the defect it prevents and one valid variation it accepts where it lives, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md` Taken 1.3.

## Verbatim operator corrections
- 2026-10-16, this chart: "elid, dumb it down. What's the cost of this? Deterministic or probabilistic? Costs? Speed?" For every option, state whether it is deterministic or model-judged, its model cost per build where a recorded figure exists, and its time per build (measured, or labelled an estimate).
- 2026-10-16, agent-latitude: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out. In the past we had a lot of issues with all these tests that were just blocking progress all the time because they were constantly blocking everything simply because something was not properly done in a deterministic way."

## What to settle
How cards with one destination (product, category, course and related-product cards) become tappable on their photo and title, with one accessible link and no nested links, and whether anything checks it. Name by path and line the card contracts and patterns that exist (`design-create-components` contracts, `dev-build-astro` kit card patterns, prep content-shape extraction, impeccable references), and whether a rendered check could tell, on the finished-site capture visit, that a tap on a card's photo or title lands on its link (hit testing such as `elementFromPoint`, link ownership in `action_inventory`). Cover the practitioner patterns (stretched link via a pseudo-element, whole-card anchor, JavaScript click handler) with their accessibility costs (repeated screen-reader labels, text selection, focus ring), and cards that hold a second control (Add to Cart, wishlist, variant swatch), which cannot be one big link.

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/card-link-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/card-link-C.md`
