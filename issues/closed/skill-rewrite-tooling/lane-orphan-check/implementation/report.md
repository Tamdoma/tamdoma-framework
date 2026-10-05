# Implementation report: lane-orphan-check

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` · Head: `d87137bd2` (cherry-picked worker commit `342c004e`)

## Changed files and reasons

- `.claude/hooks/scripts/scan-skill-shape.ts` — new blocking `cross_skill_lane_orphan` finding kind; `crossSkillAdjacentText` returns joined text plus line segments; new `analyzeCrossSkillLane` collects unfenced sentence occurrences, directive spans, claim pass and orphan target recovery (reverse candidate scan over the candidate's own forward span, table-cell bound, no next-directive bound); `checkCrossSkillLane` reuses the analysis; new export `crossSkillCalls(skill, root): CrossSkillCall[]` returning rows `{source,target,file,verb,args}` in file order.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — T34 rewritten (standalone unfenced sentence is now a blocking orphan; fenced directive stays clean); added T52–T56 orphan findings and T57–T60 `crossSkillCalls` rows.
- `implementation/brief-1.md`, `implementation/scan-before.json`, `implementation/scan-after.json` — leaf artifacts (this folder, not the worktree).

## Done-criterion evidence

1. **Orphan lane sentence -> blocking finding + exit 1, fail-first.** Worker ran the new tests against the pre-change scanner: 8 fail (T34, T52, T53, T54, T57–T60), 60 pass. After the change: 68 pass / 0 fail. T52 (`Call` verb, sentence orphan), T53 (verb-less paragraph, following-block sentence), T54 (targetless), T34 (standalone), T55 (verb without sentence stays clean), T56 (fenced sentence clean).
2. **No new finding on today's skills.** `scan-before.json` vs `scan-after.json` (both exit 0): identical after excluding `elapsed_ms`. `diff` produced no output; evidence files in this folder. T-LIVE also asserts exit 0.
3. **`crossSkillCalls` rows.** T57 asserts `Invoke`/`stage_1`, `Invoke`/`stage_2` (action-change isolated), `Call`/`stage_1` orphan (verb-change isolated), verb-less preceding-block orphan — four rows in file order with `args` = `with action \`stage_N\`.'`. T58: table cell boundary leaves `target:''`. T59: fenced sentence yields no row. T60: no-call skill yields `[]`. Deliberate break: skipping orphan rows turned T57 red; restored, re-green.

## Commands run

| Command | Result | Size |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` | 68 pass / 0 fail (355 ms) | seconds |
| `bun .claude/hooks/scripts/scan-skill-shape.ts --json` (before + after) | exit 0 both; diff identical except `elapsed_ms` | seconds |
| `AKROGON_BASE=852bf22ef... bun run hooks:parity` | 17 pass / 0 fail | seconds |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio subroutines) | seconds |
| `bun run hooks:selftest` | 2181 pass / 0 fail across 144 files | minutes (113.68 s wall) |
| `bun run hooks:typecheck` | clean, no output | seconds |

## Known limitations

- A reworded call with NO lane sentence stays invisible — contract protects the sentence, not arbitrary prose (recorded in plan.md).
- `skill-shape-contract.md#cross-skill-lane-annotation` does not state the orphan obligation — outside owned paths, follow-up seed.
- Orphan `target` is best-effort recovery via the nearest covering backticked name, not proof of a call.

## Unverified criteria

None.

## check.fix — merge-check repair (2026-10-05)

Finding: `bun run framework:verify` exited 2 at merge — `markdown-it` module missing (`skills:typecheck`, `test:render-satellite` and five consumers) because the lane worktree had no `node_modules`.

Repair: `bun install --frozen-lockfile` in the worktree (599 packages, 482 ms). No code changed; head stays `d87137bd2`.

Proof: `bun run framework:verify` rerun end-to-end — `framework:verify:fast` and `framework:verify:core` both completed, `framework:verify:core` Done in 1882.55 s, zero `Exited with code` nonzero lines, exit 0 overall. Full log: `$TMPDIR/lane-orphan-verify/framework-verify.log`.
