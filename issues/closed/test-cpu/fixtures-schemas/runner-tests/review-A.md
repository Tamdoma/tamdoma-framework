# Review A — runner-tests (initial check.review, blind)

Base: `3008d9008` (origin/main). Reviewed head: `1425eb3a8`. Diff: 18 commits, 29 files, +966/−1294.

## What was checked

- Whole diff read: shared-script `main` exports (batch-lane, gate-repairs, inject-context, pool-smell, check-batch-reads), satellite-script `main` exports + internal spawn removals (prepare-briefs, finalize-network, verify-network, assemble-page), `run-in-process.ts`, `no-test-respawn.test.ts`, all seven converted test files, `runner-reporting.test.js` rewrite, `mpa-navigation/run.js` edits, `package.json` lane removals, `scratch-writer-isolation.test.ts` entry removal.
- Dangling-reference grep across `.claude`, `package.json`, `akrogon.yaml` for every deleted file/lane: clean except `verify-pitch-motion-mount.js` product references (the deleted file was the meta-test; the lane and script live on, per plan D7).
- `spawnCalls`/`argLiterals`/`bannedInCall` logic in the guard: spawn-call-scoped literals, comment-stripped, `run.js` spec-file exemption, `.test.`/`.spec.`/`test:`/`--self-test`/`--selfcheck` bans; self-exclusion and playback-launch-failure exclusion correct.
- Exit-code fidelity in every converted script: usage 2, halt 1 via thrown `PREP_*`/error catch, verdict codes preserved; `captureStdio` wrappers restore `process.*.write` in `finally`.
- Verification evidence: all proof commands ran on head `7331b5912` with receipts (`akrogon run-check` no-test-respawn, satellite-content, sb-runner-reporting, satellite-cpu, mpa-navigation, cheap); CPU 9.0 CPU-s at load ~17 under the updated any-load rule; `akrogon verify` leaf receipt green on `7331b5912` (trailers only after).

## Fixes

None.

## Nits

- **N1 — `runMain` does not reset `paths.ts` `cachedWorkspace`.** Concern: a `runMain` call whose fixture `.spec` differs in `orchestrator/state.md` can leave `activeWorkspace()`'s cached value for a sibling test in shared-process runs — same leak class as the skill-registry cache this leaf already fixed. Deferred because no in-process call today resolves a fixture `state.md` before a sibling reads the cache; both suite modes are green (`bun test` plain and `--isolate`: 260/260). Promotion evidence: a test file that writes fixture `.spec/orchestrator/state.md` and runs `main` in-process, followed by a sibling asserting `activeWorkspace()`/`workspaceSpecDir()` — if red, add `resetWorkspaceCache()` to `runMain`'s bracket.
- **N2 — `emitRepairs` parameter names `findingsArg`/`repairsArg`.** Cosmetic; behavior identical, caller uses `main`. Deferred: no reader-facing cost beyond the odd name.

## Docs/index pointers

No AREA.md touched by the diff. No doc page describes the changed behavior (plan D10; `docs/reference-index.md` clean — `git init` wording audit and verifier-script catalog unchanged in meaning).

## Verdict

`nits` — no wrong behavior, broken contract, or maintainability defect with a concrete consequence today; every criterion has green evidence on the reviewed head.
