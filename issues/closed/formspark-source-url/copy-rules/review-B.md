# Review B: copy-rules

Date: 2026-10-11
Phase: check.review
Base: `9a3e8312dfec4de563114474e708dbed98859c2c`
Reviewed head: `24375747c617f400f6667f46b28270447d42535b`
Verdict: ready

## Scope and criteria

Read the brief, plan, design, implementation report, skill-shape contract, reference index and skills AREA entry. Debate is disabled, so no positions-B or rebuttal-B artifacts exist. Reviewed the whole base-to-head diff without reading the peer review. The worktree is clean.

The diff changes only the planned SKILL.md, adding eight lines in Steps 7 and 8. Step 7 requires disclosure of the sending page, first page of the visit, campaign tags and the purpose of knowing which ads bring inquiries. Step 8 preserves the existing columns and adds all seven fixed field names, each mapped to the same GHL field name and marked `Hidden, auto-filled`. Both done-criteria are satisfied. No form implementation, client pages or built-in GHL attribution fields are changed.

The changed skill is itself the documentation for this behavior. Its legal-copy and field-mapping instructions now match the locked design. No AREA file or index pointer changes are in the diff.

## Verification

Reviewed the implementation's saved logs and report for the unchanged reviewed head:

- `check-parity-1791720931204-3999264.log`: 23 pass, 0 fail.
- `check-contracts-1791720931572-3999782.log`: contracts ok, with unrelated portfolio warnings.
- `check-test-1791720932962-3999877.log` and `check-test_changed-1791720926014-3998541.log`: parity and contracts output support the report's successful runs.
- `check-selftest-1791721673631-4123897.log`: terminal result 3667 pass, 0 fail across 248 files.
- `check-cheap-1791721062472-4033045.log`: planned cheap stages completed, including typechecks and validators. The report records exit 0 for all configured checks.

All logs above are under `implementation/`. No planned tests, assertions or runner configuration were changed or disabled. No new wording test is appropriate under the locked design.

The plan/report incorrectly describe `cheap` as running skill scans. Live `package.json` places `skills:scan` and `sections:scan` in `framework:verify:rest-a`, not `framework:verify:cheap`. To close that verification gap, B ran the configured setup under the installation lock, then `bun run skills:scan && bun run sections:scan` on the reviewed head. Exit 0: all 92 skills compliant, including `write-draft-landing-copy`, with zero shape findings, regressions or orphans. Section scan was compliant with zero violations and one unrelated legacy fixture finding. This supplies the scan evidence the plan intended, so the inaccurate command description leaves no unresolved correctness or verification blocker.

No code changed and existing checks have evidence, so no broad rerun or merge check was performed.

## Test-Change trailers

`9a3e8312dfec4de563114474e708dbed98859c2c..HEAD` contains one documentation commit and no `Test-Change:` trailers. No old test file changed.

## Findings

No Fixes or unresolved Nits. No operator actions.

## Merge verification: 2026-10-11

Attempt: `e6a29880-ba4a-4b8c-a51c-cb33b2788b0f`.
Applied stack base: `9a3e8312dfec4de563114474e708dbed98859c2c`.
Tested top: `24375747c617f400f6667f46b28270447d42535b`.

Refreshed configuration and confirmed HEAD matched the supplied top. No fetch, rebase or commit was performed. All configured checks are covered by `verify`, so the only required merge command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 0, complete terminal result. Log: `implementation/check-verify-1791722486323-298612.log`. No red comparison or advisory failure.

Verification generated an untracked `scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` under `test-audit-backlink-portfolio`, causing the first `merged --check` call to refuse the dirty worktree. Removed only that generated cache and confirmed clean status. Retried `akrogon phase copy-rules merged --slot B --check --attempt e6a29880-ba4a-4b8c-a51c-cb33b2788b0f`: `ok`. HEAD stayed unchanged throughout.

Read the formspark-source-url owner summary and both leaf briefs before landing. The sibling source-fields leaf remains in implement, so this landing does not finish the parent issue.

Final command: `akrogon phase copy-rules merged --slot B --attempt e6a29880-ba4a-4b8c-a51c-cb33b2788b0f`. Exit 0. Output: `moved merged`, then `pushed 1 record commit(s) to origin/main; deployed 9aacb956e70e..5a7718c10d99`. No issue-complete or epic-complete line was emitted, so no broadcast was required.
