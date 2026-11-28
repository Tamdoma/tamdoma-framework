## 1. Goal

Fix Review B F8, brief criterion 3 and D11. The gate-receipt replay copies a recorded source-free synthetic writer manifest from before repair needed source_paths. Only its scratch replay needs the explicit empty list.

## 2. Acceptance criteria

1. The existing real-CLI tests for the archived receipt and Gitless replay pass, and the epilogue drift refusal stays intact. B's same-head red was repair-emit-failed on both tests. A will run the same narrow reproducer.
2. Receipt, transcript, provenance, epilogue sidecar and repairs bytes stay unchanged. Keep batch-lane, worker schema and any live repair strict. Never replace an explicit source list or grant records.
3. Apply only to the known historical synthetic seed, not any missing source list or a current receipt. No new recording.

## 3. Read first

Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md, .claude/workflow/scripts/check-gate-run-receipts.ts (materializeSeeded, buildReplayRoot, replayBatchLane), .claude/hooks/tests/gate-receipts-live-replay.test.ts, and inspect the archived receipt's source_revision and exact writer manifest seed. B's offline control log is check-review-b-historical-repair-seed-control-1795658908485-3781468.log beside this brief.

## 4. Owned files and interfaces

Wave 1, no prerequisites. Worktree /home/ivan/.akrogon/worktrees/framework/specs-hold-no-copies-u1, created at e9677b2c93cc79ef29eeaa97fc3b0189fd1f3dd0. Own only .claude/workflow/scripts/check-gate-run-receipts.ts. Add the empty declaration at the scratch seed materializer for the exact archived writer manifest only. Existing sha256Text can pin the source-free seed (sha256 6cf3e8d21879fb64fae942e60833ca7449218509b2171c733cf4bd694401d4c6, path /.spec/testing/gate-live/manifest.yaml, recorded revision efe5dad5e4f46eafe1f5cd146c7367ecca1b034a). The final indented row ends at the spec path. Keep the code local and explain with a ponytail comment that it retires with that capture. No shared scratch resource with A's replay.

## 5. Do-not, reasons and exceptions

Keep tests, fixture files, recording driver and runtime contract unchanged. Return a mismatch with evidence rather than widening scope. Only a revised brief authorizes a scope change. No paid launches, merge checks or other agents. Run unattended with a timeout above expected duration and wait for exit. No prompts, manual poll or sleep loops. Reformulate harness denials only within the same identity/grant. Never read or name a secret env file or work around undeclared variables. Never use git stash, which worktrees share. Use a separate worktree for any base run. To set aside work, commit WIP, then soft-reset to the creation SHA and return one scoped commit. Stop runs only with akrogon stop-run and their printed ID.

## 6. Ordered steps

1. Adapt the single historical source-free scratch seed in check-gate-run-receipts.ts, leaving all other seeded bytes untouched.
2. Run section 7, inspect the diff, and commit the one owned file. Target: one file in under eight turns.

## 7. Commands

`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `akrogon run-check --name check-fix-historical-gate-worker -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`. The historical Git-object pin is allowed to skip by its existing rule. No full verify or other checks.

## 8. Done-when, evidence and report

Record the commit and cite the printed check exit/path here. Send A `hc send t3v5 "<commit and report or blocker>"`.

Changed files and reasons: Commit `4b0de9901afbd7e20cd2578ac010e5b3be2caecd` adds `source_paths: []` to the scratch copy of the archived synthetic writer manifest in `.claude/workflow/scripts/check-gate-run-receipts.ts`. The revision, path and seed hash scope the change to the exact archived seed. The commit contains only the replay script.
Tests run and results: The frozen install succeeded. `akrogon run-check --name check-fix-historical-gate-worker -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` exited `0` with 2 passed, 1 skipped and 0 failed. The archived receipt replay and Gitless replay passed, including the epilogue drift refusal. Printed check log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/one-home-copies/specs-hold-no-copies/implementation/check-check-fix-historical-gate-worker-1795659625501-61484.log`.
Known limitations: The historical epilogue hash test skipped under its existing rule because the source Git object was unavailable.
Unverified criteria: None for F8 within this brief's required check and diff inspection.

