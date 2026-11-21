# Cleared run 4beccf0d-b6ea-43d8-b67d-435f0efabe7a (u1-deploy-suite)

Found: the tool timeout killed `akrogon run-check --name u1-deploy-suite -- bun run test:cf-workers-deploy` mid-suite; the capture pair ends mid-file at the join-prep FORM_DELIVERY_FAILED test with every printed line a pass, no failure or partial state.

Cleaned: nothing to clean. `bun test --isolate` is fixture-local (tmpdir spec roots, no cloud grant, no network, no run registry entries). `akrogon stop-run 4beccf0d-b6ea-43d8-b67d-435f0efabe7a` returned `No run ... owned by scope akrogon-...-dispatch-log-facts` — the run is dead, not stuck. A ps sweep for `bun test`/fixture processes under the dispatch-log-facts worktree showed none.

Absence read: `ps aux | grep "bun" | grep "dispatch-log-facts"` returns no live test processes; the only `bun test` on the host runs under verify-ab50ec0d (a different leaf's verify). Fixture tmpdirs are `mkdtemp`-scoped and self-contained; nothing external was created.

Result: the run is abandoned but fully superseded — the rerun `check u1-deploy-suite: 0` ran the identical command to completion (628 pass / 0 fail) on the same worktree.
