# Implementation report: changelog-links

Base: `b94965df40b69d60648745705049d3f0596c37da`
Head: `1cac30fa48b229419241a40910b542b4c339cdd6`
Wave commits: `c4e48b6e1` (U1 scripts+fixtures), `1cac30fa4` (U2 quickref)

## Changed files and reasons

- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts` (F1/A1): added `missingPageMap: 'MISSING_PAGE_MAP'` and `manifestShapeMismatch: 'MANIFEST_SHAPE_MISMATCH'` so `PageMapError` codes map onto `ChangelogHalt`.
- `.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts` (F2/A2/D1): explicit `canonical_domain` normalized via `normalizeHost` and returned first; deploy/SITE path unchanged when absent; dead explicit-check inside the multi-host branch removed.
- `.claude/skills/cast-draft-changelog/scripts/link-check.ts` (F3/A3/D2-D5): reads `.page-map.json` once at `proof.workspaceRoot` when any claim has `url`; `PageMapError` maps to same-code `ChangelogHalt`; route match via shared `normalizeRoute`; pass on entry-`sources` intersect with changed set; `pageRouteCandidates` deleted.
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` (X1/A4/D6): `writePageMap` helper; all linked fixtures write a matching map; six new named cases (see verification).
- `.claude/skills/cast-draft-changelog/kit/quickref.md` (W1/D7): Canonical Domain Order flipped to explicit first.

## Commands run with results

Worker U1 (commit `94afa28e1`, cherry-picked as `c4e48b6e1`):
- Red evidence on old code: `A3_LINK_DATA_ONLY_POVRAT: HALT LINK_UNMAPPED_TO_CHANGED_PAGE`, `A2_CANONICAL_EXPLICIT_SINGLE_HOST: HALT NON_CANONICAL_LINK`; both `PASS` after fix.
- `bun run test:cast-draft-changelog` → exit 0, 41/41 PASS.
- `bun run hooks:parity && bun run contracts:verify` → exit 0.
- Full log: `implementation/worker-u1-report.md`.

Worker U2 (commit `28b471df0`, cherry-picked as `1cac30fa4`):
- `bun run hooks:parity` → 17 pass, 0 fail, exit 0.
- `bun run contracts:verify` → `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` warns only).
- Grep proved explicit at position 1, SITE at 3.
- Logs: `implementation/u2-logs/`.

B lane verification after both picks (head `1cac30fa4`):
- `bun run test:cast-draft-changelog` → exit 0, 41/41 PASS including `LINK_DATA_ONLY_POVRAT_PASS`, `LINK_DYNAMIC_ROUTE_PASS`, `LINK_UNCHANGED_PAGE_FAIL`, `LINK_MISSING_MAP_FAIL`, `CANONICAL_EXPLICIT_SINGLE_HOST_PASS`, `CANONICAL_EXPLICIT_URL_FORM_PASS`. (One `fatal: not a git repository` stderr line comes from the `ATTESTED_NON_GIT` fixture itself, not a failure.)
- `bun run hooks:parity` → 17 pass, 0 fail, exit 0.
- `bun run contracts:verify` → `contracts: ok`, exit 0.
- `grep -rn pageRouteCandidates .claude/skills/cast-draft-changelog/` → no match.
- All six new case names present in `run-fixtures.ts` (grep count 6, all unique).
- `bunx tsc --noEmit -p tsconfig.skills.json | grep cast-draft-changelog` → no match (242 total baseline errors elsewhere, zero in touched files).
- Branch holds exactly the 5 owned files; no `issues/` paths; worktree clean.

## Known limitations

- Invalid explicit `canonical_domain` (e.g. `:::`) throws a raw `URL` TypeError from `normalizeHost`, not a named halt. Pre-existing behavior, recorded in plan as the open limitation.

## Unverified criteria

- None. AC1-AC5 all verified above.
