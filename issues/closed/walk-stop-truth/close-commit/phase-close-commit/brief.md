# Brief: phase-close-commit

## What

When a blueprint slot closes, including the advance to `completed`, the close commits every changed, blocklist-filtered path under the closing slot's declared roots: each closing dispatch's `outputs.deliverable_dir`, plus `advance-phase --manifest`'s `output_dir`. A phase that declares no root sweeps nothing. A pure helper collects the closing roots on every advance with status `advanced`, and one commit runs after the state write at the three advance sites (`posttool-core.ts`, `advance-phase.ts`, `hook-state-checkpoint.ts`). `deleteBlueprintPhaseRecords` keeps its current call sites and stays skipped at `completed`. Its close-time call of `stageDeletedDispatchFiles` and the root holds it stages are deleted; `rewindChecked` keeps its call.

## Why

#802: a finished walk left 404 files never committed by any walk commit (`bodies/`, `evidence/`, `weave-manifest.json`, design-system and homepage-design files), and the operator committed 410 files by hand. Step commits take only the declared item paths, uncommitted files are absorbed into the next baseline, and system phases never commit. The root holds staged at close are records nothing drains. One commit of the declared roots at slot close gives the stock of uncommitted walk files its outflow.

## Done-criteria

1. A fixture walk with a halted first attempt, a new-id retry, an `actor: system` fixture phase declaring its root through `outputs.deliverable_dir`, and an undeclared side file under a declared root ends with that root clean in `git status` and no root hold in hook state. Proof: own test, failing before the change.
2. A slot close never commits a path outside the closing slot's declared roots: the same walk's edit outside every root is still uncommitted at the end. Proof: own test.
3. The last slot's roots are committed at the advance to `completed`, and the walk receipt is still built. Proof: own test.
4. A phase close stages no root hold, a rewind still stages its holds, and a direct-mode same-handoff retry still commits a failed attempt's pages. Proof: own tests and the existing rewind and retry-transfer tests.
