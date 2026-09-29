# Implementation report: write-destination-inputs

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Head: `4520fad2d` (4 wave commits, no B edits needed). Mode: delegated, 3 waves (U1; U2+U3; U4). All worker worktrees removed before the full suite.

## Changed files and reasons

- `.claude/hooks/types/contracts.ts` — D1: `MANIFEST_PATH_CLASSES` gains `write-destination` (U1).
- `.claude/hooks/validation/validate-handoff-schema.ts` — D2: `forwardPath` gains `|| input.path_class === 'write-destination'`; labeled entries take the existing security-only forward path (U1).
- 5 subroutine files (`redirect-inventory.md`, `propose-map.md`, `review-and-freeze.md`, `emit-map.md`, `redirect-continuity.md`) — D3: the 6 destination keys labeled, still required, entry-only diffs (U1).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — 1-line closed-set message update (U1) plus appended `describe('handoff-schema-write-destination')`: 5-handoff fresh-workspace flow, rerun, missing-ordinary and traversal negatives (U2). `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` unchanged, stale test green.
- `.claude/hooks/tests/pretool-skill.test.ts` — appended sibling `describe`: real `pretool-skill.ts` spawns for the 5 handoffs plus one refusal, results JSON artifact (U3).
- 5 contract docs (`input-manifests.md`, `handoff-schema.md`, `input-manifest.md`, `input-resolution.md`, `invoke-contract.md`) — closed set and verify procedures cover the new class (U4).
- `.claude/hooks/checksums.json` — surgical refresh of exactly the 4 touched hook-file entries (U4); B re-verified all 4 against exported `generateChecksum`: MATCH.

## Commands run with results

Per-wave lane gates (after each pick, `AKROGON_BASE=67f9c6f…`): `hooks:parity` 17 pass, `contracts:verify` ok, plus the touched test file green.

Final B run on head `4520fad2d`:
- `bun run hooks:verify` → exit 0 (typecheck, selftest `--isolate`, parity 17 pass, library/mojibake scans, image-prop-wiring all PASS).
- `bun run contracts:verify` → exit 0 (`contracts: ok`; one `outputs_written` warning in unrelated `test-audit-backlink-portfolio` anti-ai-smell.md, proven pre-existing: leaf touches 0 backlink files).
- `bun run test:redirect-continuity` → exit 0 (26 fixtures passed).
- Targeted: `bun test ./validate-handoff-schema.test.ts` 290 pass; `bun test ./pretool-skill.test.ts` 27 pass.
- Red evidence (past): plan probe refused absent destination pre-fix; U2 accept-test fails on label-stripped copies with the exact non-existent-file error, green with labels; U3 pretool spawn exit 2 BLOCK on stripped copies, exit 0 with labels.

Artifact: `/tmp/pretool-skill-write-destination-eho39r/write-destination-pretool-results.json` (6 entries, exits `[0,0,0,0,0,2]`; per-run `mkdtemp`, this path is from the final B run).

## Known limitations

- Tests prove per-subroutine handoffs via fixture routes in temp copies; union-route production dispatch still hits unlabeled duplicate ordinary entries (plan O1, outside locked scope, flagged for review).
- U2's schema-level negative uses an absent ordinary file; the omitted-key refusal shape is covered by U3's pretool negative (exit 2, names `pages_root`).
- Pretool artifact paths are per-run `mkdtemp` dirs; the named path is live as of this report.

## Unverified criteria

None. All 7 brief criteria verified above.

## Repair check.fix round 1 (review-B F1; review-A ready, nits not taken)

Before: `4520fad2d`. After: `9c8af292a`. Direct B repair (4-line test-only change, no interface/scope change): `createPredecessors` no longer writes `approved-redirect-map.json` for the review iteration (approved now created only for emit/verify as an ordinary input), and the dispatch loop asserts each handoff's destinations are absent before spawn (6 new assertions; pretool file 27 pass, 173 expects). Re-verified: `hooks:verify`, `contracts:verify`, `test:redirect-continuity` (26 pass) all exit 0; checksum entry for `tests/pretool-skill.test.ts` surgically refreshed. Briefs needed no correction (worker deviation, noted in brief-3.md). New artifact: `/tmp/pretool-skill-write-destination-Kme6Vz/write-destination-pretool-results.json` (6 entries, exits `[0,0,0,0,0,2]`).
