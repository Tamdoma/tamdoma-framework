# Review A: changelog-links

Base: `b94965df40b69d60648745705049d3f0596c37da`
Reviewed head: `1cac30fa48b229419241a40910b542b4c339cdd6` (`c4e48b6e1` U1 + `1cac30fa4` U2)
Debate: no — no positions/rebuttal artifacts expected or read.

## Decisions vs diff

- D1 explicit-first: `derive-canonical.ts` normalizes `canonical_domain` via `normalizeHost` and returns before deploy/SITE. Dead explicit-check inside `>1` branch removed; zero-host path still falls to SITE. Matches.
- D2 map read: `link-check.ts` reads `.page-map.json` at `proof.workspaceRoot` via shared `readPageMap`; `PageMapError` maps to `ChangelogHalt` by same-code, matching `route-pairing.ts` (which is terser but equivalent). Matches.
- D3 route match: `normalizeRoute` on both link pathname and entry route; first equal wins; `LINK_UNMAPPED_TO_CHANGED_PAGE` on miss; `pageRouteCandidates` deleted (grep confirms zero refs under `cast-draft-changelog/`). Matches.
- D4 changed set: `uniqueSorted([...claim.sourceFiles, ...proof.changedFiles].map(normalizeRepoPath))`, `entry.sources` normalized identically, non-empty intersection passes. Matches.
- D5 read once: `readLinkedPageMap` called once in `applyAndCheckLinks` gated on `linkedClaims.some(url)`; `link_overrides`-produced urls covered. Matches.
- D6 fixtures: `writePageMap` helper writes real JSON at fixture root; every narrative with `[url:...]` has a matching map except `LINK_MISSING_MAP_FAIL` (expected halt). Verified by enumerating all 11 `url:` lines against map calls.
- D7 quickref: Canonical Domain Order now 1. explicit, 2. deploy host, 3. SITE; no residual old order. Matches.
- D8: shared lib and schema present at base; import `../../_shared/libraries/page-map/index.js` follows `route-pairing.ts` convention (N1). Matches.

## Acceptance criteria

- AC1: explicit domain returned first; `CANONICAL_EXPLICIT_SINGLE_HOST_PASS` and `CANONICAL_EXPLICIT_URL_FORM_PASS` fixtures prove bare and URL forms.
- AC2: sources-intersection pass proven by `LINK_DATA_ONLY_POVRAT_PASS`; missing map halts `MISSING_PAGE_MAP` (`LINK_MISSING_MAP_FAIL`).
- AC3: all sub-cases present and passing (a-e covered by the six named cases plus existing NON_CANONICAL_LINK_FAIL).
- AC4: `bun run test:cast-draft-changelog` → exit 0, 41/41 PASS at reviewed head (rerun by reviewer).
- AC5: `bun run hooks:parity` → 17 pass 0 fail; `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only) at reviewed head (rerun by reviewer).

## Verification performed

- Reran `bun run test:cast-draft-changelog`: 41 PASS, 0 FAIL, exit 0.
- Reran `bun run hooks:parity && bun run contracts:verify`: both exit 0.
- `grep -rn pageRouteCandidates .claude/skills/cast-draft-changelog/`: no match.
- Fixture-map consistency: every `[url:...]` fixture writes a map or expects `MISSING_PAGE_MAP`. `MALFORMED_LINK_FAIL` writes an unused map (applyLink halts before map read); harmless symmetry with siblings, not a defect.
- Plan checklists F1-F3, X1, W1: all criteria met.
- Docs: `quickref.md` updated per D7; `SKILL.md` line "mapped to changed page files" and `post-render.md` "unmapped links" still hold (map-based mapping subsumes page-file heuristic). No AREA.md files in diff; `docs/reference-index.md` has no cast-draft-changelog entries — nothing stale.

## Checks against tests-as-acceptance

Fixtures run the real `runDryRun`/`atomicWrite` paths; no mocks of the unit under test; assertions target halt codes and rendered output, not prose wording.

## Findings

None. No Fix, no Nit.

## Verdict

`ready`

## Merge evidence (slot A)

- Rebase target: `origin/main` = `ccf6365578f73af526dbc905b5276e1b6a78663b` (old base `b94965df4` was already an ancestor; no conflicts).
- Prior reviewed head: `1cac30fa48b229419241a40910b542b4c339cdd6`; rebased head: `490e47385` (commits `fe06db77c` U1, `490e47385` U2 quickref).
- Refreshed `AKROGON_BASE`: `ccf6365578f73af526dbc905b5276e1b6a78663b`.
- Checks at rebased head: `bun run hooks:parity` → 17 pass 0 fail; `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings); `bun run hooks:selftest` → 1885 pass 0 fail; `bun run test:cast-draft-changelog` → 41/41 PASS. `test`/`test_changed` are the same parity+contracts pair with `AKROGON_BASE` set; covered.
