# U5 home-display-and-docs

## 1. Goal

The home display check uses the shared noun scan as prose (`skipHeadings: false`) and its allowlist gains the same dilutor/citation/region record inputs; the verbatim `DISPLAY_COPY_RULE` text and docs name the new inputs. Plan decisions D2, D6, D9, D10.

## 2. Numbered acceptance criteria

1. `home-display.ts` imports `unknownProperNoun` from `./content-weaver-contract` (drop the `EMPTY_GEOGRAPHY, unknownProperNoun` split — `EMPTY_GEOGRAPHY` stays imported from `./assemble-page`). `homeDisplayFieldErrors` calls `unknownProperNoun(field.text, ctx.allowlist, { skipHeadings: false })` — display fields are judged as prose.
2. `loadDisplayCheckCtx` reads `<siteRoot>/04-content/dilutors.json` via `loadDilutors` when it exists (absent → `[]`), `<networkArtifactRoot>/00-network/citations.json` via `readPlanCitations` when it exists (absent → `[]`), and `regions` = `siteRegionNames(config, siteId)`; the home page's `buildPageProperNounAllowlist` call gains the named arg `{ dilutors: <home slug's dilutors>, citations, regions }`. `siteRoot` is `<artifactRoot>/<siteId>` (callers pass `dirname(site.contentDir)` or the gate's site dir), so `networkArtifactRoot` = `dirname(siteRoot)` and citations sit at `join(dirname(siteRoot), '00-network', 'citations.json')`.
3. `DISPLAY_COPY_RULE` text is extended to name the new inputs in the same sentence that lists the current ones: after "the sitemap home page" add "the home page's dilutor titles, the recorded publishers of those dilutor URLs, and the site's region and service-area names" (wording may be tightened but must name dilutor titles, citation publishers, region and service area). Both `subroutines/targeted/display-copy.md` (line ~39) and `subroutines/targeted/repair-display.md` (line ~32) carry the new rule text verbatim — the test asserts `file.contains(DISPLAY_COPY_RULE)`.
4. `SKILL.md` (~line 120, the "proper-noun evidence surface" paragraph) and `kit/quickref.md` (~line 35, the allowed-proper-nouns bullet) enumerations gain the new inputs: dilutor title runs, recorded citation publishers of the page's dilutor URLs, site region and network service-area names. Concise edits, no restructure.
5. `bun test --isolate ./.claude/skills/write-satellite-content/test/home-display.test.ts` green, including the new heading-shaped-field case and the `DISPLAY_COPY_RULE` verbatim test.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/home-display.ts` — whole file (~110 lines): imports, `DISPLAY_COPY_RULE`, `loadDisplayCheckCtx`, `homeDisplayFieldErrors`.
- `.claude/skills/write-satellite-content/scripts/check-home-display.ts` ~42 — the gate caller passing `siteRoot`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` — `loadDilutors` (halts on missing file → guard with `existsSync`).
- `.claude/skills/_shared/scripts/site-draws.ts` `readPlanCitations`; `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` `siteRegionNames` (U1).
- `.claude/skills/write-satellite-content/test/home-display.test.ts` — `DISPLAY_COPY_RULE` verbatim test (~178), new prose case (~133).
- `.claude/skills/write-satellite-content/SKILL.md` ~120, `kit/quickref.md` ~35, `subroutines/targeted/display-copy.md` ~39, `subroutines/targeted/repair-display.md` ~32.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files:

- `scripts/home-display.ts`: import changes, `DISPLAY_COPY_RULE` extension, `loadDisplayCheckCtx` record loading + named arg, `homeDisplayFieldErrors` `skipHeadings: false`.
- `SKILL.md`: extend the allowlist enumeration sentence.
- `kit/quickref.md`: extend the allowed-proper-nouns bullet.
- `subroutines/targeted/display-copy.md` + `repair-display.md`: replace the old rule paragraph with the new `DISPLAY_COPY_RULE` text verbatim.

Chunks that must land first: U1. Owned paths: `home-display.ts`, the four doc files. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests; red/wrong returns a mismatch. Reason: planned tests are A's. Exception: none.
- Do not let the `DISPLAY_COPY_RULE` doc copies drift from the code constant — the test compares verbatim. Reason: pinned assertion. Exception: none.
- Do not guard heading skip on display fields (`skipHeadings: false` is required — criterion 4). Reason: display fields are prose. Exception: none.
- Do not touch `assertFieldClaimCoverage`/`scanPageLinks` paths or `check-home-display.ts`. Reason: out of scope. Exception: none.
- Do not edit `repair-paragraphs.md`, `repair-links.md`, `repair-review.md`, or `page-kind-*.md` — they defer to the field name and stay accurate (D10). Exception: none.
- Restating: mismatch over test edits; verbatim rule equality; prose judgment for display; only the five owned files — exceptions only via revised brief.

## 6. Ordered steps

1. `home-display.ts`: imports, `skipHeadings:false` call (criterion 1).
2. `loadDisplayCheckCtx` records + named arg (criterion 2).
3. `DISPLAY_COPY_RULE` extension then the two doc files verbatim (criterion 3).
4. `SKILL.md` + `quickref.md` enumerations (criterion 4).
5. Run the targeted test file (criterion 5).

Advisory: 5 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u5-display -- bun test --isolate ./.claude/skills/write-satellite-content/test/home-display.test.ts`

## 8. Done-when, evidence and report

All section-2 criteria met and the command green (cite `check <label>: <exit> <path>`). Commit the owned files on the detached HEAD, e.g. `feat(page-noun-builder): display check shares scan and record inputs`; no test file → no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
