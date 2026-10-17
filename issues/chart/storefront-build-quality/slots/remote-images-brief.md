# Remote images: blind fork notes (B and C)

Write your own blind notes on one fork of the storefront-build-quality chart. Follow the fork-notes definition in the "Blind peer exchange" section of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question). Do not read other slots' notes for this fork.

## Fork
`/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/remote-images.md`: Remote image pattern rule, or an image size gate?

Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/INTAKE.md`, section "Source: Tamdoma/tamdoma-framework#202" and the operator note "Source: operator 2026-10-10".

## Related forks and locks
- Carries: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` (Taken).
- Taken in this chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/href-gate.md` (deterministic dist-wide link check, blocks only a proven-missing target) and `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/first-screen.md` (finished-site review measures on its existing 360x800 capture and its agent judges; a confirmed defect is repaired before deploy; a later rendered check reuses that capture visit with its own measurement).
- Still open in this chart: `forks/card-link.md` (#203) in the same folder.
- Lock: every blocking check names the defect it prevents and one valid variation it accepts where it lives, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md` Taken 1.3.

## Verbatim operator corrections
- 2026-10-16, this chart: "elid, dumb it down. What's the cost of this? Deterministic or probabilistic? Costs? Speed?" For every option, state whether it is deterministic or model-judged, its model cost per build where a recorded figure exists, and its time per build (measured, or labelled an estimate).
- 2026-10-16, agent-latitude: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out. In the past we had a lot of issues with all these tests that were just blocking progress all the time because they were constantly blocking everything simply because something was not properly done in a deterministic way."

## What to settle
How remote CDN images (Shopify Storefront API and other headless sources) get sized renditions, `srcset`/`sizes` and lazy or priority loading the way local images do, and whether a check catches an image delivered far larger than its rendered size. Name by path and line the existing image pattern (`dev-build-astro/kit/pattern-optimized-image-template.astro`), any Astro image config (`image.remotePatterns`, image service), the performance checklist, and image checks in render verification (image-coverage, finished-site review capture). Say whether the finished-site review capture can see remote images at all (does its local server or browser allow outside requests, and what does it record about each image), and what a check could measure deterministically (intrinsic vs rendered width, requested URL width) versus what needs the network (transferred bytes). Cover the practitioner and tool options for remote images (Astro's own remote image handling, URL-transform libraries, the CDN's own width parameters) and which CDNs the framework's builds actually use.

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/remote-images-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/remote-images-C.md`
