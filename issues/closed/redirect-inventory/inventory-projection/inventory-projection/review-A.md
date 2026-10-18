# Review A: inventory-projection

Base `cd84da883`, reviewed head `60270e28d` (6 files, +415/−151). Diff read in full; live surfaces checked.

## Evidence

- `check redirect-continuity: 0 …/check-redirect-continuity-1792287641431-830881.log` — 35/35 fixtures + tsc green on the reviewed head.
- `verify cheap: 0 …/check-cheap-1792287675293-833046.log` → `verify leaf 60270e28d: green`.
- Deliberate breaks observed red then reverted: `check break1-private-parser: 1` (BOM'd `\uFEFFAddress`), `check break2-no-media-filter: 1` (asset pair → query-variant failure), `check break3-fragment-throw: 1` (anchor tests).
- Code inspection: classification order status → media-type → protocol → hashbang → credentials/origin matches plan D3; `original_url` keeps fragment via `url.href`, canonical strips hash then serializes; `coalesceRows` fails on >1 pageUrl (`distinct query variants`, raw addresses) then >1 canonical (`disagree`, raw addresses); coalesced row prefers fragment-free `original_url`; `createRedirectInventory` writes `report.inventory` only (summary never enters the file — the file round-trips the unchanged schema, proven by `buildProposedMap` in the replay test); `--crawl-root` bypasses `latest.json` exactly as plan D7 states.
- Doc surfaces: `coverage_basis.surface` string updated at source and in the mirrored subroutine line; `extension.md:5,21` reworded; prep subroutine keeps the failure contract and now directs recording the JSON summary into `handoff.outputs.log_path`. A's own pass caught and fixed the stale frontmatter description in `verify/redirect-continuity.md` (`3951c20a8`). `extension.yaml`'s "every crawled prior URL" remains accurate (workflow-level).
- No `issues/` path on the branch; worktrees removed; no `Missing:` env lines.
- AREA.md: none in the diff.

## Findings

- N1 (nit): `--crawl-root` still requires `--target-url`, which is unused on that path. Reproduction: `build-redirect-inventory.ts --crawl-root <dir> --output <f>` exits `Missing required argument`. Deferred: the flag exists only for fixture/CLI proof (plan D7), the leaf's own test passes `--target-url`, and no caller is inconvenienced today. Promotion: a caller needing replay without a URL.
- N2 (nit): kept-status check moved from `Number(...) === 200` to `status !== "200"`, so a hypothetical `200.0`/padded status cell excludes under `status` instead of keeping. Deferred: Screaming Frog exports integer statuses; the recorded real CSV has none. Promotion: a real export producing non-"200" spellings.

No Fixes. Both nits are edge observations with no realistic source today and no criterion impact.

## Verdict

`nits`
