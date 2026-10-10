# Implementation report: verify-lanes

Base: `9a2eaadc1`. Head: `3d66c040b` (unchanged by check.fix; both handed Fixes were artifact-only, before/after commits identical). Delegation failed (both wave-1 workers spawned without filesystem tools; transcripts in session dir, `sa-1`/`sa-2` returns pasted in the pass log), so A implemented inline in plan wave order. The four sub-briefs are retained at `implementation/brief-1.md` through `brief-4.md`.

## Changed files and reasons

- `package.json` (`764de03fb`): `framework:verify:core` is now `bun run --parallel --no-exit-on-error` over the four heavies plus new `framework:verify:rest` (127 members = base 131 minus 4, base order, derived programmatically with set-arithmetic proof). `framework:verify`/`fast` untouched.
- `.claude/hooks/tests/verify-aliases.test.ts` (`6b62756a3`): lane-union/each-once/heavies-direct test, parallel failure-reporting fixture test, emdash same-lane order test. No existing expectation changed.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` (`3d66c040b`): the `verify-script-graph` core test pinned sequential/no-parallel; the brief's What section mandates parallel core with a `framework:verify:rest` member, so the runner assertion now pins parallel lanes and the self-invocation guard uses exact-token match (rest is a legal member). No other expectation changed.
- `.claude/hooks/checksums.json` (same commits): surgical refresh of the two touched test entries via exported `generateChecksum` only.

## Done-criteria proof

- C1: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` → 8 pass, 0 fail. Lane test red on unlaned base (127 extra members) before the split; deliberate break (heavy token appended to rest) red with `test:render-satellite via test:render-satellite, framework:verify:rest`, reverted.
- C2: same file, parallel fixture test green (exit non-zero, both failing names shown, post-failure scripts ran).
- C3: same file, emdash test green (both scripts in rest, kit before e2e, install segment before unit); red on unlaned base (rest missing).
- C4: replacement run 2 is the complete record (run 1 retained as `full-verify-run1-superseded.log`, incomplete: no captured status). Run 2 on head `3d66c040b`: exit status 0 kept in `run2-exit.status` immediately after the foreground whole invocation; wall 683 s epoch-measured (`run2-start-epoch`/`run2-end-epoch`), 2026-10-08T15:12:47Z start load 3.10/3.04/4.79 with 39 agent procs, 15:24:17Z end load 5.52/6.37/5.73 with 39 (`pgrep -c -f 'pi --model|codex -m|claude --model'`). Lanes: fast 162.17 s, render 521.11 s, variant-review 503.43 s, rest 480.87 s, cf-deploy 439.50 s, audit 135.67 s; core 521.11 s. 683 s vs ~31 min baseline: speed met, not near baseline. Runtime provenance: launcher `/usr/bin/bun` 1.4.2; nested scripts resolve `node_modules/.bin/bun` 1.4.3 (devDep pin `bun@1.4.2-canary.20261007.1`, banner v1.4.3-canary.1) because `bun run` prepends `node_modules/.bin` to child PATH (proven with a scratch `which bun` probe). Raw log: `implementation/full-verify.log` (run 2). Ranking: `implementation/per-script-times.md` regenerated from run 2 (141 top-level + 14 nested). Run 1 numbers for reference: wall 637 s, lanes rest 515.29 / variant-review 507.23 / cf-deploy 438.20 / render 428.04 / audit 128.52 / fast 116.35, exit inferred only.
- C5: `implementation/overlap.md` rewritten from the full 139-leaf inventory (all 153 invoked refs resolved, per-root precise writer greps, repo-wide `.temp` safety net); no fixed path is written by two lanes, no suite fix needed. Heavy fixed roots: `.temp/variant-geometry/`, `.temp/render-sites-tests/`, `.temp/frozen-tight-list/`, `.temp/homepage-variant-process/rendered-variant-review/`, `.temp/test-audit-satellite-network/`, `.claude/skills/_enum-inventory-synthetic/` (transient, scan-invisible). Rest: 28 fixed roots/groups enumerated with evidence pointers.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` → 8/8 green (44 ms).
- `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → 23/23 green.
- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` → 8/8 green (consumer).
- `test_changed` (parity + contracts:verify, AKROGON_BASE set) → green on final head (contracts warns in backlink skill files are pre-existing, untouched by this leaf).
- `hooks:selftest` → 2499 pass, 2 todo, 0 fail, 102.97 s wall (first run caught the graph-assertion red, fixed in `3d66c040b`, rerun green).
- `bun run framework:verify` → exit 0, 637 s wall (the C4 evidence run; artifacts above).

## Check.fix repairs (2026-10-08, handed F1/F2, no code change)

- F1 (missing captured exit status + provenance): ran the replacement whole run above with sidecar-captured status; investigated the 1.4.2/1.4.3 split to the repo-pinned nested bun with a mechanism proof. Before/after commits: `3d66c040b`/`3d66c040b`.
- F2 (incomplete fixed-write enumeration): completed the inventory as described in C5; all of B's initial examples plus scope-check pointers verified and included; comparison rerun, no collision, no suite fix. Before/after commits: `3d66c040b`/`3d66c040b`.
- Post-repair proof: `test_changed` green, `hooks:selftest` 2499 pass / 0 fail (148.05 s wall, includes the alias and graph assertions), run 2 exit 0 with 141/141 ranked scripts. No `merge_checks` run (merge runs them).

## Slow-run record

In-branch fixes before the run: the graph-assertion repair (`3d66c040b`, test-only). Reused stages: none (single whole run on the final head). Blocked checks: none. The run was atomic with no resume; one continuous invocation.

## Limitations and unverified criteria

- Open limitation (from plan): the overlap list is point-in-time static evidence, not an enforced gate; the timing is a single sample under uncontrolled shared-host load (35→37 agent procs).
- Verify-pile-rules had not landed (its four names present in the base core list); per D11 the membership came from the unlaned base and no rebase was needed.
- Untracked `__pycache__` debris from the full run was deleted; the lane tree is clean. No unverified criteria.
