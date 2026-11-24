# Implementation report: record-amend-skill

Serial-solo (plan wave holds one unit). No workers, no grants used, no paid/live launches.

## Refresh

- Before units: rebased `record-amend-skill` onto `origin/main`; prior base `9c9a9f63`, new base `79ddb36cf2`; prior head `7c0f7116`, replayed head `2efc6530`. `AKROGON_BASE=79ddb36cf2`.
- After last unit: rebase onto `origin/main` — already up to date (`79ddb36cf2`).

## Changed files and reasons

- `.claude/hooks/tests/admin-amend-business-records.test.ts` (new) — planned criterion tests for c1–c5 at the real `index.ts`/`pretool-skill` boundary, committed red at base, then corrected in a `Test-Change` commit.
- `.claude/skills/admin-amend-business-records/SKILL.md` (new) — the amend skill: Edit-only `tools`/`allowed-tools` (Read, Edit, Glob, Grep, Bash; no Write), `amends` required input `{path, change, decision:{words,date}}`, old-fact search scope (business folder, unit specs, `meta-mapping.md`, writer pages) and `still_stating` log list with reasons. 449-char description; `claude-opus-5-5`/`medium`, `context: fork`, `output-type: log`, no `produces`, ten page lines.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `BUSINESS_RECORD_AMEND_SKILL` const; `DeclaredOutputWindow.amend_business_paths`.
- `.claude/hooks/infrastructure/hook-state.ts` — re-exports.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` puts an amend handoff's `business_paths` on `amend_business_paths` (never `business_paths`/`create_only_business_paths`); `matchAmendBusinessOutput`.
- `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath` admits the amend skill; terminal `decideAmendLaneWrite` branch beside the create-only branch and before `info-gathering`: worker Edit to an existing listed file allowed, Write and missing-file denied there.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateAmendDecisions` beside `validateBusinessPaths`: `handoff-amend-decision-invalid` naming `inputs.amends[i]` for blank/missing `decision.words` or `decision.date`.
- `.claude/workflow/orchestrator/halt.md` — runbook line: operator decision changing a recorded fact dispatches the amend skill with the decision quoted, no other dispatch live.
- `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` row names the amend exception (existing files, Edit-only).
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated (`scan-context-loading.ts`), one row added.

## Planned-test correction (Test-Change c0650a18)

Two planned expectations were wrong at the real boundary and corrected before the product commit:

- An Edit to a record *not* on the amend list denies with the phase fallback `does not allow business writes`, not the amend message — the amend window only governs its own paths (needle `amend` → `business writes`).
- The listed-missing-file case declared only `TEAM`, so the missing file denied as unlisted, not under the amend branch; the case now declares `TEAM`+`MISSING` on a second dispatch.

## Proofs (committed head `7ab0952bb` = `ff273ac62` + two trailer-only citation commits, base `79ddb36cf2`)

`akrogon phase check.review` required `Test-Change:` citations for `context-loading-coverage.md` (generated row in the product commit) and the frozen `SKILL.md` (stub replaced by the real manifest); two trailer-only commits `a1884ec2b`, `7ab0952bb` carry them.

| # | Criterion | Command | Result |
|---|---|---|---|
| 1 | amend dispatch admitted outside info-gathering; worker Edit to existing listed record allowed at real PreToolUse | `akrogon run-check --name amend-tests-final -- bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` | 9 pass, 0 fail (`check-amend-tests-final-1795356477614`) |
| 2 | Write to listed record, Edit to unlisted, Edit to listed-but-missing, Edit under `from-client/` each denied with the block message | same file | green (four `expectDeny` cases + terminal info-gathering Write denial) |
| 3 | `admin-add-business-records` still denies Edit and Write to an existing record | same file + `akrogon run-check --name lane-final -- bun test ./.claude/hooks/tests/business-record-lane.test.ts` | green; lane suite 11 pass (`check-lane-final-1795356478858`) |
| 4 | blank `decision.words`/`decision.date` refused at dispatch naming the item | same file | green (schema errors `handoff-amend-decision-invalid` naming `amends[0]`; pretool exit 2 `handoff-schema-invalid`) |
| 5 | SKILL.md statements + runbook line + schema-doc exception | same file | green |

Other runs:

- `akrogon run-check --name coverage-final -- bun .claude/hooks/tests/scan-context-loading.ts --check` → 0 (107 skills, coverage row present).
- `akrogon run-check --name typecheck -- bun run hooks:typecheck` → 0.
- `akrogon verify` on head `ff273ac62` → `verify cheap: 0`, `verify leaf ff273ac62f468107d484d0db21016a0bd842b6a1: green` (`check-cheap-1795356526751`).

Earlier red/iteration runs kept: `check-amend-tests-red3` (6 fail at base, plan.md red evidence), `check-amend-tests`, `check-amend-tests2`, `check-amend-tests3`.

## Model-choice reading (plan D13)

Criterion 5's SKILL.md/runbook prose and the amend worker's search-and-wording are model choices with no one-right-answer source; function checks only were tested (manifest shape, Edit-only statement, named scope, log list, runbook trigger line). The worker's search quality and change wording stay unproven in this leaf; the reviewing seat reads `.claude/skills/admin-amend-business-records/SKILL.md` and `.claude/workflow/orchestrator/halt.md`.

## check.fix (2026-11-22)

- B verdict `fix` → repairs split: B repaired F1 in `1a0b5d7c` (runbook line moved from `halt.md` to `.claude/workflow/orchestrator.md:36`); handed F2+A's N1 to A.
- A repair commit `ab70a79f` (`Test-Change` citing review-B.md F2/N1): criterion-5 test now asserts parsed `tools`/`allowed-tools` (admits `Edit`, never `Write`), fixed references `outputs.business_paths`/`meta-mapping.md`, and `AMEND_SKILL` presence in `orchestrator.md` + `handoff-schema.md`; prose-token scan and `halt.md` expectation removed.
- Refresh after repair: `git rebase origin/main` already up to date (`79ddb36cf2`).
- Type fix `7e115b3a` (`Test-Change`): `hooks:typecheck` went red (`TS18047` on `fm`) in `check-cheap-1795357543797`; narrowed via throw guard.
- Proofs on head `7e115b3a`: `amend-fix-final` 9 pass, `lane-fix-final` 11 pass, `hooks-typecheck` 0, `verify cheap: 0`, `verify leaf 7e115b3a: green`.
- Kept logs: `check-amend-fix-1795356996327`, `check-amend-typefix-1795357569672`, `check-hooks-typecheck-1795357582809`, `check-amend-fix-final-1795357014362`, `check-lane-fix-final-1795357016724`, `check-cheap-1795357645968`.

## check.fix (2026-11-22, red-merge pass)

- Input: review-B's last entry, rejected run `a43eccfb-fa23-4146-ab60-4333533f12ae`, base `f71e77ae`, rejected head `eaa50e7973`; recorded failing output: `chain recorded audit > the chain builds replay recorded evidence with tool stubs on PATH` null child exit at the 16 s limit (`check-verify-1795377589090-1769319.log`).
- Refresh: rebased `eaa50e7973` onto `origin/main` `793f3635`; new head `df90dcd0b8`; all 8 leaf commits carried unchanged (no conflicts).
- Reproducing command (narrowest, per review-B): `akrogon run-check -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t 'the chain builds replay recorded evidence with tool stubs on PATH$'` → **green** on `df90dcd0b8` in 8.6 s (`check-fix-chain-replay-1795381577786`). Green narrow reproducing command → no repair needed.
- Done-criterion proofs rerun on `df90dcd0b8` (inputs touched): `fix-amend-rebased` 9 pass, `fix-lane-rebased` 11 pass. `akrogon verify` → `cheap: 0`, `verify leaf df90dcd0b8: green`.
- Host-load note: two `run-check` invocations died inside shell timeouts before writing captures (`EiAGeW`, `NUfnEz`); discovery/cleanup recorded in `implementation/cleared-EiAGeW.md`.
- No commits this pass: the reproducing command is green, so the leaf diff is unchanged from the prior review.

## Known limitations / unverified

- Bash writes bypass the gate for every skill (design stated limit, unchanged).
- The amend match is not caller-bound: while a window is live any worker's Edit to a listed record passes; "no other dispatch live" is a runbook line, not a hook (design stated limit).
- No real amend run exists; the worker's search edits on real records stay unproven (design recorded this).
- No credential missing; `akrogon status` shows `env_names: []`, no `Missing:` lines.
