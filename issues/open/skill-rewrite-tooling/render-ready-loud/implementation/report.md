# Implementation report: render-ready-loud

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` — Head: `94a4346c4` on `render-ready-loud`.

## Changed files and reasons

- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` — exported `RenderReadyTableError` (reason discriminant + path) and `standardPageSlugs(skillPath = iaSkillPath)`; reader now throws on missing marker, table not adjacent to marker (blank lines only), malformed header/separator, rows with ≠2 cells or no extractable slug after named skips, and a table yielding zero slugs. Extraction regexes, `slugify`, `taxonomyParticleViolations`, `extractRenderReadyFields` byte-identical.
- `.claude/hooks/tests/render-ready-core.test.ts` — new, 10 tests: 7 negative + 1 valid-skip case + 2 pin tests (explicit path, default path) against the literal seven-slug set.

## Commits (worker sa-2, cherry-picked)

- `de30f4c81` (from `8c6c0171d`) — export + `skillPath` param only, semantics unchanged.
- `94a4346c4` (from `48b7b90a6`) — reader fix + new test file.

No existing test files changed → no `Test-Change:` trailers required. No `issues/` paths on the branch. Worker worktree removed.

## Mismatch resolved

Worker sa-1 returned MISMATCH: `When uncertain about this page` yields a slug under locked regexes, so criterion 4's original condition could never throw. Accepted; revised criterion to `When unsure` (`implementation/mismatch-1.md`, revised `brief-1.md`). Consistent with plan D9.

## Commands run (lane, this checkout)

| Command | Result | Size observed |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` (fail-first, export-only state, worker worktree) | 3 pass / 7 fail — empty/partial Sets instead of throws (`implementation/fail-first-output.txt`) | seconds |
| same, post-fix | 10 pass / 0 fail | seconds |
| `bun run test:content-quality` before fix (HEAD `852bf22ef`) | 68 PASS / 0 FAIL, log `cq-before.log` | ~2 min wall |
| `bun run test:content-quality` after fix | identical PASS/FAIL list vs before (diff empty) | ~2 min wall |
| `bun run hooks:selftest` | 2182 pass / 0 fail (145 files) | ~114s |
| `bun run hooks:parity` | 17 pass / 0 fail | seconds |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warnings unrelated to diff) | seconds |

`merge_checks` (`bun run framework:verify`) intentionally not run — reserved for merge per protocol; brief names no whole-suite proof.

## Done-criteria → evidence

1. Named error on missing marker / missing table / unparseable row → 7 negative tests, fail-first evidence in `fail-first-output.txt`, green after fix.
2. Seven-slug pin → two pin tests asserting literal `['home','about','pricing','404','privacy','terms','contact']`.
3. Exported, path-arg, default path unchanged → pin tests cover both call shapes; `:39` call unchanged.
4. Verdicts unchanged → before/after `test:content-quality` verdict lists byte-identical.

## Known limitations

- Plan D9: a syntactically valid table missing a parseable data row returns a smaller set without error; only the pin test on the committed file detects it. Recorded, accepted in design.
- `bun run hooks:typecheck` not among configured `checks`; not run. (New test file typechecks under `hooks:selftest` execution.)

## Unverified criteria

None.

## check.fix repair — merge-check failures M1–M7 (2026-10-05)

B's `merge_checks.verify` (`bun run framework:verify`) exited 2/1 with seven red commands handed to A: `skills:typecheck`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network`, `test:satellite-content`, `test:emdash-kit` — all `Cannot find module/package 'markdown-it'` (and friends), plus fixture `EEXIST` and a cold-install inner-run failure.

Diagnosis (no code change): this leaf worktree never had `bun install` — `node_modules` was absent (verified: `ls node_modules` ENOENT while `package.json`/`bun.lock` declare the deps). Bun ran test runners from its global cache, so the implement-phase checks passed, while `tsc` typecheck, real imports, fixture symlinks into `node_modules` (M2 `EEXIST`), and the emdash cold-install test's scratch symlink of `node_modules` (M7 inner 15-fail run) all failed on the missing dir.

Repair: `bun install` in the worktree (599 packages). No commits — environment only.

Rerun evidence (all exit 0, logs under `$TMPDIR/rrl/`):

| Ref | Command | Result |
|---|---|---|
| M1 | `bun run skills:typecheck` | exit 0, no errors |
| M2 | `bun run test:render-satellite` | 145 pass / 0 fail (482s) |
| M3 | `bun run test:renderer-colour` | exit 0 |
| M4 | `bun run test:renderer-expectations` | exit 0 |
| M5 | `bun run test:audit-satellite-network` | 14 pass / 0 fail |
| M6 | `bun run test:satellite-content` | 258 pass / 0 fail |
| M7 | `bun run test:emdash-kit` | 116 pass / 0 fail |

Post-repair proofs: targeted test 12 pass / 0 fail (includes B's two separator regressions); `hooks:selftest` 2184 pass / 0 fail; `hooks:parity` 17/0; `contracts:verify` ok. Leaf diff unchanged (`94a4346c4` + B repairs `52726e6db`, `5c7274359`); `git status` clean. `framework:verify` itself not rerun — merge runs `merge_checks` at the next attempt.
