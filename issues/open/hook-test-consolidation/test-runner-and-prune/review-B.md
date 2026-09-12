# Review B: test-runner-and-prune

Base: 89113b053b92e7cd62b27e17f4d340370c56c9bc (handoff-contract-slim tip)
Head: f792bb784 (145 files, +5560/−8835)

## Verification evidence

- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 pass, 0 fail, exit 0.
- `bun run contracts:verify` → `contracts: ok`, exit 0.
- `bun run hooks:selftest` → 1430 pass, 0 fail, 107 files, exit 0.
- Greps: zero `harness/test-harness`/`harness/asserts` imports; zero `process.chdir`; all `process.exit` hits are inside spawned-probe strings or source-text assertions (declared-output-window, resume-state-contract, root-state-guard, hook-runtime-overhead); `test-harness.ts`/`asserts.ts` absent; zero `test-*.ts` files; zero `*.test.ts` under `fixtures/`.
- `package.json`: `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests`; `hooks:parity` = `bun test --isolate ./.claude/hooks/tests/enforcement-parity.test.ts`; `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts` absent; `hooks:verify:core`/`framework:verify:core` cleaned; no script names an individual hook test file except `hooks:parity`.
- `harness/index.ts` exports `resetHookState()` → `invalidateCache()` + `resetState()`; `git-signal-queue` uses it in `beforeEach`.
- `run-hook.ts` `cwd?: string` option added and used by the 4 ex-chdir files.
- `git-messages.test.ts`: exactly the 2 dead `buildAgentCommitMessage` cases dropped (name-level diff confirms); 21 tests remain.
- Sole-coverage files pass isolated: lock-ownership, parallel-tracker, gates, checkpoint-gate, git-messages, git-signal-queue → 78 pass, 0 fail.
- `checksums.json` fresh: regeneration diff is timestamp + ordering only.
- AREA.md: 32 lines, Commands/Key files/Non-obvious patterns/See also sections; all 13 named paths exist from repo root.
- Docs sweep confirmed: README.md, validation.md rows 48–53, framework-overview.md ~253/~542, parallel.md ~531/559, normalize.ts:112, extension.md:8 all reference new names/`bun test`.
- `bun run test:integrations` → 217 pass, 1 fail = the recorded lens-closure-proof baseline only.

## Findings

- F1 (not a leaf defect): `bun run hooks:verify` fails at `hooks:typecheck` on `issues/.scripts/lifecycle/run-status-boundaries.ts:204` — `{ maxAliases: 0 }` passed to js-yaml `load()`; `@types/js-yaml` rejects it, js-yaml 4.x never implemented it (dead code). Confirmed failing on the clean base. The leaf verified the one-line fix green, then reverted it because `requireCodeOnly` forbids `issues/` changes on a leaf branch. The fix must land on main separately. Not chargeable to this leaf: the defect predates it, sits outside its owned surfaces, and cannot be fixed inside the lifecycle.

## Verdict

ready — all acceptance criteria hold; the only red command is a pre-existing main defect outside leaf scope.
