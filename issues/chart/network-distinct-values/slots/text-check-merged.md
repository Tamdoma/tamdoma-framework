# Merged notes: text-check

Merged 2026-11-10 by A from slots/text-check-A.md and slots/text-check-B.md. Tags name the slots that hold a point. A tag cites only a line that slot wrote. A's notes were written after B's were collected, so A is not blind on this fork.

Picks: 1a, 2a, 3a, 4a, 5a (A,B). The slots differ on how far 4a reaches and on three added rules, listed at the end.

## Q1. Where the rule reads

- 1a (A,B). Source files, checked when their owners finish and once more in a closing pass before the build, when every source exists. Only the closing pass proves the network clean. Reason: the pipeline writes display text, photo alt text and designer packages after content verify (blueprint `satellite-network-v2.md` phase order, A,B). Cost: every source needs an entry with file, field, role and owner. Two run points.
- 1b rejected (A,B). Built output has no general map from a string back to its source, and late repair routes differ (`PAGE_CONTENT_REPAIR_REQUIRED`, `PHOTO_REPAIR_REQUIRED`, operator disposition for chrome) (B, F5, M2).
- 1c rejected (A,B). A second reader over built pages needs the same exemptions and units and can disagree with the first (A,B). Reuse the renderer's pre-build composition (`site-package-render.ts` `checkPackagePagesRender`, `expandPackageBindings`) instead of a second interpretation (B).
- Keep the `RAW_HTML_IN_PAGE` refusal (`render-page.ts` `assertNoRawHtml` :52). The collector must not make raw HTML legal (B). So the raw-HTML gap in the body reader needs no parser: it is refused at render (A).
- Pitfall: a source checked before it exists looks clean. Removed by naming each run point's expected sources (A,B).
- Pitfall: a late finding has no route to its owner. No generic router exists today (B, Q6). The blueprint's `entry_phases` (:11) already allow re-entry at content-review, photo-gate, homepage-design and network-build (A). Which step hosts the closing pass is a design fork after this round (A,B).

## Q2. Which text counts

- 2a (A,B). Text that a source file puts into the built site and that a browser, screen reader or search result can show: element text, page title, meta description, non-decorative alt text, package attributes that are shown or read aloud, text in the package logo. Cost: meta descriptions and alt text need a comparison role and a repair route (B).
- 2b rejected (A,B). Meta descriptions reach search results and alt text reaches screen readers. Both have one source field and one owner.
- Out: text inside photo pixels, internal ids, file paths, prompts and directions the output never uses. Decorative empty alt stays valid (A,B).
- One authored field shown in several places (home headline as H1, title and social title, 404 fields) is one string, compared by source field (A,B).
- Sources and owners, B's list T1-T10 (B): bodies and meta descriptions (page writer), page titles (plan), home display (display-copy writer), chrome and 404 (content prep), package literals and attributes (designer), contact field labels (plan vocabulary, rendered by the designer), photo alt (placement lane), logo text and renderer-fixed UI, plan and factual text.

## Q3. Length rule for newly covered places

- 3a (A,B), for new places only. Roles are set in the source entry, never chosen after a collision.
- Heading or label, any length: home display headline, designer headings such as "Our services" (A,B).
- Prose, from 4 words: meta descriptions, alt text, designer sentences (A,B).
- Unchanged: the body sentence rule has no 4-word minimum and keeps it. Chrome keeps its rule: nav labels and the 404 return link at any length, other chrome fields from 4 words, including `not_found.heading` (B, A agrees).
- Cost: a short prose repeat such as a two-word alt text stays (A,B).
- 3b rejected: forces invented wording for short true text (A,B). 3c rejected: repeats the measured package-heading gap (A,B).
- Pitfall: inline markup changes word counts. Removed by normalizing the whole unit before counting and keeping sentences, cells and headings as units (B).

## Q4. Networks in flight

- 4a as the outcome (A,B): earlier acceptance does not exempt mutable text on a site still being built. Live sites are read-only comparison input.
- Repair routes that exist today (B, U1-U4): page repair for bodies and meta descriptions, chrome and display repair units, design repair for package literals within its repair allowance, the photo gate's placement path for alt text.
- No route exists for plan-owned text (B, U5): a page title is copied from the sitemap by `prepare-briefs.ts` and stamped again by `assemble-page.ts` on every repair, and `PLAN_DRIFT` guards the plan. A paragraph repair cannot change a title.
- 4b rejected (A,B): needs an "accepted before" boundary per string and keeps known repeats in a network that can still be fixed. 4c rejected (A,B): a known repeat ships.
- Cost: an in-flight network can get a repair round on accepted text, then a rebuild, photo recheck and fresh review (A,B).

## Q5. Unreadable peer

- 5a (A,B). A peer surface that is required at the current stage and cannot be read fails the comparison and names the site and the surface. It is an input failure, never a repair on the peer. The stand-down for a cycle that accepts no new output stays.
- 5b rejected (A,B): a comparison that skipped a site cannot say the network is clean.
- Today (A,B): `verify-network.ts` `collectPeerCopy` drops a peer with no content folder and keeps a peer with a missing manifest, body, evidence or chrome file with less text. Both pass. Two tests assert exit 0 and no peer writes (B, P1, P2).
- Test change (B): the exit expectations change. The byte-identical-peer and no-peer-repair assertions stay.
- Required surfaces come from the accepted page set, the phase and the renderer contract, never from which files happen to exist (B, R14).
- Cost: a live peer with missing local files blocks acceptance until they are restored or membership is resolved (A,B).

## Where the slots differ

D1. Who can fix a string decides whether it can fail (A). Three owner kinds per source entry:
- Writer-owned (bodies, meta, display, chrome, package literals, alt): a repeat fails, the repair goes to the owner.
- Plan-owned (page titles, business name, anchor text, provider names, contact field labels): comparison input only. A writer-owned string equal to another site's plan-owned string fails on the writer's side. Two equal plan-owned strings are not a finding of this rule. Distinctness of plan values is the draw's job (scope 1a).
- Renderer-fixed ("Skip to content", "Home" breadcrumb): not a finding.
Evidence (agent, A checked the lines): every site gets title `'Home'` (`generate-sitemap.ts` :641), a contact title from `titleize(contact_slug ?? 'contact')` (:731) and `titleize('thank-you')` (:790). Provider review titles are provider names, which two sites can share. No code reserves page titles across sites. Under "headings fail at any length" without this rule, every network fails on "Contact" and nobody can repair it.
Effect on B's Q9: no recorded title needs to become repairable, so 4a does not wait on the in-flight-plan-upgrade chart (W3). B's position: the W3 route must be named before an unexempt locked title can block acceptance (B, D4, Q9).

D2. Spent package repair allowance (A): the design lane already stops for the operator when the allowance is spent. The rule adds findings, not a reset. Keep that stop and build nothing new. B's position: name the fresh repair admission before claiming every accepted package can be repaired (B, R12).

D3. Peer membership (A): every ledger site not being worked on, except states `archived` and `aborted`, the end states of a teardown (`site-state.ts` union and transition table). Today the filter ignores state (`verify-network.ts` :2815-:2817). B asked the question and gave no rule (B, Q10).

D4. Inventory tied to the renderer's reads (A): a test fails when the renderer reads a text input the collector has no entry for. Limit: the reads are split today. `SiteInputs` (`site-dist.ts` :118-:146) holds persona, sitemap, schema, link plan, chrome and home display. Photos and the design package are read elsewhere. B asks for source registration and renderer composition tested together and names no mechanism (B, D1 cost).

D5. CSS-generated text (A): no check reads or forbids `content: "..."` in the package stylesheet (`site-design.ts` `checkSafety` skips the stylesheet, `checkNetworkPackageSentences` :1032 reads chrome and templates). A's view: the package check refuses words in CSS `content`, pending a free count of its use in existing packages. B: no general rule established, do not claim an HTML text walk sees it (B, T9).

D6. The existing readers (A): the one collector replaces `repeatFindings`, `headingRepeatFindings`, `chromeRepeatFindings` and the package sentence check, with their existing proofs kept passing (signposts 3a, 4a). B did not address replace versus sit beside.

## Open questions

- Which step hosts the closing pass and how a late finding re-enters its owner's route (A,B).
- The output-bearing attribute, SVG and CSS boundary (B, Q7), partly answered by Q2 and D5.
- Whether a network can hold deployed sites with no update cycle, which `affectedSites` would treat as affected (A).
