# Brief: d1-location

## What
- `worker.emdash.location` is an optional stored field holding one Cloudflare location hint: `wnam`, `enam`, `weur`, `eeur`, `apac` or `oc`. There is no default and no inferred value (A,B).
- Every new D1 create passes `--location <hint>`: bring-up allocation (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2626`) and the restore drill (`.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:339`). A create path with no location halts with a coded error before its first mutation. Reusing an existing database by id or name needs no location (A,B).
- The value travels the whole writer path: the launch prep handoff (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:600`), prep's EmDash object (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:439-455`), `EmdashConfig` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:32-41`), `project-deploy.schema.json`, the owned config projection kept on reruns, and the drill input (`.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:43-53`). Allocation and drill evidence record the requested hint (B).
- First launch: the existing partial launch intake may hold `worker.emdash: { location: <hint> }`. Launch validates a supplied hint against the six values at its partial-config boundary (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:108-132`), keeps it through preflight (`:232-239`) and passes it to prep as handoff input `emdash_location`. Prep keeps a stored location when present and uses the handoff value only when none is stored. Absence stays legal until a new-create path needs it. The full post-prep schema keeps its seven required EmDash fields. (B F1)

## Why
Both create paths run `d1 create <name>` with no location, so Cloudflare puts the database near the operator. Three hand-built EmDash sites for US audiences landed in EEUR, and one live site paid about 3 s per cold page load (#239). D1 cannot move a database, so the fix is a manual export, import and index rebuild.

## Done-criteria
1. Bring-up with `worker.emdash.location: wnam` and no existing D1 runs `d1 create <name> --location wnam`. With the D1 already listed it creates nothing and needs no location.
2. Bring-up with no location and no existing D1 halts with a coded error naming `worker.emdash.location`, before any allocation command runs (no D1, KV or R2 create).
3. The restore drill with the site's location runs `d1 create <drill-name> --location <hint>` and records the hint in its evidence. With no location it halts before its first created resource (no worktree, no D1).
4. The schema accepts each of the six hints and an absent field, and refuses any other value. A stored config without the field still validates.
5. A rerun of prep keeps a stored location in the rewritten config.
6. From a location-only intake (`worker.emdash: { location: wnam }`), the real launch preflight write, prep handoff construction and prep config writer run, and allocation receives `--location wnam`. An invalid intake hint is refused at the launch boundary. A rerun whose handoff carries a different hint keeps the stored value. External services stay stubbed. (B F1)
