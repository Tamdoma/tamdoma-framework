# Intake: satellite-sameness

## Scope

framework group 3 (operator-approved grouping, 2026-10-28): satellite quality: #462, #463, #464, #465, #468, #469.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#462
- GitHub: Tamdoma/tamdoma-framework#463
- GitHub: Tamdoma/tamdoma-framework#464
- GitHub: Tamdoma/tamdoma-framework#465
- GitHub: Tamdoma/tamdoma-framework#468
- GitHub: Tamdoma/tamdoma-framework#469
- Operator: door pane wA:pMT, 2026-10-28T20:34Z

## Source: Tamdoma/tamdoma-framework#462

# local_qa sites in one network draw the same QA questions, topic clusters and geo scopes, so sibling sites share page titles, H1s and URLs

Source: Tamdoma/tamdoma-framework#462
URL: https://github.com/Tamdoma/tamdoma-framework/issues/462

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4 (framework release 7427df845) has 4 `local_qa` sites (site-2, 6, 8, 10). Their sitemaps hold 137 `question_detail` pages drawn from a frozen `qa-questions.json` of 60 questions, 20 `topic_cluster` pages from a `qa-topics.json` of 6 topics, and 8 `geo_cluster` pages. Across the four sites, 54 page titles repeat on 2 or 3 sites: 47 question pages (e.g. "Does sclerotherapy hurt?"), 6 topic clusters ("Varicose Vein Symptoms", "Recovery and Aftercare", ...) and 1 geo scope ("Cook County", in both the Oak Lawn and Des Plaines geo pools). A repeated title also repeats the slug, URL and H1, a cross-site fingerprint. Article and topic_hub pages do not repeat, because page records are already excluded across sites.

network-plan completes and content-verify then reports the repeats as cross-site findings, which the content repair round cannot fix since titles come from the plan.

## Location

`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (buildPages: qaQuestions, qaTopics, qaGeoScopes) and `.claude/skills/_shared/scripts/site-draws.ts` (previewSiteDraws, peerDrawState). Phase network-plan, and the network-research pool preflight (`build-pools.ts --check`).

## Reproduction

Plan a network with two or more `local_qa` sites whose summed question_detail / topic_cluster counts exceed the frozen QA pools. Every run.

## Expected behavior

No two sites in a network share a question, topic cluster or geo scope page, the same way page records are disjoint. A pool too small for disjoint draws halts at the research pool preflight with need/have, so research collects more.

## Urgency

Every network with more than one local_qa site ships sibling sites with identical page titles and URLs. Workaround: none inside the lane. Locally applied fix below, pending upstream.

## Suspected cause

Agent view. site-draws.ts passes `excluded_record_ids` (page records drawn by earlier sites and peers) into generateSitemap, but nothing equivalent for QA pools: generateSitemap reads qa-questions, qa-topics and qa-geo-scopes whole for every local_qa site, and jointSelection draws from the full pools each time. The research subroutine (`subroutines/discovery/search-pools-citations.md`) sizes the QA pools to the largest single site, not the network sum, because the preflight never asks for more.

Local fix applied: GenerateInput gains `excluded_qa_slugs`; buildPages filters questions by slug, topics and geo scopes by slugify(value); site-draws collects those slugs from peer sitemaps and from each drawn site in config order (question_detail, topic_cluster, geo_cluster pages) and passes them on. Test added in arch-differentiate-satellite-anatomy/test/question-records.test.ts; network-plan.test.ts writeSizedPools now sizes QA pools for disjoint draws. With the fix, this network's `build-pools.ts --check` halts `POOL_DRAWS_FAILED: site-6: QA_TOPIC_POOL_TOO_SMALL`, as intended.

Files read: generate-sitemap.ts, site-draws.ts, arch-discover-providers SKILL.md and search-pools-citations.md, build-pools.ts (preflight call), network-plan.test.ts writeSizedPools.
Not inspected: update-cycle idea paths beyond peerDrawState; whether search-pools-citations should state a per-topic question minimum the way page_records states 3 articles per hub.
Related reports: none found (Tamdoma/tamdoma-framework, "qa questions sitemap shared" and "question_detail title sites", all states, limit 10; filing account's reports since 2026-10-26 reviewed by title, none cover it).

## Source: Tamdoma/tamdoma-framework#463

# Rendered-review anchor capture targets the first <h2 id> in the page source even when the design hides it (display:none), so the anchor check fails "target_visible false, page stays at top" on a correct page

Source: Tamdoma/tamdoma-framework#463
URL: https://github.com/Tamdoma/tamdoma-framework/issues/463

Origin repo: Tamdoma/tamdoma-framework consumer (Albert Yang Facial Plastic Surgery project)

Unverified intake.

## Observation

Network ayang-pbn-2026-q4, site-10, renderer 1.12.0 with a site-design package. The anchor capture for the longest page `/lip-lift/what-happens-after-a-lip-lift` measures:

```json
{ "state": "anchor", "anchor": { "target_visible": false, "covered_by_pinned": false } }
```

The rendered reviewer then records a page_content fail ("anchor 1440: target_visible false, page stays at top"), and `verify-rendered-review.ts` halts `PAGE_CONTENT_REPAIR_REQUIRED`.

The target is `<h2 id="question">`, the first h2 inside `.answer`. The site's design package hides it on purpose, because on question pages the first h2 repeats the h1: `.answer > h2:first-child { display: none; }`. Fragment navigation to a `display:none` element does not scroll, so the page stays at the top. Visible headings with ids on the same page (`#short-answer`, `#the-claims-worth-quoting-back`) would be valid targets.

## Location

`.claude/skills/_shared/libraries/satellite-site-capture.ts` `firstHeadingId` (~line 245), used for the anchor job (~line 366). `.claude/skills/_shared/libraries/page-measure.mjs` `captureAnchor` (~line 1354). Phase `review-prep` / `network-rendered-review`, gate `network-review-verify`.

## Reproduction

1. A site-design package that hides the first h2 of a page kind (here `.answer > h2:first-child { display: none; }`).
2. That page kind holds the network's longest page.
3. Run `prepare-rendered-review.ts`, the review batch, then `verify-rendered-review.ts`. The anchor capture fails every time.

## Expected behavior

The anchor capture targets a heading the page actually renders, or the review treats a hidden target as not applicable, so a correct page does not fail.

## Urgency

Blocks `network-review-verify` for the network, since verify has no acceptance path for page_content findings. The only workaround is changing the site's design so the hidden heading keeps a box, which defeats the check.

## Suspected cause

Suspected (agent view): `firstHeadingId` takes the first `/<h2[^>]*\sid="([^"]+)"/` match from the dist HTML source with no notion of CSS visibility, so a stylesheet-hidden heading becomes the anchor target.
Files read: `satellite-site-capture.ts` lines 245–246 and 355–371, `page-measure.mjs` lines 224–245 and 1351–1366, the site-10 dist page and `site.css` line 407.
Not inspected: whether other page-measure states share the source-order assumption.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "firstHeadingId", "anchor capture hidden heading", "anchor target_visible", "pinned_visible", "pinned header scrolled"; #435 is related review-measurement work but a different defect).

## Source: Tamdoma/tamdoma-framework#464

# Satellite page bodies narrate the writer's inputs and method ("this page has no source", "A note on method") on most pages, and the same framing repeats across every site of a network

Source: Tamdoma/tamdoma-framework#464
URL: https://github.com/Tamdoma/tamdoma-framework/issues/464

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Page bodies written by `write-satellite-content` tell the reader about the writer's inputs and process, and the same framing repeats across the sites of one network.

- Network `metro-pain-clifton-2026-q4` (10 sites, 288 pages). When the operator added this to the verify objective, the content-verify copy judge flagged 216 of 288 pages (383 sentences).
- Example sentences:
  - "No rate guide or cost database was supplied for this page, so it prints no dollar range."
  - "This page has no source that gives a proven way to prevent lumbar spinal stenosis, so we do not offer one."
  - "This page does not name all five, because the sources we hold do not list them."
  - "We compare official pages..."
- Writers also add headings of the same kind. None of them come from the briefs:
  - "A note on method" (8 pages on site 7)
  - "Limits of this page" (7 pages on site 8)
  - "What the source does not cover" (7 pages on site 6)
  - "What this page can and cannot say"
  - "Why this page prints no price"
  - "Where this page stops"
  - "A closing note from our method"
- The heading shape "What a name/label/list does not settle/tell you/decide" appears on sites 2, 4, 7, 9 and 10.
- A reader sees what look like leftover drafting notes. The shared shapes mark the sites as one network.
- The default verify judgment flagged none of this. It surfaced only after the operator named it in the verify objective.

## Location

- Workflow: satellite-network-v2, content-writing and content-verify. Skill: `write-satellite-content`.
- Environment: Linux, framework release 7427df845.

## Reproduction

1. Write a satellite network with write-satellite-content: info_or_blog and local_qa sites whose briefs have facts that don't cover cost, prevention, or full lists.
2. Grep the bodies for "this page", "supplied", "sources we hold", "our method", or for headings about the page itself.
3. Seen on every site of this network. Sites 9 and 10 had the most.

## Expected behavior

Not provided. The reporter expects bodies to talk about the topic to the reader, without describing the page, its inputs, or the writer's method. The reporter also expects no framing or heading shape to repeat across sites.

## Urgency

- Impact: unless the operator catches it, every network written on this kit ships with process talk on most pages and repeated framing across sites. That works against the goal that sites must not read as one network.
- Workaround: the operator added the defect to the verify objective and ran a 32-batch repair round (216 pages), then a second round for headings. Both rounds required removing ledger `copy_repairs` rows by hand to get past `VERIFY_COPY_REPAIR_LIMIT`.

## Suspected cause

Supported hypothesis: the writing brief tells writers how to handle unsourced points, and nothing forbids describing the page itself, so writers fill every gap in the facts with sentences about the page, its sources, or their method.

- Main condition: `.claude/skills/write-satellite-content/kit/quickref.md` "Writing brief", line 36: "Anything those facts do not back is never stated as fact ... Write it as what the author did (from `supplied_facts`) or as something the reader should check or ask." `editorial_identity` also passes a `research_method` field (line 34). The brief has no rule against self-reference ("this page") or describing the method.
- Contributing: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` forbids "the same headings" across sites. But its "Exempt matches" section exempts "A markdown heading or section-root display title" from repeat matches. It also does not name process framing as repeated framing, so the default judgment did not flag it.
- Contributing: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` line 19 requires every site's thank-you page to "state that nothing was sent or stored". So every site states the same idea, in different words.
- Whose view: both the reporter and the agent.
- Files read: `kit/quickref.md`, `subroutines/shared/cross-site-copy-rule.md`, `subroutines/targeted/page-kind-thank_you.md`, `subroutines/targeted/repair-paragraphs.md`, all under `.claude/skills/write-satellite-content/`. These are consumer copies installed from the release snapshot.
- Not inspected: the prompts in the verify judgment step, and how `research_method` values are generated in the persona/editorial identity pool. Bodies written under a brief that forbids self-reference, still showing this pattern, would disprove the main condition.
- Related reports:
  - Tamdoma/tamdoma-framework#380 (closed): writers could not state topic facts, so pages became "questions to ask" lists. Same gap-handling area, different symptom.
  - Tamdoma/tamdoma-framework#440 (closed): contact pages said "there is no form" above the form. A similar page-describing sentence on one page kind.
  - Tamdoma/tamdoma-framework#409 (closed): about/contact outlines repeat across sites.
  - Tamdoma/tamdoma-framework#462 (open): local_qa sites share QA titles. A different cause.
  - Searched Tamdoma/tamdoma-framework: all states, own reports since 2026-10-26 (limit 20), and "write-satellite-content writing brief" (limit 8).

## Source: Tamdoma/tamdoma-framework#465

# Ledger copy_repairs rows recorded by the #428 false list-marker findings survive the fix and keep counting toward VERIFY_COPY_REPAIR_LIMIT, with no in-workflow way to clear them

Source: Tamdoma/tamdoma-framework#465
URL: https://github.com/Tamdoma/tamdoma-framework/issues/465

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

- A content-verify run on release 8e87f3ad hit the #428 false positives. It reported "1." through "4." as `cross_site_sentence_repeat`, emitted the fail envelope, and recorded one ledger `copy_repairs` row for each flagged page. That was 62 rows, each with a finding like `cross_site_sentence_repeat: "1." also on site-10, site-6, site-8, site-9`.
- After `framework:update` to release 7427df845, which fixes #428, the false findings stopped. The 62 rows stayed in `.spec/workspaces/seo/satellite-network/<network>/ledger.json`.
- An operator-requested copy check then flagged 216 pages. The run halted `VERIFY_COPY_REPAIR_LIMIT` on 55 pages that already had a recorded copy repair. 36 of the 55 had only a false #428 row, and none of those pages had ever had a real copy repair.
- To continue, the operator had to delete the 55 rows from `ledger.json` by hand. 26 false rows are still in the ledger. They will halt the first real copy finding on those pages once their bodies change.

## Location

- Code: `.claude/skills/write-satellite-content/scripts/verify-network.ts`, specifically `checkCopyRepairLimit` (about line 1524) and `recordCopyRepairs` (about line 1543).
- Workflow: satellite-network-v2, content-verify.
- Environment: Linux, network `metro-pain-clifton-2026-q4`.

## Reproduction

1. On a release with #428, run content-verify so it emits copy findings on list markers. This records `copy_repairs` rows.
2. Update to a release with the #428 fix.
3. Edit one of those pages and let verify raise a real copy finding on it.
4. Verify halts `VERIFY_COPY_REPAIR_LIMIT`. The `recorded:` detail names the false "1." finding.

Seen once, on 55 pages.

## Expected behavior

Not provided. The reporter expects that a copy-repair row recorded by a finding the framework later treats as a false positive does not use up the page's one copy repair.

## Urgency

- Impact: any network that ran verify on a release with #428 carries rows that block later real copy repairs. Each blocked page stops the whole gate.
- Workaround: delete the rows from `ledger.json` by hand. This is outside every skill, and it removes the audit record.

## Suspected cause

Supported hypothesis: `recordCopyRepairs` writes one row for any page a copy item names, and keeps no record of which detector produced the item. `checkCopyRepairLimit` then halts whenever a later copy item names a page that has a row and the body hash differs. Nothing invalidates a row after the detector that produced it changes or is found wrong. The #428 fix stopped new false rows but did not reconcile the existing ones.

- Contributing: the limit treats any later copy item as a repeat of the recorded one, even when the finding is different (`recorded: cross_site_sentence_repeat: "1."` vs a new `cross_site_copy_review`). No route resets or excuses a row.
- Whose view: both the reporter and the agent.
- Files read: `.claude/skills/write-satellite-content/scripts/verify-network.ts` lines 1505–1570, a consumer copy installed from the release snapshot.
- Not inspected: whether the ledger schema or another script has a reset path. If a sanctioned command exists that clears or excuses `copy_repairs` rows, that would disprove the "no in-workflow way" part.
- Related reports:
  - Tamdoma/tamdoma-framework#428 (closed): the source of the false rows. Its body predicts the limit halt but its fix does not cover the rows already recorded.
  - Tamdoma/tamdoma-framework#464 (open): the copy finding that exposed the halt.
  - Searched Tamdoma/tamdoma-framework, all states: "COPY_REPAIR_LIMIT", "copy_repairs ledger", "copy repair limit ledger" (limit 8 each), and own reports since 2026-10-26.

## Source: Tamdoma/tamdoma-framework#468

# After a re-plan drops pages from a satellite sitemap, their old bodies, pages, evidence and briefs stay in 04-content and finalize-network lists them in weave-manifest.json

Source: Tamdoma/tamdoma-framework#468
URL: https://github.com/Tamdoma/tamdoma-framework/issues/468

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, release 7427df845. A network-plan rerun replaced 177 of 272 pages (disjoint QA draws, #462). Content-prep (`prepare-briefs.ts`) wrote briefs for the new sitemap but left the 177 dropped pages' files in place: `bodies/<slug>.body.md`, `pages/<slug>.md`, `evidence/<slug>.json` and `briefs/<slug>.json` on each site (177 of each), plus old `briefs/repairs/` from an earlier content-verify round. Content-finalize then wrote `weave-manifest.json` from the directory contents, so site-6's manifest listed 88 pages against a 51-page sitemap. The content-review worker reviewed around the stale files and reported them as open. Their presence also matters for write-review-copy: `check-review-edit.ts record` scans `*/04-content/bodies/*.body.md` and `pages/*.md`, so deleting the stale files after the before record is taken reads as `page_missing`.

## Location

`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (content-prep) and `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (readdirSync over `evidence/` and `briefs/`, around lines 161-176).

## Reproduction

Build content for a network, rerun network-plan so a site's sitemap loses pages, rerun content-prep, content-writing and content-finalize. Every time pages leave a sitemap.

## Expected behavior

Content for a page outside the current sitemap does not survive into the next content round: prep removes it or finalize ignores it, and the weave manifest lists only sitemap pages.

## Urgency

Stale pages ride into weave manifests and possibly into the build, and confuse review. Workaround: delete every 04-content file whose slug is not in that site's 03-ia/sitemap.json before review.

## Suspected cause

Agent view. finalize-network.ts builds per-site evidence and brief maps from readdirSync of the directories, not from the sitemap or the content manifest, and nothing in prep prunes files for slugs that left the sitemap.

Files read: finalize-network.ts (grep of readdirSync and bodies usage only).
Not inspected: prepare-briefs.ts write paths; whether the renderer reads pages/ by directory or by sitemap.
Related reports: Tamdoma/tamdoma-framework#462 (the re-plan that exposed it). Searched "stale bodies re-plan weave-manifest" and "prepare-briefs sitemap removed pages", all states, limit 10; none cover it.

## Source: Tamdoma/tamdoma-framework#469

# Every satellite contact form carries the same name/email/message field set, a cross-site fingerprint the operator rejected

Source: Tamdoma/tamdoma-framework#469
URL: https://github.com/Tamdoma/tamdoma-framework/issues/469

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

The operator reviewed the sbb-scarsdale-ny-2026-q4 satellite network and rejected its contact forms because every site's form had the same three fields. In the operator's words, some forms should have first name and last name, some just full name, some a phone field and some not, and name and email should be required on some sites and optional on others: "We don't want to leave fingerprints around."

After a redesign on renderer 1.12.1, the five built forms now differ in extra fields (phone, topic, best time, source, treatment area) and required count (1 to 3), but every one still carries fields named `name`, `email` and `message`, and none can split name into first/last.

## Location

Satellite site-design package contract: `.claude/skills/_shared/libraries/site-design.ts:86` (`CONTACT_FIELDS = ['name', 'email', 'message']`) and `checkContactForm` at `:475-489` (rule `SITE_PACKAGE_CONTACT_FORM`), also stated to designers in `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:47`. Blueprint satellite-network-v2, network-homepage-design and network-build. Release 7427df845aa881b8bb83ffe74e850814d262acca, renderer 1.12.1.

## Reproduction

Run network-homepage-design for any satellite network. Each site's contact template must carry one form containing fields named name, email and message, or `check-site-design.ts` reports `SITE_PACKAGE_CONTACT_FORM`. Frequency: every site.

## Expected behavior

Contact forms can vary across sites in field set and names (for example first/last name vs full name, no message field), not only in optional extras, so no shared form shape links the network's sites.

## Urgency

Every satellite network built on the 1.12.x contract shares the same three form field names, a footprint across sites meant to look unrelated. Workaround: designers add different extra fields, labels, layouts and `required` states, which this network now does. A first/last split or dropping any of the three fields is not possible.

## Suspected cause

Supported hypothesis: the package contract hard-codes one field-name list for all sites (`site-design.ts:86`) and `checkContactForm` requires every listed name to be present (`:485-488`).
Whose view: both (operator observed the repeat and named the fingerprint concern, agent read the contract and the built forms).
Files read: `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/dev-render-satellite/renderers/1.12.1/render.js`, built `site-*/07-build/dist/<contact>/index.html` (consumer copies installed by the snapshot updater, not the destination source).
Not inspected: what consumes these field names after submission (form provider / form-keys), which may be why the names are fixed.
Related reports: Tamdoma/tamdoma-framework#409 (closed, contact pages offered no way to reach anyone), #440 (closed, contact copy contradicted the form), #447 (open, contact rule test vs action attribute). None covers the shared field set. Searched "SITE_PACKAGE_CONTACT_FORM" and "contact form fields", state all, limits 5 and 8.

## Source: operator 2026-10-28T20:34Z

I agree with your grouping. Do it all on autopilot. Use slot b consultant and slot c consultant. Then tell watch-framework watcher tab when you're done.

Context the operator agreed to (A, previous turn): group 4 housekeeping #447 #460 #461; group 1 checkers #448 #449 #452 #453 #455 #458; group 3 satellite quality #462 #463 #464 #465 #468 #469; group 2 plumbing #450 #451 #454 #457 #459 #466 #467; order 4, 1, 3, 2.

## Agent findings

All six defects are present on main 1e5d75957 (2026-10-28). Mechanisms, evidence and picks: forks/sameness-rules.md Findings and Taken; maps in slots/map-A.md, map-B.md, map-C.md, merged in slots/map-merged.md.
