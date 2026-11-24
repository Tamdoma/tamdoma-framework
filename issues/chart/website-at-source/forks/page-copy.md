# Page copy: H1 variety and required links

## Question

Q1 (#843). What stops a template family from shipping H1s that repeat or share one form with only the town or pest swapped? On HEAD meta-tag-generation.md "H1 P4" names the subject with no family rule, and `test-verify/scripts/meta-plan-summary.js` reads no H1. The planned H1 sits in the meta mapping records (`meta-mapping.js`). An exact duplicate has one right answer; "same form" is a judgment unless a named source supplies the rule.

Q2 (#844). Where does the rule live that required internal links read as part of a sentence, `anchor_text` is a hint, and copy never talks about the site's own pages? On HEAD write-content/libraries/writer-brief.md "Real links only" places every `inputs.internal_links` entry with no sentence rule; the opening map found the rule text copied into 12 unit files.

### Carries

- Seed decisions #843, #844 (forks/seed-843.md, seed-844.md): the fix verified on Buffalo becomes canonical; fix it at the step that makes the defect. No `Not in scope:` or `Done when:` clause.
- Signposts 1a, 3a, 5a, 8a (forks/signposts.md).
- Opening map: #843 no `blocked-by` on one-home-per-fact h1-from-seo-plan, the planned H1 already sits in `meta-mapping.js` records (B); C asked for that dependency. #844 one brief rule replaces the 12 unit-file copies (B).
- Related: #832 (H1 stored three times), #808 (review edited H1 cells), writer-follows-spec chart.

## Findings

Blind notes A, B, C and merge: slots/page-copy-A.md, -B.md, -C.md, -merged.md; rebuttals slots/page-copy-rebuttal-B.md, -C.md (2026-11-23).

- Research Q1: better-than-training. "H1 (P4)" is a per-page rule copied in three planning subroutines, and only the local one carries the outcome-page sentence; `meta-plan-summary.js` exits 0 and its `plan_violations` are data; `check-seo-plan.ts` is the planning exit gate and faults a blank H1 only; `meta-content-coverage.md` already fails a rendered H1 that differs from the plan; `kit/planning-meta-mapping-template.md` is the output format copied into every mapping (A,B,C). Practitioner: Buffalo's defect had 0 exact duplicates (B E3); template is not the family the operator saw, page-plan `services` and `area` are (B probe on the mapping and page plan). `libraries/on-page-elements-guide.md` "Heading Hierarchy (H1-H6)" is the skill's H1 library, injected across its lanes (A, SKILL.md).
- Research Q2: better-than-training. The writer-brief line the fork quoted is not on HEAD; it is Buffalo's installed copy of the unlanded writer-follows-spec #721/#722 drafts (Buffalo 61909e327), and #722's town-page rule instructs pointer copy (B). HEAD has 14 per-unit link steps (B,C).

## Taken

A's pick under full autopilot, 2026-11-23: 1a, 2a. Recommendations named by signposts 1a (one home per fact), 3a (one executable contract), the standing model-choice line and the operator's "remove before adding".

1a. Exact duplicate planned H1s have one right answer and one check: `check-seo-plan.ts`, the planning exit gate, faults `SEO_PLAN_H1_DUPLICATE` naming both routes, listed in the skill's fault list. `meta-plan-summary.js` and `meta-content-coverage.md` are not changed (a plan with no duplicate cannot render one past `META_PLAN_MISMATCH`). Same form in a family is the planner's choice under one rule in `libraries/on-page-elements-guide.md` "Heading Hierarchy (H1-H6)": the planner writes H1s family by family, a family being pages that share a page-plan role and a service or a place; members do not share one sentence form with only names swapped; each keeps its target keyword words and its place; every qualifier comes from a business record. The three "H1 (P4)" sections point to that rule and keep only route-specific lines (the local outcome-page sentence). No evidence script and no new record field. One leaf `h1-family-rule`, no dependency. The proof that the planner follows the rule is a paid re-record of `ia-spine/seo-planning/buffalo`, cut at handoff (N5 denied).
Rejected: a script that fails "same form" (text-match or count proxy; Buffalo's approved plan repeats forms within a pest); keyword-and-town presence check; `h1_by_template` (wrong key, B probe) and `h1_by_family` (C rebuttal: no shown need, the planner already holds the page plan; build only on a recorded drift); the rule in the mapping template (copied into every deliverable, the stale "H1 Forms Applied" table Buffalo grew); summary code plus parity rows (three places for one fact).
Out: the 2026-11-22 ruling that no H1 repeats the hero badge (no home before the mockup exists); `test-meta-tag-batch` family view (no blueprint names it).
Standing dissent (C): a planner writing 100+ routes needs a script-grouped family listing.

2a. #844 joins writer-follows-spec's `writers-write-full-unique-pages` draft (#722) before its handoff, as that chart accepted the place-pages carve-out: the same leaf adds one rule to `writer-brief.md` § 7 (links sit on the words that name their subject inside a sentence about the service or place; `anchor_text` is a hint, never the link text; copy never mentions pages, the site, lists or where to click; one link is a sentence, never a table, while a section whose brief asks for a list of links stays a list), rewords #722's own "points to the parent page for the rest" line to a sentence about the subject, deletes the 14 per-unit link steps and minimums left on HEAD (11 "Insert links" steps, `location-page.md` Step 8 and its own-line links, the `custom-page.md` and `core-homepage.md` placement lines), and rewords the `kit/templates.md` "Canonical Service Area Grid Framing" subheads that talk about the site. `Tamdoma/tamdoma-framework#844` goes into that leaf's `sources`. Reason: Buffalo verified the fix on the #721/#722 brief, a HEAD leaf would be partly undone by #722, a leaf here cannot be `blocked-by` an unhanded draft, and #721's pending paid proof re-records the same writer session.
Rejected: a leaf here against HEAD (C, A's blind pick: #722 reverses it); a leaf here blocked by #722 (no leaf to resolve until that chart hands off); porting the `meta_page_copy` regex; a lone-line or `anchor_text`-equality script; renaming `anchor_text`; a rule copy in write-review-copy.
Out: item 12's lone bottom section from town pages reusing the home section list (B K7, no fork here owns it).
Standing dissent (C): #844 should stay a leaf in this chart, blocked by #722, to keep its scope visible.

Correction 2026-11-23 (A, after the leaf review slots/leaf-review-B.md and -C.md):
- 1a home: the family rule sits in `libraries/on-page-elements-guide.md` "Meta Mapping Deliverable", "Mapping Guidelines", beside the title and description writing rules; "Heading Hierarchy (H1-H6)" is a validation checklist loaded on audit targets too (B J6).
- 2a rule adds the placement clause: place every `inputs.internal_links` entry, in its `section` when named, at `href` else `to_route` (B J1).
- 2a in the `writers-write-full-unique-pages` draft, applied by the door before writer-follows-spec's handoff: a dated correction in writer-follows-spec `forks/town-pages.md` rewords "with a pointer to `parent_route`" to a sentence about the subject (B J2); the spec's internal link anchors leave the batch repeat exception (B J3, C D1); the open question on the parent link's anchor text source closes as the IA name, a hint (B J4, C D1); owned surfaces add the 11 national and ecommerce unit files, `core-homepage.md` and `kit/templates.md`, and the design says the `client-voice-spine/ecommerce` writer recordings go stale in content with no re-record (B J5); `#844` joins `sources`, and this fork's Taken and its standing dissent are copied into the design (C D1).
