# Text check: how the one rule works

## Question

Q1. Where does the one rule read the text?

- 1a From the source files, before the sites are built. Every text source is registered with the writer that owns it. The repair goes to that writer, as today.
- 1b From the built pages, after the build. It sees everything a page shows and maps each string back to its source for the repair.
- 1c Both. The source side finds and repairs. A pass over the built pages fails when it finds a written repeat that the source side did not report, and names the page and the string.

Q2. Which text counts as written for the site?

- 2a Everything a visitor or a search result can show: bodies, headings, home display text, designer package text, chrome, page titles, meta descriptions, image alt text, and the fixed pages (404, thank-you, contact form labels).
- 2b Only what a visitor reads on the page: 2a without meta descriptions and alt text.

Q3. Which length rule do short strings get in newly covered places, such as a page title "Contact", a designer heading "Our services" or alt text "Team photo"?

- 3a Each new place takes the rule of the nearest existing role: headings and labels fail at any length, prose fails from 4 words.
- 3b Every newly covered string fails at any length.
- 3c Newly covered strings fail only from 4 words.

Q4. What happens on a network that is being built when the rule lands and already holds repeats in accepted text? A live network stays as it is in every option.

- 4a The rule applies in full. Old repeats are found and repaired through the normal repair route.
- 4b The rule applies to text written or rewritten after it lands. Text accepted before stays, as recorded slugs stayed in network-distinct-slugs.
- 4c The rule reports old repeats on such a network without failing it.

Q5. What happens when a peer site's text cannot be read?

- 5a The comparison fails and names the site and the missing surface.
- 5b Today's behavior: the unreadable peer contributes less and the comparison passes on what it could read.

Q6. What does the rule do with text the plan made, such as the page titles "Home" and "Contact", provider names and contact form labels? (added 2026-11-10 after the slot exchange)

- 6a The rule reads it and does not fail on it. A writer's text that copies another site's plan-made text still fails on the writer's side, under today's fact and name exemptions. Distinct plan values stay the job of the draws and the pool build.
- 6b The rule fails on repeated plan-made text too, with allowed repeats named per role.

### Carries

- Scope fork (forks/scope.md), operator 2026-11-10, verbatim: "1a, 2a, 3a, 4 - i dont want to run any paid tests fir this. Maybe just one,". 1a: the draws stay. 2a: one collection rule for all authored text with its source, exact repeats fail, the repair goes to the source. 3a: sameness of structure in different words is not this chart's.
- Limit for this chart from the same words (A's reading): no paid test, at most one as an exception, named to the operator before it runs.
- 2a applies the existing role rules to the complete inventory. It is not one global list of allowed strings and not a stricter chrome rule (slots/scope-merged.md).
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes and a live network stays as it is. This repo only.
- Earlier locks: nav labels differ across sites at any length and other chrome strings from 4 words (chrome-copy-collisions, `chrome-repeat.ts`). Deterministic proofs only for sameness (sameness-contracts). One model copy review sits behind the deterministic floor (satellite-copy-variety). Dossier rows inside their ranked list are data (dossier-row-repeat). Recorded plan values never move (`PLAN_DRIFT`). The heading floor's 10-site proof and its missing-peer cases (network-spread heading-floor-scale). The package sentence check in `check-site-design.ts` (network-spread design-axes).
- Lesson 2026-10-29: an exact repeat fix belongs on the layer that receives the field and converges.
- Related fork paths: forks/scope.md. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/text-check-A.md, slots/text-check-B.md, slots/text-check-merged.md, slots/text-check-rebuttal-B.md. A and B both pick 1a, 2a, 3a, 4a, 5a. A's notes were written after B's were collected.

Research, all tier better-than-training (inspected code, 2026-11-10, HEAD d41fd0ce3f):

- Q1. The pipeline writes display text, photo alt text and designer packages after content verify (blueprint `satellite-network-v2.md` phase list: content-prep, finalize, review, content-verify, photo-gate, homepage-design, network-build) (A,B). Built output has no general map from a string to its source, and late repair routes differ per kind (`verify-rendered-review.ts`: `PAGE_CONTENT_REPAIR_REQUIRED`, `PHOTO_REPAIR_REQUIRED`, operator disposition for chrome) (B). The blueprint's `entry_phases` allow re-entry at content-review, photo-gate, homepage-design and network-build (A). What it changed: 1a became "checked when written and once more in a closing pass before the build", and "which step hosts the closing pass" became an open design question.
- Q1, raw HTML. `render-page.ts` `assertNoRawHtml` halts `RAW_HTML_IN_PAGE` on the current renderer path (A,B). B's rebuttal: `render-sites.ts` also runs pinned frozen bundles, and it is not shown that every one enforces the refusal. What it changed: "the collector needs no raw-HTML reader" is not settled. It needs one free observation over every supported render path before handoff.
- Q2. Sources and owners (B, T1-T10): bodies and meta descriptions (page writer, `assemble-page.ts`), page titles (plan, `03-ia/sitemap.json` `display_title`), home display (`04-content/home-display.json`), chrome and 404 (`04-content/chrome.json`), package literals and attributes (designer, `05-design-system/site-design/`), contact field labels (`satellite-vocabulary.ts` `CONTACT_FIELD_PROFILES`), photo alt (`06-images/photos.json`, placement lane), logo text and renderer-fixed UI, plan and factual text. Meta descriptions, home display, alt text, package headings and attributes have no cross-site exact reader today (B). No check reads or forbids CSS `content` text in the package stylesheet (`site-design.ts` `checkSafety` skips the stylesheet, `checkNetworkPackageSentences` reads chrome and templates) (agent, A confirmed by grep). What it changed: 2a got a boundary (text a source file puts into the built site that a browser, screen reader or search result can show) and CSS text became an open point.
- Q3. Body sentences have no 4-word minimum. Chrome: nav labels and the 404 return link at any length, other fields from 4 words, including `not_found.heading` (`chrome-repeat.ts`) (B). What it changed: 3a is stated for newly covered places only.
- Q4. Repair routes exist for bodies and meta descriptions (page repair), chrome and display (repair units), package literals (design repair, within its allowance, `design-prep.ts`), alt text (photo gate placements) (B, U1-U4). None exists for plan-owned text: `prepare-briefs.ts` copies `display_title` and `assemble-page.ts` stamps `brief.title` on every repair (A checked :293, :667), and `PLAN_DRIFT` guards the plan (B, U5).
- Q4, titles. Plan-made titles repeat across sites by construction: `'Home'` (`generate-sitemap.ts` :641), the contact title from `titleize(contact_slug ?? 'contact')` (:731), `titleize('thank-you')` (:790), and provider review titles, which are provider names (agent, A checked the three lines). No code reserves page titles across sites in the sitemap path (agent). The pool build refuses two page records with the same title (`build-pools.ts` :547-:549, A), and a record goes to one site (`excluded_record_ids`, agent). What it changed: a new question 6 on plan-made text, and 4a no longer waits on the in-flight-plan-upgrade chart if 6a is taken.
- Q5. The peer filter takes every ledger site that is not affected and ignores state (`verify-network.ts` :2815-:2817, A). `collectPeerCopy` drops a peer with no content folder and keeps a peer with a missing manifest, body, evidence or chrome file with less text (agent, :1662-:1701). Site states `archived` and `aborted` are the end states of a teardown (`site-state.ts`, A checked the union). Two tests assert exit 0 and no peer writes for a missing peer (B). What it changed: 5a got a membership rule (all ledger sites not being worked on, except `archived` and `aborted`), accepted by B.

Rebuttal (B), slots/text-check-rebuttal-B.md:

- Plan-owned text as input only: rejected as blanket immunity. Fixed route labels and provider facts need role exceptions, an accidentally duplicated record title is still a defect, and a writer's factual use of a provider name must not fail because another site's plan holds it. A's answer: the duplicate record title is already refused at pool build (`build-pools.ts` :547-:549). A accepts the provider-name point: the writer side keeps today's fact and proper-noun exemptions. The remaining difference goes to the operator as question 6.
- Spent package repair allowance: accepted, the existing stop stays with no reset. Cost kept explicit: a new repeat can block an accepted package.
- Peer membership without `archived` and `aborted`: accepted. B notes it does not settle whether a deployed site with no update cycle counts as affected.
- Inventory tied to the renderer's reads: accepted if the test compares consumed text with the inventory. `SiteInputs` fields alone are not the full read set.
- CSS words refused: accepted only after a free count of existing packages. Keep glyph and counter uses, cover stylesheet and inline style, leave live pinned output unchanged.
- One collector replaces the existing readers: accepted once roles, stages and owners are proven. "Existing proofs pass" allows the chosen 5a change to the missing-peer exit expectations.
- Raw HTML: recorded under Q1 above.

Remaining disagreements: plan-owned text (question 6).

Open after this round, for Fog or a design fork: the step that hosts the closing pass and the route of a late finding to its owner. The free observations: raw-HTML refusal on every supported render path, CSS `content` use in existing packages. Whether a deployed site with no update cycle is treated as affected.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a". Question 7 of that round was scope Q4 and is recorded in forks/scope.md.

- Q1: 1a. The rule reads source files. It runs when the page text is done and once more in a closing pass before the build, when every source exists. The repair goes to the owner of the string. Foreclosed: 1b (built pages, owner guessed), 1c (two readers that can disagree).
- Q2: 2a. Everything a visitor, a screen reader or a search result can show. Foreclosed: 2b.
- Q3: 3a. Newly covered places take the nearest existing rule. Foreclosed: 3b, 3c.
- Q4: 4a. On a network still being built the rule applies in full and old repeats go through the normal repair. Foreclosed: 4b, 4c.
- Q5: 5a. An unreadable peer surface fails the comparison. Foreclosed: 5b.
- Q6: 6a. Plan-made text is read and never fails by itself. Foreclosed: 6b.

Binding decisions from the chosen options, carried into each affected leaf:

- B1. Only the closing pass may report the network clean. Each run point names the sources it expects (1a).
- B2. One authored field shown in several places is one string, compared by its source field (2a).
- B3. Out of the inventory: text inside photo pixels, ids, file paths, prompts and briefs. Decorative empty alt stays valid (2a).
- B4. Roles are set in the source entry, never chosen after a collision. Heading or label: any length. Prose: from 4 words. The body sentence rule and the chrome rule (`chrome-repeat.ts`, including `not_found.heading` as a 4-word field) do not change (3a).
- B5. Live sites are read-only comparison input and never receive a repair (4a, 5a).
- B6. A spent package repair allowance keeps today's stop for the operator. The rule adds no reset (4a).
- B7. Peers are every ledger site not being worked on, except states `archived` and `aborted`. A required peer surface that cannot be read is an input failure naming site and surface, never a repair on the peer. A cycle that accepts no new output still stands down. Required surfaces come from the accepted page set, the phase and the renderer contract, not from which files exist (5a).
- B8. The missing-peer tests change their exit expectation. Their no-peer-write and no-peer-repair assertions stay (5a).
- B9. Three owner kinds per source entry. Writer-owned: a repeat fails and the repair goes to the owner. Plan-owned: comparison input only. A writer-owned string equal to another site's plan-owned string fails on the writer's side under today's fact and proper-noun exemptions. Renderer-fixed: never a finding. Distinct plan values stay with the draws and the pool build (`build-pools.ts` duplicate record title refusal) (6a).

Chosen drawing, question 1:

```text
1a                              1b
write -> CHECK -> fix           write -> build -> CHECK
late text -> CHECK -> build                  (who fixes? guess)
```

Pending before handoff, named in the round: one free observation that every supported render path refuses raw HTML in pages, and one free count of CSS `content` words in existing design packages.

Handoff review, operator 2026-11-10 (door pane t3k), verbatim: "1b"

- The review offered the two leaf contracts as written (1a), the same with designer button and link words allowed to repeat when shorter than 4 words (1b), or no handoff (1c). 1b is taken: text of a button or link in a design package is compared from 4 words, like other package text. Package headings stay compared at any length. This corrects B4 for that one source only. Foreclosed: 1a, 1c. Recorded in full in forks/closing-pass.md.
