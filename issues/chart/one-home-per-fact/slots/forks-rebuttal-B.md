# Forks rebuttal B, one-home-per-fact

Slot B, 2026-11-22, main `9c9a9f63d7`. Disagreements only. `H/` = `.claude/hooks/`, `S/` = `.claude/skills/`, `BUF/` = the Buffalo repo.

## Misstatements in the merged notes

- M1, "#808 partly (A,B,C)". B's map says unchanged. `sha256` in `websitePage` is never read by `comparePage` or `compareLane` (`S/write-review-copy/scripts/check-review-edit.ts`). Neither expected behavior exists on main. Built as "partly", a leaf would assume scope hashing it only has to extend.
- M2, "`check-business-facts.ts` after (A,B,C)". B did not write this. `checkBusinessFacts` checks four `facts/*.yaml` files only (`S/admin-add-business-records/scripts/check-business-facts.ts`). Buffalo's four amend targets are `.md`. A done-criterion leaning on it proves nothing for them.
- M3, "Writers may not read records (`businessReadDecision`)". The hook denies only business reads missing from a live window's `read_business_paths`, and that list is built from `work.items[].source_paths` (`H/infrastructure/hook-state-tracking.ts` `buildDeclaredOutputAuthority`). So the pointer mechanism for F3 already exists. This also corrects my own map: no new `fact_paths` key and no hook change are needed.

## The six differences

1. **F1 end state: chart it now, behind N2.**
   - Signpost 1a says H1 copies "are deleted", and 5a says a paid re-record gets its own leaf. "Deferred" with no leaf breaks 1a.
   - Cost of leaving it: `lanes/website.md` rule 11 still tells the reviewer to set the `#` line to `inputs.seo.h1`. That copy was stale on 122 of 133 Buffalo pages (`BUF/…/write-review-copy/2026-11-21-2dd69f69…md:619`). Every review keeps paying for edits to a line the build no longer reads, and each edit changes the page hash that `supersedeReviewedPages` uses.
   - Rule 11 is model-facing, so the free leaf cannot drop it.

2. **F2 gate: A's "no gate change" cannot be built. B and C are the same build.**
   - `buildDeclaredOutputAuthority` sets `createOnly` from the skill name (`handoff.skill === BUSINESS_RECORD_LANE_SKILL`), not the route. Every path an amend route on that skill declares becomes create-only.
   - A different skill fails too. `classifyDeclaredBusinessPath` (`H/validation/business-write-gate.ts`) admits a non-lane path only when it equals a `produces` `output_path_pattern` exactly. `write-research-voc` works because it owns two fixed files. An amend targets arbitrary records.
   - Loosening that to a pattern would give the amend skill Write and Edit on every record with no single-use claim (`matchDeclaredBusinessOutput` has no existence check). That is wider than B or C.
   - B's "branch in `decideRecordLaneWrite`" needs a stored list and a claim, which is C's `amend_business_paths` window field. Take C's name. Admit `Edit` only, on an existing file, once per path.

3. **F3: do it, in one paid leaf.**
   - Against leaving copies (A): signpost 1a names "unit-spec fact copies" as deleted. A re-spec before every write is a model prep run per unit, and it does not reach the routes that read a spec with no prep (`S/write-content/subroutines/targeted/` `missing-sections.md`, `violations.md`, `rendered-review.md`, and write-batch `repair: [spec_path, path]`).
   - Against a free groundwork leaf (C): per M3 the hook side is already there. What remains is writing record paths into manifest rows or specs and the writer's instructions. Both are input to the recorded write stages, so replaying old recordings over them breaks the recorded-output rule in the standing design.
   - I change position only if C's groundwork touches no file a recorded stage reads. `batch-lane.ts fit` alone would qualify, and it is too small to be a leaf.
   - Open [LC]: `init-manifest.md` `REWRITE_SOURCES_CHANGED` compares `inputs.voice.sources` with `source_paths`. Record paths in `source_paths` must not trip it.

4. **F5 scope: A's set plus the unit-spec folder. No git mode.**
   - A's set (sibling `deliverables/` plus the business folder) misses unit specs. They live under `context/writing/<client>/unit-specs/`, not `deliverables/`. A reviewer editing `inputs.seo.h1` to satisfy rule 11 is the #808 pattern on a file A's set does not hash.
   - A's set is affordable. Buffalo's sibling deliverables are 1,075 files and about 137 MB. The review phase has no `parallel-with` in `local-business-website.md`, so no other skill writes there during the run. This withdraws my map's concurrency worry.
   - C's dirty-state mode never sees these files. `.spec/` is gitignored (`BUF/.gitignore:4`). The "non-git fallback" would be the only path that runs. Build the hash path alone.
   - The literal source for the rule is `S/write-review-copy/SKILL.md` Input: `outputs.deliverable_dir` is "the only place copy is edited".

5. **F6: take C's shared predicate. I withdraw before/after.**
   - My worry was sections that are heading-only by design. C found 0 of 1,963 on Buffalo. I found 0 of 451 marked sections heading-only or empty in the committed `H/tests/fixtures/client-voice-spine/` pages. So the tightened rule passes every committed recording and needs no re-record.
   - The absolute rule covers what before/after catches and also catches a writer's own heading-only section one phase earlier. One definition, two importers, fits signpost 3a.
   - One condition [LC]: check that thin-and-geo's `thin-states-declared` does not make a declared thin state produce a heading-only writer section.

6. **Review leaf: not blocked. A is right.**
   - My map's wait on `page-data-derivation` was file overlap. F5 and F6 read nothing that leaf produces, and its check mode needs nothing from this one.
   - Consequence if built as B and C wrote it: a free leaf waits behind a chart that is parked on N2 and N3.
   - The sibling's `## Off route` line ("ordered after this chart's derivation leaf") should read as merge order only.
   - The h1 leaf stays blocked. It consumes the derivation script and the build entry command, and per A it needs the custom-page leaf before "every page by build alone" holds.
