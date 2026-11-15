# Review A: skills-typecheck-switch — check.review

Base: 5ea2048d4a2170ef7393c92f84f90259ecc8f613. Reviewed head: eed335d93c4167be6e943fc0d6d91d1b911dfc72 (commits: 50c88e9e86 test, eed335d93c product).

## Diff judgment against brief, plan, design

- `package.json`: `skills:typecheck` is exactly `tsc --noEmit -p tsconfig.skills.json`; `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc`, `ahrefs:typecheck` deleted; `test:migrate-deploy-workers:typecheck` member gone from `framework:verify:rest-d`; `test:redirect-continuity` is `bun run --sequential --no-exit-on-error test:redirect-continuity:fixtures`. Matches D1–D3 and criterion 1/3.
- `tsconfig.ahrefs.json` deleted. Live grep for the four deleted names finds only recorded transcript fixtures (`.claude/hooks/tests/fixtures/*/recordings/*.jsonl`) — historical captures, not references; no doc, script or config names them.
- `learnings/LESSONS.md`: the 2026-11-13 fixed-list line removed; history file ends with the required `Applied 2026-11-14 by package.json (skills:typecheck): ...` line; both in commit eed335d93c — same diff, criterion 4. Retire clause holds: the leaf removed the mechanism (the fixed list) and wired the running mechanical guard (`tsconfig.skills.json` include covers `.claude/skills/**/*.ts` via the blocking `framework:verify:cheap`), stopping the lesson's mechanism on every reachable path. `hooks:typecheck` still uses a directory `include` (`.claude/hooks/**/*.ts`), not a fixed file list, so no sibling fixed-list path remains.
- Design exclusions respected: `tsconfig.skills.json`, `fingerprint:typecheck`, `hooks:typecheck`, `hooks:typecheck:state-fixtures` untouched; no `issues/` files on the branch; worktree clean.

## Verification evidence (from report and kept logs)

- `check skills-typecheck-switch-test: 0` — 4/4 pass on head: exact script strings, deleted names absent from names and all bodies, `tsconfig.ahrefs.json` absent, `rest-b` membership kept, LESSONS/history assertions.
- `check skills-typecheck-green: 0` — `bun run skills:typecheck` exits 0 on head.
- `check skills-typecheck-probe-red: 2` — probe file under `write-content/scripts/` diagnosed by name (TS2322); `check skills-typecheck-probe-restored: 0` after deletion. Criterion 2 shown both directions; probe absent from diff.
- `check redirect-continuity: 0` — `bun run test:redirect-continuity` exit 0, fixtures 62 passed.
- `akrogon verify` on head: `verify leaf eed335d93c...: green` — configured `cheap` chain green including the new whole-tree `skills:typecheck`.
- Planned tests ran through the commands plan.md names; test commit precedes product commit; green test run is on the final head (after the product change, so current). No proof-command corrections.

## Docs

- `.claude/skills/AREA.md` line 7 ("`bun run skills:typecheck` typechecks skill scripts") remains true; `docs/reference-index.md` generic wording unaffected. No documented behavior changed beyond what the plan names; no AREA.md in the diff, no pointers checked.

## Tests vs criteria

- Criteria 1, 3, 4 have committed assertions at the real boundary (manifest + file reads). Criterion 2 is the recorded manual deliberate-break probe per standing-design's interpretation — accepted; a committed type-error file cannot exist in-tree without breaking the check it proves.
- No `Test-Change:` trailer needed: no existing test file changed; the new file was added in the planning test commit.
- Grants: none held or consumed; all run-checks are free local commands. Count lines not applicable.

## Findings

None. No Fixes, no Nits.

## Verdict: ready
