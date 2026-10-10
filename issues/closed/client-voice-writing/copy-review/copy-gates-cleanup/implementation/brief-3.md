# Brief 3: retire rule stock in libraries and prompts (U3)

## 1. Goal
Remove the page-copy rule stock that lives in libraries and prompts (plan D6, D8, D9 and D10):
- the Wiebe methodology file and its readers
- the test-audit-deliverable page-copy mechanics
- the prep methodology-word pair
- the press-release humanizer step
- the humanizer `paragraph-structure` rule family

## 2. Acceptance criteria
1. `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` is deleted.
   - In `test-audit-journey-strategy/subroutines/phases/build-manifesto.md`, the reference at :32 is removed and the read at :37 no longer names the file. Step 3's "conversion copy discipline" wording stays only if it does not depend on that file. Journey and usability analysis stays.
   - The reference at :15 of `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/manifesto.md` is removed.
   - In `.claude/hooks/tests/landing-writer-context.test.ts` (:34, :109-113), the literal is built by concatenation, as `client-voice-spine.test.ts:1356` does with `['joanna','wiebe','methodology'].join('-')`. The test still asserts absence, including in its title string.
2. `.claude/skills/test-audit-deliverable/libraries/rules/writing.md` keeps no page-copy mechanics.
   - Remove: SEO Principles Applied Table, Actual Examples in SEO Table, Vector Density, Geographical Vectors, Entity Anchoring, Citation Nugget, Vectorized CTAs, Paragraph Structure, Problem-Solution-Benefit Pattern.
   - Keep: Required Frontmatter Fields, Placeholder Detection, Handoff Notes, Internal Linking Map, all Partitioned v3.0.0 rules, and all Universal rules. Unit Completeness and Manifest Required still fail a missing page.
3. In `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`:
   - At about :170, remove the sentence banning framework methodology vocabulary and the rule that omits a USP for the audience-language scan. Keep "restate it as an evidence-faithful customer-visible benefit" and "do not invent a benefit that the source evidence does not support".
   - In Step 6.5, at about :721-727, remove the audience-language warning paragraph, its code block and the closing sentence about it.
   - The comments at :351 and :442 become `# Customer-visible benefits restated from source USPs.`
   - Do not touch :200-226. It is locked by another leaf.
   - The Step 6.5 depth-field data-gaps scan stays.
4. In `.claude/skills/write-content/libraries/press-release/INDEX.md`, remove the humanizer-contract binding (:5) and the Step 5 "Humanize" section (about :78-90). Renumber the later steps only if the file numbers them.
5. Humanizer-validator:
   - Delete `kit/rules/paragraph-structure.yaml` and `kit/fixtures/known-fail/paragraph-structure/`.
   - Delete the paragraph-structure rows in `INDEX.md` (:8, :23).
   - Delete the `rule-runner.ts` branch and `runParagraphStructure`, along with anything that only it uses.
   - The `types.ts` family union becomes `'humanizer'`.
   - Update the `SKILL.md` description and body so they name neither paragraph-structure nor test-content-quality (content-quality) as a consumer. The remaining consumers are cast-draft-changelog, test-audit-backlink-portfolio and two-pass audit users. Grep to confirm.
6. `bun run validators:rule-consistency` and `bun run validators:verify-fixtures` pass. `rg --hidden -n -i 'humanizer|paragraph-structure' .claude/skills/write-*` returns nothing outside `write-content/SKILL.md` and `write-content/kit/contracts.md`, which belong to U4.
7. `bun test --isolate ./.claude/hooks/tests/landing-writer-context.test.ts` passes.

## 3. Read-first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the files named above
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/{verify-rule-consistency.ts,verify-validator-fixtures.ts,lib/rule-loader.ts}`

## 4. Changes
Owned paths:
- `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`
- `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-manifesto.md`
- `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/reference-7r-audit/manifesto.md`
- `.claude/hooks/tests/landing-writer-context.test.ts`
- `.claude/skills/test-audit-deliverable/libraries/rules/writing.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/libraries/press-release/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-validator/{INDEX.md,SKILL.md,kit/rules/paragraph-structure.yaml,kit/fixtures/known-fail/paragraph-structure/,scripts/lib/rule-runner.ts,scripts/lib/types.ts}`

Nothing must land first. No shared resource.

## 5. Do-not
- Do not edit `write-content/SKILL.md`, `write-content/kit/contracts.md`, `test-content-quality/`, the blueprints or the spine. U4, U5 and U6 own them.
- Do not touch `extract-unit-specs.md:200-226` or `units/service-page.md`. They are locked by composition-contract hero-role-fields.
- Do not change humanizer rules other than paragraph-structure. cast-draft-changelog and the backlink audit still use them.
- Do not leave any lane calling the validator with an empty rule selection, because `loadRules` loads every rule when the selection is empty.
- Return a mismatch with evidence if another live reader of a deleted file or rule appears. The exception is a revised brief.

Reasons and exceptions, restated: other units own those files. Locked lines stay locked. Non-writing humanizer consumers keep working. Empty selections mean "all rules". New readers need A's decision.

## 6. Steps
1. Make the deletions and repair the readers (criteria 1 and 5).
2. Edit `writing.md`, `extract-unit-specs.md` and `press-release/INDEX.md` (criteria 2-4).
3. Run the commands below (criteria 6 and 7).

Advisory size: about 12 files, under 45 turns.

## 7. Commands
```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run validators:rule-consistency && bun run validators:verify-fixtures
bun test --isolate ./.claude/hooks/tests/landing-writer-context.test.ts
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report
Commit on your worktree's detached HEAD. Never add a co-author line. The commit touching `landing-writer-context.test.ts` and the deleted known-fail fixture ends with:
- `Test-Change: .claude/hooks/tests/landing-writer-context.test.ts retired-name literal built by concatenation so the absence grep does not self-match; no expectation changed`
- `Test-Change: .claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/known-fail/paragraph-structure/expected.json deleted with the paragraph-structure rule retired by checks fork`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
