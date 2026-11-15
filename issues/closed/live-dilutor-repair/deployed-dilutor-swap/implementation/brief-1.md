# U1 brief: extract deployedEntryPlacement from republishSite

## 1. Goal

Implement plan decisions D3 and D4: export `deployedEntryPlacement` from `.claude/skills/admin-satellite-republish/scripts/republish.ts` — the one placement function `republishSite` and the swap opener share — and make `republishSite` delegate to it. `republishSite` keeps its behavior, `suggestions_sha256`, entry assembly, `republish` phase-log event and halt codes.

## 2. Numbered acceptance criteria

1. `deployedEntryPlacement(ledger, networkId, siteId, snapshot)` is exported with signature and return union exactly:

```ts
export function deployedEntryPlacement(
  ledger: NetworkLedger, networkId: string, siteId: string,
  snapshot: { meta: SnapshotMeta; tree_root: string } | null
):
  | { kind: 'append' }
  | { kind: 'add' }
  | { kind: 'open'; baseline: { revision: string; dist_tree_hash: string } }
  | { kind: 'new'; baseline: { revision: string; dist_tree_hash: string } };
```

`SnapshotMeta` is imported from `../../../workspaces/seo/satellite-network/lib/deployed-snapshot` (type-only import is fine); `NetworkLedger` is already imported.

2. Check order inside the function, same as `republishSite` runs today:
   a. `SATELLITE_SITE_NOT_FOUND` when no `ledger.sites` row matches (throw `halt(...)`).
   b. `SATELLITE_REPUBLISH_REFUSED` when `ledger._schema_version === '0.3.0'` (frozen ledger detail) or `site.current_state !== 'live'`.
   c. `{kind:'append'}` returned immediately when the site's entry in the last cycle is `state:'open'` — before any snapshot read/need, matching republish's `already_open` early return.
   d. `REPUBLISH_BASELINE_MISSING` when `snapshot === null`.
   e. `REPUBLISH_BASELINE_MISMATCH` when the last completed `09-deploy` phase-log `output_hash` for the site is `null` or differs from `snapshot.meta.dist_tree_hash` (detail text same shape as today: `network_id=... site_id=... snapshot_dist=... deploy_output=...` with `'none'` for null).
   f. `REPUBLISH_CYCLE_BUSY` when the site's last-cycle entry exists and is not open while the last cycle still holds open entries (detail `cycle=<id> open_sites=<ids>` as today).
   g. Placement: `{kind:'add'}` when the last cycle has open entries and the site has no entry; `{kind:'open', baseline}` when there is no last cycle; `{kind:'new', baseline}` when the last cycle is fully closed (no open entries). `baseline` = `{revision: snapshot.meta.revision, dist_tree_hash: snapshot.meta.dist_tree_hash}`.
3. `republishSite` calls the function twice: once read-only (replacing its `assertRepublishable` + open-entry early return ordering, so `already_open` still returns before the snapshot is read — call the placement check's early branch shape, i.e. keep the existing structure: run the shared function's checks then return `already_open` when kind is `append`), and once inside the locked `updateNetworkLedger` callback where its checks already run. The `add`/`open`/`new` result drives `addOpenCycleSite` vs `openUpdateCycle`; row assembly (`suggestions_sha256`, entry shape, `updated_at`, phase-log event) stays in `republishSite`.
4. No other file changes. Behavior of `republishSite` is identical: same outcomes, same halt codes/details, same ledger writes.

## 3. Read-first list

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — the file you own; `assertRepublishable`, `lastCycle`, `halt`, `republishSite` are all here.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `CycleSite`, `addOpenCycleSite`, `openUpdateCycle`.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `SnapshotMeta`, `currentSnapshot`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading before editing.

## 4. Change list and needed interfaces

- Own: `.claude/skills/admin-satellite-republish/scripts/republish.ts` only.
- Export `deployedEntryPlacement` + its return union type (a second unit imports the function).
- `republishSite` refactor: keep the pre-lock structure — run the shared checks, then `if (held?.state === 'open') return already_open` stays effectively first (criterion 2c), then snapshot read, then the locked write reruns the shared checks. Simplest honest shape: extract the checks into `deployedEntryPlacement`; call it pre-lock for its refusal/append behavior, and again inside the lock on `current`; use its `{kind:'add'|'open'|'new'}` to pick `addOpenCycleSite` vs `openUpdateCycle` (today's `last !== null && openIds.length > 0` condition maps to `add` vs `open`/`new`).
- Wave dependency: none. Another unit (U2) consumes the export after you land; keep the signature exact.

## 5. Do-not, reasons and exceptions

- Do not change `republishSite`'s observable behavior, halt codes, detail strings, receipt or phase-log event — a sibling unit's contract and 14 green tests depend on it. Exception: none; if a behavior change looks required, return a mismatch.
- Do not touch tests, other scripts, or docs — owned by other units. Exception: none.
- Do not add parameters, options or a second function — one exported function per the signature above. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory: 1 file, under 12 turns.

1. Read `republish.ts` fully; mark every check `republishSite` runs (site found, schema version, current_state, open-entry early return, snapshot null, deploy-hash mismatch, busy) and its order.
2. Write `deployedEntryPlacement` below `assertRepublishable` (or replace `assertRepublishable` with it — keep the site's not-found/REFUSED logic reused, no duplication), returning the union in criterion 1.
3. Refactor `republishSite` to call it pre-lock and in-lock; keep `already_open` returning before the `currentSnapshot` read (the function returns `append` without needing the snapshot).
4. Run the commands in section 7; the three new `deployedEntryPlacement` tests must go green, all 14 existing tests stay green.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

- `bun test ./.claude/hooks/tests/republish.test.ts` — must be fully green: the three new `deployedEntryPlacement` tests plus all existing republish tests.

## 8. Done-when, evidence and report

Done when `deployedEntryPlacement` is exported with the exact signature, `republishSite` delegates to it, and the full republish test file is green on your worktree HEAD commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
