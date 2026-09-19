# Review B: single-skill-factory-update

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` — Reviewed head: `281c060bf` (one commit).

## Verification evidence

- `bun run test:factory-update` — all 14 fixture files pass (run during implement; diff unchanged since).
- `bun run hooks:parity` — 17 pass. `bun run contracts:verify` — ok. `bun run hooks:selftest` — 1498 pass. `bun run skills:typecheck` / `skills:scan` / `hooks:verify-libraries` / `test:schema-version-bumps` — all pass.
- Read `run-factory-update.ts` in full, `reconcile.ts` new exports, both forward SKILL.md files, the script forward, all doc diffs, and the three hook-test diffs. No AREA.md files in the diff — the area-path check is vacuous.

## Fix

- **F1 — `--check` verdict contract documented wrong.** `admin-factory-update/SKILL.md` ("Check mode") and `.claude/docs/commands.md` say verdicts are "SAFE, AT_RISK, or NOT_DETERMINED". `SAFE` is not a verdict: `risk-scan.ts` `RiskVerdict` is `VERIFIED_CLEAR | LOCAL_DIVERGENCE | AT_RISK | NOT_DETERMINED`, and `runCheck` returns `scan.verdict` verbatim. Criterion 7 requires SKILL.md to document `--check`; it documents a value the program never prints, and criterion 2's typed verdict is what an operator reads against this text. Reproducible: run `--check` on any consumer — output is `VERIFIED_CLEAR`, never `SAFE`.

## Nits

- **N1 — Forward SKILL.md bash lists `/.spec/...` literally.** Both forward bodies run `ls /.spec/administration/logs/admin-factory-update/*-<pre12>-<up12>.md`, which never matches (the path is repo-relative notation, not a filesystem root), so the step always prints "No report yet" even when the report exists. Exit 0 is preserved and an agent reader resolves the notation; cosmetic.
- **N2 — `paused-merge` halt suggests `--confirm-at-risk` regardless of the pending prompt.** `checkResumeBinding` prints a rerun carrying `--confirm-at-risk <head>:<merge_head>` even when the outstanding question is minor/major; the next halt reprints the correct flag, so it converges but misleads.
- **N3 — Report-only is unreachable once HEAD moves.** If the operator commits anything after `committed-report-failed` before rerunning, HEAD is no longer the merge commit and the missing report can never be regenerated. The printed recovery implies immediate rerun; a one-line "rerun before any other commit" note would close it.
- **N4 — Patch-lane guidance dropped.** Old `admin-pre-update-check` documented `/.spec/patches/<lowercase-name>.patch` as the local-edit remedy; the new SKILL.md drops it, and the renamed write-lane test still asserts lane writability but no longer any doc. The lane stays writable; only discoverability is lost.
- **N5 — `llm-context.md` still says "six protected root artifacts"** on the line edited to drop `admin-fetchmerge`; there are five. Pre-existing error, adjacent to the diff.
- **N6 — Compat mode writes the report before the old chain's commit.** If that commit never lands, a report exists naming `merge_commit: null` for a merge that never completed; transient one-release surface, matches the design's compat contract.

## Verdict

`fix` — F1 is a documented contract that contradicts the shipped behavior; the rest are nits.
