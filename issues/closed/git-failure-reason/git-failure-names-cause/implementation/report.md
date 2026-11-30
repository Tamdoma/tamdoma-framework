# Implementation report: git-failure-names-cause

Seat: A, phase implement, serial-solo (every wave holds one unit; no workers, no sub-briefs).
Base: `39324d9017` (origin/main after refresh). Committed head: `d442e5f54bd3107ec3be7fbbd3ade913e0f31cbc`.

## Refreshes

- Opening refresh: base `650f863be5` → `39324d9017`; test commit rebased `93b34e269a` → `937c7524ed`; no conflicts; upstream between bases touched neither `run-factory-update.ts` nor the lockfile (verified by diff).
- Post-implementation refresh: branch already contained origin/main; no rebase.

## Changed files and reasons

- `.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` (new, test commit `937c7524ed`): the criterion-1 reproduction, committed red-first before product code (planning pass; base red and violation red recorded in plan.md).
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`d442e5f54b`): D1 — `gitTry` failure return gains `stderr: errText === "" ? failure.message : errText`; D2 — `gitStdoutToFile` failure return gains `err: errText === "" && res.error !== undefined ? res.error.message : errText`, the `res.error` guard keeping the design exclusion (non-zero exit without stderr or spawn error keeps an empty reason).
- `.claude/skills/admin-factory-update/SKILL.md` (`d442e5f54b`): the `## Transition` sentence — `An updater older than 01ddfdd047 (2026-09-26) cannot update itself: extract the release's .claude/skills/admin-factory-update/scripts/ folder with git show into a scratch folder and run that copy once from the repo root.`

## Proof results

### Criterion 1 — spawn failure names the step and the cause

- Command: `akrogon run-check --name spawn-error-proof -- bun ./.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` on head `d442e5f54b`.
- Result: `check spawn-error-proof: 0 implementation/check-spawn-error-proof-1795913976200-544919.log` — green. Both cases pass: the PATH-less run exits 1 with empty stdout and the stderr line carries the spawn error; the bogus-ref run keeps git's own stderr after the prefix.
- Exact after-state observed in a direct invocation (scratch consumer, PATH holding only bun): exit 1, stdout empty, stderr exactly `Failed to add tamdomasource: Executable not found in $PATH: "git"`.
- Red-first evidence: plan.md recordings — base red `check spawn-error-reason: 1` (`reason after the step prefix is empty: "Failed to add tamdomasource: "`) and violation red `check spawn-error-violation: 1` (unconditional fallback breaks `criterion-1-real-stderr-kept`).

### Criterion 2 — the Transition sentence

- Documentation with no test per the design's binding interpretation. The sentence is present in the leaf diff (`git diff origin/main...HEAD -- .claude/skills/admin-factory-update/SKILL.md`, excerpt above): it names `01ddfdd047`, `2026-09-26`, the scripts path, the `git show` extraction and the repo-root run — every element criterion 2 enumerates. Read by the reviewing seat.

### Checks

- `akrogon verify` on committed head `d442e5f54b`: `verify leaf d442e5f54bd3107ec3be7fbbd3ade913e0f31cbc: green` — setup `check-setup-1795913981260-546598.log` exit 0, cheap `check-cheap-1795914005457-546598.log` exit 0. Wall time: 27 s (sized minutes in config shape; observed seconds on this host).
- No `merge_checks` run by this seat; the land run owns them.
- No paid runs, no grants used, no env inputs (`env_names: []`); nothing blocked.

## Docs

- `SKILL.md` edited (the leaf's product).
- The plan's docs checklist named no other affected doc; the diff makes none stale (no doc names the updater failure-line format; verified by grep during planning).

## Notes and limitations

- `gitStdoutToFile`'s fallback line is proven by the reviewing seat's read, per the design's proof boundary; the criterion-1 fixture exercises only `gitTry` (through `ensureRemote`'s `remote add`). Unproven behaviorally: the three `readShippedTuples` call sites' output text on a spawn failure — same expression shape, design-accepted.
- Asymmetry recorded in plan.md and repeated here for review: `gitTry` falls back on any empty stderr (brief scope), `gitStdoutToFile` only when `res.error` is set (design exclusion); a non-zero git exit with empty stderr cannot be produced inside valid updater flows, so the difference is untestable in practice.
- `akrogon run-check` costs ~64 s of overhead per invocation on this host (measured at planning with `echo hello`); it affects wall time only, not results.
- No model-choice readings, no removed checks, no implementation-note corrections: the plan's decisions were implemented unchanged.
