# Final-shape check, wireframe-brief-control, slot B

Read 2026-11-19: forks/section-brief.md, forks/claim-hosting.md, forks/upstream-items.md, forks/seed-decision-714.md Findings, and live source at framework 1b553644e. Source paths under `.claude/skills/arch-create-wireframe/`.

## section-brief (#713)

- Points 1, 3, 4: hold.
- Point 2: defect X1.

X1. The sentence planned for `apply-change.md` sends a lasting fix to a file that cannot hold it.
- Fact: `overrides.yaml` has four fields: `required_sections`, `prohibited_sections`, `required_topics`, `prohibited_topics` (`_shared/libraries/wireframe/wireframe.ts` `OVERRIDES` shape, read 2026-11-19). None holds a section's `resolution_brief`.
- Consequence if built as written: the #713 lock is about "a change to what a section must resolve". For that kind of fix the stated durable home does not exist, so the route's text tells the operator something false. A brief fix stays sidecar-only and is lost at a re-pool.
- Fix in the same point: the sentence names what overrides can hold (added topics, bans, section lists) and says a brief text change has no durable home and must be re-applied after a finalize rerun.

## claim-hosting (#712)

- Point 1: defects X2 and X3.
- Points 2, 3, 4, 6: hold.
- Point 5: holds, given X3 is fixed. Without it the criterion "no sub-point asserts" and "neutral subjects survive" can both fail on one topic with no allowed move.

X2. "The same categories the route's prep reads" excludes the record the fork relies on.
- Fact: wireframe prep reads offerings, `facts/trust.yaml`, `facts/services.yaml`, `facts/gbp-profiles.yaml` and `locations/` (`SKILL.md` input `business_data_path` description; `scripts/wireframe-scripts.ts` business section, read 2026-11-19). It does not read `business/info.md`.
- Fact: the fork's Findings and its rejection of my option both rest on `info.md` `## Facts` backing a claim.
- Consequence if built as written: ownership and years claims are always waived as "missing record", including the ones `info.md:10` states. The point then contradicts the fork's own rejection reason, and a leaf worker cannot tell which reading is meant.
- Fix: the point names the files pool-stems reads for claims, `business/info.md` included, instead of pointing at prep.

X3. Point 1 gives pool-stems no move for a claim that is a sub-point of a neutral topic, and cards written before the leaf are full of them.
- Fact: a sidecar hosts or waives whole card topics. Sub-points are copied from the card by script (`scripts/assemble-wireframes.ts` `pageSection`). Point 2 changes only how new cards are written. The card shape does not change, so old cards still parse.
- Fact: Buffalo's current cards carry claims as sub-points, for example `required_topics: [office location, years in business, licensing and insurance, trained technicians]` (`E/cards/niagara-falls-new-york-united-states--pest-control.yaml:30`, read 2026-11-19).
- Consequence if built as written: on any project with existing cards, a finalize rerun after the update either hosts the topic with its claim sub-point, or waives the topic and drops the neutral points. Nothing fails loud or names a rerun, which signpost 7a requires of a producer change.
- Fix: point 1 states the rule for that case (waive the whole topic and name the sub-point in the reason). The leaf states that cards written before it must be re-run and that nothing detects an old card.

## upstream-items and #714 Findings

- upstream-items Taken and #714 Findings: hold.

## Most important

X3. Without it the #712 rule works only on cards written after the leaf, and every in-flight project keeps the defect silently.
