# U1 changelog-links report

Commit: 94afa28e1 (detached HEAD, worktree clean)

## Changed files and reasons

- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts` - A1: added missingPageMap 'MISSING_PAGE_MAP' and manifestShapeMismatch 'MANIFEST_SHAPE_MISMATCH' so PageMapError codes map onto ChangelogHalt.
- `.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts` - A2/D1: explicit canonical_domain normalized via normalizeHost and returned first, before deploy hosts and SITE. Old path kept when absent (one host returns, multi throws CANONICAL_DOMAIN_AMBIGUOUS, else SITE).
- `.claude/skills/cast-draft-changelog/scripts/link-check.ts` - A3/D2-D5: reads .page-map.json at proof.workspaceRoot once via shared readPageMap when any linked claim exists; PageMapError rethrown as ChangelogHalt with same code; route match via shared normalizeRoute; pass requires entry sources to intersect uniqueSorted(claim.sourceFiles + proof.changedFiles); pageRouteCandidates deleted.
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` - A4/D6: writePageMap(root, entries) helper writes .page-map.json at fixture root; all existing link fixtures write a matching map; new cases CANONICAL_EXPLICIT_SINGLE_HOST_PASS, CANONICAL_EXPLICIT_URL_FORM_PASS, LINK_DATA_ONLY_POVRAT_PASS, LINK_DYNAMIC_ROUTE_PASS, LINK_UNCHANGED_PAGE_FAIL, LINK_MISSING_MAP_FAIL; NON_CANONICAL_LINK_FAIL unchanged with map present.

## Tests run

- bun red-repro.ts (temp script, deleted) BEFORE edits:
  - A3_LINK_DATA_ONLY_POVRAT: HALT LINK_UNMAPPED_TO_CHANGED_PAGE (red: map ignored by old candidate logic)
  - A2_CANONICAL_EXPLICIT_SINGLE_HOST: HALT NON_CANONICAL_LINK (red: explicit domain lost to single deploy host)
- Same script AFTER edits: both PASS (green). Logs: /tmp/u1/red.log, /tmp/u1/green.log
- bun run test:cast-draft-changelog -> exit 0, 41/41 PASS. Log: /tmp/u1/fixtures.log
- bun run hooks:parity && bun run contracts:verify -> exit 0 (contracts: ok; pre-existing warns in test-audit-backlink-portfolio). Log: /tmp/u1/parity-contracts.log
- grep -rn pageRouteCandidates .claude/skills/ -> no matches (A6)
- bunx tsc --noEmit -p tsconfig.skills.json -> 233 baseline errors, zero in touched files. Log: /tmp/u1/tsc.log
- bun install -> exit 0. Log: /tmp/u1/bun-install.log

## Known limitations

- Invalid explicit canonical_domain (e.g. :::) throws raw URL TypeError from normalizeHost, not a named halt. Pre-existing; plan lists it as open limitation.
- .page-map.json and untracked deploy.yaml in fixtures count as changed files under git-workspace proof; harmless because the route gate requires a map-entry source match.

## Unverified criteria

- None. A1-A6 verified with evidence above.
