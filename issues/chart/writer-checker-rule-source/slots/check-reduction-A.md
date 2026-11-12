# Check reduction notes A

Written 2026-11-11 by the door before reading B's notes. Evidence tier is better-than-training (inspected charts and code, 2026-11-11). Lines marked (agent) came from a read-only fact agent. Lines marked (A) were read by the door.

## What the record already holds

- The operator said this before. satellite-check-latitude carries the operator's words on #389: "only fail when something real breaks ... Do not constrain the LLM so tightly it cannot breathe." (A, `satellite-check-latitude/forks/declared-contrast.md` Carries). That chart removed the meta-description length cap and the disclaimer count and kept the 22-character label cap (agent).
- A path to remove a check already exists and is the operator's. agent-latitude, Check retirement, operator 2026-10-16 "1a | 2a | 3a |" (A, `agent-latitude/forks/check-retirement.md` Taken): every blocking check states the outcome it prevents and one valid variation it must accept. The operator decides every change to what blocks. A review starts on a confirmed block on valid work, a replaced boundary, a removed guarded path, or a quarterly quiet listing. Outcomes: keep, demote to a note at the one live review step that uses it, retire with its exclusive tests. Protection checks (identity, target, approval, secrets, destructive or public effects) are never retired for quiet. agent-latitude was handed off 2026-10-16 and its leaves are closed (A, `issues/closed/agent-latitude/`).
- The block record that review reads covers hook blocks and contracts-verify findings (A, `issues/closed/agent-latitude/block-ledger/brief.md`). It does not cover the content checker's findings, which are repair items, not hook blocks.
- No recorded count exists of how often each of the 53 content finding codes fires. A search of the recorded findings and repair files in the repo found none of the codes (agent). So "they block all the time" cannot be measured per check today.
- The one measurement that exists: the agent-latitude pilot counted repair rounds with no real defect, 11 under the new rules and 6 under the old, and 8 of the 11 were one bug in one check (`LOG_FACTS_UNRESOLVED`) (A, `agent-latitude/forks/pilot.md` pilot result addition). One wrong check caused most of the blocked work.
- This chart's map: of six delivered issues, two were a checker wrong about honest output, one a false fact handed to the writer, the rest two scripts holding one rule. None was a model writing a defect that a script rightly caught.

## The 53 codes, grouped by what they guard

Grouped by name from `ITEM_KIND` (A, listed today). The emitters were not all read, so the grouping is a first cut.

- Sourced facts and names (about 10): `unsourced_number`, `unknown_proper_noun`, `claim_binding_missing`, `claim_binding_wrong_provider`, `claim_binding_unknown_fact`, `topic_binding_unknown_fact`, `topic_binding_passage_absent`, `provider_context_missing`, `methodology_note_missing`, `provider_website_linked`. Guard: an invented number or name about a real business on a public page.
- Link plan (about 13): `link_target_missing`, `hub_child_link_missing`, `client_link_missing`, `client_link_extra`, `client_link_misplaced`, `provider_link_wrong_target`, `rank_item_link_forbidden`, `dilutor_link_missing`, `dilutor_link_duplicate`, `dilutor_anchor_empty`, `dilutor_anchor_is_url`, `outbound_link_unplanned`, `anchor_text_mismatch`. Guard: the planned links of the network, the client link above all.
- Ranked list (7): `ranked_list_*`. Guard: order, members and the client's place in a ranking the dossier already fixed.
- Sameness across sites (4): `cross_site_heading_repeat`, `cross_site_sentence_repeat`, `cross_site_copy_review`, `chrome_copy_repeat`.
- Bookkeeping the writer must hand in so a script can check it (about 13): `evidence_missing`, `evidence_slug_mismatch`, `body_hash_mismatch`, `anchor_judgments_missing`, `anchor_judgment_missing`, `anchor_judgment_unmatched`, `anchor_judgment_body_mismatch`, `claim_bindings_missing`, `topic_bindings_missing`, `generation_missing`, `update_idea_pending`, `dilutor_choice_stale`, `dilutor_swap_pending`.
- File shape and format (6): `home_display_invalid`, `chrome_copy_invalid`, `meta_description_missing_or_invalid`, `body_h1`, `raw_url_in_text`, `display_link_forbidden`.

Reading: few of these are a style preference. October already cut those. Most guard facts, links and ranking, where a wrong page costs the client. The weight sits in two places: the bookkeeping group, where the model fills in a form so a script can check the model, and the ranked list and link groups, where the model is asked to place things a script already knows exactly.

## Q1

Pick: 1a, with one change. The keep test applies now to the rules this chart touches where text and code differ, and to P4, P5 and P6. The review of the 53 finding codes becomes a new chart on the session list, and P3 moves into it.

- Reason: giving one owner to a rule that should go is wasted work, and for the four known differences (label word count, draft slug, hub children, citation credit) the cheapest fix may be to drop the rule or the echo. The slug is the clear case: assembly knows the slug from the brief, so asking the writer to repeat it and then refusing a mismatch guards nothing.
- Reason: P3 writes a fix line for each of the 53 codes. The review decides which codes stay. Both act on the same list, so they are one destination: the content checker reports few problems, each earns its place and each carries its fix. Doing the review first makes P3 smaller.
- Reason: the review is the operator's by an earlier decision (agent-latitude 2a). This chart cannot retire a check on the door's judgment. It needs a listing with a recommendation per group, which is a chart's worth of reading the emitters.
- Cost: P3 no longer hands off with this chart. P1, P2, P4, P5 and P6 do.

Rejected:

- 1b: gives all 53 codes an owner and a fix line first and asks whether they should exist later. The order is backwards.
- 1c: holds P1, P2, P4, P5 and P6, which do not depend on the review.
- 1d: the operator asked a direct question and signpost 7b charts every win found.

Pitfalls:

- "Delete checks" taken as "delete the fact and link guards". Removed by the agent-latitude lock: protection checks are never retired for quiet, and a retire keeps a behavior case when the defect is still possible.
- A deleted check whose defect then reaches a live site. Removed by the review naming, per retired check, what still catches the defect (signpost 4a) or stating that nothing does and why that is accepted.
- No firing data. Removed in the new chart by a free count on the recorded fixture run, or stated as unmeasured. The retirement rule already allows "exposure unmeasured".

## Q2

Pick: no new test. The earlier decision already holds one, and the round should not ask it again.

- The test on record: a blocking check stays when it names the concrete outcome it prevents and one valid variation it accepts. Outcomes are keep, demote to a note, retire. The operator decides.
- What this fork can add without contradicting it: one more outcome to consider before "keep", which is "the script does the job itself". Where a script already knows the exact answer (the slug, the ranked order, the planned link target), the script writes it and the model is not asked to. The check then has nothing to check and goes with the job. This is a redesign of a part, allowed by signpost 3a, and it belongs to the new chart's review.
- 2b (by recorded results) cannot run for the content codes today, no data. It can inform, not decide.
- 2c (case by case with no test) is what the earlier decision replaced.

## Questions the fork does not ask

- Is the new chart a review of the 53 content codes only, or does it also list other lanes' checkers, hooks and gates? The second is much larger and has an existing owner path (the quarterly listing in agent-latitude).
- Does P3 move into the new chart, or stay here and accept that some fix lines are deleted later?
- Should the content checker's findings be counted per code from now on, so the next review has data? A count line per finding at verify is small. It is also one more thing, and the earlier chart set a sunset for a record nobody reads.
