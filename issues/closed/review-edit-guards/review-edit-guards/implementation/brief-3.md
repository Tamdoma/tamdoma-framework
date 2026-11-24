# Brief 3: `check-review-edit.ts` `blank_sections` + `input_hashes` (plan D3–D6, unit W2-U3)

## 1. Goal

Give `check-review-edit.ts`'s website lane the two review guards (plan D3–D6, leaf criteria 1b, 2, 3):

- `section_blank <page> <id>` finding when an after-state section holds only its heading/comments/`---` (shared `page-sections` predicate).
- `input_hashes` on the website `LaneRecord` + `input_changed <path>` diff (spec_path rows, `.spec/shared/business/**`, workspace `meta-mapping.md`), the `record` dangling-spec refusal, and the missing-map `check` error.

## 2. Numbered acceptance criteria

1. `WebsitePage` gains `blank_sections: string[]` — ids of after-state sections where `hasSectionBody(body)` is false, computed in `websitePage` from `splitSections`. `comparePage` website case emits `{kind:'section_blank', page, detail:<id>}` per after-state blank id. No before/after comparison for this finding.
2. `LaneRecord` gains `input_hashes?: Record<string,string>`; `recordLane` fills it only for lane `website`. Candidates: every `units[].spec_path` in `target/manifest.yaml` (missing manifest or missing rows → no candidates), every regular file under `resolveRepoPathField('/.spec/shared/business')` when the dir exists, and every `deliverables/testing/seo-planning/*/meta-mapping.md` under the workspace root derived from the resolved absolute target by walking up to the parent of a `deliverables` segment (see `test-meta-content-coverage-cases.ts` `workspaceRootFromLogPath` for the same pattern — derive from the target path, no `deliverables` ancestor → none).
3. Each candidate resolves through `resolveRepoPathField`; map keys are `repoRelativePath(resolved)` of files that exist at collection time; sha256 hex of file content as value. `recordLane` never throws on a missing candidate (a deleted spec reports `removed` at check).
4. `compareLane`: when `before.lane === 'website'`, throw if `before.input_hashes` or `after.input_hashes` is absent (message contains `input_hashes` and names the record). Diff keys: changed value → `{kind:'input_changed', page:<key>, detail:'changed'}`; key only in after → `detail:'added'`; only in before → `detail:'removed'`; findings sorted by page, appended after the page diffs.
5. CLI `record` (lane `website` only): after `recordLane`, re-collect the manifest's `spec_path` rows and throw `Error` naming the `spec_path` string when it does not resolve to an existing file — before `writeFileSync`, so no record is written (exit non-zero). `check` never asserts spec existence.
6. Non-website lanes, `--units` selection semantics, `resolveSelection`, `scan`, page invariants and all existing finding kinds stay unchanged. `input_hashes` collection ignores `--units` (all `spec_path` rows — locked design wording).
7. Type additions are strict (`input_hashes?: Record<string, string>`, `blank_sections: string[]`); no `any`.

## 3. Read-first list

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `websitePage`, `recordLane`, `comparePage`/`compareLane`, `resolveSelection`, `import.meta.main` CLI block.
- `.claude/skills/_shared/libraries/page-sections/index.ts` — `splitSections`/`hasSectionBody` (committed at `2aca451308`).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `repoRelativePath`.
- `.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` ~lines 116-160 — `workspaceRootFromLogPath`/`findMetaMappings` precedent for the workspace derivation + glob.
- `.claude/hooks/tests/review-edit-guards.test.ts` — the locked criterion tests (read them; they define the required messages).
- `.claude/hooks/tests/check-review-edit-selection.test.ts`, `review-copy-edit.test.ts` — regression shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (sole file).
- Consumes: `page-sections` (`../../_shared/libraries/page-sections/index.ts` — relative like the existing `content-weaver-contract.ts` import), `repo-paths` (`../../_shared/libraries/repo-paths/index.ts`), `js-yaml` `load`, `node:crypto`, `Bun.Glob`/`fs` for the business glob and meta-mapping glob.
- Prerequisite landed: `2aca451308` in this worktree's HEAD.
- Shared test resource: none.
- Worktree created at commit `2aca45130886f4bcd449d4d0bc4c18d6b024ebf4` — base for this unit's single returned commit.

Implementation sketch (adjust only where wrong): one `collectWebsiteInputs(target)` helper returning `{ hashes: Record<string,string>; missingSpecs: string[] }`; `recordLane` uses `.hashes`; the CLI `record` website branch asserts `missingSpecs.length === 0` throwing `spec_path <v> does not resolve`. `manifest.yaml` parse: tolerant `existsSync` + `load` guarded — a missing/empty manifest or absent `units`/`spec_path` yields no candidates (selection-test manifests have no `spec_path` rows and must keep recording clean).

## 5. Do-not, reasons and exceptions

- Touch only `check-review-edit.ts`: tests are locked, `check-writing-pages.ts` and the module are other units. A planned test wrong or red once your code is right is a mismatch returned to A, never a test edit.
- Do not change existing finding kinds, page invariant fields, `resolveSelection` semantics, or lane dispatch — the regression suites pin them.
- Do not hash `unit-outcomes.json`, `manifest.yaml`, sibling `deliverables/` dirs beyond the meta-mapping glob, or unselected pages — design-locked exclusions.
- Do not let `record` write a record file when a `spec_path` dangles (assert before `writeFileSync`), and do not make `check` refuse a missing spec — a deletion must surface as `input_changed ... removed`, not an error.
- Never run `git stash` — stashes are shared across worktrees; set work aside as a WIP commit and `git reset --soft 2aca45130886f4bcd449d4d0bc4c18d6b024ebf4` before returning so one commit carries the unit.
- No `pkill`/`killall`/`pgrep|kill` — stop runs only via `akrogon stop-run <run-id>`.

Restating: one file; new findings and record field only; tolerant `recordLane`, strict CLI `record`, required map at `compareLane`; one commit.

## 6. Ordered steps

1. Add imports; add `blank_sections` to `WebsitePage` + `section_blank` emission in `comparePage`.
2. Add `input_hashes` to `LaneRecord`, `collectWebsiteInputs`, website `recordLane` fill, `compareLane` requirement + diff.
3. Add the `record` CLI dangling-spec assertion.
4. Run the tests in §7 — all green except none may be added/changed; report any residual red as mismatch.
5. Commit the single file.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` once if `node_modules` is absent.
- `bun test ./.claude/hooks/tests/review-edit-guards.test.ts` — the criterion file; all 11 must pass (9 were red on base).
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts ./.claude/hooks/tests/review-copy-edit.test.ts ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` — regression, all green.
- `bun run skills:typecheck`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: all 11 review-edit-guards tests pass; the three regression files pass; `section_blank`/`input_changed`/`input_hashes`/record-refusal behave as the criteria state; typecheck clean; one commit holds the file.

Worker report fill-in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
