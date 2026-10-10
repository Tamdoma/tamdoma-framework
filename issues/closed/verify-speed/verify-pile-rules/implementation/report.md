# Implementation report: verify-pile-rules

Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`
Head: `aedd90176` (3 units: U1 `97b58a6c0`, U2 `04c7507cc`, U3 `a6b0cc552`, plus empty trailer-only commit `aedd90176` citing the removed `.otf` fixture per the phase gate)
Mode: inline fallback. Delegation failed twice: all 6 worker subagents (sa-1..sa-6) ended within seconds reporting no shell or file tools, with zero tool calls. Transcripts under `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-verify-pile-rules-u{1,2,3}--/`. A implemented the plan's three wave-1 units directly in the lane, in listed order. Worker worktrees were created, never used, and removed.

## Changed files and reasons

- `package.json`: removed the four D1 names from `framework:verify:core`; removed the redundant explicit-file fourth segment from `test:variant-review` (fifth double-run, see below). Script entries kept.
- `.claude/hooks/tests/verify-aliases.test.ts`: pure `bun test` arg expansion plus worktree/base tree access; new once-per-file assertion; closure test rewritten from script names to expanded test files with name closure kept for non-`bun test` steps; two fixture-driven negative tests.
- `.claude/hooks/checksums.json`: full regeneration per repo practice (file is generated). Only `tests/verify-aliases.test.ts` is this leaf's touch; the regen also refreshed 9 hashes stale at base and added 2 keys untracked at base. Verified the touched entry matches the live file; other diffs are hash refreshes plus walk-order noise.
- `.claude/guides/testing.md` (new), `docs/reference-index.md` (Guides line): the cheaper-proof rule and its index link.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/disallowed-assets.mjs` (new): byte-moved `DISALLOWED_ASSET_EXT` plus `disallowedFiles`.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`: imports the sibling module, drops local copies and dead `extname` import, removes the `otf-asset` case.
- `.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts` (new): filesystem-level proof.
- Deleted `test/variant-review-fixtures/otf-asset/` (2 files).

## Fifth double-run (plan Implementation notes, for review)

The new guard found `refine-freshness.test.ts` under both `test:variant-plan` (dir run) and `test:variant-review` (explicit file). Brief criterion 1 names four files; the live tree had five. Fixed the same way the design prescribes for criterion 1 (broad folder script keeps the file): dropped the explicit-file segment from the `test:variant-review` body. No exception list added.

## Commands run with results

All with `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Full logs in `implementation/logs/`.

- `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` on the unfixed tree: 6 pass, 2 fail. The conflicts test named exactly the 5 double-runs (4 brief files plus `refine-freshness.test.ts: test:variant-plan, test:variant-review`); the closure failure was `ENOBUFS` on whole-tree `git ls-tree` under Bun's `spawnSync`, fixed with `maxBuffer` (`u1-red.log`, `u1-red2.log`).
- Same file after the fix: 8 pass, 0 fail (`u1-green.log`).
- Planted drop (`test:satellite-content` removed from core): closure test failed naming 20 orphaned files including `prepare-briefs-live-plan.test.ts`; reverted to 8 pass (`u1-drop-red.log`).
- Four standalone scripts: all exit 0 (`u1-standalone-*.log`).
- New test before the module existed: exit 1, module-not-found (`u3-red-missing.log`); after extraction: 3 pass (`u3-green.log`); planted break (dropped `.otf` from the set): 2 fail, 1 pass (`u3-break-red.log`); reverted: 3 pass.
- `bun run test:variant-review`: exit 0, 472 s wall. 15 self-test cases pass, no `otf-asset` line (`u3-variant-review.log`).
- `bun run test:audit-design-impeccable`: exit 0. Fixture runner PASS lines plus 5 tests across 2 files including the new test (`u3-audit.log`).
- `bun run hooks:selftest` at HEAD: exit 0, 110 s wall. 2499 pass, 2 todo, 0 fail across 175 files (`final-selftest.log`).
- `bun run hooks:parity` and `bun run contracts:verify` after each unit and at HEAD: all exit 0 (`u1/u2/u3-parity.log`, `u1/u2/u3-contracts.log`; contracts warns are pre-existing backlink-portfolio advisories).
- `bun run lint`: exit 0, warnings/infos only (`final-lint.log`).
- Doc check: no `.md` under `.claude/` or `docs/` references `refine-freshness.test.ts`, the `test:variant-review` body, or `otf-asset`; no SKILL.md or AREA.md change needed. `grep -rn otf-asset` over the skill finds nothing.

## Done-criteria to evidence

- C1: composition grep (each of the four names occurs exactly once, in its own entry; none in `framework:verify:core`) plus the four standalone exit-0 runs plus the green conflicts/closure tests.
- C2: `u1-red2.log` (live red naming file and both scripts) plus the fixture test `conflict detector names the file and both covering scripts`, green in `u1-green.log`.
- C3: `u1-drop-red.log` (live red naming orphaned files) plus the fixture test `expansion finds bun test after && and reports files a dropped script orphaned`, green in `u1-green.log`.
- C4: grep output showing both rule clauses in `.claude/guides/testing.md` and the Guides-line link.
- C5: `u3-break-red.log` (red on broken extension check) plus `u3-green.log`, `u3-variant-review.log` (15 cases, no `otf-asset`), and `u3-audit.log` (new test picked up by the existing dir run).

## Known limitations

- The once-per-file check covers `bun test` path args of core scripts only. Fast-vs-core double coverage (`csp-spine.test.ts` under `hooks:selftest` and `test:csp-spine`) and non-`bun test` runners keep the old behavior by design (plan D3 scope note).
- Dir expansion matches `*.test.*`, `*.spec.*`, `*_test.*` by name, not Bun's exact discovery rules (marked with a `ponytail:` comment in the test).
- No whole `framework:verify` run: no done-criterion names a whole-suite gate, so per the plan only leaf tests plus `checks` commands were run. `merge_checks` stay for merge.

## Unverified criteria

None. Every done-criterion has passing proof above.
