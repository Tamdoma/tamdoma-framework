# Review A: tsconfig-base

Base: 3d2c2b9870c77b5b578c4bad92d54f17c8487d53
Reviewed head: b0b876fa2 (tsconfig-base: extract five shared options into tsconfig.base.json)
Debate: no — no positions/rebuttal artifacts expected or present.

## Findings

### Nits

- **N1 — Raw `--showConfig` is not byte-identical.** Criterion 1 says "byte-identical"; under `extends`, tsc 5.9.3 emits base options first, so raw diffs are reorder-only (690–820 bytes each). The report disclosed this and supplied canonicalized diffs. Byte-identical is unachievable for any shared-base layout, and the resolved configs are semantically identical, so this is a wording gap in the criterion, not a defect.

## Verification evidence

- Diff scope: `git diff 3d2c2b987...HEAD` touches exactly the six planned files — new `tsconfig.base.json` (five shared options only, no include/exclude/files) and five configs each gaining `"extends": "./tsconfig.base.json"` first key with the five shared options removed. `tsconfig.tests.json` and `package.json` untouched. `git status` clean.
- Resolved-config equivalence independently re-verified: recursive key-sort canonicalization of all six before/after `--showConfig` captures in `.temp/tsconfig-base-baseline/` — all six IDENTICAL (hooks, skills, ahrefs, fingerprint, hooks-tests-fixtures, tests).
- Typecheck parity: `typechecks.txt` vs `typechecks-after.txt` — all five scripts exit=0 errorTS=0 before and after.
- Blocking checks rerun by A: `bun run hooks:parity` 13 pass 0 fail; `bun run contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` outputs_written warnings only).
- No AREA.md files in the diff; area-path check not applicable.
- Open limitation (base not in `PROTECTED_ROOT_ARTIFACTS`) recorded in plan and report; outside leaf surface per plan.

## Verdict

nits

## Merge evidence (slot A)

- Lesson committed on leaf branch: `learnings/LESSONS.md` + `learnings/history/2026-09-14-showconfig-byte-identical-under-extends.md` (N1).
- Rebased onto `origin/main` = b0160b6b9; one same-line append conflict in `learnings/LESSONS.md` resolved keeping both entries. Post-rebase head: 8fe5c982d.
- AKROGON_BASE refreshed to b0160b6b959912c7ce5ac9c1f0c413d141aa8583.
- Checks at rebased head: `bun run hooks:parity` 13 pass 0 fail; `bun run contracts:verify` ok (pre-existing warnings); `test` ok; `test_changed` ok; `bun run hooks:selftest` 1377 pass 0 fail.
- First push rejected non-fast-forward (regex-slug-escape landed); re-fetched, rebased onto cb07cf576, re-ran checks green (parity 13/0, contracts ok, selftest 1377/0), pushed f89f77c59 -> main.
- `akrogon phase tsconfig-base merged --slot A` -> moved merged. Issue not complete; no broadcast.
