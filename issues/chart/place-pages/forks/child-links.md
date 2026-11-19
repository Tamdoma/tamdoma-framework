# Child links (#711)

## Question

1. What is "a check confirms every non-nav page has an inbound link from its parent" under "No new check"?
2. How do child links reach the built page end to end?

### Carries

Lock forks/seed-decision-711.md (O1, heading rule, tree_parent, Done when). In flight: issues/open/page-plan-carries-identity (stamps `tree_parent`, `name`, `keyword`).

## Findings

Merged notes slots/map-merged.md K3; rebuttals.
- (A,B,C,D) nav-closure checks reachability from `/` or an intent listing (`.claude/docs/canonical-data-sources.md` nav-closure paragraph; `dev-build-astro/scripts/verify-nav-closure.js`), not a link from the tree parent.
- (C) `write-content/kit/contracts.md` and `subroutines/units/custom-page.md` forbid listing child pages; the build parses `child-listing` only from table rows (`extract-template-family.ts` child-listing case); a childless page writing its parent link as prose leaves `items` empty and halts SECTION_FIELD_EMPTY.
- (D) Rows need tags to tell child from parent rows; anchor from stamped `name`; descriptions need the child's `keyword`; `office_type` appears in no spec today; the lock-parent link duplicates the parent row.
- (D rebuttal) Step 5c has no stdout-to-summary step, so a `CHILD_UNLINKED` line is read by nobody; the lock keeps section rules in the pattern purpose.
- (D) Composition binding of the section to role `child-listing` is a model stage.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words.

1. A's reading of the Done when: "a check" is the leaf's own proof (carry writes every `tree_parent` child of a route whose sections hold `child-links`, shown on fixtures) plus nav-closure at build for orphans; "each parent page" is proven on a fixture that enables `child-links` on every parent stem. Other reading: a new product gate comparing built links with the plan, which the same decision forbids ("No new check"). No stdout line (D).
2. Carry writes, for a route whose sections hold `child-links`: one `inputs.internal_links` row per page-plan entry whose `tree_parent` is the route, `{to_route, href, anchor_text: <child name>, keyword: <child keyword>, section: child-links}`, in plan order; a route with no children gets its parent row instead, tagged `section: child-links, rel: parent`, merged with the existing lock-parent link so each `to_route` appears once (lock fragment kept). Carry also writes `inputs.office_type` from the `offices[]` entry of the landing holding the page brief's `office`. The `child-links` pattern purpose in `section-patterns.md` carries the lock's heading rule and the table form (two columns: linked page name, one line on what it covers), and says pool-stems never adds it on its own (operator-only). The child-page bans in `write-content/kit/contracts.md` and `subroutines/units/custom-page.md` gain a `child-links` carve-out. The table parse is proven free through `extract-template-family.ts`; the composition binding stays unproven and is named so in the leaf. C's writer-brief routing rejected: the section brief is the pattern purpose (lock).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 2 (B): before adding its rows, carry drops every existing `inputs.internal_links` row whose `to_route` is a child-links target or whose `section` is `child-links`, so prep's own link to a child and a second carry run (Rewrite Mode) leave one row per target.
- 2 (B, D): `inputs.office_type` is written only when the page brief holds `office`; it is absent otherwise (`/services`, `/locations`, a home that is not a landing), and the heading rule's non-office wording applies.
- 2 (C): the `child-links` row in `section-patterns.md` stays one table line with no `|` in its purpose (`wireframe-scripts.ts` `PATTERN_ROW`); the table form is described in words ("a two-column table: page name linked, one line on what it covers").
- 2 (C, D): the purpose names its rows' source ("one row per `inputs.internal_links` entry tagged `section: child-links`"), and `write-content/libraries/writer-brief.md` §7 gains one line defining the tag: a link row carrying `section: <id>` goes only in that section. Reason: no write-content text gave the tag a meaning, and unit files place links across body sections. The tag's meaning is general, the section's rules stay in the purpose (lock).

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 2 (B): the `writer-brief.md` §7 tag line is dropped. The `child-links` purpose already names its rows ("one row per `inputs.internal_links` entry tagged `section: child-links`"), and it reaches the writer as that section's brief. Reason: a writer-brief change is model-facing input for every recorded writer case (signposts 4a), while the purpose reaches only projects that enable the section, and no recorded case does. C's concern (unit files place links across body sections) is covered by the purpose's direct instruction. The leaf proves the rendered worker context for a child-links spec carries it.

Correction 2026-11-19 after the leaf review (A's under autopilot; place-pages/slots/leaf-review-{B,C,D}.md):
- `inputs.office_type` is the plan's lowercase `plb` or `sab` (B, C, D).
- The `write-content/kit/contracts.md` and `units/custom-page.md` carve-outs move to writers-write-full-unique-pages (writer-follows-spec #722), which edits those writer files and re-records writer runs under its grant (B: the kit is writer input for every recorded writer case, signposts 4a). Consequence until it lands: an opted-in project's writer sees the ban beside the section brief.
