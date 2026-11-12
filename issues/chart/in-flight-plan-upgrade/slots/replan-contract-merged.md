# Merged notes, fork replan-contract

Sources: slots/replan-contract-A.md, slots/replan-contract-B.md. Tags name the slot that wrote the line. A re-read two of B's code claims after reading B's notes and both hold: `network-plan` is not in the blueprint's `entry_phases` (blueprint line 11), and `applyDilutorSwaps` only replaces a link that is on the page (`link-allocator.ts:395-415`).

## Q1. What happens to work already made

Recommended: 1a (A,B), with its wording corrected.

Agreed:
- Page writing already redoes only changed pages. The brief holds the title, links and persona, and a finished page stays finished only while its brief bytes are unchanged (A,B).
- Pages dropped from the sitemap are deleted by content prep (A,B).
- No list of what a replan changed exists today. The phase log keeps one combined hash, not per-file hashes. The brief A sent B was wrong on that (B).
- No stop exists between the plan step and paid writing. The human gate comes after the spend (A,B).
- Rejected: 1b no list first (A,B). 1c discard everything (A,B). 1d plan files only (A,B).

Correction to 1a's wording (B): "each step redoes only the units whose inputs changed" is not true of every step today.
- Copy review reads sibling pages in groups and has no per-page changed-input selection (B).
- Homepage design is redone only when the package is missing or on a named request. A changed name or subject does not trigger it. Rendered review is what catches a design that no longer fits (B).
- Build renders every site it is given. Running it writes a new build record even when the output is the same (A low confidence, B).
- Rendered review prep uses one fingerprint over all sites. A change on one site captures every affected site again, and the variety review is network-wide (B).
- So 1a means: pages are redone per page, and design, build and review run at the size they have today. No new cross-step change tracking is built (B). A agrees.

The shape of the stop:
- The list is shown by a free preview before anything is replaced or paid for, because the plan files are replaced in place and a never-deployed site has nothing to return to (A).
- A changed plan can need a fresh link-fit judgment before the plan step can finish, and that judgment is a paid research step. So "before any paid step" has to mean before that too. The existing `previewSiteDraws` can describe pages, names and personas before it. Final links cannot be promised at that point (B).
- Merged: one free preview at the start. The operator's go is starting the replan after reading it. No new gate inside the walk and no approval store (A). B asked that an existing entry or checkpoint carry the go where it can (B).

New finding (B, A re-read): the runbook says a replan re-enters the walk at `network-plan`, but the blueprint does not declare `network-plan` as an entry phase. Entry there is refused today with `ENTRY_PHASE_NOT_DECLARED`. The route must declare and prove its real entry. No bypass flag (B).

Cost of 1a: the preview and its list, the declared entry, and a fix for any step the free proof shows missing a change. The list names the redo at its real size and gives no dollar total (B).

Pitfalls and what removes each:
- The list says two pages and the walk redoes the network: the list uses the real sizes above (B).
- A page stays "finished" because its brief did not pick up a change: the free proof covers brief generation and the finished check together. A missing input is added to the existing check, no second checker (B).
- A saved design is kept though the site's name changed: the proof shows a changed site gets the existing redesign request when the change needs one (B).
- A changed body under an inline photo halts the photo step with `PHOTO_BODY_CHANGED`. Existing behaviour, named in the route's "what is redone" statement (A).
- A plan change that never reaches a brief (schema file, image slot plan) is picked up only at build. The proof shows it reaching the built site (A).

## Q2. What a replan may change

Recommended: 2a (A,B).

Agreed:
- Draws are seeded. With unchanged inputs nothing moves (A,B). Measured: B's free probe on a prepared fixture copy reran the plan twice, once with the same clock value and once with a later one, and all 14 plan files of two sites stayed byte-identical. Only the ledger changed, by one phase entry. Limits: one cycle-free fixture, synthetic eligibility (B).
- The business name is already carried over from the recorded persona on a replan (A). A configured name override and an accepted working title stay inputs the planner must follow (B).
- The domain is not drawn. A replan does not change the ledger domain or a purchase record. Purchase approval already rejects a changed name, mode or account (A,B).
- Rejected: 2b freeze name, persona and domain, which stops persona fixes reaching an in-flight network (A,B). 2c add missing fields only, which is the foreclosed converter and cannot fix a wrong existing value such as #592's old host (A,B).

Cost: none beyond Q1's list. The list shows changed names and addresses in plain text, not hashes (B).

Pitfalls:
- "Same seed" read as "nothing can change": a changed pool or rule moves values. The list shows before and after (A,B).
- A changed name next to an unchanged, already bought domain can look unrelated. The list shows both. Nothing is bought or changed by the replan (B).

## Q3. Early link repairs on a never-deployed site

A picked 3a, B picked 3b. After reading B's evidence A moves to 3b. Recommended: 3b.

Agreed facts:
- The plan run counts as an update run when the ledger holds any cycle at all, and then plans only the open sites of the last cycle. One early repair stops the replan of the whole network. So 3c is wider than its wording (A,B).
- Withdrawn links are a network list in the ledger, separate from the cycle (A,B).
- The planner does not subtract withdrawn links in a fresh pick today (A,B).
- A `baseline: 'none'` cycle cannot be discarded today (A).
- Rejected: 3c (A,B).

Why 3a is not the cheap option A took it for (B, A re-read):
- The existing swap step only works when the withdrawn link is on the page it recorded. In a fresh full plan the withdrawn link is either filtered out, so the swap halts `DILUTOR_SWAP_SOURCE_MISSING`, or it lands on pages the record does not name.
- A recorded choice was judged against the old page bodies. A changed page can make it wrong.
- So 3a needs new matching code and a new "choice no longer fits" path.

What 3b does:
- The withdrawn list stays and the fresh pick skips those links (B). New: the subtraction in the planner's pick, reusing the recorded list (A,B).
- The early repair records of the network stop steering the plan (B). Under the scope answer 2a the network has no deployed site, so every cycle in its ledger is an early repair cycle. Removing them makes the network an ordinary first-build network and every later step takes its normal path with no new branch (A, building on B).
- Replacements come from the normal seeded pick over the judged allowed links. No model call is needed for the pick (A).

Cost of 3b:
- Earlier replacement choices are given up. A page that carried one gets changed instructions and is written again (B).
- The repair history leaves the ledger unless the operator wants it kept (B). The plan run's log entry can name what was dropped (A).
- A's objection to 3b in its notes (applied ideas turned back to pending, each choice paid again) does not apply to this shape.

Pitfalls and what removes each:
- A withdrawn link is picked again: the list is an input to the pick, and the proof shows a withdrawn top candidate never lands. The existing late check stays as the catcher (B).
- Old repair records still steer content prep: the proof runs the whole route with a pending choice, an applied one, an empty choice and a sibling site with no ideas (B).
- The operator expected the repair history kept: the round says what is given up (B).
- A never-deployed site holds other kinds of ideas (new article, refresh): the preview list names every dropped idea (B asked, A).

## Questions the fork does not ask

- Should early repair on a never-deployed site stop opening cycles once replan works? It reopens an earlier lock. Fog, not this fork (A).
- Does the route take networks with bought but undeployed domains? Expected yes, nothing is bought or changed (B).
- Is the list printed only, or also stored? Both slots prefer printed output and the existing phase record, no new file (A,B).
