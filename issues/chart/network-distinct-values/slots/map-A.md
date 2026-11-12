# Map A: network-distinct-values

Written 2026-11-10 by fresh A before reading map-B. (A) means the door read or ran it. (agent) means a read-only fact agent returned it and A did not recheck it.

## What exists today

Handing out values:

- Every site draw is a pure function of a seed. Three helper families: `pick`/`hashIndex` (generate-persona.ts), `hashOrder` (link-allocator.ts), `drawWithoutReplacement` (generate-sitemap.ts) (agent).
- Cross-site exclusion already exists per kind: persona cell and editorial identity (blacklist, `identity_pool_exhausted`), names (shared preview, satellite-identity-spread), contact pair (`CONTACT_PAIRS_EXHAUSTED`), QA topics and geo scopes (`QA_*_POOL_TOO_SMALL`), page records, URL slugs and neighborhoods (`SLUG_POOL_TOO_SMALL`, network-distinct-slugs, merged 2026-11-09), hosting account, dilutor links, layout variants and favicons at render (`VARIANT_SPREAD_EXHAUSTED`, `FAVICON_MARKS_EXHAUSTED`) (agent, codes confirmed by A's grep).
- The pool build already previews every site's draws for the whole network and refuses: `build-pools.ts` calls `selectFitSites` and halts `POOL_DRAWS_UNCERTIFIED`, `POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`, `POOL_COUNT_INSUFFICIENT` (A, build-pools.ts:840-881, :1096-1100).
- Not covered (agent, unchecked): persona name parts have no distinctness in the read lines, the anchor home path wraps by modulo, the dilutor shortage checks only the total.
- No shared rule for a short pool: slugs halt, identity fails the preview, ranked windows allow "honest repetition" (ranked-opening-run assigned-windows.md) (agent).

Checking repeats:

- Content floor, before render: `verify-network.ts` `repeatFindings` (paragraph sentences), `headingRepeatFindings` (h2 to h6), `chromeRepeatFindings` (chrome.json strings). All read the markdown bodies in `04-content`, never the rendered pages (A, :984, :1375, :1580-1811).
- Its allowed repeats are computed per page from data, not from a list: section-root titles, page title, supplied facts, quotations, topic and claim passages, dossier rows, and everything inside `<footer>` (A, `collectPageCopy` :1593-1645).
- Not read by the floor: page titles and H1, meta descriptions, image alt text, the home-display sidecar, table cells, list text outside paragraphs, renderer package text, footer text (A, same lines).
- Rendered audit, after render: `test-audit-satellite-network` compares sites pairwise by content overlap, URL slugs, DOM shape and design system against calibrated thresholds, plus `chrome-repeat.ts` and shared photo and favicon hashes (A, script headers). A pairwise overlap score does not see one short string shared by all ten sites.
- `check-site-design.ts` has a package-sentence repeat check (network-spread, agent).

## The 15 issues by cause (agent, A read the summary only)

- Pool too small: 3 (#537, #564, #529 low confidence). #564 is fixed for every slug kind by network-distinct-slugs.
- The same instruction for every site, so every writer makes the same choice: 5 (#398, #526, #542, #544, #558). Section order, a fixed section, the opening move, the ranked list's starting rank.
- A check that did not read the field: 3 (#504, #530, #536).
- A check that flagged valid text: 2 (#328, #561).
- Other: 2 (#528, #539, a parser defect and its follow-up).

The working statement reaches at most 6 of 15. The largest group is not a value from a pool and not an exact repeat.

## Locks from earlier charts

- Nav labels may not repeat across sites at any length, other chrome strings from 4 words (chrome-copy-collisions, `chrome-repeat.ts` `isLabelField`) (A). So "nav labels" is not on a shared-on-purpose list. It is the opposite.
- Deterministic proofs only for sameness, heading floor unchanged, paraphrased heading formulas off route (sameness-contracts, network-spread) (A).
- One network copy review session by a model sits behind the deterministic floor (satellite-copy-variety copy-check) (A).
- A cross-site URL slug check was ruled out because the draw makes the repeat impossible (pool-slug-repeat Off route) (agent).
- Dossier rows are data and stay out of the repeat input (dossier-row-repeat) (A, code).
- Recorded plan values never move: `PLAN_DRIFT`, deployed personas kept, planned sitemaps kept (agent). Lessons 2026-09-28 and 2026-10-24: changing what feeds a seed or a pool file changes sibling draws.
- An exact repeat fix belongs on the layer that receives the field and converges (lesson 2026-10-29).
- Signposts: fix forward, live networks stay, networks in flight must be able to receive fixes, this repo only.

## Forks

F1. One draw helper, or leave the draws alone?

- a. Replace the three helper families with one. Could change seeds or pick order, which drifts every network in flight (`PLAN_DRIFT`). Gain is small: exclusion and shortage halts already exist per kind.
- b. Leave the draws. Add one check on the finished plan of all sites: every assigned value is compared across sites and a repeat fails unless that field is declared shared. It runs inside the shared preview, so the pool build refuses before anything is recorded. New hand-out code is covered without anyone remembering to add a check.
- c. Only close the named gaps (name parts, anchor wrap, dilutor slices).
- A leans b. It needs a real list of plan fields and which are shared on purpose (site type, geography, client link target).

F2. Where does the "all visible text" check read?

- a. Rendered HTML in the network audit. Sees everything, including renderer package text. Finds repeats late, after render, and must map a string back to its source file for repair.
- b. Source files at the content floor: bodies plus every other text source (sitemap titles, meta, alt text, sidecar, chrome). Repairs converge where they do today. A new text source is missed until someone adds it, which is today's failure.
- c. Both: the floor stays as the repairing check, and the rendered check is a backstop that fails when it finds a repeat the floor did not report. The backstop names the missing source.
- A leans c or a. Open: what the rendered check may ignore. Today's exemptions are computed from data per page, so a static list will not work.

F3. Exact strings only, or repeated phrases too?

- a. Exact normalized strings (sentence, heading, label), as today.
- b. Also any phrase of N words that appears on at least K of the network's sites. This is the only deterministic option that reaches the largest group ("open this guide first" on 10 of 10 homes).
- Risk of b: ordinary topic phrases trip it. It needs a count on real content before N and K can be named.

F4. Does this chart take the largest group at all?

- a. No. It stays with the editorial pass and the model copy review, and this chart records it.
- b. Yes, through F3b.
- c. Yes, through a rule on writer instructions: an instruction that fixes order or wording for every site becomes a per-site assignment. That overlaps writer-checker-rule-source (W4).

F5. Ten sites in the gate?

- a. Plan only: a synthetic 10-site config through pool build and plan. Script-only, no model, no render. Catches pool and draw failures at the size where they showed.
- b. Grow the whole fixture network to 10 sites. Needs paid re-recording of model outputs and makes the gate slower.
- c. Nothing new. 10-site synthetic cases already exist in single tests (`site-draws-preview.test.ts`, `verify-network.test.ts`, agent).
- A leans a. Plan time for 10 sites is unmeasured.

F6. What does a short pool do, everywhere?

- Today three behaviors. One rule (refuse before recording, name pool, size and need) would be a binding decision for F1. "Honest repetition" for ranked windows is a taken operator decision and would stay as a declared exception.

## Practitioner questions

- Which repeats did a human reviewer actually object to, and which did only a check object to?
- Is a repeat between two sites as bad as one across ten? Today any two sites fail.
- When a repeat is found, who repairs it and does the repair converge? #561 moved the collision around each round.
- What does a network in flight do when a new check finds an old repeat it cannot repair?

## Pitfalls over the lifetime

- A check that reads everything turns every shared true fact into a finding unless exemptions come from data. Each false finding is a paid repair round.
- A check added after planning cannot be satisfied by a network whose plan is recorded. It needs a rule for recorded repeats (keep, as network-distinct-slugs did).
- Touching a seed or a pool file's bytes drifts sibling draws.
- A declared shared list becomes the new pile if adding to it is the easy fix.
- Two checks over the same text (floor and rendered) can disagree after a renderer change.

## Split A would propose

1. Plan check: no value repeats across the finished plan unless declared shared, with a 10-site plan-only case (F1b, F5a, F6).
2. Rendered text backstop: every visible string, with data-derived exemptions (F2, F3a).
3. Repeated phrases across sites (F3b), only after a free count on real content.

1 and 2 do not depend on each other. 3 depends on the count.

## The two open points

- Shared-on-purpose list: for text it is near empty by earlier decision, and the real exemptions are data (facts, quotes, dossier rows, the client's name). For plan values it is a short list of fields. Sizing needs the rendered text of a real 10-site network. None was found on this machine outside the framework repo.
- Ten sites in the gate: yes for plan only. Not for the full fixture without a paid re-record.

## Is the working statement right?

Half. The refusal on a short pool mostly exists, kind by kind, and the pool build already previews the whole network. One new helper would add risk and little cover. The simpler change is one deny-by-default check at each end: on the finished plan and on the rendered text. Neither reaches the largest group of issues, which F3 and F4 decide.
