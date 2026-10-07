# Brief 7 (check.fix F3): reader-consistency proof across real reader boundaries

## 1. Goal

B finding F3: brief criterion 8 requires extraction batching, extraction, composition validation, coverage, page assembly and architecture checks to consume the same member set for the same compositions. The existing tests only exercise the resolver itself and a runner that derives members from `pages[]`. Build the smallest real-boundary proof that crosses the code readers on one fixture, plus one deliberate divergence that turns it red.

## 2. Numbered acceptance criteria

1. New fixture dir `.claude/hooks/tests/fixtures/reader-consistency/` (or reuse `composition-spine/live` pieces — your call): writer manifest `units[]` = {5 service members, 1 decoy custom `about` with `page_type: service`, 1 secondary `privacy`, 1 generated 404}; `compositions/` = `custom/about.json` + `templates/service.json` with `pages` = the 5 members; `secondary.txt`; a minimal fake project root with `src/data/service/` data files for each member plus ONE stale leftover file `moved-away.json` (a member that moved families — its file must NOT count).
2. New test `.claude/hooks/tests/reader-consistency.test.ts` drives the real readers at their real boundaries on that fixture:
   - `family-membership.ts check` → `families.service` set M (assert exact list).
   - `extract-template-family.ts --members <M json> --writer-manifest` into a temp out dir → `src/data/service/` contains exactly M (assert file list == M; decoy absent).
   - `verify-composition-coverage.js --project-path <fixture project> --composition-maps-path <fixture compositions>` (strict) → FAILS naming the stale `moved-away.json` file (old folder-scan behavior would have counted it as coverage). Remove the stale file (test copies fixture to tmp first — never mutate committed fixtures) → coverage's template/member section passes with exactly the member files it validated (assert via its output/violation absence on the member set).
   - `verify-composition-rules-fixtures.js` `PAGES_REQUIRED` already proves composition-validation reads `pages[]` — cite it in a comment; run the fixture binary once on a pages-less template to show it halts (reuse the existing negative fixture).
   - Instruction-driven readers (batching, assembly, whole-skill docs): assert their documented consumption surface once — the composition `pages[]` file itself is the consumed artifact (grep the fixture composition), plus the spine test's stage-1/4 replay already proves the planner→composer transport. One comment line naming this bridge is enough; do not assert prose wording.
3. Deliberate-divergence case in the same file: mutate the composition's `pages[]` to drop one member (in tmp copy) → coverage checker or extractor output diverges from the resolver set and the consistency assertion fails — demonstrate the proof catches it (assert the resulting violation/exit code, i.e., the test documents the failure shape).
4. `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts` green; full `bun run hooks:selftest` green.
5. Update `implementation/report.md` criterion-8 row... NO — the report lives in the leaf folder and belongs to A. Just return the criterion-8 evidence text A should paste.

## 3. Read-first

- `.claude/skills/_shared/scripts/family-membership.ts` (CLI contract; loadCompositions)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`--members`, `--writer-manifest` usage)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (:78-100 CLI; :797-850 member scoping — note `memberSlugs` null path only when `pages` absent)
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` :200-210 (existing coverage-checker invocation pattern: project dir + `composition-maps`)
- `.claude/hooks/tests/family-resolver.test.ts` (run/check helper pattern), `.claude/hooks/tests/composition-spine.test.ts` (fixture reuse)
- `.claude/hooks/tests/fixtures/composition-spine/happy/` (copy base: writer-manifest.yaml, compositions/, secondary.txt)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:
- `.claude/hooks/tests/reader-consistency.test.ts` (new)
- `.claude/hooks/tests/fixtures/reader-consistency/**` (new; copy from `composition-spine/happy` where it fits)
- Do NOT touch `.claude/hooks/checksums.json` — A regenerates it.
- Do NOT touch any source file; this is a proof unit. If a reader cannot consume the resolver output at its real boundary (e.g. coverage checker needs more scaffolding than a minimal project dir), return that as a mismatch with evidence instead of editing the reader.

Watch: `verify-composition-coverage.js` needs `src/data/pages/` for customs and may probe `src/pages/` — create the minimal dirs it requires (`src/data/service/*.json` flat-key files, `src/data/pages/about.json`, `src/pages/<collection>/[...slug].astro` stub). `--no-strict` not used.

## 5. Do-not

- No edits to production code or docs. New test + fixtures only.
- Fixtures copied to `os.tmpdir()`/`mkdtemp` before mutation; committed fixtures stay immutable.
- No network, no claude spawn.
- Restating: owned paths only; blockers return as mismatch with evidence.

## 6. Ordered steps

1. Build fixture dir (copy happy census; add project dir with member data files + stale file).
2. Write the test: resolver → extractor → coverage chain, divergence case, PAGES_REQUIRED invocation.
3. Green-run; commit with `Test-Change:` trailer NOT needed (all-new files — but the file itself is under hooks/tests; the trailer rule covers *existing* matched files; a new test file needs no trailer).

Advisory: ~10 files, under 60 turns.

## 7. Commands

- `bun install` first.
- `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts`
- `bun run hooks:selftest`

## 8. Done-when, evidence and report

ACs green with pasted output incl. the stale-file violation text and the divergence failure; commit ID; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
