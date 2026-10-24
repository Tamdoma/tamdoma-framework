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

## Known limitations / unverified criteria

- `--path-ignore-patterns` matching is approximated by `Bun.Glob(pattern).match` on cwd-relative paths; verified against `bun test` on this host for `name`, `dir/name`, `**` forms. A pattern form bun treats differently (e.g. character classes divergence) would be missed — same ponytail ceiling the file already documents for name matching.
- The dedup check claims nothing about nested subprocess work (per lanes-and-guard 2a).
- None unverified; no env, outside calls or paid stages involved.
