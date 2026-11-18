# Implementation report: parallel-test-isolation

Pass: implement, slot A. Serial-solo shape aside, this is a resumed pass: the leaf is test-only, so plan.synthesis had already applied and committed the three units with green proofs on head `442a622a19a4b5b56b66c7017b1a21a5df6eb760`. This pass refreshed the branch, verified the committed head, and recorded the result.

## Base and head

- Base: `f215ed5e3c145fa6cd594dda9adf1984365fa99d` (AKROGON_BASE; `origin/main` at same commit — refresh fetched, main is an ancestor of HEAD, no rebase needed).
- Head: `442a622a19a4b5b56b66c7017b1a21a5df6eb760` on `parallel-test-isolation`.

## Changed files and reasons

All in `442a622a1`, per plan D1–D3 (locked design O1, test-only):

- `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` — criterion 5 asserts `hitsFor("/challenge") === 0` instead of `dilutorHits` empty, so stray requests to other paths on the shared loopback server no longer fail the dev_source case while a request to `/challenge` still does.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — c3 receiver counts only `pathname === "/probe"`, so stray loopback traffic no longer fails the WebSocket case while a handshake to `/probe` still does.
- `package.json` — `test:satellite-network-plan` gained `--timeout=30000`, matching peer units (cases with explicit `{ timeout: }` options keep theirs).

Commit trailers: one-line `Test-Change:` citations for both `.test.ts` paths (verified emitted by `%(trailers:key=Test-Change,valueonly,unfold)`); `package.json` is not a test path under `testFile()`.

## Criterion proofs

- Criterion 1 → `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — green, 332 pass / 0 fail, 35.78 s wall, run at planning on the pre-commit working tree identical to `442a622a1`. Log: `check-c1-proof-1794880561301-2815843.log`. Demonstrations: temporary stray `/` fetch green (`check-c1-stray-green`), temporary `/challenge` fetch red `Expected: 0, Received: 1` (`check-c1-path-red`), injections removed before commit.
- Criterion 2 → `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` — green, 20 pass / 0 fail, 71.95 s wall, same head. Log: `check-c2-proof-1794880652936-2844537.log`. Demonstrations: stray `/` green (`check-c2-stray-green`), `/probe` red `requests: 1` (`check-c2-path-red`), removed before commit.
- Criterion 3 → `bun run test:satellite-network-plan` — green, 286 pass / 0 fail, 87.52 s wall, same head including `about identity titles > criterion 1`. Log: `check-c3-proof-1794880766703-2857311.log`. Demonstrations: temp `timeout-demo.test.ts` (7 s sleep) red `timed out after 5000ms` without the flag (`check-c3-default-red`), green at 7001 ms under `--timeout=30000` (`check-c3-flag-green`), file deleted before commit.

## Checks

- `akrogon verify` on `442a622a19` — **green** (runs `cheap`: install, own-modules, `framework:verify:cheap` on a fresh checkout). Receipt written by the command.
- No `merge_checks` run here (merge turn owns them).

## Environment / grants / blockers

None. `env_names: []`, no `Missing:` lines, no grants consumed, no paid or live operations.

## Known limitations / unverified criteria

None. All three done-criteria proven on this head. The stray-traffic demonstrations simulate the flake's mechanism with an in-process fetch reaching the same loopback server; the real stray caller (F4: traffic from parallel processes on reused ephemeral ports) is untouched by design, and the asserts no longer depend on it.
