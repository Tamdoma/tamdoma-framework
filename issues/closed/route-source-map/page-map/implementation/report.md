# Implementation report: page-map

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Head: `6de7db8ee`.
Mode: delegated, 9 briefs in 4 waves, all worker worktrees removed.

## Changed files and reasons

Foundation:
- `dev-build-astro/kit/page-map.schema.json` (new): criterion-1 entry shape (F1).
- `dev-build-astro/kit/pattern-page-map-writer.cjs` (new): deterministic bindings-to-map writer,
  requireable plus CLI, `PAGE_MAP_BINDINGS_INVALID` on malformed input (F3).
- `_shared/libraries/page-map/index.ts` (new): `PageMapEntry`, `normalizeRoute`,
  `toRepoRelativePosix`, `readPageMap` throwing coded `PageMapError` (F2).

Coverage:
- `render-paragraph-coverage/scripts/lib/route-pairing.ts`: map-only pairing; custom/template
  lookups, final-segment fallback, `HOME_SLUGS` deleted (C1).
- `.../lib/types.ts`: `MISSING_PAGE_MAP` added to `HaltCode` (C2).
- `.../lib/coverage-core.ts`: passes `project_path` into pairing (C3).
- `.../lib/handoff.ts`: `composition_maps_path` removed from context and reader (C4).
- `.../lib/data-extractor.ts`: D8 content-reference skip plus D9 archetype prose pass (C5).
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: stale allowlist line removed (C6).

Gate:
- `dev-build-astro/scripts/verify-page-map.js` (new): five `PAGE_MAP_*` checks plus hermetic
  `--self-test` in `mkdtempSync` dirs (G1).
- `dev-build-astro/verification-gates.json`: blocking `page-map` gate (G2).

Fixtures:
- `verify-fixtures.ts`: copies `project/` to `.tmp/project`, runs the real kit writer when bindings
  exist, drops `composition_maps_path` from handoffs (X1).
- Migrated `pass-restored`, `pass-data-comments-emphasis`,
  `fail-dropped-paragraph-nonfirst-route` (bindings added, `composition-maps/` deleted,
  `expected.json` unchanged); `halt-missing-src-data` untouched (X2).
- New `pass-nested-shared-final-segment`, `pass-collection-dynamic-no-route-field`,
  `pass-content-reference`, `pass-secondary-archetypes`, `halt-missing-page-map` (X3-X7).

Docs and wiring: `package.json` (`test:page-map` plus chain wiring, W1), `page-assembly.md` (W2),
`page-assembly-finalize.md` (W3), `pattern-astro-config-template.mjs` (W4),
`whole-skill-default.md` (W5), `verification-gates.md` (W6), render `INDEX.md` (W7),
test-verify `render-coverage.md` (W8).

B-direct repair: one commit aligning the gate's `normalizeRoute` with the shared lib (trailing
`/index` strip plus empty-to-root), per the D4 clarification appended to the plan. The plan's own F2
criterion (`normalizeRoute('/About/index.html') === '/about'`) requires the strip; D4 prose was
underspecified, decision unchanged.

## Commands run with results

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`:
  9/9 PASS (4 migrated/kept plus 5 new).
- `bun run test:page-map`: `[PASS] page-map fixtures verified` (the `page-map: 1 findings` line is
  stderr from a passing negative self-test case).
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (24 warnings, all pre-existing in
  `test-audit-backlink-portfolio`, verified untouched by this leaf).
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`: 285 pass, 0 fail.
- `bunx tsc --noEmit -p tsconfig.skills.json`: zero errors naming a touched file (config red at
  baseline as the plan notes).
- Fail-first evidence (worker-captured, restored after): X3 misbinding halts
  `PAIRING_AMBIGUOUS_ROUTE`; X5 broken dist FAILs with `missing_count` 1 on `/`.
- Greps: no `composition_maps_path` under render `scripts/`, no `finalSegmentMatch` anywhere, no
  `composition-maps` dir under render fixtures, no `final-segment` pairing claims in touched docs.
  `mockup-paragraph-coverage` pairing untouched (separate library, out of scope).

## Known limitations

- Plan's open limitation stands: hand-added pages outside assembly trip `PAGE_MAP_MISSING_ROUTE`
  until rebuilt through assembly.
- Same-route duplicate map entries pair deterministically instead of halting ambiguous (U4 reading;
  only distinct-route double claims halt).
- `meta.content` in an archetype file is collected literally ("every content string at any depth");
  `meta` conventionally holds only title/description, so no realistic impact.
- Shared-lib reader ignores extra entry keys while the JSON schema forbids them; readers are lenient,
  the schema is strict.

## Repair round 1 (check.fix)

Before: `6de7db8ee`. After: `ec8f4412a`. Repaired directly by B (three sub-two-line
edits; no worker wave).

- F1 (B-fix, A-N2): `route-pairing.ts` now halts `PAIRING_AMBIGUOUS_ROUTE` on any double
  claim, dropping the same-route exception. Verified with the review's repro: exact-duplicate
  entries now halt. Chose the code fix over A's doc-weakening alternative because brief A1 and
  the plan require the halt and fail-closed surfaces producer double-records.
- N1 (both seats): gate `validateEntries` requires a non-empty `route`, matching schema, shared
  reader, and writer; added an `empty-route` self-test case. All four validators now agree.
- N3 (A-nit): removed dead `DataFile.slug`/`family` (written, never read) and the extractor's
  `segments` local.

No plan-note or sub-brief revision was required: brief-4 A1 already demanded the F1 behavior
(the worker had deviated from it), and N1/N3 are code-only tightenings with no plan impact.
No doc updates: INDEX.md already stated the halt rule the code now implements.

Reran after repair: render fixtures 9/9 PASS, `test:page-map` PASS (10 self-test cases),
`hooks:parity` 17/17, `contracts:verify` ok, tsc clean on touched files.

## Unverified criteria

None. All six brief criteria verified: schema plus writer (1), bindings/finalize/gate (2), map-only
pairing plus missing-map halt (3), reference skip plus SECONDARY census (4), fixtures plus
`test:page-map` (5), configured checks (6).
