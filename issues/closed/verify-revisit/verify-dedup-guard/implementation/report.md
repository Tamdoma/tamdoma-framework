# Implementation report: verify-dedup-guard

Delegated run, wave 1, 2 workers, disjoint paths (`package.json` / `.claude/guides/testing.md`); both commits cherry-picked clean, worker worktrees removed.

## Branch state

- Base: `448d255fe1a0069d19fccc562582b290376f595e` (origin/main). Refresh: prior base `22bd7438b`, prior head `9436ef64f`; rebased onto `origin/main` cleanly before wave 1 (new head `a3aa50eb5`); second refresh at implement end: already fresh.
- Head: `b7eea741d2e48aa49b1d35cc11d55c51193200dc`.

## Changed files and reasons

- `.claude/hooks/tests/verify-aliases.test.ts` (commit `a3aa50eb5`, plan-time test commit, `Test-Change` trailer): `scriptReachCounts`/`findAliasConflicts` (per-member `bun run` token counting across cheap+core roots, naming the alias and referrers); `bunTestInvocations` replacing `bunTestPathArgs`, parsing repeatable `--path-ignore-patterns` in `=` and space forms; `expandScriptFiles` filters explicit files and directory listings via `Bun.Glob(pattern).match(cwd-relative path)`; new live tests for alias once-ness, file once-ness over the union closure, selftest spine exclusion, testing.md duty; planted-fixture tests for both detectors and all flag forms; rest-b promotion-map membership pin removed (superseded by the union property per design; variant-parity pin kept).
- `package.json` (commit `bea0170b3`, worker U1 `1f08a4b06`): `test:backlink-promotion-map` removed from `framework:verify:rest-b` (kept in `framework:verify:cheap`); `hooks:selftest` gained `--path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts` (cwd-relative form, matching bun's observed matching).
- `.claude/guides/testing.md` (commit `84d9a3d12`, worker U2 `78cf0a9de`): new `## Merge-cost duty` section — merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries at each merge, recording new cost or flip with its log in the merge report.
- `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` (commit `b7eea741d`, `Test-Change` trailer): `smoke-promotion.ts is deleted and its package lane replaced` re-pinned from `framework:verify:rest-b` membership to `framework:verify:cheap` membership — criterion 1 moves the once-run copy to cheap; the unchecked-at-merge guard meaning is unchanged. Cited brief outcome: criterion 1. This was a cheap-stage failure with cause in the leaf's diff (the worker's rest-b removal), so A repaired the stale assertion under the cited-outcome rule, not a retry/known-red case.

## Commands run

- `akrogon run-check --name dedup-tests-red -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` on `a3aa50eb5` pre-fix → `check dedup-tests-red: 1` (`implementation/check-dedup-tests-red-1792865530056-1145834.log`), 4 intended reds naming both live duplicates; rerun after rebase `check dedup-tests-red-postrebase: 1` (`check-dedup-tests-red-postrebase-1792865593453-1276720.log`), same 4.
- U1 targeted: `check u1-dedup: 1` — its 3 named tests pass; the `testing.md` test still red (sibling unit's scope).
- Post-pick: `check post-pick-u1: 1` (only `testing.md` red), `check post-pick-u2: 0` — **27 pass, 0 fail** on `84d9a3d12`.
- `check promotion-map-fix: 0` — 4 pass on the re-pinned test.
- `akrogon verify` on `84d9a3d12` → `verify cheap: 1` (`check-cheap-1792865832612-1726626.log`): `test:backlink-promotion-map` red on the stale rest-b pin (repaired); lint lines are biome warnings, command exited 0 ("Done in 1.69s").
- `akrogon verify` on `b7eea741d` → `verify cheap: 0` (`check-cheap-1792865915826-1834074.log`) — **leaf green**.

## Done-criteria

1. Each of `test:backlink-promotion-map` / `test:backlink-audit-spine` runs once per `framework:verify`, cheap copies kept, selftest reaches the spine only via its ignore pattern — proven by `verify-aliases.test.ts` green (`post-pick-u2`, `b7eea741d`) plus the cheap stage running each alias once (`check-cheap-…-1834074.log`).
2. verify-aliases turns red naming the duplicate on planted second reaches; expansion honors the ignore pattern; reads package.json + test dirs; no lane pins — proven by the fixture tests (`alias conflict detector names the twice-reached script`, `file conflict detector … two stage roots`, `expansion honours --path-ignore-patterns`, `expansion finds bun test after && …`) plus the live reds recorded at planning naming `test:backlink-promotion-map` and the spine file.
3. `testing.md` states the merge-owner duty — `## Merge-cost duty` section; proven by `testing.md assigns the merge owner a run-cost and flaky duty` green.

## check.fix — F1 (prose-wording gate)

B's only Fix, handed to A as a test-expectation correction + proof-command correction.

- Removed `testing.md assigns the merge owner a run-cost and flaky duty` from `verify-aliases.test.ts` (commit `a69482033`, `Test-Change` trailer): the test gated merge on four prose substrings; check-issue prohibits wording tests because a synonymous rewrite fails while preserving the duty.
- Proof-command correction for C3 (per `plan.synthesis` rule): old command `bun test ./.claude/hooks/tests/verify-aliases.test.ts` (the substring test within), new proof is direct review of `.claude/guides/testing.md` at the reviewed head — the criterion is a documented-duty statement, so the reviewer is the runner; equivalence guard: the same criterion result is observed (duty present beside Cheaper-proof, naming merge owner, slowest scripts, `akrogon flaky`, merge report); a deliberate break (duty removed or garbled) fails review. Reviewed head evidence: B's own read confirmed the paragraph satisfies criterion 3.
- Rerun: `check checkfix-dedup: 0` — 26/26 in `verify-aliases.test.ts` on `a69482033`; `akrogon verify` green on `a69482033` (`check-cheap-1792866144810-1929704.log`).
- Head moved `b7eea741d` → `a69482033`, same base `448d255fe`.

## check.fix — merge rejection rerun (2026-10-24/25)

- Rejected merge run (B): head `a69482033`, base `448d255fe`; recorded command `akrogon run-check --name 'verify' -- sh -c 'flock … bun run framework:verify'` — core red on broad load flakes; known-red compare `verify known-red a69482033: fail` (head failures exceeded base's).
- A's pass: rebased onto `afca4ad38` (new base; head `fa0b7c22c`); `check dedup-postrebase2: 0` (26/26) and leaf-scope `akrogon verify` green (`check-cheap-1792881058854-2794881.log`).
- Reproducing-command reruns of the rejected command on the rebased head:
  - `check verify: 1` `check-verify-1792880864701-1379442.log` — one failure: `satellite-live-replay-cases.test.ts` `(unnamed)` beforeEach/afterEach timeout 36.7 s in suite.
  - retry `check verify: 1` `check-verify-1792881410434-2802479.log` — `test:meta-content-coverage` red inside suite (srcset image not recorded + scroll-0 evidence).
  - rerun `check verify: 1` `check-verify-1792881903684-3033278.log` on a quiet host (load ~3, no other suites) — same `satellite-live-replay-cases` `(unnamed)` hook timeout 43.5 s; that failure also appears on B's base run (`check-verify-1792871729468-3480830.log`) and in `akrogon flaky` (12× `(unnamed)`).
- Narrow repros, all green on `fa0b7c22c`: `check replay-cases-narrow: 0` (8/8 in `satellite-live-replay-cases.test.ts`), `check storefront-evidence-narrow: 0` (9/9), `check meta-content-repro: 0` (69/69 alias run).
- Disposition after investigation: the recurring `(unnamed)` hook timeout in `satellite-live-replay-cases.test.ts` was not an unnamed defect — every named test in the file passed (66.5 s, 102.7 s for `print-plan` under load); the failure was the file's `afterAll` `rmSync` on a `print-plan` scratch holding a git archive + copyfile-installed node_modules exceeding bun's default 5 s hook timeout under parallel core — the same mechanism commit `965b2b47c` repaired in `spaced-checkout.test.ts`. The `meta-content-coverage` red was a one-off load flake that never recurred.
- Repair (commit `c269611a2`, `Test-Change` trailer): `afterAll` gains `{ timeout: 120000 }`, budgeting real cleanup like the tests that produced it; no expectation changed, no quarantine, no timeout on the test itself. Scope note: the defect blocked this leaf's merge gate and is a test-infra repair, not a fixture-flakes criterion.
- Green rerun of the rejected command: `check verify: 0` `check-verify-1792882864868-362355.log` on head `c269611a2`, base `afca4ad38` — `verify-stage framework:verify:cheap exit_code=0`, `verify-stage framework:verify:core wall_time=281.6s exit_code=0`. Targeted: `check replay-cases-timeoutfix2: 0` (8/8). Leaf checks: `akrogon verify` green on `c269611a2` (`check-cheap-1792882902401-609463.log`).

## check.repair — F3 (2026-10-25)

- Current head: `a0d51d5ccb7757d64aa22682273c4d97642f0da4`, base unchanged at `afca4ad3864fc055eeaa7b9bd43eb5443bd82abe`.
- Root cause: `--print-plan` created an ephemeral replay consumer and left it in TMPDIR after printing. The test's afterAll therefore deleted the entire archived checkout and installed dependencies. The earlier repair allowed that retained work more time rather than releasing the consumer at its owner.
- Reproduction commit `52a77b152`: adds one absence assertion to the existing real print-plan CLI case, preserving every existing expectation. `check f3-retained-consumer-red: 1` (`implementation/check-f3-retained-consumer-red-1792883034274-624380.log`), 7 pass / 1 fail, names the retained `satellite-live-replay-plan-*` directory.
- Fix commit `a0d51d5cc`: the driver releases its print-plan scratch in finally on success or failure. The test retains no consumer after the CLI returns and restores the original default afterAll timeout. The runtime archive/install behavior and functional assertions are unchanged. This removes the retained fixture from teardown rather than retaining the 120-second budget. It also releases the temporary consumer for ordinary CLI callers.
- `check f3-retained-consumer-green: 0` (`implementation/check-f3-retained-consumer-green-1792883061135-626153.log`): 8/8 cases pass on the fixed committed head, including filesystem absence through the caller's TMPDIR listing.
- `check f3-regression-checks: 0` (`implementation/check-f3-regression-checks-1792883075962-627493.log`): 50/50 cases pass across verify-aliases, satellite-replay-consumer and satellite-live-replay-batch-phase. Configured locked setup precedes both targeted commands.
- `akrogon verify`: `verify cheap: 0` (`implementation/check-cheap-1792883102126-627858.log`), `verify leaf a0d51d5ccb7757d64aa22682273c4d97642f0da4: green`.
- B did not run merge_checks during check.repair. The earlier full-suite green belongs to `c269611a2`; merge must verify the new head. No new model-facing inputs, outside calls or grants are involved.

## Known limitations / unverified criteria

- `--path-ignore-patterns` matching is approximated by `Bun.Glob(pattern).match` on cwd-relative paths; verified against `bun test` on this host for `name`, `dir/name`, `**` forms. A pattern form bun treats differently (e.g. character classes divergence) would be missed — same ponytail ceiling the file already documents for name matching.
- The dedup check claims nothing about nested subprocess work (per lanes-and-guard 2a).
- None unverified; no env, outside calls or paid stages involved.
