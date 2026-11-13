# Plan: keyword-duplicates

Base: `a6f4f7379a`. Test commit: `176d7ed131` (`.claude/hooks/tests/keyword-duplicates.test.ts`, new file, no product code).

## Read first

- `.claude/skills/write-content/scripts/map-unit-types.ts` (`IaRow`, `parseIaRows`, main)
- `.claude/hooks/tests/map-unit-types.test.ts` (CLI test pattern this leaf copies)
- `shared/html-entities.ts` (`decodeHtml`, reused)
- `.claude/skills/_shared/libraries/repo-paths/index.ts:178` (`resolveRepoPathField`, used by map-unit-types for `/.spec/...` paths)
- `.claude/skills/arch-create-ia/SKILL.md` (routes, Subroutine Execution Contract, Return Format)
- `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` and `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/arch-create-ia/kit/contracts.md:130-137` (5-column line format, `-` for noindex, one keyword per URL)
- `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md` (criterion 4 fixture)
- `docs/reference-index.md` (grounding top file; akrogon config names no `grounding.index`, so this repo index was used. Gap: no configured index.)
- `learnings/LESSONS.md`: no lesson applies directly. 2026-10-26 "shared detector input preparation" was read: the check has one caller and one normalization, so it does not apply.

## Decisions

- D1. The check is a new script `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` that imports `parseIaRows` and `IaRow` from `write-content/scripts/map-unit-types.ts`. It lives in the skill that runs it. Answers the design's "plan decides" placement.
- D2. `IaRow` gains `keyword: string`, set to `fields[4] ?? ''`. A row with four fields gets `''`, which claims nothing. No nullable field, no new format refusal. `mapRows` builds `MappedPage` field by field, so emitted YAML cannot gain the key.
- D3. Normalization `keywordParts(cell): string[]`, in this order: `decodeHtml` (shared), NFC, lowercase, collapse `\s+` to one space and trim, split on `' / '`, strip surrounding quote characters (`" ' “ ” „ ‘ ’`) from each part and trim, drop parts that are `''` or `-`.
- D4. Claims are grouped by phrase into a set of routes. A phrase with two or more distinct routes is a duplicate. A route listed twice (tree plus a second listing, even with a different TYPE so `parseIaRows` keeps both rows) is one claim.
- D5. CLI: `bun .claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts <ia_path>`. Path goes through `resolveRepoPathField`. Exit 0 and no output when clean. Exit 1 with one stderr line per phrase: `KEYWORD_DUPLICATE "<phrase>" | <route> | <route>...`. Exit 2 with usage when the argument is missing. A missing file throws ENOENT from `readFileSync` (non-zero, path in the error). No extra guard.
- D6. Route text: SKILL.md gets one BLOCKING section before Return Format, stating it runs on every route (`default`, `ecommerce`, `national-brand`, `targeted`) after the IA is written: run the check on the written IA, and on a non-zero exit fix the named keyword in the IA and rerun until it exits 0, before returning DONE. The Subroutine Execution Contract sentence "skip unrelated post-dispatch sequencing" gets a clause that this check is not skipped. `subroutines/targeted/apply-change.md` Domain Notes gets the same instruction for the edited IA, with the command.
- D7. Tests live in one new file `.claude/hooks/tests/keyword-duplicates.test.ts`, run by `hooks:selftest` (its glob is `./.claude/hooks/tests`, and this file is not in `--path-ignore-patterns`). No package.json change.

### Notes for review

- N1. `decodeHtml` also decodes `&apos;` and `&nbsp;`, a superset of the brief's five named entities plus numeric references. Reused instead of a second decoder (DRY). It folds no diacritics and strips no punctuation, so rejected option 2b is not reintroduced.
- N2. The committed spine fixture yields zero `parseIaRows` rows at base: its tree is under `## Site Tree`, not `## Page Hierarchy`, and its `## Page Inventory` is a leading-pipe table whose second field is the slug. Base output is `pages: []`. Criterion 4 holds on it but cannot detect a YAML change. A second case on `kit/architecture-template-ecommerce.md` asserts the exact seven emitted keys and was shown red by a break that emits `keyword`.
- N3. Open limitation (inherited from `parseIaRows`, accepted by the design): leading-pipe markdown tables and operator hand edits outside the skill are not checked. A single-language keyword containing `" / "` is split (design Q3 cost).
- N4. Design notes every blocking change waits on operator row N4 (signposts). Recorded, not a planning blocker: the brief and design lock the change.

## Units and waves

Wave 1 (two units, disjoint paths, no shared test resource, no dependency):

- U1 code. Owns `.claude/skills/write-content/scripts/map-unit-types.ts` (D2) and `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (D1, D3-D5). Uses the committed test file read-only. Prereq: none.
- U2 route text. Owns `.claude/skills/arch-create-ia/SKILL.md` and `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` (D6). Prereq: none (the command path is fixed by D1/D5).

Docs: SKILL.md and apply-change.md are the only affected agent docs (U2). `write-content/subroutines/prep/extract-unit-specs.md` describes map-unit-types output, which does not change. No human doc is affected.

## Criteria, observations and proofs

Size of every proof: seconds. No model run, outside call, grant, credential or slow run. `akrogon status` shows no `Missing:` lines and the design names no credential.

Main proof command (P1), the hooks selftest runner and flags scoped to the leaf's file:
`bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/keyword-duplicates.test.ts`
Rerun trigger: any change to `map-unit-types.ts`, `check-keyword-duplicates.ts`, `shared/html-entities.ts` or the test file.

### C1. Refuses duplicates naming both routes and the phrase

- Boundary: the check CLI on an IA file with a CATEGORY and a PRODUCT row. Before: script absent. After: non-zero exit, stderr holds the normalized phrase, `/shop/mats/` and `/products/mat/`.
- Catches: #603, an IA shipping identical keywords on a category and its product.
- Tests: five cases under `refuses two routes holding the same normalized keyword (criterion 1)`. Command P1.
- Red at planning (script absent): `check plan-red-missing: 1 .../implementation/check-plan-red-missing-1794529295821-1985228.log`, all five C1 cases `(fail)`.

### C2. Passes distinct keywords, dashes, empties and repeated routes

- Boundary: same CLI on an IA with "garažni pod"/"garazni pod", "pod za garažu"/"pod za garažu vodič", two FUNCTIONAL `-` rows, two `""` rows, and a `## Page Inventory` list repeating three tree routes with the same keywords (one under a different TYPE). After: exit 0, empty stderr.
- Catches: a check that over-matches and blocks valid IAs.
- Test: `diacritic, suffix, dash, empty and repeated-route rows pass`. Command P1.
- Red at planning (script absent): same log as C1, `(fail)`.

### Conditions checked for C1 and C2

Each condition was shown red at planning by a temporary edit of a temporary implementation (kept out of the test commit, both files discarded). Temporary green with all decisions in place: `check plan-temp-green: 0 .../implementation/check-plan-temp-green-1794529305816-1990118.log`.

| Condition | Decision | Case | Temporary break | Red |
|---|---|---|---|---|
| whitespace collapsed | D3 | case and inner whitespace differ | drop `\s+` collapse | `plan-red-collapse: 1 ...-1794529316654-1993956.log` |
| case folded | D3 | case and inner whitespace differ | drop lowercase | `plan-red-lowercase: 1 ...-1794529316994-1994130.log` |
| every " / " part compared | D3 | one " / " part shared | no split | `plan-red-split: 1 ...-1794529317310-1994326.log` |
| entities decoded | D3 | &amp; versus & | no decode | `plan-red-decode: 1 ...-1794529317567-1994587.log` |
| NFC applied | D3 | composed versus decomposed | no NFC | `plan-red-nfc: 1 ...-1794529317828-1994862.log` |
| surrounding quotes stripped | D3 | quoted versus unquoted (also C2 `""` rows) | no quote strip | `plan-red-quotes: 1 ...-1794529318103-1995173.log` |
| no diacritic folding | D3 | C2 garažni/garazni | NFD and strip marks | `plan-red-fold: 1 ...-1794529318364-1995433.log` |
| no prefix or stem match | D4 | C2 "pod za garažu" vs "... vodič" | compare first three words | `plan-red-prefix: 1 ...-1794529318648-1995610.log` |
| `-` claims nothing | D3 | C2 FUNCTIONAL rows | keep `-` parts | `plan-red-dash: 1 ...-1794529318923-1995846.log` |
| empty claims nothing | D2, D3 | C2 `""` rows | keep `''` parts | `plan-red-empty: 1 ...-1794529319197-1996078.log` |
| same route repeated is one claim | D4 | C2 inventory repeat with COLLECTION type | claim key route+type | `plan-red-route-claim: 1 ...-1794529319462-1996312.log` |

All logs are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/keyword-ownership/keyword-duplicates/implementation/` with the prefix `check-<label>-`. The check is one pure pass over one file per invocation, so no state crosses calls or iterations.

### C3. Route text tells the agent to run the check on every route

- Boundary: `arch-create-ia/SKILL.md` and `subroutines/targeted/apply-change.md` text. Before: no keyword check step. After: SKILL.md names all four routes, the command, fix-and-rerun on non-zero exit, before DONE, and the contract sentence no longer lets a routed run skip it. apply-change.md carries the same instruction.
- Catches: a check that exists but no route runs, so #603 recurs.
- Proof: diff review by B, plus `grep -n check-keyword-duplicates .claude/skills/arch-create-ia/SKILL.md .claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` shows both files. Route text, no test.

### C4. map-unit-types output on the spine fixture is unchanged

- Boundary: `bun map-unit-types.ts <spine ia> ECOMMERCE`. Before (base `a6f4f7379a`): `pages: []`, exit 0. After: identical.
- Catches: the parser extension leaking `keyword` into write-content's YAML.
- Tests: `committed spine e-commerce IA fixture prints its base output` and `emitted pages keep exactly the seven mapped keys` (see N2). Command P1.
- Planning: both pass at base (regression guard). The seven-key case was shown red by a temporary edit emitting `keyword` in `MappedPage`: `check plan-red-emit-keyword: 1 .../implementation/check-plan-red-emit-keyword-1794529319828-1996635.log`.

### C5. Tests run under the existing hooks selftest command with no new package script

- Boundary: `package.json` `hooks:selftest` runs `bun test ... ./.claude/hooks/tests`, and the new file sits there and is not path-ignored.
- Proof: P1 green (same runner script and flags), and `git --no-pager diff a6f4f7379a -- package.json` is empty.
- Catches: tests that never run in verify.

## Implement-end checks

- P1 green.
- `bun run hooks:typecheck` and `bun run skills:typecheck` (the new script is under `tsconfig.skills.json`'s `.claude/skills/**/*.ts`).
- Configured `cheap` check.
