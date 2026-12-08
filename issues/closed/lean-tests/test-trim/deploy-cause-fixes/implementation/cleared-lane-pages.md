# Recovery record: lane-pages run killed during admission wait (2026-12-06)

The first `lane-pages` run-check was killed when the invoking shell hit its tool timeout while the run was still queued behind `framework/backlink-spine-trim`'s land. It printed no `run` line, no `capture` line and no `check` line — inspection of the full invocation log shows only `waiting for framework/backlink-spine-trim land`.

Recovery inspection:
- No capture pair exists in this folder (no `capture-lane-pages-*` files) — the run never received its turn, so no capture was opened and no run id was minted.
- No run record: `/home/ivan/.akrogon/runs/` holds no yaml for it (the directory held only `locks` at inspection).
- No test processes: `ps` shows no `cf-pages-deploy` or lane test process belonging to this run; the lane command never launched.
- Grant resources: this leaf's readiness.yaml holds an empty `grants` list and the lanes are fixture-only, so there are no grant-covered created IDs to discover, clean or absence-read.

Nothing was created, nothing needed cleaning. The lane proof is rerun fresh.
