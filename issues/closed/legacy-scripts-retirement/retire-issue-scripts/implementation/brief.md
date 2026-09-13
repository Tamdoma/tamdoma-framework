# Implementation brief: retire-issue-scripts

## 1. Goal

Delete the pre-akrogon issue lifecycle toolbox and every live reference to it, leaving `framework:verify:core` and `hooks:selftest` green. Plan decisions D1–D8 in `issues/open/legacy-scripts-retirement/retire-issue-scripts/plan.md` (authoritative checkout).

## 2. Acceptance criteria

1. `ls issues/.scripts issues/config.legacy.yaml` reports no such file.
2. `grep -rn "issues/.scripts" --exclude-dir=node_modules --exclude-dir=.git . | grep -v "^./issues/chart/\|^./issues/closed/\|^./issues/history/"` prints only `issues/continuity/` paths and `.pi-command-logs/` (accepted per plan D7).
3. `bun run framework:verify:core` exits 0.
4. `bun run hooks:selftest` exits 0 and `.claude/hooks/checksums.json` no longer lists `merge-docs-scripts.test.ts`.
5. Root `package.json` has no `docs:*`, `quality:*` or `issues:pull-init-payload` scripts and `framework:verify:core` contains no `issues/.scripts` step.
6. `docs/reference-index.md`, `.claude/docs/framework-overview.md` and `.claude/workflow/AREA.md` name `akrogon` and `issues/config.yaml` where they named `lifecycle.ts`, `issues/.scripts` or the payload pull, with no other doc rows changed.

## 3. Read-first list

- `issues/open/legacy-scripts-retirement/retire-issue-scripts/plan.md` (authoritative checkout, not the worktree copy)
- `package.json` scripts block
- `.gitattributes`
- `docs/reference-index.md:12`
- `.claude/docs/framework-overview.md:535–545`
- `.claude/workflow/AREA.md` (full, 31 lines)
- `.claude/hooks/checksums.json:124`
- `issues/config.yaml` — the artifact docs must name
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

Deletions (D1, D2):
- `git rm -r issues/.scripts issues/config.legacy.yaml .claude/workflow/scripts/pull-init-issues-payload.ts .claude/workflow/scripts/classify-merge-for-docs-review.ts .claude/workflow/scripts/check-merge-recipe-coverage.ts .claude/workflow/fixtures/tamdoma-merge-issue .claude/hooks/tests/merge-docs-scripts.test.ts`
- `rm -rf issues/.scripts` afterward for the untracked `node_modules/`.

Edits:
- `.claude/hooks/checksums.json` (D3): remove only the `tests/merge-docs-scripts.test.ts` line. Do not run the generator.
- `package.json` (D4): remove `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `quality:maintainer`, `quality:maintainer:diff`; strip `bun run docs:audit-drift`, `bun run docs:classify-merge`, `bun issues/.scripts/lifecycle.ts --self-test`, `bun run docs:check-merge-recipe-coverage` from `framework:verify:core`, preserving all other steps and order.
- `.gitattributes` (D5): remove line 2 (`issues/.scripts/*.ts text eol=lf`).
- `docs/reference-index.md:12` (D6): Issues lifecycle row names the installed `akrogon` command and `issues/config.yaml`.
- `.claude/docs/framework-overview.md:540` (D6): keep the rule (verify scripts must not read live `issues/open/`); `issues/config.yaml` is the only registered root artifact; drop the `lifecycle.ts` mention and its `--self-test`/`--audit-bridge` clauses.
- `.claude/workflow/AREA.md` (D6): drop line 6 (merge docs scripts), line 8 (payload pull), line 24 (classify-merge trigger), line 25 (fixture-dir sentence — describes deleted machinery).

No interfaces. Nothing is moved or re-homed.

## 5. Do-not, reasons and exceptions

- Do not touch `issues/continuity/`, `issues/chart/`, `issues/closed/`, `issues/history/`, `issues/config.yaml`, or `issues/worktrees/` — design exclusions; continuity keeps historical mentions (D7).
- Do not regenerate `checksums.json` — churns unrelated entries; the brief asks for one entry removal.
- Do not add a linter, drift check, or any replacement tooling — foreclosed by design; `root-linter` is a separate leaf.
- Do not edit any other doc rows in the three doc files — criterion 6 scopes to the named lines only.
- Do not write anything under the worktree's `issues/` tree — issue artifacts live only in the registered checkout; `akrogon phase` refuses `issues/` files on the branch.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing the change.

Restated: exclusions exist because the design locks scope to a pure strip; the only authorized deviation is a revised brief.

## 6. Ordered steps

1. Run the `git rm` and `rm -rf` deletions → criterion 1.
2. Remove the checksums.json entry → criterion 4 (partial).
3. Edit `package.json` → criterion 5; verify `bun -e 'JSON.parse(require("fs").readFileSync("package.json"))'` exits 0.
4. Edit `.gitattributes` → two lines remain, no `issues/.scripts`.
5. Rewrite the three doc lines → criterion 6; verify `grep -n "issues/.scripts\|lifecycle.ts\|pull-init\|classify-merge\|tamdoma-merge-issue" docs/reference-index.md .claude/docs/framework-overview.md .claude/workflow/AREA.md` is empty.
6. Run the changed-tests command (section 7) → exits 0.
7. Run `bun run hooks:selftest` → criterion 4.
8. Run the residue grep → criterion 2.

Advisory size: ~10 file/dir operations plus 3 doc edits, under 25 turns.

## 7. Commands

Changed-tests command (run with this env):

```
AKROGON_BASE=c5ecc121c2edfd42f0bc47ee3fc1f8ed90802bbe bun run hooks:parity && bun run contracts:verify
```

Plus the targeted checks named in steps 7–8. Do not run `framework:verify:core` — B runs the full suite.

## 8. Done-when, evidence and report

All criteria 1–6 except 3 (B runs `framework:verify:core` itself). Paste command results for each step. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
