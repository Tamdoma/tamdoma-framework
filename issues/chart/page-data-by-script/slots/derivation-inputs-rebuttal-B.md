# Rebuttal, slot B (page-data-by-script, derivation-inputs, 2026-11-24)

Read: slots/derivation-inputs-merged.md only. Evidence is from framework main cd021adb3d and Buffalo's working tree, read only, 2026-11-24. I agree with every merged line not named below.

## 1. Where the merged notes misstate my notes

- M1 (Q2, item structure line). "H3 units give one item each holding heading and body (A, B)" is not in my notes. I do not oppose it. I only said H3 groups are covered by a `groups` kind in Q1's typed list.
- M2 (Q2, same line). The reason given for deleting the `:` and em dash guess, "a mid-sentence em dash splits a sentence falsely", is not mine. My reason is the last line of `splitTitleDescription`: `return { title: clean, description: '' }`. That line makes the `{title: <sentence>}` item of #837. Consequence: a leaf that deletes only the `:` and em dash branch leaves the defect in place. The whole function goes.
- M3 (Q3, shape line). "writes ... `homeHref` (B P12, C)" turns my open probe into a decision. P12 says main's documented status shape has no `homeHref`, and asks the fork to decide whether the fixed binding carries the link target.
- M4 (Q4, phase collapse line). "B F5 in the recheck" does not support collapsing the three extraction phases. F5 reports zero units and unobserved zero-batch behaviour (already corrected in before-n3-rebuttal-B R1).

## 2. Q1 Differ: (a) role-keyed vs (d) composer-written

(d) is the wrong home. Reasons, strongest first:

- R1. The composer already writes one classification per section, `shape`, and every Buffalo section carries it. A `kind` per ref is a second composer-written classification that can contradict the first. Under (a) a wrong role is fixed in one field that existing scans already read.
- R2. Gate 12 can catch a missing kind. Nothing catches a wrong one. `intro` marked as trailing prose passes the gate and shows up in the browser. Under (a) a kind cannot be wrong for one binding and right for the next.
- R3. C's case, "one role carries several item shapes", is true and does not need a kind. Item shape comes from the writer's markdown by the walk's `listItems` rule (merged Q2, held by A and B). Under `list-items` Buffalo binds `Item`, `FeatureItem`, `Review` and `Office`, and in all of them the prop `items` is the same kind: the collection. Testimonials (`Review`) is the one doubtful case. Its fix is the section's role (my P2), a field the composer already writes.
- R4. C's other case, "one component runs in several modes", is decided by the component from the data it gets. Buffalo's `SectionFeatureBlocks.astro` picks `group` or `checklist` at render. No stored kind picks it.
- R5. No Buffalo binding carries a kind (0 of 569). (d) needs a backfill in the snapshot. The snapshot then differs from the walk the operator verifies at N3, which seed-837 and seed-806 lock as canonical.
- R6. The explicit split that a real exception needs already exists: a ref fragment (`parseRef`, forks/page-data-design.md `## Taken` Q1).

Consequence of taking (d): a paid stage 2 re-record, model-facing guidance on 437 refs, and a new error that is caught only in the browser. The #826, #834 and #835 locks ask for the opposite.

What would change my view: one Buffalo section where the same (role, prop) pair needs two different kinds. The census of all 93 (role, component, prop) rows shows none.

## 3. Q2 Differ: Props (B) vs `consumes_shape` (A) vs `PropKind` (C)

Against `consumes_shape` (A):

- R7. It cannot see the case the question asks about. I ran the rule over Buffalo's 181 sections. All 35 `list-items` sections pass, because all six components they bind list `list-items` in `consumes_shape`. Sentence bullets and service names have the same `shape` and the same component, so a role-level test gives both the same answer.
- R8. It flags sections that are fine. The same run fails 16 sections, all `hero`: `comp-section-hero` (10) and `comp-section-hero-centered` (6) do not list `hero`. Consequence: the rule halts 16 good sections on the snapshot and passes every #837 case.

Against `PropKind` with body-required and title-only kinds (C):

- R9. The component needs the body, not the composer. A composer-written need is a copy with nothing tying it to the component, so it can be wrong in both directions.
- R10. It reopens a taken decision. forks/page-data-design.md `## Taken` Q1 closes the kinds at eight. Body-required and title-only variants multiply that set.
- R11. C's objection to Props, "no `.astro` files exist at composition or copy review", is right for composition time and I accept that limit. The fit is judged where the component exists: after component build on a first build, which is where `check-extracted-entries.js` reads Props today, and at any later derivation on a finished site. That still meets #837's "fails at extraction, not in the browser".

The cost I keep: main's loader reads 1 of 22 Buffalo components (my P5). That cost stands under every option that makes the walk's components canonical.

## 4. Q3 positions I disagree with

- R12. `route-facts.yaml` as oracle (A) or completeness check (C). It is a copy of the page plan written by `plan-units.ts`. Completeness of units against the plan is already enforced earlier: `extract-unit-specs.md` "Step 4: Determine Unit Types" halts `UNMAPPED_IA_PAGE` before any spec or manifest write. A derivation check against the copy is a redundant test, and it goes red whenever the copy is stale. Buffalo's copy still lists two routes the page plan dropped.
- R13. `kit/nonindexable-archetypes.json` as status identity (C). The file has seven segments: `thank-you`, `confirmation`, `order-received`, `order-confirmation`, `search`, `search-results`, `form-error`. It defines noindex pages, a wider set. Five of the seven have no `StatusPanel` shape and no generator target. Consequence: the status binding is applied to `/search`, or a second filter is added on top of the list.
- R14. `meta` fallback to H1 and lead (C). It hides a missing meta-mapping row and ships a title the SEO plan never set. The taken design says `meta` comes from the meta lookup. A missing row halts with the route named.

## 5. Q4 positions I disagree with

- R15. `rewriteDataFiles` limited to non-derived files (A). The publisher would need the derivation's file list to skip files in which it finds nothing anyway. That is added code for no change in behaviour.
- R16. `rewriteDataFiles` deleted (C). I agree it is the end state. It is wrong in this chart for two reasons. First, the function has an offer branch: with an offer slug it rewrites `src/offers/<slug>/data`, which the derivation does not own. Second, `shared-data-prepass` Steps 1 and 5 are agent steps, so the rewrite is the only mechanical net under `shared/`. Consequence of deleting now: landing-page data and agent-written chrome lose url rewriting with nothing in its place.

## Most important

R7 and R8 are measured, not argued: on Buffalo the `consumes_shape` rule passes all 35 `list-items` sections and fails 16 good `hero` sections. R2 is the main reason against (d): a wrong composer kind has no check before the browser.
