# Plan: repeat-evidence-list

Base: framework `7556d9d9b`. Test commit: `2bc663469` (test only, no product code).

## Read first

- `brief.md`, `design.md` in this leaf.
- `.claude/skills/test-verify/scripts/check-writing-pages.ts`: manifest reading (`readManifestUnits` :306-315, route at :44,123), frontmatter parse (:283-292), `WritingPagesInputError` :18 and its exit 2 handling (:371-386). Not edited.
- `issues/chart/review-copy-cost/INTAKE.md:385-460`: consumer `repeated-passage-core.ts`, evidence only (signpost 2a).
- `.claude/skills/write-content/libraries/writer-brief.md:50-70`: both approved-marker forms.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts:44`: the existing approved-span regex.
- `.claude/hooks/tests/check-writing-pages.test.ts:361`: CLI spawn pattern.
- `learnings/LESSONS.md:243`: headings in a repeat check went only to the model judge on the satellite lane. Here headings are skipped by the locked design, so it does not apply.
- `docs/reference-index.md`, `.claude/skills/AREA.md`. No gap found.
- `plan-sketch.ts` in this leaf: the scratch implementation the condition breaks below ran against. It was deleted from the worktree before the test commit. It is a starting point for the implementer, not a locked text.

## Decisions

- D1. New file `.claude/skills/test-verify/scripts/find-repeated-passages.ts`, one CLI with no exports needed by others. No helper file. `check-writing-pages.ts` is not changed, so its manifest reader is not reused. The new script keeps its own small reader for `unit_id`, `path`, `route`.
- D2. Output: `{"candidates":[{"passage": string, "keep": {"page": string, "unit_id": string}, "change": [{"page": string, "unit_id": string, "text": string}]}]}`. `page` is the manifest `units[].path`. `passage` is the kept page's sentence, `change[].text` is the matching sentence on each page asked to change.
- D3. Pages: manifest `units[]`, page file at `join(dirname(manifest), units[].path)`, route from `units[].route`, `page_type` from page frontmatter (YAML-parsed, so quoted values work). Pages of `page_type` `legal` or `custom` are never compared. Each other `page_type` is compared only within itself.
- D4. Order within a `page_type`: untouched pages first, then selected pages, each by route depth (non-empty `/` segments), ties in manifest order. Only selected pages are matched against earlier sentences. Untouched pages only feed the comparison set. Without `--units`, every page is selected. One code path covers both runs.
- D5. Grouping by passage: a sentence that matches a sentence which itself was a change joins that sentence's keeper group. So one passage repeated on three pages is one group with two change entries.
- D6. Text extraction (the consumer's splitter, signpost 2a, B's pick): drop frontmatter and everything from `<!-- METADATA -->`. Remove approved spans in both forms with `<!-- approved: … -->…<!-- /approved -->`, then other HTML comments. Drop lines starting with `#` (headings) or `>` (blockquotes). Keep table rows: strip the outer pipes and join cells with spaces. Reduce `[name](url)` to `name`. Remove `"…"` and `“…”` spans (review quotes). Split on sentence end or newline.
- D7. Evidence tuning, adopted from the consumer core: at least 12 letter-words per sentence, 5-word runs, Jaccard share at least 0.5, best match wins. These are model-choice readings: a model decides each candidate, so no test pins a border value and no check fails on them.
- D8. Exit codes: 0 on readable input, candidates or not. Exit 2 with the reason on stderr for: wrong argument count, `--units` with no ids, an unknown unit id, a missing or unreadable manifest or page, unparseable YAML, a manifest without a `units` array or a unit missing `unit_id`/`path`/`route`, and a page whose frontmatter has no `page_type`. Each message names the path. Any other error is thrown, not caught.
- D9. No frontmatter structure guard beyond reading `page_type` (design: the YAML guard duplicates the `structure` check, not adopted). A page with no `page_type` cannot be placed in a group, so it stops with exit 2 instead of being skipped quietly.

Note for review: the design's interface names `page_type` from frontmatter and route from the manifest. The brief agrees. No brief/design conflict.

## Open questions

The design has no `Open for the plan:` list. Threshold numbers were left to the plan and are answered by D7.

## Checklist

Wave 1 (serial-solo, one unit):

- U1. Owns `.claude/skills/test-verify/scripts/find-repeated-passages.ts`. Needs: nothing. Uses no shared test resource. Brings `.claude/hooks/tests/find-repeated-passages.test.ts` (committed) to green.

Every wave holds one unit, so the run is serial-solo: A implements with no workers.

Docs: none affected. Wiring into `content-writing-coverage.md` and the website review lane belongs to repeats-move-to-verify.

## Criteria, proof and conditions

Proof command for all five: `akrogon run-check --name find-repeated-passages -- bun test --isolate ./.claude/hooks/tests/find-repeated-passages.test.ts`. Size: seconds. Rerun trigger: any change to the script or its test file. Boundary: the real CLI spawned by `bun` on synthetic manifest and pages in a temp dir, reading stdout JSON and the exit code. No model stage, no paid or live call, no credential (`akrogon status` shows no `Missing:` line).

Red before product (script absent): all 5 fail. `check red-missing-script: 1 …/implementation/check-red-missing-script-1795098445885-1393183.log`.

Green on the scratch sketch: `check scratch-green: 0 …/implementation/check-scratch-green-1795098470254-1401659.log`.

### C1. Deeper sibling changes, parent keeps

- Test: `C1: a deeper sibling repeating its parent is asked to change; the parent keeps the passage`.
- Catches: the town page kept and the parent told to change, or a page of another `page_type` mixed in.
- Condition: parent kept whatever the manifest order. Decision D4. Case: the deeper page is listed first. Violation (no depth sort): red, `check break-no-depth-sort: 1 …/implementation/check-break-no-depth-sort-1795098483515-1406685.log`.
- Condition: only the same `page_type`. Decision D3. Case: a `location` page with the same sentence must not appear. Violation (all types in one group): red, `check break-cross-type: 1 …/implementation/check-break-cross-type-1795098483818-1406994.log`.
- Condition: Handoff Notes after `<!-- METADATA -->` are not page prose. Decision D6. Every page carries the same sentence in its notes, and the case expects exactly one change entry.
- Deliberate break for the brief's proof line: either of the two above.

### C2. Link-table row listed like prose

- Test: `C2: a link-table row repeated with only the link name changed is listed like prose`.
- Catches: repeated link lines that verify never sees (design observation 4).
- Condition: table rows are kept. Decision D6. Violation (drop `|` lines, as the consumer core did): red, `check break-drop-table-rows: 1 …/implementation/check-break-drop-table-rows-1795098484081-1407211.log`.
- Which of the two same-depth pages keeps is manifest order. The case does not pin it.

### C3. Skipped text never in a group

- Test: `C3: legal and custom pages, approved spans, review quotes and headings never appear in a group`.
- Catches: verify told to cut legal source text, approved text or a client quote.
- Each class repeated verbatim on two pages, plus one control repeat that is listed, so an empty result cannot pass. Each class has its own violation, all red:
  - legal and custom compared: `check break-compare-legal-custom: 1 …/implementation/check-break-compare-legal-custom-1795098484354-1407422.log`
  - approved spans kept (block and inline in one case): `check break-keep-approved: 1 …/implementation/check-break-keep-approved-1795098484590-1407581.log`
  - quotes kept: `check break-keep-quotes: 1 …/implementation/check-break-keep-quotes-1795098484843-1407759.log`
  - blockquotes kept: `check break-keep-blockquotes: 1 …/implementation/check-break-keep-blockquotes-1795098485116-1407946.log`
  - headings kept: `check break-keep-headings: 1 …/implementation/check-break-keep-headings-1795098485395-1408321.log`
- Traced reason the kept side is also safe: skipped text is removed before sentences exist, so it is never added to the comparison set and cannot become a `passage` either.

### C4. `--units` changes only selected pages

- Test: `C4: with --units the selected page changes even when shallower, and untouched pages never change`.
- Catches: a scoped rewrite told to edit pages it did not select (design correction a2).
- Condition: the selected page changes even when shallower. Decision D4. Case: selected `/services/pest-control/` shares a sentence with untouched `/services/pest-control/alderford/`. Violation (order by depth only): red, `check break-depth-only-order: 1 …/implementation/check-break-depth-only-order-1795098485646-1408582.log`.
- Condition: untouched pages never change. Decision D4. Case: two untouched pages share a sentence and must not be listed. Violation (match untouched pages too): red, `check break-untouched-matched: 1 …/implementation/check-break-untouched-matched-1795098485956-1408807.log`.
- Traced reason D5 cannot break it: a keeper is always an earlier sentence, and only selected pages produce change entries.

### C5. Missing or unreadable manifest exits 2 naming the path

- Test: `C5: a missing or unreadable manifest exits 2 naming the path`. Cases: a path that does not exist, and a manifest with broken YAML. Both expect exit 2, the path on stderr and empty stdout.
- Catches: the verify step reading a crash or a silent empty list as "no repeats".
- Violation (exit 1): red, `check break-exit-1: 1 …/implementation/check-break-exit-1-1795098486276-1409003.log`.

All break logs are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/repeat-evidence-list/implementation/`. Each break was one edit to the scratch sketch, restored before the next.

## Other checks

- `bun run hooks:typecheck` with the test only: `check hooks-typecheck-test: 0 …/implementation/check-hooks-typecheck-test-1795098512860-1415745.log`.
- `bun run skills:typecheck` with the sketch present: `check skills-typecheck-sketch: 0 …/implementation/check-skills-typecheck-sketch-1795098501637-1413048.log`.
- Configured `cheap` check runs at implement end as usual. The plan adds no merge or whole-suite requirement.

## Limits

- The thresholds in D7 are not checked against real pages in this leaf. Their fit is judged by the verify model in repeats-move-to-verify.
- The sentence splitter breaks on abbreviations such as "Dr." (C's dissent, not adopted). This only shifts evidence boundaries and never changes an exit code.
- Grant count lines: none. This leaf has no grants and makes no paid or live launch.
