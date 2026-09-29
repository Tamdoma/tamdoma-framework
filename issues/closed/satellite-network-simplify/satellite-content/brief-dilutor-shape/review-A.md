# Review A: brief-dilutor-shape

Base: `1c45ab409a3c3baa1203ea5a039e54eb2745f7f8`
Reviewed head: `fc8bbcde1b8f6bac0b552574b343bc490e3d5eb0` (2 files, +106/-2)
Debate: no — no positions/rebuttals to consult.

## Plan compliance

- D1 projection: `DilutorsDoc` types plan entries `{url, title, source?, verified_at?}`; `siteInputs` maps each dilutor to `{url, title}` when building `dilutorsBySlug`. Provenance never enters brief memory.
- D2 choke point: `briefJson` is the only brief builder; both fresh-page writes (line ~543) and `resolveSiteIdeas` cycle briefs (line ~556) pass through it. Validation sits before `JSON.stringify` and before every write: main pushes `briefWrites`/`ledgerOps`/`choiceDeletes` inside the site loop, mutates the ledger after the loop, then deletes choices, writes briefs, manifest, assignments, and handoffs. A halt writes nothing — confirmed by code order and by the AC1.3 test.
- D3 loader: identical to `assemble-page.ts:52-55` (`new Ajv2020({allErrors: true, strict: false})` + compile of `SKILL_DIR/data/page-brief.schema.json`). Same file, no second copy.
- D4 halt format: `PREP_BRIEF_SCHEMA_INVALID: site-1/Bad-Slug: /slug must match pattern ... (schema: #/properties/slug/pattern)` — names site, slug, schema path. Thrown via `halt`; `main().catch` writes message to stderr, exits 1 (verified by test).
- D5/D6 tests: real prep subprocess (`runPrep` spawns `PREP` with `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`), real files on disk, no mocks of the unit under test. Fixture matches link-allocator's actual emission (`link-allocator.ts:284-291`: `{url, title, source: 'fresh', verified_at: now}`).
- Exclusions held: no change to `page-brief.schema.json`, `link-allocator.ts`, `assemble-page.ts`, or live-replay.

## AREA.md check

No `AREA.md` in the diff. `git ls-files '*AREA.md'` scoped check not needed for a 2-file diff naming only a script and its test.

## Doc surface

`prep.md` says any non-zero exit or `HALT` line stops the phase — still true; the new validator is one more typed halt. `SKILL.md` and `reference-index.md` carry no claim about brief dilutor shape or prep validation. No documented behavior changed, no stale pointer.

## Verification (run this pass on the lane)

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — 19 pass, 0 fail.
- `bun test ./.claude/skills/write-satellite-content/test/` — 123 pass, 3 fail (all phase-close.test.ts `effort-pin-missing` pretool blocks).
- `bun run test:satellite-fixture-network` — PASS (345 files compared, 0 mismatches; CONTRACT/BOUNDARY/NEGATIVE/POOLS/RENDERED_PAIRS all PASS). Covers AC4: the fixture's real provenance-stamped `dilutors.json` flows through prep into briefs consumed downstream.
- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — ok (pre-existing warnings only).
- `bunx biome lint` on both touched files — 0 errors; warnings/infos reproduce on base `1c45ab409` worktree (10 warnings at base too). No new lint.

## Findings

### Nits

- N1: AC5's `bun run framework:verify` passes only partially: lint exits 1 (10 errors, all `.claude/hooks/infrastructure/*` node: protocol) and skills:typecheck exits 2 (22 errors, all `dev-render-satellite/scripts/render-page.ts`) — all in files this diff does not touch; `prepare-briefs.ts` is not in skills:typecheck's file list. The 3 phase-close failures similarly come from an effort-pin pretool gate on test-generated skills, untouched by this diff and reproduced on base. No new errors in touched files. Unverified criterion scoped to baseline-red commands; a Nit per the red-baseline rule.

### Fixes

None.

## Verdict

**nits** — all diff-scoped behavior verified; the only unverified criterion is pre-existing baseline redness outside the diff.

## Merge pass (A)

- Rebase: `origin/main` fetched at `1c45ab409a3c3baa1203ea5a039e54eb2745f7f8` — identical to review base; `git rebase origin/main` reported up to date. Head unchanged: `fc8bbcde1b8f6bac0b552574b343bc490e3d5eb0`. No conflicts, no range-diff needed.
- `AKROGON_BASE` after refresh: `1c45ab409a3c3baa1203ea5a039e54eb2745f7f8`.
- Checks (all green):
  - `bun run hooks:parity` — 17 pass, 0 fail.
  - `bun run contracts:verify` — contracts: ok (pre-existing warnings only).
  - `test` (parity + contracts) — green.
  - `test_changed` with `AKROGON_BASE=1c45ab409a3c3baa1203ea5a039e54eb2745f7f8` — green.
  - `bun run hooks:selftest` — 1895 pass, 0 fail.
