# Review B — remaining-module-tests

Base: `28912c0b5` · Reviewed head: `d34590c42` · Verdict: **nits**

## Verification evidence

- `bun run hooks:selftest`: 1469 pass / 0 fail, 102 files (ran by B).
- `bun run hooks:parity`: 35/35. `bun run contracts:verify`: ok (pre-existing warnings).
- `bun run hooks:verify`: green after `bun install` in worktree (tsc was missing; env issue, not diff).
- Diff scope: only `.claude/hooks/tests/**` + `checksums.json`. Zero hook source edits.
- Criterion 5 spot-check: no `process.chdir`; all `process.exit` hits are inside spawned probe strings or assertion literals; checkout-cwd spawns are the guard script (contract under test) and a non-hook helper — allowed.
- File count: 112 → 102 test files; mapping + counts logged in `implementation/leaf-log.md`.

## Findings

### Nits

- **N1 — Criterion-5 literal read vs landed imports.** Edited/created files import `harness/temp-project-root` and `harness/state-fixtures`, which a literal read of criterion 5 ("imports anything from `harness/` other than `resetHookState` and the preload") bans. Plan D5 adjudicated this: the ban targets deleted harness modules (`test-harness`, `asserts`); surviving helpers are the sanctioned seam — 35 test files including pre-existing ones use them, and the merged sibling leaf does too. Recorded as Nit because the criterion text is broader than the intent; a stricter reading would make the leaf unimplementable without rewriting the helper layer.
- **N2 — `normalize-agent-canonicalization.test.ts` keeps a non-module name** while exercising only `enforcement/normalize.ts`. Justified: the filename is a documented anchor referenced by `normalize.ts`'s docstring and `framework-overview.md`; renaming requires a banned source edit. Deviates from strict D2; documented in leaf-log.
- **N3 — Non-isolated `bun test` has pre-existing cross-file env pollution** (`shared-promotion` poisons `spawn-gate`, ~17 fails). Supported runner is `--isolate` (plan D6, `hooks:selftest`), which is green. Pre-existing, not introduced.
- **N4 — Spawn-heavy kept files mostly lack explicit per-test timeouts** (pre-existing; briefs only required timeouts on edited files).

### Fixes

None. All done-criteria met under the adjudicated reading; every blocking check green; no assertion loss found (workers verified sorted test-name parity per merge; suite count consistent).

## Notes for merge

- `checksums.json` was regenerated pre-rebase; merge-issue must regenerate after rebase per criterion 4.
- Shared-owner rule (D3): if a sibling leaf later touches `paths.test.ts`, `hook-state.test.ts`, `phase-actor.test.ts`, `ensure-spec-exists.test.ts`, `validate-phase-sequence.test.ts`, or `manifest-enforcement.test.ts`, it folds into these files.
