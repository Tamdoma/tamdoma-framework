# Map A, one-home-per-fact, 2026-11-22

Framework main 9c9a9f63d7. Buffalo read only.

## 1. Seed status on main

- #832 H1: unchanged. `write-content/scripts/carry-wireframe-briefs.ts` copies the meta-mapping H1 into each spec (`seo: { ...seo, h1 }`, halts `H1_MISSING`). `kit/contracts.md` "Hero H1 canonical source: `inputs.seo.h1`". The writer types it as the page `#` line. `dev-build-astro/scripts/extract-template-family.ts` `extractPage` takes the hero heading from the writer `#` line (`page.body.match(/^#\s+(.+)$/m)`) and overrides only `title` and `description` from the meta lookup (`for (const field of ['title', 'description'])`). `dev-build-astro/subroutines/prep/shared-data-prepass.md` writes `meta-lookup.json` as `{title, description}` only. `verify-h1-meta-content.js` checks count only. `test-verify/subroutines/verify/meta-content-coverage.md` already fails `META_PLAN_MISMATCH:<route>:h1` against the rendered page, late (after build).
- #833 record route: unchanged. `admin-add-business-records/SKILL.md` step 2 halts `BUSINESS_RECORD_EXISTS`. `hooks/validation/business-write-gate.ts` `decideRecordLaneWrite` admits a create only for that lane (`create_only_business_paths`). The same gate already admits overwrite for any live window that declares a path in `business_paths` (`matchDeclaredBusinessOutput`, reason `declared-business-output`), which `write-research-voc` uses to refresh `voc/research.md`. So the hook needs no new mode for an amend route; only a skill route declaring the path non-create-only.
- #819 stale copies: unchanged. `write-content/subroutines/prep/extract-unit-specs.md` copies record facts into `inputs.location_details.*` (Buffalo `lockport.yaml` `google_rating: 5.0 stars from 14 Google reviews`). `orchestrator/parallel.md` "Selected-page rewrite" step 1 re-specs only selected units from records, so a corrected record reaches every rewritten page; unselected specs keep the old copy but are not written from. Low confidence: no path found that writes from an existing spec without prep first.
- #808 review scope: partly. `write-review-copy/scripts/check-review-edit.ts` `websitePage` stores `sha256` but `comparePage` does not use it; `recordLane` scans only `**/*.md` under the target. `subroutines/lanes/website.md` step 7 protects the title, not the H1. The emptied-section rule already exists: `test-verify/scripts/check-writing-pages.ts` emits `<id>: section is blank` for website pages (run by `content-writing-coverage.md`), so check-review-edit restates nothing yet but does not import it either.

## 2. Where each fact is stored

| Fact | Homes today | Shipping copy | Derivable by script |
|---|---|---|---|
| H1 | meta-mapping row, spec `seo.h1`, writer `#` line, page data `heading` | writer `#` line | all but meta-mapping |
| title, description | meta-mapping, spec `seo.*`, `meta-lookup.json` | meta lookup (script) | already derived |
| office facts (rating, phone, hours) | `locations/<office>/info.md`, `facts/gbp-profiles.yaml`, spec `location_details`/`offices`, writer prose | writer prose | spec copies yes; prose no (model copy) |
| review counts | `brand/review-numbers.md`, `business/info.md`, `customers/testimonials.md` | writer prose | prose no |

Prose that states a fact is the writer's copy, not a stored fact field: it changes only by a rewrite or review, decided by a model.

## 3. Forks

F1 H1 home and reader.
- (a) Page data reads the H1 from the meta lookup: `meta-lookup.json` gains `h1`, `extractPage` sets the hero heading from it and ignores the writer `#` line; the writer `#` line stays as the writer's context marker. Removes the copy-review step and re-extraction for an H1 change; a meta-mapping edit ships by build alone. Invites: two visible H1 strings in the writer page vs data; a reviewer editing the `#` line thinking it ships (website.md step 7 should protect it, a model-facing guidance change).
- (b) As (a), plus the writer page carries no H1 (hero section starts at its marker), spec keeps `seo.h1` as read-only context. Removes the dead copy. Breaks: `check-writing-pages.ts`, render-paragraph-coverage pairing and every writer recording that has a `#` line; writer guidance change needs a paid re-record (N2).
- (c) Writer `#` line stays the home and SEO writes into it. Rejected by signpost 1a and #808's direction.
Lean (a) now, (b) as its own paid leaf only if the dead copy causes harm; ordering: the meta-lookup field rides on page-data-by-script's `page-data-derivation` (K1 Q2 "`meta` from the meta lookup").

F2 record change route.
- (a) `admin-add-business-records` gains an amend route: items `{path, change, source: <operator decision text, date>}`, declares the path in `business_paths` (not create-only), writes, then runs `check-business-facts.ts` as today. Hook unchanged. Trigger: an operator decision recorded in the walk (client-review mini-blueprint, finished-site-review disposition). Approval: the decision is the source and the orchestrator dispatches only with a recorded decision.
- (b) A decisions file prep applies over records. A second home; rejected by 1a.
- (c) Extend business-write-orchestrator's later-phase add path. Check what it delivered; likely the same skill as (a).
Pitfall: an amend route weakens create-only. Removed by: amend requires an existing file and a non-blank decision source in the handoff, checked by the skill's handoff schema, and `from-client/` stays refused by the gate.

F3 stored downstream copies of a changed fact.
- (a) Leave spec copies; prep re-specs from records before every write (today's order). Cheapest, no model-facing change. Invites: an unselected spec stays stale, harmless while nothing writes from it.
- (b) Specs stop copying record facts and hold the record path (precedent `legal_source_path`, `product_record_path`); writer reads the record. Signpost 1a reading; writer guidance change, paid re-record.
- (c) After an amend, the amend route lists pages whose prose states the old fact for a selected-page rewrite: a model choice (who decides: the amend worker, evidence: page text and the decision, recorded in its log). No script match.

F4 a check that the writer page no longer says the removed fact: none by script (no one-right-answer source); the website review step 9 already checks claims against records, and the record is now correct.

F5 review write scope and emptied section.
- Scope (a): `check-review-edit.ts record` also hashes the files the review must not touch (meta-mapping and every other deliverable outside the target under the workspace `deliverables/`), `check` fails on any change. One right answer. (b) a hook denies writes outside `deliverable_dir`: against 4a.
- With F1 (a), the reason the reviewer edited meta-mapping (keeping the built H1 equal) disappears; the scope check stays as the guard because "the only place copy is edited" is otherwise unchecked.
- Emptied section: `check-review-edit.ts check website` imports the blank-section rule from `check-writing-pages.ts` (one definition, 3a). Available before compositions exist, so it catches on the first walk, earlier than K1's derivation check mode.

## 4. Removals

- R10 the copy-review run that copies an H1 into writer pages and the H1 re-extraction (parallel.md "Selected-page rewrite" steps 3-5 are already removed by K1).
- `verify-h1-meta-content.js` stays (rendered H1 count is not covered elsewhere); `META_PLAN_MISMATCH:h1` stays as the render check, now a tautology for derived pages: candidate removal, low value either way.
- The unused `sha256` field becomes used by the scope check or is deleted.
- The operator's hand edits of records (no framework removal; #833 lock keeps Buffalo by hand).

## 5. Proof

- F1 (a): fixture of a meta-mapping H1 different from the writer `#` line, derivation yields the meta-mapping H1. Free, script only. Rides K1 fixture.
- F2: amend route on a fixture business folder: changes named file, refuses a missing file and blank source; hook test for `business_paths` overwrite exists (`business-write-process.test.ts`, low confidence). The skill's agent step: model-facing new route; a recording is not needed if the route is a script that applies `change` (literal replace/delete line); needs a recording if the worker edits prose.
- F5: fixture review before/after with meta-mapping edited (fails) and a section emptied (fails). Free.
- No paid re-record unless F1 (b) or F3 (b) is chosen.

## 6. Pitfalls

- H1 edited by two skills (SEO and review): removed by F1 (a) plus F5 scope check.
- A rewrite re-adding a removed fact from a VOC quote or testimonial: `customers/testimonials.md` is a record; the amend covers it. VOC research quotes are customer words, not facts; low confidence, the writer brief's claim rule applies.
- Ordering: F1 leaf blocked-by K1 `page-data-derivation`; F5's check-review-edit change touches the same script K1's check mode edits: blocked-by K1's check-mode leaf (or merge-order only; file overlap alone is not a dependency). K1 waits on N2/N3 for its issue handoff, so F1's leaf waits until K1's leaves are written.
- Amend route used without an operator decision: removed by the required decision source.

## 7. Leaf split

1. `record-amend-route` (F2): admin-add-business-records amend route. Free. No dependency.
2. `h1-from-meta-lookup` (F1 a): meta lookup carries h1, derivation reads it, contracts.md H1 line points to the meta lookup. blocked-by K1 `page-data-derivation`.
3. `review-edit-scope` (F5): out-of-target change and blank section fail check-review-edit. Free. No hard dependency; merge order after K1's check-mode leaf.
Optional paid follow-ups only if chosen: writer page without H1 (F1 b), specs point to records (F3 b), under N2.

## 8. Needs

None beyond signposts N2. The amend route is a framework skill change, no live call.
