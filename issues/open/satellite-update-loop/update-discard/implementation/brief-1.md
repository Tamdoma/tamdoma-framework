# Brief 1: discard script, skill, fixture helper, discard tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-discard`. Plan (read-only): `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-update-loop/update-discard/plan.md`.

## 1. Goal

Implement plan steps 1-4: the `halted -> live` edge, the `snapshotTreeHash` export, `.claude/skills/admin-satellite-discard/` (script plus SKILL.md), a shared two-site fixture helper later briefs reuse, and every discard-script test. Decisions D1, D2, D3, D4, D8, D9, D11, D12 plus notes N3, N4, N5.

## 2. Numbered acceptance criteria

1. Each refusal (`NO_OPEN_UPDATE`, `DEPLOY_PENDING_RECONCILIATION`, `UPDATE_BASELINE_MISSING`, `UPDATE_BASELINE_MISMATCH`, `UPDATE_RUN_IN_PROGRESS`, wrapped `SNAPSHOT_INVALID`) exits nonzero with `HALT: <CODE>: network_id=<n> site_id=<s> path=<p>` on stderr and changes zero bytes in the temp tree.
2. Restore makes `S` (minus `09-maintenance/`) hash-equal to `meta.tree_hash`, removes cycle-added files, and leaves `09-maintenance/` byte-identical.
3. One ledger call appends the D2 entries, moves only `halted -> live` with the reason cleared, leaves a `live` row untouched, and closes only that site to `discarded`; the other site row and all other cycle fields are byte-identical.
4. The envelope file is deleted, the restored site review bytes equal the snapshot's, and `approveSatelliteGate` then throws the envelope-invalid error.
5. The three restart states (`T`-only, `O`-without-`S`, `O`-with-`S`) plus a corrupted `T` each rerun to the same end state as a clean run.
6. One test each: peer tree/ledger/cycle untouched; second discard refuses `NO_OPEN_UPDATE`; last-site discard empties `affectedSites`; live-site discard keeps `live` with empty `staleBuildInputs` and recorded hash equal to restored dist hash; deploy/snapshot/update/discard leaves no `deploy_pending.json`.
7. `skills:scan` passes for the new SKILL.md and `skills:typecheck` passes.

## 3. Read-first list

- plan.md D1-D4, D8, D9, D11, D12 and notes N3-N5
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts`
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
- `.claude/skills/admin-satellite-reject/SKILL.md` and `scripts/resolve-gate.ts` (pattern to copy: frontmatter, CLI shape, `MISSING_INPUT`)
- `.claude/skills/_shared/libraries/build-record.ts`, `../tree-hash.ts`
- `.claude/workspaces/seo/satellite-network/test/deployed-snapshot.test.ts` (snapshot fixture pattern)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- `lib/site-state.ts`: `halted: ['building', 'built', 'audited', 'domain_ready']` gains `'live'` as its last edge. Nothing else changes.
- `lib/deployed-snapshot.ts`: add `export function snapshotTreeHash(rootPath: string, exclusions: readonly string[] = []): string` holding the current `hashTree` body plus a filter dropping relative paths equal to an exclusion or under `exclusion + '/'`; `hashTree` delegates with no exclusions. No hash bytes change.
- `scripts/discard-update.ts` (new): `export type DiscardRefusal = 'NO_OPEN_UPDATE' | 'DEPLOY_PENDING_RECONCILIATION' | 'UPDATE_BASELINE_MISSING' | 'UPDATE_BASELINE_MISMATCH' | 'UPDATE_RUN_IN_PROGRESS'`; `export async function discardUpdate(networkId: string, siteId: string, reason: string, nowIso: string = new Date().toISOString()): Promise<{ cycle_id: string; restored_dist_tree_hash: string }>`; CLI `bun discard-update.ts <network_id> <site_id> <reason>` prints one JSON line. Refusals first (ledger read, `openCycleSite`, pending-file check via `DEPLOY_PENDING_PATH`, `currentSnapshot` reuse for MISSING/MISMATCH with `SNAPSHOT_INVALID` caught and re-halted in the D11 shape, D4 tuple check, site-row presence), then the D8 restart rule with N5, then copy/verify/rename/rename/remove, then `rm --force` of `<networkArtifactRoot>/08-review/repairs.json`, then the single D2/D3 mutate using `closeCycleSite`. Dist hash comes from shared `treeHash` on the final `S/07-build/dist`. Staged `S.discard-<cycle_id>` and old `S.discard-old-<cycle_id>` are siblings of `S`; `09-maintenance/` copies into `T` when present.
- `SKILL.md` (new): mirror the reject frontmatter with `name: admin-satellite-discard`, alias `satellite-discard`, `intent_id: discard_update`, positional `$ARGUMENTS`, one process step running the script.
- `test/fixture.ts` (new, shared): builds a temp two-site network (control root with 0.4.0 ledger plus config, artifact root with two sites, deployed snapshots via `publishSnapshot`) with mutually consistent `site_url`, build record, dist, audit payload, capture manifest, and envelope hashes. Later briefs extend this file additively.
- `test/*.test.ts` (new): subprocess tests (`bun scripts/discard-update.ts`) per criteria 1-6.

## 5. Do-not, reasons and exceptions

- Do not touch approve or reject scripts; briefs 2 and 3 own them, because parallel edits to shared gate code conflict. Exception: a revised brief from B.
- Do not change any hash bytes or the snapshot layout; D1 reuses both formats verbatim, because the deploy route depends on them. Exception: a revised brief from B.
- Do not add test-only crash hooks to production code; D8 covers restart with crafted states, because prod hooks leak test seams into operator paths. Exception: a revised brief from B.
- Do not edit `issues/` anywhere or commit; B owns artifacts and the branch. No exception.
- Do not widen scope into docs beyond the new SKILL.md; brief 4 owns the registry, help, and runbook. Exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: shared gate code stays single-owner, hash formats stay deploy-compatible, operator paths stay seam-free, artifacts stay with B, docs stay with brief 4. Exceptions restated: only a revised brief from B, and never for `issues/` edits or commits.

## 6. Ordered steps

1. Fixture helper plus refusal tests (criterion 1): write `test/fixture.ts` and the refusal tests first, watch them fail, then implement the edge, the export, and the refusal block until green. (~3 files, under 12 turns.)
2. Restore plus ledger plus envelope (criteria 2-4): extend tests first for restore bytes, the single-call ledger shape, and envelope deletion with the approve-throws check, then implement until green. (~2 files, under 10 turns.)
3. Restart plus edge cases (criteria 5-6): craft-state tests and the six one-per-case tests first, then implement until green. (~2 files, under 10 turns.)
4. SKILL.md plus scans (criterion 7): write the SKILL.md, run `skills:scan` and `skills:typecheck`; if `contracts:verify` reports stale solely because of the new skill, run `bun run generate:deps` once. (~1 file, under 5 turns.)
5. Run section 7 and paste results.

## 7. Commands

```sh
export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit (not the full suite): `bun test ./.claude/skills/admin-satellite-discard/test/`, `bun run skills:scan`, `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted red-then-green evidence per step and the section 7 output. Large logs go to `/tmp/update-discard-brief1-*.log`, never into the repo.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
