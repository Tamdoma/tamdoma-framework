# Review A: unit-runtime

- Base: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` (post-refresh AKROGON_BASE)
- Reviewed head: `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`
- Diff: 4 files — `scripts/run-schedule-install.ts`, `subroutines/phases/schedule-install.md`, `test/schedule-install.test.ts`, `test/unit-runtime-proof.ts` (new)

## Evidence read

- `plan.md` (D1–D9, serial-solo waves), `design.md` Taken 1–6, `implementation/report.md`.
- `check criterion-tests: 0 check-criterion-tests-1792275619703-3492185.log` — 26/26 on head.
- `check live-unit-proof: 0 check-live-unit-proof-1792275622556-3492425.log` — disposable units under a path holding space, `%`, `"`, `$`, `#`, `+` started with byte-exact argv and cwd; `systemctl show -p Environment` returned the captured PATH; `env -i` children resolved bun/node/python3/git through `childEnv`; pinned wrangler 4.143.1 exited 127 on a node-less PATH.
- `check doc-procedure: 0` — re-run sentence and checks-first order present in the procedure.
- `akrogon verify` → `verify leaf 6e9ad8be2: green` (`check-cheap-1792275653257-3492843.log`).
- `git log` trailers: `Test-Change:` present for both touched test files, citing Taken 1–3, criterion 4, and observed live output.
- No residue: worktree clean, no `unit-runtime-*` units under `/run/user/1000/systemd/user`, no proof scratch left.

## Criteria trace

1. Exact argv + cwd under hostile paths — proven live (log above), not just rendered-string tests.
2. `Environment="PATH=..."` round-trips manager→service→`env -i` child→`childEnv`; wrangler 127 reproduced — proven live.
3. Backslash refusal zero-calls; missing-tool refusal names tool with zero writes — faked-exec tests assert calls[] and writes[] emptiness.
4. Zero `enable --now` and zero `disable` on either service-check failure; happy path runs checks strictly before enables — sequence test covers.
5. Doc line 40 states re-run before old-checkout removal; step 5 states the no-disable rule.

## Findings

- N1 (Nit): `checkUnitTools` runs `which <tool>` through `deps.exec`; a host without `which` would see a refusal naming the first tool rather than `which` itself. Deferred: the procedure targets hosts shipping util-linux (`/usr/bin/which` present here, systemd 262, Arch). Promotes to Fix if a target host without `which` appears.
- No doc/index drift: `SKILL.md` shows only the unchanged invocation line; no AREA.md touched; no lesson claimed or invalidated.

## Verdict

`nits` — all five done-criteria carry green proof on the reviewed head; the only open item is N1.
