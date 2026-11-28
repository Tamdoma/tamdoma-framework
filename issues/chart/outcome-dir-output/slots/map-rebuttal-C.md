# Map Rebuttal: outcome-dir-output (slot C)

## 1. Where slots differ #1 (K2 location) — drop K2b, catch one bug in K2a

I concede K2b (`log-facts.ts`) and accept K2a (evaluator), though not because `parseLogFacts` is text-only (`log-facts.ts` `checkContext` already reads subroutine files on disk). The real reason K2b fails is that `log-facts.ts` lacks `manifest.output_dir` and cannot rebase relative `units[].outputs` paths the way `unit-outcomes.ts` `evaluateUnits` does.

Concrete gap in K2a as written: `unit-outcomes.ts` `evaluateUnits` calls `artifactRevisionFor` both inside `domainCheck` (only for `result === 'done'`) and unconditionally afterward (for `failed`/`not_run` units). If K2a catches `EISDIR` only inside `domainCheck`, a `failed` unit listing a directory still throws `EISDIR` and drops sibling units. Handle `EISDIR` in `artifactRevisionFor` itself (returning non-file paths alongside `missing`, keeping `fileBytes` strict).

## 2. Where slots differ #2 (K1' machine errors) — reject B's `hardBreak = true` split

Disagree with keeping `hardBreak = true` for evaluator machine errors. `issues/chart/attempt-outcome-record/forks/outcome-verdict.md` (Taken 2a) locks `residue-triage.ts` `attemptEvidenceClear` (`carriesBreak`) and `hardBreakReplaced` so a same-attempt `recheck-completion` can never clear an `execution` hard break. If a transient store/permission error hits, `hardBreak = true` makes `recheck-completion` permanently unable to clear `advance-phase` even after the underlying condition is repaired, forcing a paid worker rerun when K1a's `blocked` verdict already stops progression and opens retry. Keep `hardBreak = false` for both unit defects and evaluator raises.

## 3. Missing replay bug in K1a / K1' non-break (`clearLogLeftovers` string match)

Under K1' non-break, `skill-completion.ts` `recordUnattributedFailureProblem` files a `leftover` problem with `location: dispatch.log_path`. On replay, `recordLeftoverProblems` calls `residue-triage.ts` `clearLogLeftovers(logPath)`, which tests raw string equality (`problem.location === logPath`, no `normalizeRepoRelative`). If `dispatch.log_path` and resolved `logPath` differ in leading slash (e.g. `.spec/...` vs `/.spec/...`), replay passes yet leaves that leftover unretired, keeping `advance-phase` `checkManifestRule` blocked. Normalize `clearLogLeftovers` (or match by dispatch) as part of K1.

## 4. K3b breaks `check-site-design.ts`'s silent-on-pass CLI contract

`check-site-design.ts` exits 0 with empty stdout, asserted by `check-site-design.test.ts`, `check-site-design-header-fit.test.ts`, and `check-site-design-reachability.test.ts`. Printing `outputs` unconditionally on exit 0 breaks that contract and forces test rewrites. Gate printed outputs behind an explicit flag (e.g. `--print-outputs`) that the log instructions invoke.
