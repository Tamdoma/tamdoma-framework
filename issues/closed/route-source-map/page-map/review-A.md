# Review A: page-map

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Reviewed head: `6de7db8ee8fbaa7ec3c592e60f163e90e8f1e75c`. Debate off (debate: no), so no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`: 9/9 PASS (4 kept/migrated plus 5 new fixtures).
- `bun run test:page-map`: PASS; all 9 self-test cases exit with the expected statuses and `PAGE_MAP_*` findings on stderr.
- `bun run hooks:parity`: 17 pass, 0 fail. `bun run contracts:verify`: ok (warnings pre-existing in `test-audit-backlink-portfolio`, untouched by this leaf).
- `bunx tsc --noEmit -p tsconfig.skills.json`: zero errors naming a touched file; remaining errors are baseline `admin-satellite-network-decommission` fixture issues.
- Spot checks run here: `normalizeRoute('/About/index.html') === '/about'`; `readPageMap` throws `MISSING_PAGE_MAP` on absent file and `MANIFEST_SHAPE_MISMATCH` on `data_file: 5`; writer produces byte-identical output for shuffled bindings.
- Greps: no `composition_maps_path`, `finalSegmentMatch`, `HOME_SLUGS`, or `composition-maps` anywhere under `render-paragraph-coverage/`; every pass fixture carries `.page-bindings.json`; `halt-missing-page-map` has data+dist with no bindings.
- No `AREA.md` in the diff; doc pages describing changed behavior (INDEX.md, verification-gates.md, render-coverage.md, page-assembly-finalize.md) were opened and match the new behavior. `docs/reference-index.md` has no per-leaf entries needing update.

## Checklist judgment

- F1/F2/F3: schema, shared lib, and deterministic requireable/CLI writer verified by inspection and the spot checks above. `PAGE_MAP_BINDINGS_INVALID` present.
- C1-C4: route-pairing rewritten to map-only; `PAIRING_UNMATCHED_FILE`/`PAIRING_AMBIGUOUS_ROUTE`/`MISSING_PAGE_MAP`/`MANIFEST_SHAPE_MISMATCH` semantics match the plan's code list; handoff drops `composition_maps_path`; allowlist line removed in C6.
- C5: D8 own-property reference skip implemented exactly as specified (`/^[A-Za-z_$][A-Za-z0-9_$]*$/` plus non-null object/array sibling); D9 archetype census loads `nonindexable-archetypes.json` via `repo-paths` plus `404`, halts `MISSING_INPUT` when absent, and prose keys respect the `meta`/`blocks[]` exclusions. Non-archetype behavior traced line-by-line and is unchanged (nested non-blocks `content` still uncensused).
- G1/G2: gate verifies map presence, shape, dist/entry parity both directions, and data `route` agreement; `--self-test` is hermetic via `mkdtempSync` with cleanup; registered as blocking `development` gate.
- X1-X7: fixture runner copies `project/` to `.tmp/project`, runs the real kit writer under `process.execPath`, cleans `.tmp` every path, no leaf slug in script paths.
- W1-W8: `test:page-map` wired into `framework:verify:core` after `test:extract-template-family`; docs updated consistently; `render-coverage.md` line-62 repair-unit paragraph untouched as required.
- D-direct repair `6ac49a1b7`: gate `normalizeRoute` correctly mirrors the shared lib including the `/index` strip and empty-to-root; consistent with `routeFromFile` in `html-files.ts`.

## Findings

### N1 (Nit): gate accepts empty-string routes

`verify-page-map.js` `validateEntries` checks only `typeof entry.route === 'string'`; the shared `PageMapEntry` contract and `page-map.schema.json` require `minLength: 1`. A hand-edited map with `route: ""` normalizes to `/` inside the gate and could pass or mask a real `/` entry, while the consumer reader rejects it. Not a blocking defect: the writer enforces non-empty routes, so generated maps can never produce this state; this is in-contract output guarded at the writer like extra keys are guarded by the schema.

### N2 (Nit): docs overstate the ambiguous-claim rule

`INDEX.md` says "Two map entries claiming the same data file halt `PAIRING_AMBIGUOUS_ROUTE`" but the code halts only when the claiming routes differ (same-route duplicates pair deterministically, per the report's known-limitations note). Harmless deterministic edge; doc line could say "distinct routes" but this does not change any observable behavior in valid maps.

### N3 (Nit): `DataFile.slug`/`family` are now dead fields

After the final-segment pairing deletion nothing reads `slug` or `family`. The extractor still computes them. Minor cruft, not a defect.

## Verdict: nits

All six criteria verified. The D4 `/index` clarification, D10 writer-invocation refinement, and reported known limitations are consistent with the plan's decisions.

## Re-check after check.fix (round 1)

Repair diff: `6de7db8ee..ec8f4412a00ec2379637bfd4abd09015868d333d`.

- N1 repaired: `validateEntries` now requires a non-empty `route` with a new `empty-route` negative self-test case.
- N2 repaired: pairing now halts `PAIRING_AMBIGUOUS_ROUTE` on any double claim of one data file, matching the INDEX.md wording exactly.
- N3 repaired: `DataFile.slug`/`family` dropped; no remaining references in render coverage scripts. `firstSegment`/`name` locals retained correctly for the skip rules.

New-defect scan of the repair diff: none. The ambiguous-claim error message still interpolates both routes, which is fine for diagnostics; `claimed === entry.route` case now halts, which is the stricter intended semantics.

Checks rerun after the code change: fixtures 9/9 PASS, `test:page-map` PASS (now 10 self-test cases), `hooks:parity` 17/0, `contracts:verify` ok.

Verdict for this pass: ready.

## Merge pass (slot A)

Rebase: target `origin/main` at `bc79ad7599be5013b17390199509088f3b72fb16` (post-fetch AKROGON_BASE). Prior reviewed head `ec8f4412a`; resolved head `9930a56b6`. No conflicts; `git range-diff 807730e90..ec8f4412a origin/main..HEAD` shows all 11 patches applying cleanly 1:1 with no semantic changes.

Post-rebase checks (AKROGON_BASE=bc79ad759):
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (warnings pre-existing in `test-audit-backlink-portfolio`).
- `bun run hooks:selftest`: 1885 pass, 0 fail.
- `test`/`test_changed` are composites of parity plus contracts:verify, both green above.

Second rebase after non-fast-forward rejection: target `origin/main` `3dad2f91713ee8170090f4eb0fa66a5b139eed18` (refreshed AKROGON_BASE), resolved head `b94965df40b69d60648745705049d3f0596c37da`, range-diff still 1:1 clean. Checks rerun green: hooks:parity 17/0, contracts:verify ok. Push `HEAD:main` confirmed landed at `b94965df4`.
