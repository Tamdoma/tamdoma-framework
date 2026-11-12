# Brief: batch-library-map

## What

A batch worker's libraries come from the parent skill's `context_loading` map, chosen by the parent subroutines the batch's unit types and repair kinds select, the way a non-batch run already works. The second list, `batch.libraries`, is deleted everywhere.

Words: a batch worker is a forked agent that handles several units named in one handoff. A library is a reference file printed whole into the worker's starting text. The parent map is `context_loading.targets.subroutines` in the parent skill's frontmatter.

Changes:

- The builder (`.claude/skills/_shared/scripts/context-build.ts`, `buildContext`) prints, for a batch run whose parent has `context_loading`, the parent's always set and then the libraries of each selected parent subroutine, each file once, in the order first met. A batch run that selects no subroutine prints the always set only.
- `batch.libraries` leaves every worker skill's frontmatter, the builder's frontmatter type, `.claude/skills/_shared/scripts/replay-injection.sh` and every test fixture.
- In `.claude/skills/dev-build-astro/SKILL.md` the map entries for `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` become what an assemble or extract worker prints today beyond the always set, in today's order. `../_shared/libraries/html-artifact-fidelity.md` joins that skill's `libraries.required` inventory.
- The map coverage file `.claude/hooks/tests/context-loading-coverage.md` is regenerated.

Observable outcome: page assembly and content extraction workers start with the same text as today. A check worker for `universal` or `quality-criteria` units starts without the six rule packs (33,040 library-file bytes). A site-annotations repair whose unit carries no unit type starts with the parent entry's three libraries plus the always set (54,340 library-file bytes, 84,229 today). Library-file bytes are the summed sizes of the selected library files. (A,B)

Kept: the entries for `targeted/apply-site-annotations`, `checks/universal`, `checks/quality-criteria` and `checks/category-rules`. The category-rules check worker keeps all six rule packs. Section order, paging, size fit and fingerprints do not change. A parent without `context_loading` (write-satellite-content) keeps printing `libraries.required` whole.

Not claimed: a token saving, and that a check worker without the rule packs judges exactly as before. No model call is part of this leaf.

## Why

The library list of a batch worker lives in two places that already disagree in four spots. The operator decided on 2026-09-12 that the parent map is the single list. The batch list breaks that decision: the page-assembly worker needs a fidelity library that the parent map forgot, the parent map gives extraction a library the worker never gets, and two of three check workers carry six rule packs their job never names. One list removes the drift. The byte saving is small and is recorded, not promised as tokens.

## Done-criteria

1. A batch run prints the parent's always libraries first, then the libraries of every parent subroutine its unit types and repair kinds select, each file once, in the order first met. This holds for a create batch, a repair unit that also carries a unit type (both subroutines count), a repair unit without a unit type, and a batch mixing unit types.
2. A batch handoff with no work items prints the always set only, and none of the parent's full-mode libraries.
3. The recorded assemble handoff and the recorded extract handoff named in the design render the same `## Library:` sections in the same order as at the base (nine and two). Their whole rendered text is byte-identical before and after, recorded once in the implementation report, so no recording is made again.
4. A check batch of `universal` units, and one of `quality-criteria` units, renders no rule pack. A check batch of `category-rules` units renders the six packs. A batch that mixes `category-rules` with another check kind renders the six packs once. (A,B)
5. An assemble repair batch for `failing_checks` or `rendered_review` renders today's nine libraries. A `site_annotations` repair renders today's nine when its unit carries the `page` unit type, and the always set plus the three libraries of the parent entry when it carries none.
6. No worker skill, fixture skill or synthetic test frontmatter declares a library list under `batch`, and the builder's type, the builder and the replay script do not read one. The search is by YAML shape as well as by the literal `batch.libraries`.
7. `replay-injection.sh` prints `MATCH` for the recorded assemble handoff, the recorded extract handoff and a check handoff of `universal` units, and leaves no temporary file behind. (A,B)
8. An oversized library refuses the batch before any handoff is published to the requested handoff folder, and the temporary handoffs used for fitting are removed. On the parent's always set the refusal is `handoff-over-limit batch=shared`, as today. On a selected subroutine's entry the batch is refused by the existing candidate fit, which reports `unit-over-limit` for a one-unit batch. (A,B)
9. The map check `bun .claude/hooks/tests/scan-context-loading.ts --check` exits 0 on the edited map, and the committed coverage file equals what the scanner writes.
10. The implementation report states the library-file bytes before and after for: assemble create, extract create, each of the three check kinds, and the site-annotations repair with and without a unit type. The figure is the sum of the selected library files' byte sizes, without rendered headers, separators or page fingerprints, and is kept apart from the whole-render comparison of criterion 3. It states no token figure. (A,B)
