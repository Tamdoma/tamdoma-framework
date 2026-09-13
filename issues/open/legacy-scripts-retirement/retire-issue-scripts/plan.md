# Plan: retire-issue-scripts

Debate off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1: Delete `issues/.scripts/` wholesale — `git rm -r` for tracked files, `rm -rf` for the untracked `node_modules/` — plus `git rm issues/config.legacy.yaml`. Nothing from the folder is moved or re-homed; the drift audit and merge-docs classifier are dropped on purpose.
- D2: Delete `.claude/workflow/scripts/pull-init-issues-payload.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, the fixture dir `.claude/workflow/fixtures/tamdoma-merge-issue/`, and `.claude/hooks/tests/merge-docs-scripts.test.ts`. The test is the only importer of all three scripts (verified by grep); no other caller exists.
- D3: In `.claude/hooks/checksums.json`, remove only the `tests/merge-docs-scripts.test.ts` line (:124). Do not run `generate-checksums.ts` — it would churn `_generated` and unrelated entries for no gate benefit; no test validates the file.
- D4: In root `package.json`, remove scripts `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `quality:maintainer`, `quality:maintainer:diff`, and strip the four legacy steps from `framework:verify:core` (`bun run docs:audit-drift`, `bun run docs:classify-merge`, `bun issues/.scripts/lifecycle.ts --self-test`, `bun run docs:check-merge-recipe-coverage`). All other steps keep their order.
- D5: In `.gitattributes`, remove line 2 (`issues/.scripts/*.ts text eol=lf`).
- D6: Doc rewrites, one line each:
  - `docs/reference-index.md:12` — the Issues lifecycle row names the installed `akrogon` command and `issues/config.yaml` instead of `issues/.scripts/lifecycle.ts`.
  - `.claude/docs/framework-overview.md:540` — keep the rule's meaning (verify scripts must not read live `issues/open/`); `issues/config.yaml` becomes the only registered root artifact, dropping the `issues/.scripts/lifecycle.ts` mention and its `--self-test`/`--audit-bridge` clauses.
  - `.claude/workflow/AREA.md` — drop line 6 (merge docs scripts), line 8 (payload pull), line 24 (classify-merge trigger), and line 25 (fixture-dir sentence describes deleted machinery; brief named only 6/8/24 — flagged for review).
- D7: `issues/continuity/` stays untouched per design exclusion. Brief done-criterion 2's grep will still hit `issues/continuity/{ISSUE-MASTER-HANDOFF,REBOOT-RESTORE}.md` and `debt.yaml`/`delegations.yaml`; design wins over brief — recorded as a review note, criterion read as "no live surface outside continuity/chart/closed/history".
- D8: `framework:verify:core` is red at baseline (`lifecycle.ts --self-test` exits 1), so no pre-strip green run is possible; acceptance runs only after the strip.

## Read-first

- `issues/open/legacy-scripts-retirement/retire-issue-scripts/brief.md`, `design.md` (authoritative checkout)
- `package.json` — scripts block
- `.gitattributes`
- `docs/reference-index.md` (:12)
- `.claude/docs/framework-overview.md` (:535–545)
- `.claude/workflow/AREA.md` (full, 31 lines)
- `.claude/hooks/checksums.json` (:124)
- `issues/config.yaml` — the replacement artifact the docs must name
- `learnings/LESSONS.md` — leaf artifacts go to the registered checkout's `issues/` tree, never the worktree's

## Interfaces

None. Deletion only. The replacement named in docs is the installed `akrogon` command (`~/.local/bin/akrogon`) reading `issues/config.yaml`.

## Ordered checklist

1. `git rm -r issues/.scripts issues/config.legacy.yaml .claude/workflow/scripts/pull-init-issues-payload.ts .claude/workflow/scripts/classify-merge-for-docs-review.ts .claude/workflow/scripts/check-merge-recipe-coverage.ts .claude/workflow/fixtures/tamdoma-merge-issue .claude/hooks/tests/merge-docs-scripts.test.ts && rm -rf issues/.scripts` — criterion: `ls issues/.scripts issues/config.legacy.yaml` reports no such file.
2. Remove the `tests/merge-docs-scripts.test.ts` entry from `.claude/hooks/checksums.json` — criterion: file parses as JSON and `grep merge-docs .claude/hooks/checksums.json` is empty.
3. Edit `package.json` per D4 — criterion: `grep -n "docs:\|quality:\|pull-init\|issues/.scripts" package.json` is empty and `bun -e 'JSON.parse(require("fs").readFileSync("package.json"))'` exits 0.
4. Edit `.gitattributes` per D5 — criterion: file has two lines, no `issues/.scripts` mention.
5. Rewrite the three doc lines per D6 — criterion: `grep -n "issues/.scripts\|lifecycle.ts\|pull-init\|classify-merge\|tamdoma-merge-issue" docs/reference-index.md .claude/docs/framework-overview.md .claude/workflow/AREA.md` is empty; no other rows changed.
6. `bun run hooks:selftest` — exits 0.
7. `bun run framework:verify:core` — exits 0.
8. Done-criteria grep: `grep -rn "issues/.scripts" --exclude-dir=node_modules --exclude-dir=.git . | grep -v "^./issues/chart/\|^./issues/closed/\|^./issues/history/"` — prints only `issues/continuity/` paths (accepted per D7) and the ignored `.pi-command-logs/` log.

## Verification

`bun run framework:verify:core` and `bun run hooks:selftest` must both exit 0 in the worktree after the strip. The grep in step 8 is the residue check. No new tests are added; the deleted test's coverage is retired with the machinery it tested.

## Open limitations

- Reference-index drift is unguarded until akrogon ships its own drift check (accepted in design; akrogon-repo item).
- `issues/continuity/` retains historical `issues/.scripts` mentions (D7).

## Dependencies

None. Sibling leaf `root-linter` is blocked by this strip, not the reverse.
