# Review A: review-edit-guards

Seat A, check.review, 2026-11-22. Blind of B.

- Base reviewed: `79ddb36cf274e794dc52a7617dc735103143c688`
- Head reviewed: `1f2e7485f5` (4 commits: `cf1205e34f` tests, `2aca451308` module, `d44de90c7f` writer check, `1f2e7485f5` review check)
- Diff: 10 files, +582/-47. Product surface is exactly the planned 3 files; the rest is committed tests.

## Verification evidence (kept logs under `implementation/`)

- `check impl-guards: 0` — review-edit-guards.test.ts 11/11: all brief scenarios (section_blank trio incl. blank-before, input_changed sextet via `sh -c`, record-refusal and missing-map errors).
- `check impl-writing: 0` — check-writing-pages.test.ts 47/47 incl. the blank + no-section split cases.
- `check impl-regressions: 0` — selection, reviewed-pages-stay-complete, review-copy-edit: 29/29.
- `check impl-replays / impl-local / impl-spine-c / impl-ecom: 0` — all four website replays regenerated through the real `record` CLI in temp projects.
- `akrogon verify` on `1f2e7485f5`: `verify leaf: green`.
- `bun run skills:typecheck`: clean (three worker logs + fresh-checkout verify).

## Criteria coverage

Every done-criterion has a passing test on this head; bug-fix cases were shown red on the tests commit (plan-red logs) and green now. All findings/records are compared against committed constants and hashes — no gate steps on model-written text. No deleted or changed assertion lacks a cited outcome; the one changed fixture line (selection-test page gains a body line) is cited to the record-side input_hash requirement in the commit trailer.

## Live-contract audit

- Marker regex: new module uses `[a-z0-9-]+` from `section-markers.json`; old writer scan was `[\w-]+`. Confirmed the constants file declares `id_format: lowercase-kebab-case`, so the tightening matches the declared contract and resolves plan.md's recorded open question. Zero non-conforming ids in the repo.
- Workspace derivation for `meta-mapping.md`: `workspaceRootFromTarget` walks to the parent of the `deliverables` segment; the real website lane target is `<workspace>/deliverables/writing/pages/<slug>` (SKILL.md + test layout), so the glob `deliverables/testing/seo-planning/*/meta-mapping.md` binds inside the correct workspace. Matches `workspaceRootFromLogPath` precedent.
- `setRepoRootOverride` binds only when the resolved target sits under `.spec`; `.temp` targets keep ambient env resolution — verified consistent by the converted replays running with `cwd: root` and env-bound roots.
- `record` refusal happens before `writeFileSync`; `check` throws on missing `input_hashes` before writing verdict.
- No AREA.md in the diff; `.claude/skills/AREA.md` lists key files selectively and `page-sections` is a leaf library — pointer audit clean (listed paths exist).
- Docs naming changed behavior: `content-writing-coverage.md` (fail-on-blank under `missing_sections`, unchanged and still accurate) and `write-review-copy/SKILL.md` (`REVIEW_EDIT_FINDING` line handling, generic, still accurate). No doc claims contradict the diff; no documented behavior changed beyond the added finding kinds.

## Findings

### Nits

1. `collectWebsiteInputs` mutates process-global repo root (`setRepoRootOverride`) on every website record whose target sits under `.spec`. Correct for every current caller (single-lane CLIs, env-bound tests), but an in-process caller recording a website lane for project X then resolving `/.spec` fields for project Y in the same process would silently bind X. Deferred: no such caller exists; promotion evidence would be a real in-process multi-project caller.

### Fixes

None.

## Verdict

`ready`
