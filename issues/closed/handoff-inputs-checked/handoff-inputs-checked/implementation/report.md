# Implementation report: handoff-inputs-checked

Slot A, delegated run, one wave of 3 workers. Base `79ddb36cf2` (AKROGON_BASE, branch already at origin/main tip; refresh was a no-op). Committed head `c8f10a372b`.

## Worker returns (folded)

- **U1** `7f6f797873` (worker commit `bc464076`): `.claude/hooks/validation/validate-handoff-schema.ts` — anchored `filled-by-orchestrator` pattern in `NO_FILL_VALUE_PATTERNS`, top-level `inputs` scan in `validateHandoffSchema`, per-entry call removed from `validateManifestInput`. `check u1-schema: 0` (18 pass).
- **U2** `1f8f5921b4` (worker commit `bb5d01d9`): `SKILL.md` — all template values removed from both phase-plan YAML blocks, `client_direction` kept literal, walk-rules bullet records planner-set `variant_count`/`supplied_briefs`; `kit/quickref.md` — `deliverable_paths` lists removed. `check u2-docs: 0`.
- **U3** `c8f10a372b` (worker commit `8c5b0d1b`): `mini-blueprint-plan.md` — `test-audit-design-impeccable` block naming `inputs.phase_handoff_path` (+ optional `previous_phase_handoff_path`) in "Verify-Phase Handoffs" only. `check u3-docs: 0`.

All three worker worktrees removed after cherry-pick. Full returns: `implementation/worker-{1,2,3}-report.md`.

## Commands and proof results (on head c8f10a372b)

| Proof | Command | Result | Log |
|-------|---------|--------|-----|
| C1+C2 (validator refusals/anchoring) | `akrogon run-check --name hic-c1 -- bun test --timeout=60000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t handoff-inputs-checked` | 6 pass 0 fail | `check-hic-c1-1795358380242-1729546.log` |
| C4+C5 (docs) | `akrogon run-check --name hic-docs -- bun test --timeout=60000 ./.claude/hooks/tests/handoff-inputs-checked.test.ts` | 3 pass 0 fail | `check-hic-docs-1795358383123-1731557.log` |
| C3 replay — branch | `bun $TMPDIR/hic-scan.ts <leaf worktree>` (walks both fixture trees, validates every committed `$schema: handoff-v1` file) | scanned=3778, refused=103 | `check-hic-replay-branch-1795358421933-1776627.log` |
| C3 replay — base | same script in detached worktree at `79ddb36cf2` | scanned=3772, refused=98 | `check-hic-replay-main-1795358439072-1803191.log` |
| C3 verdict | diff of refused lists | branch superset = exactly the 5 proof fixtures under `.claude/hooks/tests/fixtures/handoff-inputs-checked/`; the other 98 refusals are identical on main (committed recordings already refused) → criterion holds | compared in report |
| Merge-suite | `akrogon verify` on `c8f10a372b` | green | verify receipt |

First `hic-replay-main` attempt failed on a cwd/CLAUDE_PROJECT_DIR checkout mismatch (`check-hic-replay-main-1795358424900-1780019.log`, `...1795358436081...log`); corrected by running the scan `cd`'d inside the base tree. No retries beyond that.

## Wall times

- `hic-replay-branch` / `hic-replay-main`: under ~1 min each (≈3.8k JSON scans per tree).
- `akrogon verify`: ran to green (last line `verify leaf c8f10a372b: green`).

## Changed files

- `.claude/hooks/validation/validate-handoff-schema.ts` — placeholder refusal over every inputs value (D1–D3).
- `.claude/skills/admin-design-mini-blueprint/SKILL.md`, `kit/quickref.md` — placeholder templates removed (D4–D5).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — audit-phase fill rule (D6).
- `.claude/hooks/tests/validate-handoff-schema.test.ts`, `handoff-inputs-checked.test.ts`, `fixtures/handoff-inputs-checked/` — plan-A test commit `e99812fff3` (unchanged by workers).

## Known limitations

- `objective`/`outputs` stay unscanned by locked design; a token planted there passes (intended).
- `unit_ids` typed as array in the manifest: a scalar token there is caught by the inputs scan before any type check — covered by the Buffalo-copy fixture which carries the scalar.
- The base replay used a detached worktree of `AKROGON_BASE` with its own `bun install`; the identical-command comparison holds because only the validator version differs between the trees.

## Unverified criteria

None. C1–C5 each carry a green proof on the committed head; C3's verdict is the recorded list diff above.

## 2026-11-22 check.fix (review-B F2)

- B's `check.repair` landed `e37da62666` (walk verify sources: `variant-planner` for `content-verify`, `variant-finalize` for `rendered-review`) and `2970aef3b7` (admission contract documents the manifest-independent placeholder refusal — also repairing A's F1).
- Handed item F2 repaired by A: the C4 case in `.claude/hooks/tests/handoff-inputs-checked.test.ts` now extracts the `For test-audit-design-impeccable, set:` block and requires `inputs.phase_handoff_path` inside it, not merely anywhere in the section.
- Red/green evidence: binding temporarily deleted from `mini-blueprint-plan.md` → `check hic-c4-fix-red: 1` (`check-hic-c4-fix-red-1795358872654-2197456.log`, test fails naming the audit block); restored → `check hic-c4-fix-green: 0` (`check-hic-c4-fix-green-1795358878955-2200422.log`). Doc file itself unchanged by the repair (`git diff` empty).
- Repair commit `9c2f0e2844` (test file only, `Test-Change:` trailer citing B's F2 and its false-positive log).
- Reruns on the repaired head `9c2f0e2844`: `check hic-docs-final: 0` (3 pass, `check-hic-docs-final-1795358891755-2205815.log`), `check hic-c1-final: 0` (6 pass, `check-hic-c1-final-1795358893786-2207154.log`), `akrogon verify` green (`check-cheap-1795358956638-2208459.log`, `verify leaf 9c2f0e2844: green`). C3 replay inputs unchanged — earlier diff evidence stands.

## 2026-11-22 check.fix (second red merge, run d9794cad)

- Scope: `check.fix` handoff after the second red `framework:verify` on merge run `d9794cad` (rejected top `1343eca2c3`, base `692d640b1b`). B's note: leaf lanes green inside the run; a completed receipt on `origin/main` `a17c7e8269` shows the same failures — independently red main.
- Refresh: rebased the seven leaf commits onto `origin/main` (first `a17c7e8269` → `eabb489e8a`, then `b9c7bef498` → `52de55557c`) with a clean three-dot diff (13 files, validator + docs + fixtures only).
- Narrowest reproducing commands on the rebased head, all green:
  - `check hic-repro-chain: 0` — the 14 failing `test:satellite-network` chain/evidence cases pass in 74.7 s (`check-hic-repro-chain-1795370399155-2892715.log`); every merge-failed case is present and passing.
  - `check hic-repro-weave: 0` — `fixture-weave-recorder-repair.test.ts` + `ia-spine.test.ts`: 189 pass covering all merge-failed hook cases (`check-hic-repro-weave-1795371838096-3281312.log`).
  - `check hic-repro-history: 0` — `verify-history-free.test.ts` incl. the 300 s merge timeout case in 106 s (`check-hic-repro-history-1795372714226-1397904.log`).
  - `check hic-repro-live: 0` — `satellite-live-replay-cases.test.ts` (print-plan case 87 s) + `capture-review.test.ts` (satellite record 118 s) (`check-hic-repro-live-1795373556714-3305308.log`).
  - `check hic-repro-driver: 0` — `driver-failure-mode.test.ts` incl. `run-effort-guard-live` (merge: 379 s/null exit; isolated: 18.6 s) (`check-hic-repro-driver-1795374268218-508243.log`).
  - `check hic-repro-emdash: 0` — emdash-kit suite 145 pass incl. the merge-unnamed failure (`check-hic-repro-emdash-1795375891344-1860098.log`).
  - `check hic-repro-paint: 0` — hero-first-paint gate incl. `simultaneous-findings` (`check-hic-repro-paint-1795376402261-177895.log`).
  - Abandoned first attempt (`test:satellite-network` whole suite) killed by harness timeout; `cleared-b67cc501-bfd7-42f4-8a82-649c7e225295.md` reads the capture pair — the same merge-failed cases were passing when killed.
- No repair commit needed: every merge-failing command passes isolated on this head; the leaf diff touches none of the failing files (nearest leaf file is `validate-handoff-schema.ts`, which the `hooks:selftest` failures never import). Failures correlate with load (the box ran concurrent `framework:verify` lanes at load ~48 during the merge runs).
- Whole-command proof: `akrogon verify` green on `52de55557c52f80f86f332edbeec4dc22ab62960` (`verify leaf 52de55557c: green`).

### Slot B evidence read-back

The rejected command was `bun run framework:verify` in merge receipt `d9794cad-b393-475e-9180-f6fea4cafd89`. Base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`, head `1343eca2c36898b8b410d5ca25e14f20792aee9f`. The kept log `check-verify-1795368802855-2102259.log` shows cheap exit 0, core exit 1, and `CHAIN_TEST_FAILED` with child exit `null` after 75s in the fixture-network replay. The history-free case exceeded 300s.

The seven completed narrow reruns above ran from the leaf root at base `a17c7e8269094bc4eb5b4bc65db38e470828f4ef`, head `eabb489e8a88b73dd734b2fae8ffafeaf65646b7`, before the second rebase. The run-check launch arguments from the session are below. The timing records show exit 0 for each.

```sh
akrogon run-check --name hic-repro-chain -- bun test --isolate --timeout=60000 ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts
akrogon run-check --name hic-repro-weave -- bun test --isolate --timeout=60000 ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts ./.claude/hooks/tests/ia-spine.test.ts
akrogon run-check --name hic-repro-history -- bun test --isolate --timeout=300000 ./.claude/hooks/tests/verify-history-free.test.ts
akrogon run-check --name hic-repro-live -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/satellite-live-replay-cases.test.ts ./.claude/hooks/tests/capture-review.test.ts
akrogon run-check --name hic-repro-driver -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/driver-failure-mode.test.ts
akrogon run-check --name hic-repro-emdash -- bun test --isolate --timeout=600000 ./.claude/skills/dev-build-astro/test/emdash-kit/
akrogon run-check --name hic-repro-paint -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js
```

The isolated commands include broader timeout settings for some cases. The original `bun run framework:verify` later completed green with its normal settings on `f71e77aeb8943943693c6b755a4e565698646337`, now landed on `origin/main` (merge receipt `09db2533-4b98-472b-b7c2-705444ecf6cd`). Its log shows the chain replay, capture, history-free and effort-runner cases passing. On the handed-off leaf head `52de55557c52f80f86f332edbeec4dc22ab62960` at base `b9c7bef498deb85a31b466c386bd13a986a584ae`, `akrogon verify` ran configured `cheap` and passed (leaf receipt `91655e56-21f8-4ed0-ad9d-4f405690af71`).

## 2026-11-22 check.fix (third red merge, run 87098d36)

- Scope: `check.fix` after `bun run framework:verify` in merge run `87098d36-e77c-490d-973f-4bb85c36857d` rejected head `a6ef8d1c2ccd094d3c9fd12444dc5090e6f86026` on base `793f363567adefdff40c47752452e49fde645ffb`. The only failing test was `the recorded-pass chain test enforces its measured deadline`. The nested replay exited 0 after about 21.5 s and the outer assertion reported `Expected: not 0` (`check-verify-1795382153156-1855171.log`). Main had raised the replay limit to 34 s, while the probe still used 15 s to compute its injected sleep of 17 s. An unrelated leaf on the same base failed identically. This leaf never changed the satellite test tree.
- Refresh: rebased onto `origin/main` `f0c8cf52def548f077d07e3b7b742e551b37d362` (`test: read the probed chain limits from one place`) to head `04dcee5789ab89ff93a27a4a57b4bf9dddc0476f`. The fix makes the test and the injected delay use the same limit.
- Reproduction: `akrogon run-check --name hic-repro-deadline -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts -t '^the recorded-pass chain test enforces its measured deadline$'` exited 0 on the rebased head above. The test passed in 36.5 s (`check-hic-repro-deadline-1795384221231-2433170.log`). B ran the same test arguments on the rejected head with label `hic-merge-chain-deadline`, which exited 1 at the same assertion (`check-hic-merge-chain-deadline-1795382822321-3015749.log`).
- No repair commit needed — the only failing command is green on the rebased head and the leaf diff is unchanged.
- Whole-command proof: `akrogon verify` green, `verify leaf 04dcee5789: green` (`check-cheap-1795384869406-3083241.log`).

## 2026-11-23 check.fix (fourth red merge, run cfc82433)

- Scope: `check.fix` after `bun run framework:verify` in merge run `cfc82433-a406-4e6f-b518-afc5934c542c` rejected head `f535f5b8680ea31da03c047e2a2bb160bbfd0274` on base `3b07152a89f49f8c7f55da4bedac2484401aaf6e`. The EmDash offer sitemap case was the only failure. The local hub did not respond within the 180 s restart deadline (`check-verify-1795391473764-1241369.log`). The case passed in a full run on the same base and failed again in isolation on the rejected head. The lead-up to the restart failure remains unconfirmed.
- Refresh: rebased onto `origin/main` `5cc9735d5820f292b0b60f5bb74136d05d66db55` to head `18ba7b82beffd33e9faab9d8cb8f4f19100e1e55`. The intervening commits leave the EmDash restart and offer-hub code unchanged, and the current main's full merge receipt `b45e27c7-0c61-4302-8b6c-8228296d618e` passed this case.
- Reproduction: `akrogon run-check --name hic-repro-offer-sitemap -- bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts -t '^a later published offer is committed to the served-route record and listed in the sitemap$'` exited 0 on the rebased head. The case passed in 47.9 s (`check-hic-repro-offer-sitemap-1795418226035-723849.log`). B ran the same test arguments on the rejected head with label `hic-merge-offer-sitemap`, which exited 1 at the restart timeout (`check-hic-merge-offer-sitemap-1795392385840-4040262.log`).
- All seven leaf patches match the rejected head's patches by range-diff. The configured leaf suite passed through `akrogon verify` on the rebased head (receipt `5a3806e8-2663-473c-8769-c8ffab6a2b7b`).
