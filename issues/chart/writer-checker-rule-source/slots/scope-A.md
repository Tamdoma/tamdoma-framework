# Scope notes A

Written 2026-11-10 by the door before reading B's notes. Evidence tier is better-than-training (inspected code, closed leaf contracts, local probes, 2026-11-10) unless a line says otherwise.

## Q1

Pick: 1a. One owner per rule, copies deleted, no new machinery.

- Reason: it is the fix that held before. #559 ended in one allowlist builder with four callers, #572 in one link projection for prep and repair (closed leaf designs, read by a fact agent). The fixes that patched one side or restated text (#549 in five files, #566 as a checker function plus a quickref bullet) left two copies behind.
- Reason: there is no rule table. `ITEM_KIND` in `verify-network.ts` maps 53 codes to 5 repair kinds and holds no rule (read whole). 1b has nothing to start from.
- Cost: nothing mechanical stops the next fix from writing a second copy. That is a later fork (what keeps the pile from growing back).

Rejected:

- 1b: rewrites about 6,700 lines of working checker code into a rule language. It still does not fix a checker that is wrong, and text generated from a wrong checker teaches the defect. Signpost 3 allows a rewrite only toward a simpler part. This is a bigger part.
- 1c: a test that two texts hold the same words. It guards the copy instead of removing it, every new rule needs a new test, and it is an exact-words check. Signpost 4 says a guard goes with the part it guarded, so deleting the copy deletes the test too.

Pitfalls:

- A shared function widens a fix to callers with a different scope (page prose skips headings, display does not). Removed by each leaf naming its callers and keeping their mode arguments.
- Tests that take their expected result from the shared function pass for a uniformly wrong rule (lesson 2026-10-22). Removed by a done-criterion that uses one real producer output that must pass and one planted break that must fail.

## Q2

Pick: 2b. The five free leaves and the satellite writer's mechanical guidance.

- Reason: signpost 7 is "every win found is charted". P6 holds the one live case where a writer following its instruction is refused: the citation text tells the writer to credit a provider profile, the checker wants the plain host for a third-party fact (B's map S5, not rechecked by A). Each such refusal is a paid repair round.
- Reason: P1 to P5 need no model call and no policy pick, so they can be handed off first.
- Cost: P6 needs one more operator round on which side is right where text and code differ, and one small paid proof inside N1. Recorded figures of that size: USD 0.52 for the satellite write stage capture, USD 13.79 for the full fixture weave.

Rejected:

- 2a: leaves the citation, slug, hub and copy-rule duplicates in place. Those are in the lane where the paid repair rounds happen.
- 2c: the website, design and build lanes have no finished inventory (both maps say so). A leaf cannot be written against an unknown list. That is a later chart after an inventory.

Pitfalls:

- P6 grows into a rewrite of every page-kind template. Removed by scoping it in its own fork to the four named families.
- Open leaves `network-text-inventory` and `network-text-gates` also change `verify-network.ts` (their designs name it). File overlap is not a dependency. The leaf designs name the functions they own.

## Q3

Pick: 3a. #584 is a leaf here and closes with it.

- Reason: same class (two scripts, one rule), free, already reproduced on the fixture seed by B. No leaf or chart owns it yet (grep of `sources` in open and closed leaves and of chart intakes, 2026-11-10).
- Cost: none beyond the leaf.

Rejected: 3b costs a chart switch for one leaf of the same destination. 3c leaves a report open that blocks every network with an unrated provider in a review city.

Pitfall: the reporter's repo patched it locally and the next framework update flags that edit. Removed if the leaf lands the same shape the reporter describes (one shared rankable-provider rule). Not a criterion, a note for the design.

## Q4

Pick: 4a. File each as a report.

- Reason: they are a different class (a checker that is wrong) in other lanes. One chart holds one destination. A filed report reaches the next door session with its probe attached.
- Cost: three reports to file. The metadata suffix case needs one sentence on why it is a defect, since B's probe shows only that no finding is returned.

Rejected: 4b mixes three unrelated destinations into this chart. 4c keeps them where no later session looks.

## Questions the fork does not ask

- Where text and code differ (label word count, citation credit, draft slug, hub children), which side is the intended rule? Per case, next fork.
- What proof does P6 need, and which recording?
- What keeps a second copy from being written again?
