# Merged opening map, writer-follows-spec

Merged by A from map-A.md, map-B.md, map-C.md, map-D.md (2026-11-19). Tags name the slots whose map states the line. Evidence paths are in the slot maps.

## Root (A,B,C,D)

Prep carries wireframe sections into every spec, but three older layers compete with that contract: per-unit fixed section lists (#721), a type mapper missing one planned type (#718), and a business record prep cannot see (#720). Fix class: every per-page input travels in the unit spec as a named field, the writer writes only from the spec, and one rule text (writer-brief) says how.

## K1 #720 page-assigned reviews (fork file forks/review-assignment.md)

- Label to route. Model match at prep, script copies bytes (A). Declared route-keyed record shape, script parser, halt on unknown route (B). Two-phase: route keys, else `{office, area, service}` selectors against page-plan.yaml, halt `REVIEW_ROUTE_UNMATCHED` (C). Script resolves a stated label grammar against spec place and service fields, Step 5b pattern (D).
- Pools. Page rows only, pool allocation reported to the place-pages chart beside #719 (B). Ignored unless bound (C). Page rows first, then the service's pool in record order, held-set so one review sits on one page (D).
- Carriage: a script writes `inputs.reviews[]` into each spec, allowlisted in Step 2.6b, listed in kit/contracts.md, never via `source_paths` (A,B,C,D).
- Writer rule: quote carried reviews verbatim, once, in the section whose brief asks for reviews, and never present a `voc/research.md` quote as the client's review (A,B,C,D). Section: writer-brief § 2 (B,C), § 5 (D).
- Page with no rows: `[]` (B,C), key absent (D), DATA GAP warning (A). Absent record: step skipped (C,D).
- Duplicate quote across routes halts (B,C,D). Note and exclusion rows never enter a spec (B,C,D).
- Assigned reviews but no review-hosting section: Step 7 gap report, no added section (D).
- `proper-noun-source` may flag a titled name or "at X Studio" inside a verbatim quote (B,C).
- `customers/google-reviews-by-service.md` has no writer path and no lock (B,D): report, do not build.

## K2 #718 status pages with #721 (fork file forks/status-page-order.md)

- The Status pages block sits under #721's single "Write the Page" step as a custom-page constraint (A,B,C,D). Edge: status leaf blocked-by the #721 leaf (A,B). No edge, #721 keep-list names the block (C,D).
- The block states the hero holds the H1 and the outcome lines only, no hook or sales copy, whatever the hero id (B,C).
- `seo.keywords` becomes used-when-present for no-keyword status pages (C,D), in kit/contracts.md common fields too (D).
- Phone and response time are not in the custom-page spec; the block uses them only when the spec carries them (B).
- Mapper done-test plus `PAGE_TYPES` unchanged-set assertion (D), and the `map-unit-types.test.ts:163-173` refusal test flips (B). Carry-step proof for `/thank-you` (B).
- SECONDARY halts move from Step 4 to Step 5c `ROUTE_STEM_MISSING`/`H1_MISSING`; the leaf says so (B,D).

## K3 #721 findings against the lock (fork file forks/writer-spec-lock-findings.md)

- core-contact rule names `inputs.offices` and `inputs.conversion`, which framework prep never writes; framework core-contact Input lists `inputs.phone`, `inputs.email`, `inputs.address`, `inputs.hours` (B; A checked `core-contact.md:95-98`).
- D1 "stays within `word_ceiling`" against the reviewed local patch "never a cap" (D). Buffalo write-batch b4 log: a 30-word ceiling under 12 required service links (A).
- The local patch's § 5 claim rules belong to #712 (C,D) and its town-page rules to the place-pages chart (A). Neither is copied here.
- Done-test says 18 sections; Buffalo `bed-bugs.yaml` has 16 (B,C). D6's `SKILL.md:391-393` is now `:318-320` (C). D5 deletes by heading, never line ranges (B,D).
- G1 and the legal Step 2 land in one leaf (B). G1 requires `inputs.seo.h1` when a `^hero(-|$)` section exists, fixtures and `check-writing-pages.test.ts:105` updated (C,D).
- Rendered-worker done-criterion is read by a reviewer, never a grep gate (D). Render command `_shared/scripts/inject-context.ts write-batch <handoff>` (A, used by `website-writer-context.test.ts:24`).
- 13 of 17 unit files have no reviewed local text; the leaf budgets a per-file read (B,D).

## K4 batch size after #721 (fork file forks/write-batch-budget.md)

- Off route, the first live batch measures it (A). Probe in the #721 leaf (B,D). Separate packing leaf with section and word caps (C).
- Fact A found after the maps: the Buffalo run already measured and decided it. Operator point 11 (Buffalo prep-3 and prep-4 logs): contiguous batches capped at 8 units, 100 sections and 10,000 summed `word_ceiling` words, null counted 120; 26 batches, `fit` passes.

## Proof (A,B,C,D)

Mapper, G1, review carry and batch packing are script tests on hand or synthetic fixtures. Rendered workers are deterministic renders read by a reviewer. The #721 page done-test needs one real write-batch run on a synthetic spec shaped like bed-bugs.yaml plus a hero-minimal legal spec (N1). Synthetic review names and text only (N6).
