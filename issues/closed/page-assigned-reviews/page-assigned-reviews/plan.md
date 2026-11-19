# Plan: page-assigned-reviews

Slot A, plan.synthesis, 2026-11-19. Worktree `/home/ivan/.akrogon/worktrees/framework/page-assigned-reviews`, base `1b553644e`. Tests committed first in `ba73ef263`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Rewrite Mode, Step 2.6b, Steps 5b, 5c, 7).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (CLI shape, spec discovery, compute-all-then-write) and `allocate-area-facts.ts` (Step 5b request-to-script pattern, exit 1 text).
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (`readYamlFile`, `toYaml`, `writeAtomic`), `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (`isRecord`, `Yaml`, `YamlRecord`).
- `.claude/skills/test-verify/scripts/proper-noun-core.ts`, `check-writing-pages.ts`; consumer `.claude/hooks/tests/client-voice-spine.test.ts:1451` (`validateProperNounSources` with an empty `specIndex`).
- `.claude/skills/write-content/libraries/writer-brief.md` § 2, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/business-data-discovery.md:32`, `.claude/skills/write-content/SKILL.md:245`, `.claude/skills/admin-add-business-records/SKILL.md:78`, `.claude/skills/write-review-copy/subroutines/lanes/website.md:22`.
- Lessons that apply (`learnings/LESSONS.md`): line 15 (shared detector input preparation: the landing caller passes no carried text), line 143 (no exact-prose assertions on docs: docs criteria are read by the reviewing seat), line 228 (expected values never derived from the code under test: test literals are written by hand).
- Gap: `grounding.index` has no write-content AREA file; the skill folders above are the entry points.

## Decisions

- D1. New script `.claude/skills/write-content/scripts/carry-page-reviews.ts`. CLI: `bun carry-page-reviews.ts --record <business_data_path>/customers/google-reviews-by-page.md --specs <spec_output_path> [unit_id ...]`. Exit 0 prints `REVIEWS <unit_id> <n>` per written spec. Exit 1 prints `carry-page-reviews: <CODE>: <label or line>: <detail>; edit <record path> by hand and rerun the step` on stderr. Exit 2 is a malformed call. Codes: `LABEL_UNKNOWN`, `ROW_INVALID`, `ROUTE_UNKNOWN`, `SPEC_INVALID`.
- D2. Record parse, one row per line. Blank lines and lines starting `#` are layout (the `# <title>` / `## Facts` standard layout). Every other line must match `- <label>: <body>`, with the label running to the first `": "`. Label `Note` is a note and is dropped. A label starting with `/` is a route. A label matching `Pool <service>` is reserve and is dropped after its body is checked. Any other label, or a non-row line, is `LABEL_UNKNOWN`. A route or pool body must match `^(.+?), ([1-5]) stars: "(.+)" \(source: (.+)\)$`, else `ROW_INVALID`. The lazy reviewer group allows a comma inside a reviewer name; the greedy quote group allows `"` inside a quote.
- D3. Row output `{reviewer, stars, quote, source}`: `reviewer`, `quote`, `source` are the captured substrings of the record line unchanged; `stars` is the integer. Rows keep record order.
- D4. Specs are every `<specs>/*.yaml` except `_`-prefixed files and `internal-links.yaml` (carry-wireframe-briefs rule). Every route label must equal (exact string) the `route` of one of those specs, else `ROUTE_UNKNOWN`. With unit ids, only `<specs>/<unit_id>.yaml` are written; labels are still checked against every spec. A named unit id with no spec is `SPEC_INVALID`.
- D5. Every written spec gets `inputs.reviews` replaced, never merged: its own route's rows, or `[]`. A missing record file means no rows, so every written spec gets `[]` (design point 2). Everything is parsed and checked before any write; one stop writes nothing. Writes use `writeAtomic(toYaml(...))`.
- D6. Prep: new `### Step 5d: Carry Page Reviews` after Step 5c, in every mode, running D1 with Rewrite Mode passing the selected unit ids. Exit 1: HALT with the script's error text. Rewrite Mode item 2 lists 5d beside 5b and 5c. Step 2.6b's allowed list gains `reviews[]`. No Step 7 gap list (design correction 4a).
- D7. Open-for-plan answer, interface: `ProperNounSpec` gains `carried: readonly string[]`. The `specIndex` that already reaches `requiresProperNounEvidence` and `validateProperNounSources` carries it, so their signatures stay. `extractCandidatesFromMarkdown(filePath, carried)` takes it as a required argument; a page with no `specIndex` entry gets `[]`. The landing index sets `carried: []` (landing lane unchanged). `client-voice-spine.test.ts` passes an empty map and stays unchanged.
- D8. Open-for-plan answer, match unit: each whole carried string (each quote and each reviewer), exact bytes, every occurrence on the page, longest first so a reviewer inside a quote does not split the quote match. Each occurrence is replaced by the same number of spaces before `extractMarkdownBody`, so line numbers and paragraph breaks stay. Record rows are single lines, so a carried string holds no newline.
- D9. `check-writing-pages.ts` `readSpec` parses `inputs.reviews` once at the boundary. Absent key: `carried = []` (page scanned whole). Present: must be a list of `{reviewer, stars, quote, source}` with string reviewer, quote and source, else `WritingPagesInputError('inputs.reviews', ...)` (exit 2). `carried` = each row's quote and reviewer.
- D10. writer-brief § 2 adds: every `inputs.reviews` row is quoted word for word, once, with its reviewer as given, in the section whose brief asks for reviews or testimonials; when no section's brief asks, quote none and name them under Open; a `voc/research.md` quote is never presented as this client's review.
- D11. Docs: `kit/contracts.md` adds `inputs.reviews` to the fields every unit spec carries (prep Step 5d, `[]` when none). `_shared/business-data-discovery.md` adds a row for `customers/google-reviews-by-page.md`, read by `carry-page-reviews.ts` only, never copied by prep. `write-content/SKILL.md` data categories add the record with the same note. `admin-add-business-records/SKILL.md` states the row shape for that record (D2 labels and body, `Note:` free text including do-not-quote lines). `lanes/website.md` Step 6 adds "every quote and reviewer from the unit spec's `inputs.reviews`".

Design and brief agree; no conflict note.

## Model-choice reading

Criterion 4 (the writer quotes the right review in the right section) is a model choice. No test, case or break holds an expected writer output. The record of the rule is writer-brief § 2, read by the reviewing seat on a render. What stays unproven: a written page quoting a carried review, shown by the next real run.

## Waves

One wave, three units. Paths are disjoint, no shared test resource, no dependency between units (the checker reads `inputs.reviews` by its contract shape, not by running the script).

- U1 carriage. Owns `.claude/skills/write-content/scripts/carry-page-reviews.ts`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/admin-add-business-records/SKILL.md`. Decisions D1-D6, D11 (all but the lane line). Proof: T1. Depends on nothing.
- U2 checker. Owns `.claude/skills/test-verify/scripts/proper-noun-core.ts`, `.claude/skills/test-verify/scripts/check-writing-pages.ts`. Decisions D7-D9. Proof: T2. Depends on nothing.
- U3 writer and review rules. Owns `.claude/skills/write-content/libraries/writer-brief.md`, `.claude/skills/write-review-copy/subroutines/lanes/website.md`. Decisions D10, D11 lane line. Proof: R4 read. Depends on nothing.

Docs affected, one line each: `extract-unit-specs.md` (U1), `kit/contracts.md` (U1), `_shared/business-data-discovery.md` (U1), `write-content/SKILL.md` (U1), `admin-add-business-records/SKILL.md` (U1), `writer-brief.md` (U3), `lanes/website.md` (U3). `test-verify/subroutines/verify/content-writing-coverage.md` is not affected: its findings contract is unchanged. No human doc is affected.

## Criteria, proof and observation

Tests are committed in `ba73ef263`. Runner: bun:test, the repo's configured toolkit.

### C1 route rows land on their route only, byte for byte

- Test T1: `.claude/hooks/tests/page-reviews-carriage.test.ts`, spawning the real CLI on synthetic records and specs in a temp dir.
- Command: `akrogon run-check --name c1-c2-carriage -- bun test --isolate ./.claude/hooks/tests/page-reviews-carriage.test.ts`. Size: seconds. Rerun trigger: any change to `carry-page-reviews.ts` or the test.
- Boundary: the CLI's spec files. Before: specs without `inputs.reviews` (one with a stale row). After: each spec's `inputs.reviews` equals its own rows or `[]`. Product failure caught: reviews missing, misplaced, mangled, or a bad record half-applied.
- Planning red: `check c1-c2-carriage-red: 1 .../implementation/check-c1-c2-carriage-red-1795053623401-2645924.log`, 0 pass 7 fail, `Module not found ".../carry-page-reviews.ts"`.
- Satisfiable: a temporary probe script (deleted before the test commit) ran green, `check probe-carriage-green: 0 .../implementation/check-probe-carriage-green-1795053558277-2634828.log`, 7 pass.

Conditions, each traced from the record line to the spec write and shown red by a temporary edit of the probe:

| Condition | Decision | Case | Red under the break |
|---|---|---|---|
| On no other spec; pool rows land nowhere | D2, D4 | "route rows land on their route ..." asserts every spec's full list and that pool text appears in no file | pool rows filled onto `/services/<service>/`: `check break-c1-pool-fill: 1 .../check-break-c1-pool-fill-1795053576465-2635806.log`, 2 fail |
| Fresh, not merged | D5 | `homepage` carries a stale row and must end `[]`; no-record case too | merge into existing rows: `check break-c1-stale-merge: 1 .../check-break-c1-stale-merge-1795053576226-2635636.log`, 2 fail |
| Nothing written before a stop | D5 | the four stop cases put the bad line after valid rows and compare every spec file's bytes | write before the route check: `check break-c1-stop-after-write: 1 .../check-break-c1-stop-after-write-1795053575958-2635482.log`, 2 fail |
| Rewrite writes only selected | D4 | Rewrite case compares unselected spec bytes | ignore unit ids: `check break-c1-rewrite-writes-all: 1 .../check-break-c1-rewrite-writes-all-1795053576716-2635944.log`, 1 fail |
| Rewrite checks labels against every spec | D4 | Rewrite case: an unknown route still stops with only `ant-control` selected | check selected routes only: `check break-c1-rewrite-checks-selected-only: 1 .../check-break-c1-rewrite-checks-selected-only-1795053576952-2636083.log`, 1 fail |
| No record gives `[]`, never an absent key | D5 | "a run with no record ..." | exit before writing when the record is missing: `check break-c1-no-record-no-key: 1 .../check-break-c1-no-record-no-key-1795053577215-2636224.log`, 1 fail |

Stops (unrecognised label, route body mismatch, pool body mismatch, route no spec has) each assert exit 1, the label and the record path on stderr. Each was red on base for the missing script.

### C2 one-character change turns the test red

- Same T1 and command as C1. The quotes include `"`, `: `, `#`, `—`, `é`, `'`, a double space, and a reviewer with a comma.
- Break: replace one `.` in the copied quote. `check break-c2-one-char: 1 .../check-break-c2-one-char-1795053575697-2635344.log`, 2 fail.
- Implement A repeats one deliberate one-character break on the real script and records the red log in `implementation/report.md`.

### C3 prep, contracts, discovery, data categories, record shape

- Read by the reviewing seat: `extract-unit-specs.md` Step 5d after 5c with HALT on exit 1 and the Rewrite Mode list, Step 2.6b allowed list, `kit/contracts.md`, `_shared/business-data-discovery.md`, `write-content/SKILL.md` data categories, `admin-add-business-records/SKILL.md` row shape. No test (lesson line 143).

### C4 writer rule reaches a rendered location worker

- Read by the reviewing seat on the render. Implement A writes a write-batch handoff with one `unit_type: location-page` item (shape as `batchRender` in `.claude/hooks/tests/website-writer-context.test.ts:63`) and runs `akrogon run-check --name c4-render -- sh -c 'for p in 1 2 3 4 5 6 7 8 9 10; do bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 <handoff> --page $p || exit 1; done'` (`PAGE_COUNT = 10` in `.claude/skills/_shared/scripts/context-pages.ts:8`), citing the log in `implementation/report.md`. B reads § 2 in that log. Size: seconds. No paid call.

### C5 checker leaves carried text out of the proper-noun scan

- Test T2: `.claude/hooks/tests/check-writing-pages.test.ts`, describe "carried page reviews", spawning the real CLI on the synthetic lbw fixture under a temp project root.
- Command: `akrogon run-check --name c5-checker -- bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts`. Size: seconds. Rerun trigger: any change to `proper-noun-core.ts`, `check-writing-pages.ts` or the test.
- Boundary: the CLI's JSON findings and exit code. Product failure caught: an assigned review with a titled name stopping the gate with `MISSING_INPUT`, or a carried quote hiding the same name elsewhere on the page.
- Planning red on base: `check c5-checker-red: 1 .../implementation/check-c5-checker-red-1795053623242-2645653.log`, 41 pass 2 fail (no-evidence case exits 2 "No proper-noun evidence records"; outside case also reports the in-quote names and `Dr. Omar Vance`).
- Satisfiable: a temporary probe of D7-D9 (reverted) ran green, `check probe-checker-green: 0 .../implementation/check-probe-checker-green-1795053605246-2641175.log`, 43 pass.

| Condition | Decision | Case | Red under the break |
|---|---|---|---|
| Names only in carried text pass with no evidence records | D7, D8 | "names only inside the carried quote ..." | no removal: `check break-c5-no-removal: 1 .../check-break-c5-no-removal-1795053616732-2644603.log`, 2 fail |
| The same surface outside carried text still fails | D8 | "the same surfaces outside ..." expects exactly the two outside-line findings | surface-keyed allow (the D3 risk the chart named): `check break-c5-surface-allowlist: 1 .../check-break-c5-surface-allowlist-1795053617219-2644839.log`, 1 fail |
| No `inputs.reviews` key: scanned whole | D9 | "a spec with no inputs.reviews key ..." | strip all quoted text regardless: `check break-c5-absent-key-strips-quotes: 1 .../check-break-c5-absent-key-strips-quotes-1795053617675-2645079.log`, 1 fail |

Consumers kept passing: the landing cases in T2 and `client-voice-spine.test.ts` run on the same command form (`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`), which implement A runs once after U2.

### C6 website lane keeps carried quotes byte-identical

- Read by the reviewing seat: `lanes/website.md` Step 6 list.

### C7 synthetic fixtures

- Read by the reviewing seat: every reviewer, quote, studio and business name in T1 and T2 is invented (header comments say so). No consumer record bytes were copied.

### Whole run

`checks.cheap` (`bun run framework:verify:cheap`, includes `hooks:typecheck`, `skills:typecheck`, `lint`) at implement end. The new tests already typecheck and lint: `check tests-typecheck: 0 .../implementation/check-tests-typecheck-1795053644560-2646607.log`.

## Open limitations

- A reviewer string is removed everywhere on the page, so the same reviewer name used elsewhere on that page is also left out of the scan (design point 5, "matched exactly").
- A row whose stars are not `1`-`5` written as `<n> stars` (for example `1 star`) stops the step; the author fixes the record.
- Buffalo's record must be relabelled to routes in the consumer repo before its reviews reach pages (design consequence, signpost 7a, outside this leaf).
- Only a later real run shows a written page quoting a carried review (C4).

## Credentials and grants

The design names no credential. `akrogon status page-assigned-reviews` shows `env_names: []` and no `Missing:` line. No paid or live operation; no grant used, no count lines.

## Planning notes

- The first T2 draft asserted stderr lacks `MISSING_INPUT`; `ValidatorHalt` prints only its message, so that assertion was vacuous. Replaced before the commit with a match on the halt's message text.
- Probe edits were made only to show reds; `git status` was clean apart from the two test files before `ba73ef263`.
