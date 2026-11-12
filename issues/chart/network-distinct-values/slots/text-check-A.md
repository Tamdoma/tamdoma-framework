# Slot A: text-check fork notes

Written 2026-11-10 by A, HEAD d41fd0ce3f. Order note: fresh A took over this fork after B's notes were collected, so these notes are not blind. A holds B's notes. Each point below is A's own position, with A's own check where one is cited. (A) means A read or ran it. (agent) means a read-only fact agent returned it and A spot-checked only the cited line.

Picks: 1a, 2a, 3a, 4a, 5a. One added rule decides most of the hard cases: who can fix a string decides whether it can fail.

## The added rule: three kinds of owner

Every text source is registered with one owner kind.

- Writer-owned: a writer, designer or placement lane wrote it and can rewrite it. Bodies, meta descriptions, home display, chrome, package literals, photo alt text. A repeat fails and the repair goes to that owner.
- Plan-owned: a script drew or copied it and the plan is recorded. Page titles, business name, anchor text, provider names, contact field labels. It is read as comparison input. A writer-owned string that equals another site's plan-owned string fails on the writer's side. Two plan-owned strings that are equal are not a finding of this rule. Their distinctness is the draw's job (scope 1a).
- Renderer-fixed: a constant in renderer code, the same on every site by construction ("Skip to content", the "Home" breadcrumb). Not a finding.

Why: the rule can only demand a repair from an owner that can make one. A finding nobody can repair is #561 again (a finding that never converges). This removes the need for a new title-repair route and for any change to `PLAN_DRIFT`.

Cost: an equal plan-made title on two sites is not caught here. Whether that can happen today is an open fact (see Q4).

## Q1. Where the rule reads

Pick 1a, run at two points with one collector.

- Point 1, content verify: bodies, meta descriptions, chrome and titles exist. Display text, alt text and designer packages do not yet (A, blueprint `satellite-network-v2.md` phase list :26-:73: content-prep, finalize, review, content-verify, then photo-gate, homepage-design, network-build).
- Point 2, one closing pass before the build: every source exists. This is the pass that proves the network clean.
- The inventory is tied to what the renderer reads, not to a hand list. A file the renderer does not read cannot reach a page. A test fails when the renderer reads a text input that the collector has no entry for. This removes "a new text source is missed until someone remembers it", which is today's failure.
- Limit of that idea today: the renderer's reads are not in one place. `site-dist.ts` `SiteInputs` (:118-:146) holds persona, sitemap, schema, link plan, chrome and home display. Photos (`site-dist.ts` :768-:772) and the design package (`site-package-render.ts`) are read elsewhere (agent, A checked the type). How the test learns the read set is a leaf design point.

Cost: every source needs an entry with file, field, role and owner kind. Two run points instead of one.

Rejected:
- 1b. A built page has no map from a string back to its file. The repair owner would be guessed.
- 1c. A second reader over built pages needs the same exemptions and the same units, and can disagree with the first after a renderer change (map-merged lifetime traps). The renderer-input test above gives the "nothing was missed" proof without a second reader.

Evidence, better-than-training, inspected 2026-11-10: blueprint phase order (A). `render-page.ts` `assertNoRawHtml` :52 halts `RAW_HTML_IN_PAGE` (A). So the raw-HTML gap in the body reader is already refused at render and the collector does not need to parse raw HTML. `site-dist.ts` :684-:686 uses the home display headline as the home title (A).

Pitfalls and what removes them:
- A source checked before it exists looks clean. Each run point names its expected sources, and only the closing pass may say "network clean".
- A late finding has no route to its owner. The closing pass sits where the content, display, package and photo routes can still be re-entered (blueprint `entry_phases` :11 lists content-review, network-photo-gate, network-homepage-design, network-build). Which step hosts it is a design fork after this round.

## Q2. Which text counts

Pick 2a. Bounded by one test: text that a source file puts into the built site and a browser, a screen reader or a search result can show. That is element text, page title, meta description, alt text, and package attributes that are shown or read aloud (aria-label, placeholder, title), plus text inside the package logo.

Out: text inside photo pixels, internal ids, file paths, prompts and briefs.

CSS-generated text (`content: "..."` in the package stylesheet): no check reads or forbids it today. `site-design.ts` `checkSafety` runs on templates, chrome, logo and mark, not on the stylesheet, and `checkNetworkPackageSentences` (:1032) reads chrome and templates only (agent, A confirmed no CSS content check by grep). A's view: the package check refuses words in CSS `content`, so no text can sit there. Refusing removes the case. Reading it would add a CSS text reader. Needs a free count of `content:` use in existing packages before it is promised.

Rejected: 2b. Meta descriptions show in search results and alt text is read aloud. Both have one clear source field and one owner.

Pitfall: one authored field shown in several places (home headline as H1, title and social title) counted as several strings. Removed by comparing source fields, not their copies.

## Q3. Length rule

Pick 3a, for newly covered places only. Roles are fixed in the source entry, never chosen after a collision.

- Heading or label, any length: home display headline, designer headings, package button and link labels.
- Prose, from 4 words: meta descriptions, alt text, designer sentences, logo text.
- Unchanged: the body sentence rule, the chrome rule (nav labels and the 404 return link at any length, other chrome fields from 4 words).

Cost: a short prose repeat such as a two-word alt text stays. Accepted, because short true descriptions ("Team photo") cannot be varied honestly.

Rejected: 3b forces invented wording for short true text. 3c repeats the measured package-heading gap.

## Q4. Networks in flight

Pick 4a, limited by the owner rule above.

- Writer-owned text on a site still being built: the rule applies in full. Each source has a repair route today: page repair for bodies and meta, chrome and display repair units, design repair for packages, the placement lane for alt text (B's U1-U4, A spot-checked the title chain only).
- Plan-owned text: never a failing unit, so no recorded plan value moves and no new repair route is needed. This removes B's open question about making a recorded title repairable.
- A spent package repair allowance: the design lane already stops for the operator there. The rule adds findings, not a reset. Keep the existing stop.
- Sites that are live: read as peers, never repaired.

Cost: a network in flight can get a repair round on text that was already accepted, then a rebuild and a fresh review.

Rejected: 4b needs a recorded "accepted before" boundary per string and leaves known repeats in a network that can still be fixed. 4c lets a known repeat ship.

Fact (agent, A checked the three lines): plan-made titles do repeat across sites today, by construction. `generate-sitemap.ts` gives every site the home title `'Home'` (:641), the contact title from `titleize(contact_slug ?? 'contact')` (:731) and `titleize('thank-you')` (:790). Provider review pages take the provider's name as title, and two sites can review the same provider. No code reserves page titles across sites. So a title rule of "headings fail at any length" would fail every network on "Contact" with no owner able to repair it. The owner rule is what prevents that.

## Q5. Unreadable peer

Pick 5a, with membership stated first.

- A peer is every ledger site that is not being worked on, except a site in state `archived` or `aborted`. Those two are the end states of a teardown (`site-state.ts` :1-:15 and its transition table, agent, A checked the union). Today the filter takes every ledger site that is not affected and does not look at state (`verify-network.ts` :2815-:2817, A).
- Today's tolerant reading has two shapes (agent, `verify-network.ts` `collectPeerCopy` :1662-:1701): a missing content folder drops the whole peer, and a missing manifest, body, evidence or chrome file keeps the peer with less text. Both pass.
- A peer's required surface that cannot be read fails the comparison with the site and the surface named. The failure is an input failure. It never creates a repair on the peer.
- A cycle that accepts no new output still stands down, as today.

Cost: a live peer whose local files are gone blocks acceptance until they are restored or the site is archived in the ledger.

Rejected: 5b. A comparison that skipped a site cannot say the network is clean.

## Questions the fork does not ask

- Which step hosts the closing pass, and how does a late finding re-enter its owner's route? (design fork after this round)
- Does the collector replace the three existing readers (`repeatFindings`, `headingRepeatFindings`, `chromeRepeatFindings`) and the package sentence check, or sit beside them? A's view: replace, under signposts 3a and 4a, with their existing proofs kept passing.
