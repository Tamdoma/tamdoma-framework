# Map A: batch-library-selection

Slot A, 2026-11-11, HEAD `1a3c6108f2`. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and only the cited lines were rechecked.

## 1. How the starting text is built

- A pooled slot skill (`meta-batch-slot-N/SKILL.md`) runs `inject-context.ts --render <slot> "$ARGUMENTS" --page 1..10`. Each page is up to 28,000 characters (fork-context-size, delivery fork). (A)
- `context-build.ts` `buildContext` puts the sections in one fixed order: handoff, principles, kit quickref, contracts, libraries, docs, unit briefs, subroutines. (A, file header and body)
- Libraries, `buildContext` lines 261-275: `always.libraries` of the parent, then for a batch `batch.libraries` whole, for a non-batch run the libraries of each selected subroutine from the parent's `context_loading.targets.subroutines`. (A)
- A batch run already has `selected`: the subroutines its unit types and repair kinds map to (lines 193-217). The batch branch ignores it for libraries. (A)

## 2. What each worker prints today (A, measured with a scratch script over the frontmatter and file sizes)

| Worker | Libraries today | Bytes today | Same expression as non-batch would print |
|---|---|---|---|
| dev-assemble-batch | 9 | 84,229 | page: 71,231. failing_checks: 71,231. rendered_review: 58,993. site_annotations: 54,340 |
| dev-extract-batch | 2 | 35,793 | page: 44,262 (more). missing_fields: 35,793 |
| test-check-batch | 6 | 33,040 | universal: 0. quality-criteria: 0. category-rules: 33,040 |
| test-schema-batch | 1 | 8,967 | same |
| arch-template-build-batch | 3 | 6,493 | same |
| test-meta-tag-batch | 1 | 5,812 | same |
| test-rendered-satellite-batch | 1 (always) | 4,909 | same |
| write-batch | 1 (always) | 3,393 | same |
| design-compose-batch, design-variant-batch | 0 | 0 | same |
| write-satellite-batch | 0 | 0 | same (parent has no `context_loading`) |

The intake's 84,229 bytes is confirmed exactly.

The two lists already disagree in four places:

- D1 page assembly: `batch.libraries` adds `prohibitions.md` (7,776) and `html-artifact-fidelity.md` (5,222). The parent map for `phases/page-assembly` lacks both. No route of dev-build-astro names `phases/page-assembly`, so only batch workers run it and its map entry is read by nobody today.
- D2 content extraction: the parent map adds `seo-structured-data.md` (8,469). `batch.libraries` lacks it.
- D3 assemble repairs: the map gives each repair kind fewer libraries, and gives `targeted/rendered-review` `tailwind-integration.md`, which no batch worker gets today.
- D4 checks: the map gives `checks/universal` and `checks/quality-criteria` no library. A check batch holds one check category (`prep/compute-check-batches.md`: "typically produces 3 single-category batches"), so two of three check workers carry 33,040 unused bytes.

## 3. Which unit type needs which library

- dev-assemble-batch has one unit type, `page`. Choosing by unit type saves nothing on a create batch unless D1's two libraries are dropped. `prohibitions.md` is a deliberate writer library (fork-context-size, component-build split fork). I found no record for `html-artifact-fidelity.md`.
- The need depends on something other than unit type in two workers. test-check-batch `category-rules` needs one rule pack, picked by the deliverable's category, and its subroutine already says "Read rule pack from: `libraries/rules/[category].md`". arch-template-build-batch needs one of three section-pattern files by business scope (6,493 bytes in all).

## 4. Real cost (A, scratch script over 68 `dev-assemble-batch` worker transcripts, 2026-10-17/18, `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/*/subagents/`)

- First message: median 148,527 bytes. Library sections: median 83,807 bytes, 56% of it. Median 2 units per worker.
- First model call: median 75,605 tokens written to cache, 7,363 read from cache.
- Median 7 model calls per worker. Across the 68 workers: 5.9M tokens written to cache, 36.1M read, 0.45M output.
- So a library byte is paid once as a cache write and then re-read on every later call of the same worker.
- No transcript of a test-check-batch worker was found. The eight transcripts holding the rule packs are non-batch runs.

## 5. Cache across workers

- No sharing. The first call of each worker reads 7,363 tokens, the host's own prefix. The 65% of the message that is the same for every worker of one kind is written again by each.
- Two causes. The per-worker handoff is the first section. And the whole first message is one text block in the transcript (`content` is a string), so nothing short of an identical whole message can match. Three of 68 workers read their full first message from cache: reruns of the same handoff.
- A lever here needs the host to split the message into blocks. That is outside this repo. The order is also a lock (fork-context-size). Record only.

## 6. Other readers of the lists

- `replay-injection.sh` repeats the selection expression, including the batch branch (lines 93-100). (A)
- `hooks/tests/context-paging-walk.test.ts` walks `fm.batch?.libraries` (line 319). `batch-size-fit.test.ts` builds a fixture worker with `batch.libraries: [libraries/fat.md]` (line 498). (A)
- `inject-context.test.ts` asserts exact `## Library:` headings (agent, lines 98-127, not opened by A).
- `skill.schema.yaml` has no `batch` property (agent). The `batch` block is typed only in `context-build.ts`.
- `scan-context-loading.ts` (`hooks:verify-libraries`, in rest-b) checks the parent map (agent).
- Recordings: `hooks/tests/fixtures/context-delivery/recordings/batch-slot/` holds one rendered batch-slot transcript (agent, not opened). Which worker it renders is unchecked.
- `batch-size-fit.ts` uses the same render, so fewer bytes can only lower page counts.

## 7. Locks from earlier work

- L1 operator 2026-09-12 "9a" (`issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md`): "Keep `context_loading` as the single subroutine-to-libraries map ... so no skill injects its full library set by default." `batch.libraries` is a second list. (A, read)
- L2 operator 2026-09-12 "11c", same file: the injector selects by handoff data (unit types present, repair field present). No path where the model chooses. (A, read)
- L3 fork-context-size: section order, paged injection of 10 pages of 28,000 characters, size fit before dispatch. (A, CHART.md read)
- Off route there: rewriting libraries for the new models belongs to `skill-model-rewrite`.

## 8. Material forks

- F1 mechanism: one map (delete `batch.libraries`, the batch run takes the libraries of its selected subroutines from the parent map), or a second per-unit map inside `batch`, or no change.
- F2 the four disagreements: which list wins in each of D1 to D4. This decides whether any worker's text changes for create units, and so whether a recording goes stale.
- F3 the check worker's rule packs: all six, or the one the category names.
- F4 what "measured" means in the done-criteria: rendered bytes before and after, or live tokens.

## 9. Practitioner questions

- Does a repair worker that loses a library still fix the page? The non-batch route `targeted/apply-site-annotations` already runs with the map's list. The other repair kinds run only in batch.
- Does anything stop a new batch skill from being written with `batch.libraries` again? The type removal makes the key dead, and the authoring templates must stop teaching it (lesson 2026-09-18: guidance regenerates a fixed defect).

## 10. Pitfalls

- Proving a dropped library was not needed: only by keeping create-unit text byte-identical (no claim needed) or by a paid run. Design it out: keep create text identical.
- Drift: with one map there is nothing to drift.
- A subroutine missing from the parent map prints no library silently (design-compose-batch units, all write-satellite-batch units). Today that equals `libraries: []`.

## 11. Split and the right change

- One leaf. The mechanism, the map alignment and the readers move together: a half state has a dead key or a broken test.
- Is it worth it? The token saving is small where the cost is largest: an assemble create batch keeps all 84,229 bytes unless D1 drops two libraries. The real saving is two of three check workers (33,040 bytes each) and repair batches (13,000 to 30,000 bytes each). The stronger reason is the class: two lists for one fact, already disagreeing four times, against operator lock L1.
- The larger token lever is the size of the libraries themselves: `content-separation-patterns.md` is 28,201 bytes, a third of the assemble libraries. That is a content rewrite, owned by `skill-model-rewrite`. Record only.
