# Review-B: changelog-links

Base: `b94965df40b69d60648745705049d3f0596c37da`
Reviewed head: `1cac30fa48b229419241a40910b542b4c339cdd6` (2 commits over base, 5 files, +90/-19)
Debate: no (no positions/rebuttals expected). Blind review; peer review not read.

## Decisions vs diff

- D1: `deriveCanonicalDomain` returns normalized explicit first; single-host/ambiguous/SITE path unchanged. Exact match.
- D2: map read at `proof.workspaceRoot` via shared `readPageMap`; `PageMapError` maps to same-code `ChangelogHalt`; no read when no claim has `url`. Exact match.
- D3: `normalizeRoute` both sides, first equal entry wins, unknown route halts `LINK_UNMAPPED_TO_CHANGED_PAGE`, `pageRouteCandidates` deleted. Exact match.
- D4: normalized intersect of entry `sources` with `uniqueSorted(claim.sourceFiles + proof.changedFiles)`. Exact match.
- D5: single read in `applyAndCheckLinks`, entries passed to `checkClaimLink`. Exact match.
- D6: `writePageMap` helper; every `[url:` fixture block has a map except the `MISSING_PAGE_MAP` negative (verified line by line: 11 linked lines, 10 with map, 1 intentional negative).
- D7: quickref order now explicit, deploy, SITE. Exact match.
- D8/N1-N3: shared-lib `.js`-suffix import matches `route-pairing.ts` pattern; no new dep or alias.

Design exclusions hold: diff touches only `cast-draft-changelog` (scripts, fixtures, quickref); no map-writer or coverage file changed.

## Docs

- `kit/quickref.md` (changed): order flipped; full-file sweep shows no residual old-order claim.
- `SKILL.md` (unchanged): "mapped to changed page files" still true via page map. No stale claim.
- `subroutines/validation/post-render.md` (unchanged): generic derive-and-reject steps still hold.
- No `AREA.md` in diff; no index pointers affected.

## Tests vs criteria

Fixtures run the real `runDryRun` pipeline; no mocks of the unit under test; no prose-wording tests. All six X1 named cases exist in `run-fixtures.ts` and pass. AC1-AC5 each map to a passing fixture or check.

Ponytail: minimal diff, reuses shared `page-map` lib, deletes the dead candidate builder, no new abstraction or dependency.

## Verification evidence (own runs at reviewed head)

- `bun run test:cast-draft-changelog` → exit 0, 41/41 PASS (all six new cases PASS).
- `grep -rn pageRouteCandidates .claude/skills/cast-draft-changelog/` → no match.
- Named-case grep → all six present, unique.
- quickref grep → explicit at position 1, no stale order text.
- Adopted from report (same head, no code change since): `bun run hooks:parity` 17/17 exit 0, `bun run contracts:verify` `contracts: ok` exit 0, tsc touched-file grep clean.

## Findings

None. No Fix, no Nit.

## Verdict

`ready`
