# Merged map: batch-library-selection

Merged by A, 2026-11-11, from `map-A.md` and `map-B.md`. Tags name the slots that wrote the point.

## Mechanism

- A batch run prints the parent's `always.libraries` plus `batch.libraries` whole. A non-batch run prints `always` plus the libraries of its selected subroutines from the parent's `context_loading.targets.subroutines`. The one differing branch is in `context-build.ts` `buildContext`. (A,B)
- A batch run already resolves its unit types and repair kinds into parent subroutines. The library branch ignores that. (A,B)
- A repair unit that also carries `unit_type` selects both subroutines, and a mixed batch prints the union. (B)
- `buildSlotRender` leaves a `Handoff path:` line before the build, and every page ends in a fingerprint that hashes the whole build. (B)

## What is printed today

- dev-assemble-batch 84,229 library bytes in 9 files, the intake's figure confirmed. dev-extract-batch 35,793. test-check-batch 33,040. test-schema-batch 8,967. arch-template-build-batch 6,493. test-meta-tag-batch 5,812. test-rendered-satellite-batch 4,909. write-batch 3,393. The other three print none. (A,B)
- Nine of eleven worker kinds get no smaller by choosing from the parent map. Extraction gets 8,469 bytes larger. (A,B)

## Where the two lists disagree

- D1 page assembly: the batch list adds `prohibitions.md` and `html-artifact-fidelity.md`. The parent map lacks both. (A,B) The worker's own Work section requires the fidelity library when a unit carries `fidelity_source`, and `prohibitions.md` was made a writer library by fork-context-size. So the batch list is the right one here. (B) No route of dev-build-astro names `phases/page-assembly`, so only batch workers read it. (A)
- D2 extraction: the parent map adds `seo-structured-data.md`, the batch list lacks it. No inspected extraction text names that library. (A,B)
- D3 assemble repairs: the parent map gives each repair kind fewer libraries and gives rendered review `tailwind-integration.md`, which no batch worker gets today. (A,B)
- D4 checks: the parent map gives `checks/universal` and `checks/quality-criteria` no library, and neither subroutine uses a rule pack. Check batches are usually one per check category, so two of three check workers carry 33,040 unused bytes. (A,B)
- Routes checked by A after both maps: of the dev-build-astro worker subroutines only `targeted/apply-site-annotations` is also in a non-batch route (`site-annotations`). `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` are in no route. (A)

## Need that is not unit type

- The category-rules check needs one rule pack, picked by the deliverable's category. Its subroutine says to read `libraries/rules/[category].md`. The category is not reliably carried in the batch handoff. (A,B)
- The wireframe worker needs one of three section-pattern files by business scope, which the handoff does not carry. 6,493 bytes in all. (A,B)

## Cost and cache

- 68 dev-assemble-batch workers, 2026-10-17/18: first message median 148,527 bytes, 56% of it libraries. First call median 75,605 tokens written to cache and 7,363 read. Median 7 calls per worker. (A)
- dev-extract-batch samples: 57,764 tokens written on a cold first call. A second launch of the byte-identical message read all 57,764 from cache. Cache writes are the 5-minute kind. (B)
- So an identical first message is reused, and different messages share nothing. Causes: the handoff path line and the handoff come first (A,B), the page fingerprints change with the build (B), and the first message is one text block (A).
- Transcripts report whole-call usage. They cannot assign tokens to the library sections, and no candidate run exists. Bytes are measured, token saving is not. (B)
- No transcript of a test-check-batch worker was found. (A,B)

## Readers

- `replay-injection.sh` repeats the selection, batch branch included. (A,B)
- `context-paging-walk.test.ts` reads `fm.batch?.libraries`. `batch-size-fit.test.ts` has a fixture worker whose fat library lives only in `batch.libraries`. Three more tests build batch frontmatter with empty library lists. (A,B)
- `scan-context-loading.ts` checks the parent map and never looks at `batch`. Its `--check` passes today. A changed parent map needs its coverage file regenerated. (B)
- `skill.schema.yaml` has no `batch` property. (A,B)
- Admission (`validate-handoff-schema.ts`) and `batch-size-fit.ts` build the same text for the size fit. (B)
- Recordings: a changed assembly text would age `schema-spine/recordings/worker` and `composition-spine/recordings/stage-10`. A changed extraction text would age seven recorded extraction prompts. No recorded test-check, arch-template, schema or meta-tag batch prompt was found. A green replay proves the old text only. (B)

## Locks

- L1 operator 2026-09-12 "9a": `context_loading` is the single subroutine-to-libraries map. (A)
- L2 operator 2026-09-12 "11c": the injector selects by handoff data, never the model. The handoff carries no libraries, and the hook rejects a `libraries` field on it. (A,B)
- L3 fork-context-size: section order, ten pages, fit and refusal, the fingerprint delivery proof, prohibitions as a writer library. (A,B)
- skill-fork-lifecycle, stray-rule-loading, hook-budget: nothing here changes them. No folder globbing for libraries, no extra hook work. (B)

## Forks

- F1 source of the list: the parent map for both paths with `batch.libraries` deleted (A,B recommend), a per-unit map inside `batch` (A,B reject), or a narrow test-check patch (B lists, rejects).
- F2 where the lists disagree: keep what batch workers print today by moving it into the parent map (A,B recommend), or take today's parent map as it stands (B rejects: drops required fidelity guidance and grows extraction).
- F3 finer selection by category, scope or fidelity: a separate input-contract change (A,B: not in this leaf).
- F4 proof and measurement: free rendered bytes, or a paid run (A: bytes. B: free renders first, paid evidence a separate dependent outcome).
- F5 cache: record only (A,B). It changes the delivery contract and is unmeasured.

## Where the slots differ

- B proposes a second, dependent outcome A2: a paid run of a changed worker to show behavior and billed tokens. A holds that keeping create text byte-identical leaves two changed cases, and asks in the fork whether either needs a paid run.
- B keeps the broad union for the site-annotations repair. A notes the non-batch `site-annotations` route already runs with the map's smaller set.

## Split

- One leaf: the parent map alignment, the builder, the deleted key, the replay script and the affected test fixtures move together. (A,B)

## Is it the right change

- Yes, with a correction: choose by all selected parent subroutines, repair ones included, not by unit type alone. (B) The token saving is small where the cost is largest. The lasting value is one list instead of two. (A,B)
- The larger levers are the size of the libraries themselves, owned by `skill-model-rewrite` (A), and a cache-friendly layout (B). Both are recorded only.
