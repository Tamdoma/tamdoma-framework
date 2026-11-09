# Merged notes: runner-contract round 2 (Q1 reshaped)

Sources: slots/runner-contract-r2-A.md, slots/runner-contract-r2-B.md. B's round-1 rebuttal (slots/runner-contract-rebuttal-B.md) is folded in: "removes all 10" now rests on A's full four-dir probe, not only the pairs.

## Q1

- 1d (A,B): keep `--isolate`; pool-parity `afterAll` calls its existing `project.cleanup()`; `repo-paths` reuses its cached root only while `CLAUDE_PROJECT_DIR` equals the value it was resolved under, and `claudeDir()` derives from that selection instead of returning its own stale cache; `setRepoRootOverride` keeps precedence until an explicit reset. Reason: two independent producers show the same cache/input mismatch; keying removes the per-site reset obligation (signpost 5a; 2026-09-28 lesson Learning). Pool-parity restore stays because no cache can restore an env its owner never restored (A,B). Cost: production path-helper change needing proof of root/claude-dir coherence, override precedence and the checkout guard; a warmed cache can no longer hide an env/cwd mismatch (B).
- 1a (A,B rejected): per-site resets already missed `live-plan-run.ts` once (A measured 2/1/1 error); keeps the class open.
- 1b (A,B rejected): leaves both producers.
- 1c (A,B rejected): repo-wide shared-run contract.

## Evidence

- Four-dir plain run: main 1281/13/3 errors; pool-parity restore only 1303/4/0 errors (3 batch-admission exposed); 1d 1306/1/0 errors (A). Live-plan + batch-admission pair under 1d 13/0 (A,B). Pool-parity then batch-admission, writer-handoff-no-layout-key, rework-content-review and the three v2 files under 1d: 44/0 (B).
- Remaining fail `artifact-contracts` "write-network-link-plan copy is gone" is red on main under `--isolate` alone (tracked `issues/` history matches) (A); unrelated, recorded only.
- `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts`: 7 pass; with 3 temporary tests (env change/restore via `claudeDir`, env deletion, override precedence across env changes until reset) 10/0 (B). `repo-paths/scripts/verify-fixtures.ts` passes under 1d (A).
- Callers: workflow proof scripts scrub env at the top of `main` before any lookup (A); deliberate foreign reads use `setRepoRootOverride` (`phase-actor.ts` `withRepoRootOverride`, `run-unit-outcome-proof.ts`) (A,B); `run-log-facts-proof.ts` sets env without matching cwd, and throws the existing guard error cold at baseline too, so not a new regression (B).

## Pitfalls and what removes them

- `claudeDir` bypass returning the old dir (B; A's prototype removed it): criterion tests `claudeDir` as the first read after an env restore.
- Implementing env change via internal `resetRepoRootCache()` would clear an override (B): keep override separate; criterion covers warmed root, override, env change, explicit reset.
- Broadening the key to cwd or `CLAUDE_PATH` (B; A lists chdir-only fixtures as a stated limit): scope to `CLAUDE_PROJECT_DIR` transitions.
- Hiding a newly visible checkout refusal (B): keep the guard; fixtures seat cwd, foreign reads use the override.
- Other root-derived module caches (A `paths.ts` `cachedWorkspace`, B U4): stated limit, not in this leaf.
- Whole-run green claims (A,B): criteria name only the producer/victim runs and the reported failures.

## Open

- One leaf or two (A): one leaf; merge verify costs 30-60 min per leaf and the change is a few lines.
- Caller needing a stable root across env changes (B U3): none found; the named mechanism is the override.

## Where slots differ

None.
