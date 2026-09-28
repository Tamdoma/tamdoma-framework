# Must every page link the client?

## Question
Q1 · Must every page on a satellite carry a client link?
- A No. Zero or one contextual client link per page where it helps the reader, and no site-wide footer client link.
- B Yes, keep one per page and vary its placement and anchor.

### Carries
- plan-script criterion 6: "Every page has exactly one primary-client referral". A reverses it.
- satellite-build: renderer owns footer markup (render-page.ts:168-184).

## Findings
- link-allocator.ts:83,216-250 makes a client link mandatory on every page. site-dist.ts:173-189 and render-page.ts:169 add one footer client link to every page site-wide. (A,B,C)
- All three slots recommend A. B: zero or one contextual link where useful. C: per-site rate with a ceiling. A: planned subset, body only.
- Pitfall: every count of "exactly one referral" (content-batch, verify) changes with criterion 6. Citations to the client domain count against the same budget. (B,C)
- Research: better-than-training · Google Search spam policies, accessed 2026-09-28 (B) · distributed footer links and links placed for ranking are named as link spam.
- Blind round 2026-09-28: slots/client-link-rule-A.md, -B.md, -C.md, merged in slots/client-link-rule-merged.md with rebuttals -rebuttal-B.md and -rebuttal-C.md. Agreed by all three before the operator round: no client link in shared chrome, at most one client-domain link per page with citations counted, no site links from every page, #76 and #77 leave for their own fork.
- Operator round 1, 2026-09-28 (verbatim): "1 - there should be only one link (either in the body or in the footer) per the entire website. If it's in the footer, then it's on all pages. If body, just the homepage. | 2a | 3a | 4a"
  - Q1 answer: one client link per site, either a site-wide footer link or one body link on the homepage. This overrides the slots' "no chrome link" agreement for footer sites. Follow-up: how sites split between footer and homepage, and what happens to client-domain citations on review pages.
  - Q2-O1: keep the anchor-type mix minus exact_match. Q3-O1: one client-domain link, citations count. Q4-O1: new networks only.

## Taken
Operator round 2, 2026-09-28 (verbatim): "1a | 2a |", answering QE and QF.

Taken 2026-09-28:
- Q1: each satellite site links the client exactly once. Either one site-wide footer link, shown on every page, or one body link on the homepage only. No other page links the client. Supersedes plan-script criterion 6 ("Every page has exactly one primary-client referral"). Reason, operator: "there should be only one link (either in the body or in the footer) per the entire website. If it's in the footer, then it's on all pages. If body, just the homepage."
- QE-O1: most sites of a network use the homepage body link. Only 1 or 2 sites per network use the footer link. The planner picks which sites. Reason: the operator's #80 framing ("only live in a couple of site's footers") and Google's spam policy naming widely distributed footer links. Foreclosed: half and half (O2), homepage only (O3).
- QF-O1: review pages never link the client's website. Facts about the client cite another source, such as its Google listing, or carry no link. Foreclosed: a review citation replacing the site link (O2).
- Q2-O1: keep the network anchor-type mix over the planned client links, drop exact_match from the default mix. The writer phrases partial anchors and `anchor-text-probe.md` judges them. Foreclosed: writer-chosen anchors with no mix (O2).
- Q3-O1: at most one client-domain link per page, citations counted. With Q1 and QF this means no client-domain link outside the one site link.
- Q4-O1: the rule applies to new networks. A v2 network built earlier gets it only through an explicit upgrade (update-loop Q43). Foreclosed: upgrading existing v2 sites now (O2).
Operator correction 2026-09-28, QH (verbatim): "2 - Networks up to 5 -> 1 footer link, networks up to 10 <- 2 footer links. 1 footer link for every 5 batch". Binding over QE-O1's "1 or 2": the number of footer sites is ceil(sites / 5). A network of 1 to 5 sites has 1 footer site, 6 to 10 has 2, 11 to 15 has 3. Every other site uses the homepage body link. Foreclosed: size bands with no footer site under 5 (O1), always 1 (O2), always 2 (O3).
Leaf review 2026-09-28 (slots/leaf-draft-review-B.md R1, -C.md D9) raised QI (keep the old rule for existing v2 networks?) and QJ (review sites have a top-N list at `/`, no homepage). No v2 ledger or render record exists on this machine outside framework tests.
Operator 2026-09-28 (verbatim): "1a | 2 - only the client, which is #1, should be linked to from the rank list item"
- QI-O1: the new rule replaces the v2 rule outright. No old-rule path is kept, because no v2 network has been built. Q4-O1 holds. Foreclosed: both rules chosen by config version (O2).
- QJ: a review site's one client link is the client's #1 item in the rank list on its root top-N page, pointing to the client website. No other rank list item links anywhere. Review sites always use this link and are never footer sites. This narrows QF-O1 to every review page except that one rank list item. Foreclosed: no client link on review sites (O1), review sites as footer sites (O2, O3).
Correction 2026-09-28 (topical-page-planning round, slots/page-record-shape-merged.md): QJ was asked on a wrong premise. Every review site has a homepage at `/` and several top-N lists. Operator (verbatim) "qk - o1". QK-O1: the planner picks one top-N list per review site, and only the client's #1 item on that list links the client website. The homepage and other lists carry no client link. Replaces "root top-N page" in QJ. Foreclosed: homepage link on review sites (O2).
