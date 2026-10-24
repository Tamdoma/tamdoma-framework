# Brief 3 — capture-failure-mode cleanup witnesses without driver launches (leaf fixture-flakes, unit U3, plan D3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/fixture-flakes-u3` (detached at leaf HEAD 74043da38). Edit and commit only there.

## 1. Goal

The two scratch-lifetime witnesses in `.claude/hooks/tests/capture-failure-mode.test.ts` ("a failing second prepareRun still removes the first scratch root", "a failed new-entries check still removes prepared roots") currently each spawn the real `capture-verify.ts` driver twice (~50 s each under load). They must stop launching drivers — committed `spawnCalls` counter asserts delta 0 — while keeping their registration/drain proofs and adding an in-process proof of the driver's real cleanup path on private roots.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` fully green, including the committed `spawnCalls`-delta asserts in both witnesses.
2. Witness 1 still proves: when the second prepare step throws, the first registered scratch root is removed (the pending-register + drain ordering).
3. Witness 2 still proves: when the no-new-entries check fails, prepared roots are still removed (check first, removal in nested finally). The fabricated baseline trick may move to a private watched dir since the witnesses no longer touch the checkout.
4. Each witness also exercises the driver's real cleanup functions — `cleanup()` and/or `finishEvidenceRun()` imported from `./fixtures/client-voice-spine/scripts/capture-shared` (or `capture-verify`'s re-export) — on the prepared private roots, asserting the same things the spawned runs did for cleanup: consumer/case dirs removed, caller sentinel preserved, and the stale `~/.claude.json` trust key under the evidence root deleted (with `process.env.HOME` pointed at the private home for the call, restored in `finally`; `os.homedir()` follows `HOME`). `cleanup()` shells `jq` — leave PATH alone.
5. The main real case (`capture-verify.ts --case record keeps failure evidence at caller and default holders`) is UNCHANGED — it is the design's kept real capture-evidence case and owns the real-checkout `expectNoNewEntries` snapshot. Witnesses drop that assertion (they no longer touch the checkout).
6. Deliberate-break evidence (never committed): e.g. temporarily make `drainPending` skip removal (or spawn a driver inside a witness) → witness red; paste red line, revert.
7. Header comment updated: witnesses no longer spawn the driver.

## 3. Read-first list

- Your file: `.claude/hooks/tests/capture-failure-mode.test.ts` (all of it; note `runCapturePair`, `prepareRun`, `drainPending`, `expectNoNewEntries`, `trustKeys`).
- `/.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `cleanup(evidenceRoot, evidenceDir)` and `finishEvidenceRun(evidenceRoot, consumerDirs, owned, succeeded)` semantics; `removeTrustEntries` reads `os.homedir() + '/.claude.json'`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Split `prepareRun(variant, spec, pending?, preSpawn?)` into a roots-only `prepareRoots` (scratch, home, bin+stub, evidenceRoot, env — no `spawn`) plus the existing spawn step. The main case uses both; witnesses use `prepareRoots` only (or a structured equivalent keeping pending registration).
- Keep `pending`-register-at-prepare + `drainPending` in the shared path so witness proofs still exercise the real ordering.
- Fabricate a small consumer/case dir inside each witness's evidence root to give `cleanup()`/`finishEvidenceRun()` something real to remove.
- `spawnCalls` counter and the two witness asserts stay exactly as committed.
- Suggested witness shape for 4: `const saved = process.env.HOME; process.env.HOME = prepared.home; try { cleanup(evidenceRoot, dir) ... } finally { process.env.HOME = saved; }` — then assert sentinel survived, dir gone, `trustKeys(prepared.home)` has no key under evidenceRoot.

## 5. Do-not

- Do not edit the main real case's assertions, `capture-verify.ts`, `capture-shared.ts`, or any other file. Mismatch otherwise.
- Do not remove the kept real `gitStatus`/`expectNoNewEntries` around the main case.
- Do not weaken the committed `spawnCalls` asserts. If a witness cannot prove its point without a spawn, return a mismatch with evidence.
- Do not let the witnesses touch the real `$HOME/.claude.json`; the HOME redirect is mandatory and must be restored even on failure.
- Do not commit the deliberate break.

Restated: one owned file, zero driver launches in witnesses, driver cleanup proven in-process, real case untouched; conflicts are mismatches to A.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/fixture-flakes-u3 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Restructure per section 4.
3. `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` — all green incl. spawn asserts (acceptance 1–5). Note: the main case takes ~30–50 s; fine.
4. Deliberate break per acceptance 6, record, revert.
5. Commit with trailer `Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts leaf fixture-flakes plan D3: cleanup witnesses run the driver's cleanup path in-process on private roots, zero driver launches`. Report the commit id.

Advisory: 1 file, ~20 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Tests: `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts`
- Keep output only via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All tests pass; both witness spawn asserts hold; witness cleanup assertions exercise `cleanup()`/`finishEvidenceRun()`; deliberate-break red line pasted (reverted); run wall time pasted; commit id reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
