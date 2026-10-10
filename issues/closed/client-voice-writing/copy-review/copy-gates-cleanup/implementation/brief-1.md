# Brief 1: verify script (U1)

## 1. Goal

Add one script, `.claude/skills/test-verify/scripts/check-writing-pages.ts`, that runs the deterministic page checks for `content-writing-verify`. Plan decisions D2, D3 and D13 (the render-ready-core.test.ts part), refined by IN1-IN3.

## 2. Acceptance criteria

1. `checkWritingPages(input)` returns `[]` for three hand-written passing fixtures: LBW (a local service page), NBW (a national solution page) and ECOM (an ecommerce product page).
2. For each fixture and each of the five prefixes in `.claude/skills/_shared/constants/render-ready-prohibitions.json` (`Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, `Note to editor:`), a copy with that prefix planted in a heading returns exactly one finding with `check: 'authoring-label-leak'` and `kind: 'violations'` naming the page. Read the prefixes from the JSON file and do not hard-code them in the test. Also plant one prefix in markdown anchor text once.
3. A heading that starts with the route's parent slug title-cased (the old taxonomy-particle case, for example `# Services Sports Injury` on `/services/sports-injury/`) returns no finding.
4. A unit spec whose `inputs.seo.description` is 175 characters returns no finding. No length rule exists anywhere in the script.
5. Structure failures each return a finding:
   - missing `<!-- METADATA -->`: `structure`
   - a section marker missing from the page: `section-missing` with kind `missing_sections`
   - markers out of spec order: `structure`
   - frontmatter `route` that differs from the manifest route: `structure`
   - a section with only blank lines: `section-missing`
6. An authored-scope page naming a person or credential with no evidence record returns `proper-noun-source`. The same page passes once the evidence file has the record.
7. CLI: `bun .claude/skills/test-verify/scripts/check-writing-pages.ts <gate-handoff.json>` prints `{"findings":[...]}`.
   - It exits 0 with no findings and 1 with findings.
   - It exits 2 on usage errors or unreadable input, with the path named on stderr.
   - One test spawns it with `CLAUDE_PROJECT_DIR` set to a temp root holding a fixture under `.spec/...`.
8. Fail-first: commit the new test plus fixtures first against a stub `checkWritingPages` that returns `[]`. Paste the red output for criteria 2, 5 and 6. For criteria 3 and 4, record that the old code fails these inputs, using one ad hoc run of the old `validateRenderReadyFields` and `validateMetaDescription` from `.claude/skills/test-content-quality/scripts/` before you move anything. Then implement, and everything goes green.
9. `content-writing-coverage.md` runs the script and drops the title check (see section 4).
10. `bun run test:proper-noun-consistency` still passes after the import move.

## 3. Read-first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (keep the label part, drop `taxonomyParticleViolations`, `standardPageSlugs`, `RenderReadyTableError`, `titleCaseSlugSegment`, `tableCells`, `slugify` and the `iaSkillPath` constant)
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` (imports `UnitSpec` from `content-depth-core`, which will be deleted)
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (input resolution and `walkMarkdown` patterns, and `resolveRepoPathField` use)
- `.claude/skills/test-content-quality/test/run-fixtures.ts` and its fixtures `render-ready-*` and `proper-noun-*` (port the useful cases)
- `.claude/hooks/tests/render-ready-core.test.ts` (fold its label cases in, then delete the file)
- `.claude/hooks/tests/client-voice-spine.test.ts:385-430`: `sectionBody` and `expectWebsitePages`. This is the structure rule set to mirror. Line 64 holds the proper-noun-core import.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`
- `.claude/skills/test-verify/SKILL.md` (Step 4 repairs epilogue at about :249-290: `gate-repairs.ts write-findings` input shape)
- Real example inputs:
  - `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/handoff.json` (gate handoff)
  - `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json` (write handoff)
  - `.../review/website/after/manifest.yaml` and pages
  - `.../website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/*.yaml`

## 4. Changes and interfaces

Owned paths:
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (new)
- `.claude/skills/test-verify/scripts/render-ready-core.ts` and `.claude/skills/test-verify/scripts/proper-noun-core.ts` (moved with `git mv` from `test-content-quality/scripts/`)
- `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` (import path only)
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`
- `.claude/hooks/tests/check-writing-pages.test.ts` (new)
- `.claude/hooks/tests/fixtures/check-writing-pages/{lbw,nbw,ecom}/` (new)
- `.claude/hooks/tests/render-ready-core.test.ts` (deleted)
- `.claude/hooks/tests/client-voice-spine.test.ts`, line 64 import path only

Nothing must land first. No shared test resource.

```ts
export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source';
export type WritingPageFinding = { page: string; unit_id: string; check: WritingPageCheck; kind: 'missing_sections' | 'violations'; detail: string };
export type WritingPagesInput = { contentRoot: string; manifestPath: string; properNounEvidencePath: string };
export function readWritingPagesInput(gateHandoffPath: string): WritingPagesInput;
export function checkWritingPages(input: WritingPagesInput): WritingPageFinding[];
```

- `readWritingPagesInput` works as follows:
  - It reads the gate handoff's `inputs.phase_handoff_path` and `inputs.proper_noun_evidence_path`.
  - From the write handoff at that path, it reads `inputs.manifest_path` and `inputs.output_path`.
  - It resolves every path with `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts`).
  - A missing field or file throws a specific error naming the field and path. The CLI maps that error to exit 2.
- `checkWritingPages` runs once per manifest unit:
  - The page is `contentRoot/unit.path` and the spec is `unit.spec_path`, resolved.
  - Structure follows IN2:
    - frontmatter `page_type` and `slug` are non-empty
    - `route` equals the manifest route
    - `<!-- section: id -->` markers equal the spec's `inputs.sections` in order
    - `<!-- METADATA -->` comes after the last marker
    - the hero section has an `# ` H1
  - A spec section with no marker, or a marker whose body is blank, is `section-missing` / `missing_sections`. Every other finding uses `violations`.
  - The leaked-label check runs on headings and anchor text in the body.
  - The proper-noun check uses the moved core with a spec index built from each unit's `content_origin`, keyed by `unit.path`.
- `proper-noun-core.ts` defines its own type in place of the `UnitSpec` import: `export type ProperNounSpec = { content_origin: 'authored' | 'preserved' | <whatever values the old type allowed> }`. Its signatures take `ReadonlyMap<string, ProperNounSpec>`. Keep its other exports unchanged.
- `content-writing-coverage.md`:
  - Add a Read/Run step: `bun .claude/skills/test-verify/scripts/check-writing-pages.ts "$ARGUMENTS"`. Each finding is a FAIL. Map `missing_sections` and `violations` into the existing repairs table, with `items` set to `check:detail`.
  - Remove the title primary-keyword substring cross-reference, the `WRITE_TITLE_KEYWORD_MISSING` FAIL line, its repairs row, the two read bullets that only fed it (unit spec primary keyword and meta-mapping), and the matching `coverage_basis` wording.
  - Keep the IA/wireframe section cross-reference and the unmappable rule.

## 5. Do-not

- Do not delete `.claude/skills/test-content-quality/` or edit any other file in it. U4 deletes it later. You only `git mv` the two cores out of it. `content-quality-core.ts` and `run-fixtures.ts` will break after the move. That is expected, because U4 deletes them. Do not patch them.
- Do not add a meta-description length rule, a taxonomy rule or a word-count rule. These are retired (D2).
- Do not edit stage 4 or stage 5 of the spine beyond the line 64 import. U6 owns the spine.
- Do not edit `gate-repairs.ts`. The kinds already exist.
- Do not add a `package.json` script. The new test runs under `hooks:selftest`.
- If an interface above does not fit the real data, return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

Reasons and exceptions, restated: test-content-quality is U4's deletion and the spine is U6's. Retired rules must not come back. Interface changes need a revised brief.

## 6. Steps

1. Run the old code ad hoc on the taxonomy heading and 175-character inputs and keep the output (criterion 8).
2. Write the fixtures and `check-writing-pages.test.ts` against a stub that returns `[]`, run them red, and commit (criteria 1-7).
3. `git mv` the two cores, trim render-ready-core, retype proper-noun-core, and fix the imports in `verify-proper-noun-consistency-fixtures.ts` and the spine at line 64.
4. Implement `check-writing-pages.ts` until green. Delete `render-ready-core.test.ts` once its label cases live in the new test.
5. Edit `content-writing-coverage.md` (criterion 9).
6. Run the script ad hoc against the stage 5 reviewed pages, building a temp root from the real example inputs above, and report the output. Do not fix the recorded pages. Report a finding there as a limitation.

Advisory size: about 8 files and under 40 turns.

## 7. Commands

```sh
cd <your worktree>
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts
bun run test:proper-noun-consistency
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report

All criteria have pasted results. Commit your chunk on your worktree's detached HEAD. A commit that deletes or changes an existing test file (`render-ready-core.test.ts`, the spine import line) ends with:
- `Test-Change: .claude/hooks/tests/render-ready-core.test.ts moved into check-writing-pages.test.ts; taxonomy rule retired by checks fork Q2-2a`
- `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts import path follows proper-noun-core move, no expectation changed`

Never add a co-author line. Return the commit ID with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
