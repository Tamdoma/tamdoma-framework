# Brief 4: code readers rewire to resolved membership

## 1. Goal

Make the code readers consume resolved membership instead of `page_type`/folder/data-file inference (plan D8, design Taken 1a/3a).

## 2. Numbered acceptance criteria

1. `extract-template-family.ts` requires `--members <json>` (resolved member unit_id list for this family, from `family-membership.ts check` output `families[family]`) and `--writer-manifest <manifest.yaml>` (unit_id→path/route join). Writer pages are located via manifest `units[].path`, not `page_type` frontmatter. Missing `--members`/`--writer-manifest` or a member absent from the manifest halts `INVALID_INPUT`.
2. `verify-extract-template-family-fixtures.ts` passes `--members` + `--writer-manifest` generated per fixture; each fixture composition gains `pages` listing its members. Existing pass/fail expectations unchanged; `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` green.
3. A writer page whose `page_type` matches the family but which is not in `members` is ignored (decoy case proven by a new fixture case or the existing runner: add a `decoy/` fixture: writer `about.md` with `page_type: service`, composition `pages` listing only real members → `about.json` absent in output).
4. `verify-composition-coverage.js` scopes template-family data-file validation to `composition.pages[]`: files in `src/data/<type>(s)/` whose slug is not in `pages[]` are violations in strict mode (criterion: moved member's stale file must not pass as family coverage). Iterate resolved members for expected-key checks. Fixture suite `validators:verify-render-coverage-fixtures` (find its script under `.claude/skills/dev-build-astro/test/` or `package.json` `test:render-*`) stays green; add one fixture/assertion for the stale-file violation if a cheap hook exists.
5. `composition-checks.js` template scans at :170-182 and :410-421 keep working; where they enumerate family pages or data files, scope to `composition.pages[]`. Verify the two cited regions and adjust only membership-sensitive lines.
6. `verify-composition-rules-fixtures.js`: add a rule that a `template-composition-v1` composition requires non-empty `pages` (`PAGES_REQUIRED`), one negative fixture `kit/fixtures/composition-rules/pages-required-negative.json`, and keep `test:composition-rules` green.
7. No file under `.claude/hooks/checksums.json` scope needs regen beyond touched hook files — none of your files are hook runtime files; skip checksums.

## 3. Read-first

- `.claude/skills/_shared/scripts/family-membership.ts` (resolver output shape: `{families: Record<type, unit_id[]>, custom, secondary}`; the `--members` file for one family is `families[family]` as a JSON array)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (whole file; `discoverPages` :526-579 is the page_type scan to replace)
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (runner; `runExtraction` args)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/**` (4 fixtures; compositions need `pages`, each needs `writer-manifest.yaml` + `members.json` or runner-generated equivalents)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (:160-200 template loop, :797-809 family dir walk, :1008-1029 slugToSections)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (:140-185, :390-470)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (validators + `assertFixture` fixture-driver; fixture JSON shape in `kit/fixtures/composition-rules/positive.json`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns (no other worker touches):
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/**`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (membership-scoped lines only)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (membership-scoped lines only)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` + `kit/fixtures/composition-rules/pages-required-negative.json`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` ONLY IF its documented extractor CLI (`--members`, `--writer-manifest`) differs from what you implement — prefer matching the doc it already gained; report any mismatch instead of inventing.

Extractor contract to implement (already documented): `--members <json file: string[]>` + `--writer-manifest <manifest.yaml with units[] {unit_id, path, route, status}>`. Keep `--family`, `--composition`, `--writer` (still the markdown root when manifest `path` is relative to it — decide: manifest `units[].path` is relative to the writer deliverables dir; resolve `join(writer, unit.path)`), `--out`, `--meta-lookup`. Halt names: keep `INVALID_INPUT`/`SECTION_*` style.

## 5. Do-not

- Do not edit markdown subroutine docs (except the one conditional line above), `page-planner.md`, `SKILL.md`s, or `family-membership.ts`.
- Do not weaken existing fixture expectations; composition `pages` additions are test data, `Test-Change:` trailer applies to any `verify-extract-template-family-fixtures.ts` edits: end your commit message with `Test-Change: .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts <reason>` plus one line per fixture-data change reason if the runner file changed (fixtures under `test/` count — check `.claude/hooks/src/test-files.ts` or `git log` precedent; when in doubt include the trailer).
- No refactor beyond the membership change.
- Restating: owned paths only; return mismatch on conflicts.

## 6. Ordered steps

1. Fixture runner + 4 fixture dirs: add `pages` to compositions, generate `members.json`/`writer-manifest.yaml` per fixture (writer-unit `unit_id` = the markdown slug; `path` = relative path under `writer/`).
2. Rewire `extract-template-family.ts` (`parseArgs`, `discoverPages` replacement, header usage).
3. New decoy fixture + assertion.
4. `verify-composition-coverage.js` member scoping + stale-file violation.
5. `composition-checks.js` member scoping (only where membership decides a set).
6. `verify-composition-rules-fixtures.js` `PAGES_REQUIRED` + negative fixture.
7. Run commands; commit.

Advisory size: ~10 files, under 70 turns.

## 7. Commands

- `bun install` first.
- Changed-tests: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js`
- `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` (resolver untouched, must stay green)

## 8. Done-when, evidence and report

ACs green with pasted output; commit ID; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
