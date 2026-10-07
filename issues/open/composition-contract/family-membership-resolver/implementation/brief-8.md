# Brief 8 (check.fix F3 round 2): reader-consistency proof on real consumed outputs

## 1. Goal

B's re-check kept F3 open. The current `reader-consistency.test.ts` proves resolver/extractor/coverage but not the other three readers on the SAME fixture: extraction batching's produced handoff, page assembly's emitted page set, and the architecture checks. Extend the proof so every named reader consumes the same member set from the same fixture, with a deliberate divergence that makes the consistency proof red.

## 2. Numbered acceptance criteria

All inside `.claude/hooks/tests/reader-consistency.test.ts` + its fixture dir. Fixture mutations happen on `mkdtemp` copies — committed fixtures stay immutable.

1. **Batching boundary**: the test runs the deterministic transform the subroutine prescribes — resolver `families` output → `script_families` work list (write a `_content-batch-assignments.yaml`-shaped object/file to tmp) → feeds `extract-template-family.ts --members <that list> --writer-manifest`. Assert extraction output file set == resolver member set. This executes the documented contract's real machine boundary (the members file the extractor consumes), not a prose assertion.
2. **Assembly boundary**: upgrade the fixture's `project/src/pages/services/[...slug].astro` to the real documented pattern — `getStaticPaths` enumerating via `import { listServiceSlugs } from '../../data/service/_registry'`; add `project/src/data/service/_registry.ts` exporting `listServiceSlugs()` bound to the member list the way `whole-skill-default.md` now teaches (MEMBERS constant). The test imports that registry module directly (it's a plain TS module — Bun loads it) and asserts `listServiceSlugs()` == resolver member set. Keep the real `import.meta.glob` load path in `loadServiceBySlug`.
3. **Architecture boundary**: call `checkCompositionParity(projectPath, compositionMapsPath, true)` and `checkCustomPageFileStrategy(projectPath, compositionMapsPath)` from `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` via `require` (CJS). Assert `ok:true` on the good fixture. Their template branch resolves the family dynamic route — that boundary must see the emitted `[...slug].astro`. Add one architecture-divergence check: in a tmp copy, rename the family dir (`src/pages/service2/`) so the finder can't match, and assert `checkCompositionParity` fails — proving the check actually consumes the emitted route.
4. **Composition-validation on the same fixture**: change `verify-composition-rules-fixtures.js` to `module.exports = { validateCompositionRules }` (keep the bottom runner intact; it still runs when executed directly — verify `node` run stays green). In the test, build the runner's fixture shape for THIS fixture's compositions (`{ compositions: { '<file>': <parsed json> }, writtenSections: {...} }`) and assert a `moved-away` orphan: `writtenSections: { 'moved-away': ['hero'] }` returns `ORPHAN_SECTION: moved-away, hero` — i.e. composition validation recognizes only `pages[]` members. Also assert a clean run (member sections mapped) returns null.
5. **True reader divergence**: add a tmp-copied assembly registry that enumerates the data folder instead of MEMBERS (`Object.keys(import.meta.glob(...))` shape, or a plain `[...readdir]` module in the tmp copy — simplest: a second registry file in tmp that returns `[...members, 'moved-away']`). Assert its `listServiceSlugs()` != resolver set — that's the consistency failure the reader contract must catch; then assert the committed registry DOES match. This is the "deliberate reader divergence turns the proof red" evidence (the divergence IS the stale member appearing in a folder-derived set).
6. Keep every existing test in the file passing; update the file's header comment to describe the real boundaries. `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts` green; `bun run hooks:selftest` green.
7. Do NOT touch `.claude/hooks/checksums.json` — A regenerates it.

## 3. Read-first

- Your current `.claude/hooks/tests/reader-consistency.test.ts` and `.claude/hooks/tests/fixtures/reader-consistency/**`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (:68 signature, :146-190 template dynamic-route finder, :558 exports)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` :837-870 (how the suite calls them)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (fixture shape `assertFixture` consumes; `validateOrphan` :80-110; add `module.exports`)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` :545-565 (the documented `_registry.ts` MEMBERS pattern to mirror)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (script_families → `--members` contract)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:
- `.claude/hooks/tests/reader-consistency.test.ts`
- `.claude/hooks/tests/fixtures/reader-consistency/**` (including the upgraded `[...slug].astro` + new `_registry.ts`)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (one-line `module.exports` addition + nothing else)
- Do NOT touch `.claude/hooks/checksums.json` — A regenerates it.

## 5. Do-not

- No other production edits. If a boundary cannot be invoked as designed, return a mismatch with evidence — do not weaken the proof.
- The fixture project must stay minimal but real: `src/data/service/{member}.json` (flat-key, section entries), `src/data/pages/about.json`, `src/pages/services/[...slug].astro`, `_registry.ts`, plus the existing `moved-away.json` stale file.
- Never mutate committed fixtures in tests; use `mkdtempSync` copies.
- Restating: owned paths only.

## 6. Ordered steps

1. Add `module.exports` to the rules-fixtures runner; verify `node verify-composition-rules-fixtures.js` still passes.
2. Upgrade the fixture (`[...slug].astro` real getStaticPaths pattern + `_registry.ts`).
3. Extend the test per ACs 1-5.
4. Run commands; commit (the changed `verify-composition-rules-fixtures.js` is a test-file-rule path — end the commit with `Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js F3 repair — exports validateCompositionRules for same-fixture boundary test; no existing expectation changed`. The reader-consistency test file is a pre-existing test file too — same trailer for it: `Test-Change: .claude/hooks/tests/reader-consistency.test.ts F3 repair — extends proof to batching/assembly/architecture consumed outputs`).

Advisory: ~6 files, under 60 turns.

## 7. Commands

- `bun install` first.
- `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts`
- `bun run hooks:selftest`
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js`

## 8. Done-when, evidence and report

All ACs green with pasted output incl. architecture-divergence and reader-divergence failure shapes; commit ID; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
