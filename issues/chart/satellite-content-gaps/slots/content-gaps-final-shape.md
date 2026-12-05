# content-gaps proposed final shape (A's picks 1a 2a 3a, Full autopilot, 2026-12-03)

Corrections against content-gaps-merged.md are marked [C1]..[C6].

## Q1 · 1a
thank_you and contact briefs carry no `direction` block: they join the existing `dilutor_choice` skip at page-brief.ts:153. One exported kind set in editorial-direction.ts feeds prep.md:38 (no intents asked for these kinds), the gate's missing-kind loop and cross-site collision loop (both skip the set), page-brief.ts, and [C1] `projectDirectionPages` (prepare-briefs.ts:611-619) so required-fact landability ignores these pages. Stored entries for these kinds stay schema-valid and unread. page-kind-thank_you.md and page-kind-contact.md drop the `direction.section_intents` splice line and the "steers the section plan" / precedence sentence. Docs in the same diff: kit/quickref.md:34, verification-gates.json:23, write-review-copy/subroutines/lanes/satellite.md:11. Tests pinning direction on every brief or the `direction.` token in every page-kind file are rewritten as false expectations with reasons.

## Q2 · 2a
[C2] One rule over every identity field a page states (site_reason, topic_focus, research_method, voice): the text says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Subject matter (cost, pricing) stays allowed; promised evidence (price ranges, complaint records, line-item breakdowns, "shows its math") goes. All 20 ids, order unchanged, text edits only in arch-define-entity/data/editorial-identities.json. The rule is written once beside the pool where its authoring rules live. The implementer records a verdict and reason per id and field in the implementation report; the reviewer reads it. No word-match or similarity test. Deployed snapshot personas keep old text (signpost 5a), stated as a limit. select-identity.test.ts:75 old ed-03 copy updated; BANNED_PATTERNS and selection_ids_pinned_across_rewrite stay green.

## Q3 · 3a
1. Floor: a new function in _shared/libraries/network-text reads the same collected entries and normalizer, groups exact normalized `heading` entries of content-lane pages by (site, norm) across two or more pages, and returns them; repeatGroups and gate.ts are unchanged. [C3] Keeper: a non-carrier (read-only) page if present, else the first entry in collection (manifest) order; the other carrier pages each get one new finding `within_site_heading_repeat` (kind paragraphs, remedy: rename the heading from this page's own subject, naming the kept page) in finding-records.ts, listed in repair-paragraphs.md. verify-network.ts emits it. [C4] Heading exemptions: section-root titles plus bare business names (index.ts:854 gains bareNameNorms); cross-site-copy-rule.md Exempt matches drops the stale "A markdown heading or" clause. No exemption by page kind.
2. Judge: cross-site-copy-rule.md Rule reads "another page, on this site or another network site"; verify.md (Purpose and Judge step) follow. Finding code cross_site_copy_review kept (no rename).
3. [C5] Producer: the same rule file (read by writers via kit/quickref.md) states that a section intent or required fact is a move to make, never wording to reuse as a heading or opening frame. Not copied into prep.md (single source).
4. [C6] The leaf states which gate reruns after a copy-review edit and what bounds floor repairs from re-colliding.
Not taken: exact body sentences on the floor (no reported case, signpost 7a), prefix summary, keeper by URL depth, #729 sharing.

## Split (A)
One standalone issue `satellite-content-gaps` in framework, three independent leaves, no blocked-by: brief-direction-kinds (#1004), identity-text-truth (#1006), within-site-repeats (#1007).
