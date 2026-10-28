# Fork notes brief — slot B — design-lane

You are slot B. Write blind notes on the fork below, your own position (not a review of A). Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section 'Blind peer exchange' (the five parts per question: pick with reason and cost; each rejected option with reason; evidence with tier, source, date; pitfalls with what removes each; any question the fork does not ask).

Permitted context: the intake /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/INTAKE.md, your own opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/slots/map-B.md, the locks named below, and the repository source. Do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/forks/ or any slots file other than your own map and this brief.

Operator values for picks (autopilot): simplicity, function over form, removing over adding, systems thinking, speed and price.

## Question

Q1 (#429, #439). Which coordinate is the authority for a unit's output path and input paths when unit-outcomes records and re-checks a unit: the manifest unit (resolved once against output_dir) or the handoff item as written, and what happens to outcome records already written under the old spelling?

Q2 (#433). What identity does a design handoff (plan and site) carry so a new design generation gets new ids and log paths while identical outstanding work stays idempotent, without weakening the pretool log-collision guard?

Q3 (#432). When design-prep finds an existing homepage-directions.json, how is it validated before its ideas reach site specs, and what happens to a file that fails the current contract?

Q4 (#427, #431). Where is a site's renderer target decided so that every content gate and design gate that depends on it sees the same answer, for both a late operator-named redesign (target raised after content-verify) and a re-plan of an already built network (stale build-record pin seen at content-prep)? How does chrome.json reach the target's shape without re-running content review for every site?

Q5 (#436). Where does the rule "a site whose link plan places the client link in chrome must render it" live, so the design save check and network-build enforce the same rule?

Q6 (#440). How does the contact page writer learn that the page renders a form whose messages are not delivered, and what happens to contact copy already written that says there is no form?

### Carries

- Locks: issues/closed/satellite-generated-design/renderer-package-cutover/design.md binding decisions B-frozen (frozen renderers stay, usable only to rebuild already-built sites), B-built (built networks stay on their pinned renderer until the operator names one for redesign; no automatic redesign) and B-contact (contact form kept, no action, for later connection).
- Related: [map-merged.md](../slots/map-merged.md), [map-A.md](../slots/map-A.md), [map-B.md](../slots/map-B.md).
- Operator words: INTAKE.md Source: operator 2026-10-27T19:03Z (lean towards removing code and over-engineered subsystems; faster, cheaper, better quality).

## Reading rule

Read process text by named section for the step you answer: locate a section before reading it, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections you have not read, content changed since, and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges, when citing process text. Code under investigation may be read fully.

Read-only: no repo edits, no state-changing git, no issue filing.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/slots/design-lane-B.md then end your turn.
