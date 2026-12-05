# Split: which charts, in what order

## Question

1. Which charts does the session open? Proposed 13: scoreboard; removals; tests and verify; check classes outside walk control; walk control; deliverable record and outbox; website build lane with quality judges; one website blueprint; batch and context overhead; skill text; shared libraries; thin and duplicate skills; shipping deletions to consumers (runs beside each release). (a) these 13 (rec); (b) fewer, larger charts by layer (hooks, skills, workspaces, tests).
2. Where do check removals go? (a, rec, A and B) Classes that touch no walk state right after the test chart; walk-state checks inside the walk-control rebuild. (b, C) All check removals after the walk-control rebuild, literal 1a order.
3. The 26 frozen satellite renderer versions (51 MB) tested on every verify. (a, rec, A and B) The test chart takes them out of verify; the renderers and pins stay. (b, C) Their own chart, deleting versions no consumer pins. (c) Leave satellite alone this session.
4. Charts side by side? (a, rec, B) After the test chart, charts that touch different folders run at the same time (hooks and workflow vs skills and workspaces); only real dependencies wait. (b) One chart at a time.

### Carries

Signposts Taken and corrections (forks/signposts.md). Merged map: slots/map-merged.md including "After rebuttals". Practitioner returns: slots/practitioners-A.md, -B.md, -C.md, -C-2.md.

## Findings

- Merged map, rebuttals and practitioner research as listed under Carries.
- Evidence for Q2: B rebuttal X1, C rebuttal X1; signposts 1a order text.
- Evidence for Q3: `package.json` `framework:verify:rest-d` runs `test:renderer-expectations` over 26 versions (C); LESSONS history 2026-10-23 and 2026-09-28 (C); 5 to 8 consumers record satellite-network-v2 (A, B).
- Evidence for Q4: chart order section of map-B.md; skill text 2026 practice of small leaves (practitioners-B P9).

## Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a |

Reasons as presented: small charts each prove one thing (practitioners-B P9, P12); check classes that touch no walk state go right after the test chart and walk-state checks go inside the rebuild, so no check is rebuilt only to be deleted; renderer versions leave verify while files and pins stay, since the cost is verify time; charts in different folders run side by side after the test chart, only a real dependency waits. Foreclosed: 1b layer charts; 2b all check removals after the rebuild (C); 3b own satellite chart (C), 3c; 4b one chart at a time.

Charts opened, in order (slugs under issues/chart/):

1. lean-scoreboard: measure first (client-run and fix-loop scoreboards)
2. lean-removals: whole removals and dead parts (waits on N1, N5)
3. lean-tests: test estate and merge verify, renderer versions out of verify (3a)
4. lean-check-classes: check classes that touch no walk state (5a, N3)
5. lean-walk-control: walk-control rebuild with walk-state checks and the phase-end record (6a)
6. lean-deliverable-record: per-phase deliverable record and local outbox (7a)
7. lean-astro-lane: dev-build-astro, quality judges to evidence (4a rule)
8. lean-website-blueprint: one website blueprint (2a)
9. lean-batch-context: batch fan-out and context overhead (N2)
10. lean-skill-text: skill and subroutine text
11. lean-shared-libraries: `_shared` cleanup
12. lean-thin-skills: thin and duplicate skills
13. lean-ship-deletions: shipping deletions to consumers, beside each release that deletes shipped files (N5)

After lean-tests, charts touching different folders run side by side (4a).
