# Merged map: network-distinct-values

Merged 2026-11-10 by A from slots/map-A.md and slots/map-B.md. Tags name the slots that hold a point. A tag cites only a line that slot wrote.

## Agreed

- No single helper for all draws. Values follow four different rules today: must be unique, may be reused up to a cap, must stay true data, only need a spread. One helper would have to encode all four, and changing seeds or pick order drifts networks in flight. (A,B)
- The draws are already centralized in one shared preview (`site-draws.ts` `previewSiteDraws`), and the pool build refuses a short pool before anything is recorded (`build-pools.ts` `POOL_DRAWS_FAILED`, `POOL_COUNT_INSUFFICIENT`). The #564 failure is fixed for every slug kind. (A,B)
- The strongest remaining change is on the text side: compare all authored text, not a hand list of fields, and keep the source that wrote each string so the repair goes there. (A,B)
- Allowed repeats cannot be one short list. Today they are computed from data and position: titles, supplied facts, quotations, claim passages, dossier rows inside their ranked list. Nav labels must stay different across sites by an earlier decision. (A,B)
- An exact text check does not reach sameness of structure. #526 reports no two equal sentences and #542 reports paraphrased moves. (A,B)
- Ten sites: slim 10-site cases already exist and pass in under 2 seconds together (B, P1 and P2). They run in `framework:verify`, the merge check, not in `framework:verify:cheap` (A, package.json:128, :132, :181, :186). Growing the full recorded fixture to 10 sites needs paid recordings and is unproven inside the 75-second fixture limit. (A,B)
- Lifetime traps: distinct rows that collapse to one emitted value, a seed input that changes old picks, pool files shared by sibling draws, true facts turned into findings that never converge (#561), source and rendered checks that disagree. (A,B)

## Gaps shown on the text side

- A raw HTML paragraph in a body gives no sentences: `pageSentences('<p>This identical line reaches both sites.</p>')` returns `[]`. Inline code text is dropped. (B, P3)
- Package headings are not compared: `packageSentences('<h2>Read these guides</h2>', 'home.html')` returns `[]`, because that check keeps only punctuated sentences of 4 words or more. (B, P3)
- The home-display sidecar has no cross-site comparison. (A,B)
- Page titles and H1, meta descriptions, image alt text and table cells are not read by the content floor. (A)
- A string written by the designer on one site and by the writer on another is compared by neither check. (B)
- A peer site whose files cannot be read silently shrinks the comparison, so an incomplete comparison can look clean. (B)
- The rendered audit compares pairwise overlap scores and drops shingles shared by every page of a site, so one equal short string on all ten sites passes. (A,B)

## The 15 issues

- B's reading from the reports: 2 are a pool that was too small (#537, #564), both already fixed at the source. Most of the rest are a required structure, wording or ranked presentation that every site followed (#398, #526, #529, #542, #544, #558), a field a check did not read (#504, #536, partly #530), a false finding (#561), or a label defect and its follow-ups (#328, #528, #539). (B)
- A's fact agent counted 3 pool, 5 same-instruction, 3 unread field, 2 false finding, 2 other. Same picture. (A)
- Intake correction: #558's "same four providers" is an opening run, not a four-row pool. (B)
- #530's historical exact-repeat escape stays unverified. (A,B)

## Where the slots differ

- A plan-level check. A proposed one check on the finished plan of all sites that fails any repeated value not declared shared. B asks which finite pool still lacks network reservation after #564 and what failing case proves it, and would add nothing without one. (A) vs (B)
- Repeated phrases. A raised counting phrases that appear on most sites, as the only deterministic way toward the largest group. B keeps that group with the editorial pass and the model copy review. (A) vs (B)
- Ten sites. B would add the existing 10-site cases to the cheap gate. A notes they already gate every merge. (B) vs (A)
- Networks in flight. B wants one already-building network to take the new check and finish its repairs, with the upgrade mechanism owned by the in-flight-plan-upgrade chart. A only named the need for a rule on recorded repeats. (B)

## Open questions carried to forks

- What counts as text a visitor can read: closed mobile menu, form errors, 404, thank-you, alt text, accessible names. (B)
- Which stage owns the check and what it can read and repair before a build exists. (A,B)
- What a network in flight does with an old repeat the new check finds. (A,B)
