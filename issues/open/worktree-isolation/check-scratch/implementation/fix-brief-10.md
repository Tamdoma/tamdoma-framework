# Fix brief R10: F9 — align in-process scratch pins with root-influence contract

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r10

## 1. Goal

Repair merge-gate F9: four test files pin `CLAUDE_PROJECT_DIR=<scratch-root>` in-process while the test process cwd stays in the real framework checkout. `detectRepoRoot` (root-influence contract, landed on main) refuses when the env root's git toplevel differs from cwd's toplevel. Replace each in-process env pin with `setRepoRootOverride` — the API made for "a named caller choosing a root" — while keeping spawned-child env pins that already have `cwd = scratch root` (their env root == child cwd toplevel, so they comply).

## 2. Numbered acceptance criteria

1. The 18 failing cases pass: `gate-repairs-adapter.test.ts:113` (11 data/repair cases), `apply-change-routes.test.ts:297` (validateHandoffSchema + its isolation subprocess case), `residue-triage.test.ts:221` (2 binding failures + the accepted-versus-void freshness case — original assertion preserved), `csp-spine.test.ts:588,608` (2 header-shipping cases).
2. In-process pins become: `resetRepoRootCache(); setRepoRootOverride(scratch.root);` in try/finally with `resetRepoRootCache()` restore. Do NOT set `process.env.CLAUDE_PROJECT_DIR` for in-process reads — that's exactly what trips the guard.
3. Spawned children (`Bun.spawnSync`/`spawn` with `env.CLAUDE_PROJECT_DIR: scratch.root` AND `cwd: scratch.root`) stay unchanged — they satisfy the contract. If any child spawns with env root ≠ its cwd, align cwd or report mismatch.
4. `runWritePolicy`/`runPrep`-style helpers that re-enter `detectRepoRoot` in-process use the same override pattern.
5. Production `detectRepoRoot`/`setRepoRootOverride` code untouched — the mismatch refusal stays.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — "Merge gate red — F9" section (source traces: gateRunDir → resolveRepoPathField, validateHandoffSchema → registry, residueDisposition → resolveDeclaredArtifact, runPrep → resolveDeployPathField)
- `.claude/skills/_shared/libraries/repo-paths/index.ts:8-28` (`setRepoRootOverride`, `resetRepoRootCache`), `:64-96` (`detectRepoRoot` guard)
- `.claude/hooks/tests/gate-repairs-adapter.test.ts:27-60,105-120,285`
- `.claude/hooks/tests/apply-change-routes.test.ts:277-330`
- `.claude/hooks/tests/residue-triage.test.ts` around `:221`
- `.claude/hooks/tests/csp-spine.test.ts` around `:588,608` (`runPrep`)
- `implementation/merge-56737d2e-evidence/failure-summary.log` — all 18 failing names

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `.claude/hooks/tests/apply-change-routes.test.ts`
- `.claude/hooks/tests/residue-triage.test.ts`
- `.claude/hooks/tests/csp-spine.test.ts`
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — ONLY if its apply-change subprocess case needs the same alignment (the F9 trace names it).

Prerequisites: none. Shared resource: none.

## 5. Do-not, reasons, exceptions

- Do not touch `repo-paths/index.ts` or weaken the guard — root-influence owns it.
- Do not change any assertion's meaning — only how the root is bound.
- Do not replace with `cd`/process.chdir — in-process cwd mutation in parallel tests is worse than the env pin.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 4-5 files, ≤30 turns.

1. `gate-repairs-adapter`: env pin at :108-117 → override; verify spawned-child env+cwd pair stays. Run `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` green.
2. `apply-change-routes` :283-325 → override. Run green.
3. `residue-triage` :221 site → override; keep the freshness assertion. Run green.
4. `csp-spine` `runPrep` sites → override. Run green.
5. `hooks:typecheck` + `bun test` the 4 files green together.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=ee8255d11184f58ff7ba9fcd0214b4103454a0eb bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/residue-triage.test.ts ./.claude/hooks/tests/csp-spine.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

All 4 files green at the real boundary; env/cwd contract preserved (override for in-process, env+cwd-pair for children). Then fill:

Changed files and reasons: .claude/hooks/tests/gate-repairs-adapter.test.ts (boundRepairs pin -> setRepoRootOverride, spawned run() env+cwd pair untouched), .claude/hooks/tests/apply-change-routes.test.ts (recorded-replay pin -> setRepoRootOverride; TEST_SPEC_ROOT_ENV save/restore kept), .claude/hooks/tests/residue-triage.test.ts (module-level pin -> setRepoRootOverride, afterAll restore simplified), .claude/hooks/tests/csp-spine.test.ts (runSpinePrep pin -> setRepoRootOverride). scratch-writer-isolation.test.ts not edited: its apply-change case is a spawned bun-test child whose leaked env pin disappeared once the in-process pin became an override.
Tests run: bun test all 4 files together = 70 pass 0 fail; bun test scratch-writer-isolation -t 'apply-change-routes.test.ts routes scratch' = 1 pass; bun run hooks:typecheck clean; AKROGON_BASE=ee8255d11184f58ff7ba9fcd0214b4103454a0eb bun run hooks:parity = 23 pass; bun run contracts:verify = ok (pre-existing warnings only)
Known limitations: none
Unverified criteria: none
