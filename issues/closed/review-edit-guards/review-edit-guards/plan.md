# Plan: review-edit-guards

Seat A, plan.synthesis, 2026-11-22. Sources: `brief.md`, `design.md` (locked shape), live code in worktree `/home/ivan/.akrogon/worktrees/framework/review-edit-guards` at base 9c9a9f63d7.

No credentials named by the design; `akrogon status review-edit-guards` prints no `Missing:` lines. No operator blockers.

## Read-first

- `.claude/skills/_shared/constants/section-markers.json` — marker `pattern_regex` `^<!-- section: ([a-z0-9-]+) -->$`, `section_end`, id format.
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — `structureIssues` (line ~300), its `sectionBody` helper and the `[\w-]+` marker scan.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `websitePage`, `recordLane`, `comparePage`/`compareLane`, `resolveSelection`, CLI main.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `repoRelativePath`, `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` lines ~116–160 — `workspaceRootFromLogPath` + `deliverables/testing/seo-planning/*/meta-mapping.md` discovery precedent.
- `.claude/hooks/posttool/skill-completion.ts` ~line 455 `ReviewBeforeRecord`/`supersedeReviewedPages` — reads only `pages[*].kind`/`sha256`; confirmed ignores a new top-level record field.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` binds `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/tests/harness/scratch-repo.ts`, `check-review-edit-selection.test.ts` — spawned-CLI env pattern (`CLAUDE_PROJECT_DIR` + `cwd`).
- Fixture trees: `fixtures/client-voice-spine/{website/happy,website/rewrite,ecommerce/<case>}/artifacts/…`, `review/website/{before,after}`, `local/recording/{review,snapshots}`, `website/business`.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — consumer doc of the `section-missing`/`section is blank` finding kind and text (unchanged by this leaf).

## Decisions

- **D1 — Shared module**: `.claude/skills/_shared/libraries/page-sections/index.ts` (name `page-sections`, sibling flat folders; plain `.ts`, library folders here are mixed `.ts`/dir forms). Reads `section-markers.json` once for the marker regex and `metadata-boundary.json` for the `<!-- METADATA -->` boundary. Exports: `splitSections(text): { id: string; body: string }[]` — text between a section-start marker and the next section-start marker or `<!-- METADATA -->`, same bounds as the old `sectionBody`; `hasSectionBody(body): boolean` — true when anything remains after dropping `^#{1,6}\s` heading lines, lines that are exactly `---` after trim, blank lines, and all HTML comments including multi-line `<!-- … -->` spans (`<!-- /section -->` end markers are comments and drop out by that rule); `markerId(line)` or an exported `SECTION_MARKER` regex built from the constants file for reuse by `websitePage`. New file plus `page-sections` imports only; no barrel to update (libraries are imported by path).

- **D2 — `check-writing-pages.ts` `structureIssues`**: replace the local `[\w-]+` marker scan and `sectionBody` helper with `splitSections`; blank check becomes `!hasSectionBody(body)` keeping the same finding (`section-missing`/`missing_sections`, detail `<id>: section is blank`). Keep the dedupe-by-id behavior (`new Set(pageOrder)` order) and keep the raw `lastIndexOf('<!-- section: ')` metadata-order scan untouched. `checkWritingPages`/`readWritingPagesInput` signatures unchanged.

- **D3 — `check-review-edit.ts` website page record**: `WebsitePage` gains `blank_sections: string[]` computed in `websitePage` from `splitSections` + `hasSectionBody`. `comparePage` website case emits `{ kind: 'section_blank', page, detail: <id> }` per id in the AFTER record's `blank_sections` — after-state only per design; a section already blank before still reports (the writer-side blank the leaf exists to catch).

- **D4 — `input_hashes` on website `LaneRecord`**: `LaneRecord` gains `input_hashes?: Record<string, string>`; `recordLane` fills it only for lane `website`. Candidate paths: every `units[].spec_path` in `target/manifest.yaml` (tolerant YAML read — no/missing manifest or no rows → no spec candidates), every regular file under `resolveRepoPathField('/.spec/shared/business')` when the dir exists, and each `deliverables/testing/seo-planning/*/meta-mapping.md` under the workspace root derived by `test-meta-content-coverage-cases.ts`'s `lastIndexOf('deliverables')` parent rule from the resolved absolute target (no such ancestor → none). Each candidate is resolved with `resolveRepoPathField`; the map key is `repoRelativePath(resolved)` of existing files only — absent business dir/meta-mapping yield no entry, and added/removed files surface by diff. `recordLane` stays tolerant: it records what exists, never throws on a missing spec.

- **D5 — `compareLane` website requirements**: for `lane === 'website'`, throw when `before.input_hashes` or `after.input_hashes` is absent (message names `input_hashes` and which record). Then diff key sets: changed sha → `{ kind:'input_changed', page:<rel path>, detail:'changed' }`, key only after → `detail:'added'`, key only before → `detail:'removed'`; sorted output. Non-website lanes untouched.

- **D6 — `record` CLI strictness**: CLI `record` for lane `website` validates the manifest's `spec_path` rows resolve to existing files; a missing one throws naming the `spec_path` value (uncaught → exit 1, no record written). Check phase never asserts — a spec deleted mid-review is reported `removed` by D5 (criterion 2), not an error (criterion 3 only binds `record`). Assertion lives in the CLI path, not `recordLane`, so `recordLane` callers never turn a deletion into a crash.

- **D7 — Criterion-4 replay conversions**: each website replay builds its before record by spawning the real `record` CLI inside a temp project (`createTempProjectRoot` + `git init` + `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` env on the spawn):
  - `client-voice-spine.test.ts` website lane (c): copy `website/happy/artifacts/workspaces/website` → temp `.spec/workspaces/website`, `website/business` → `.spec/shared/business`, `review/website/{before,after}` → two pages dirs under `.temp/`; `record website` each; `compareLane` on the two generated records. Other lanes keep in-process `recordLane` (no input hashing). The already-committed `review/website/before.json` is left as capture history (not regenerated, not read by the test).
  - Ecommerce (4 ECOM_FULL cases): extend the existing temp-project pattern (`ecomConsumer`'s `copyInto` already maps `artifacts/business` → `.spec/shared/business`, `artifacts/workspaces/website` → `.spec/workspaces/website`); `record` over `review/before` → generated `before.json`; rerun recorded `check` against `review/after` with that file; `compareLane` on the two generated records. Committed `review/before.json` stays (existence-asserted by `capture-ecommerce.test.ts`:176).
  - `website-rewrite.test.ts` r3: the existing `website-rewrite-review-` temp project already carries `.spec/workspaces/website` + `.spec/shared/business`; rerun the recorded `check-review-edit record` argv from `scripts.json` (writes `rewrite-before.json` inside the temp project — created parent dir — overwriting the artifact copy) before rerunning the recorded `check` argv. Assert the recorded `record` argv shape first, same as the `check` argv assertions.
  - `local-area-facts.test.ts`: temp project with `snapshots/s4/unit-specs` → `.spec/workspaces/website/context/writing/hollow-brook/unit-specs`, `snapshots/s3/business` → `.spec/shared/business` (the only committed business tree in that recording; the s4 geo-areas script edit is not snapshotted — the before/after pair is hash-equal either way), `review/before` + `review/after` as pages dirs; `record` each, `compareLane` on both generated records. Committed `review/before.json` left as history.
  - No meta-mapping is copied anywhere: none of the recorded trees hold a `deliverables/testing/seo-planning/*/meta-mapping.md` (verified by find), and trees are never hand-patched.

- **D8 — selection test synthetic pages**: `check-review-edit-selection.test.ts` `pageText` gains one body line under `# title` (its current hero is heading-only → would trip `section_blank`). Contradicts design's "stays as it is" — recorded as a design-vs-brief note for review: the design could not intend the fixture to fail. Page-text change only, assertions untouched.

- **D9 — `review-copy-edit.test.ts` website lane**: `place()` gains a temp project (per call, tracked for cleanup): `website/refine/artifacts/workspaces/website/context` → `.spec/workspaces/website/context`, `website/business` → `.spec/shared/business`, `git init`, run env `CLAUDE_PROJECT_DIR` — required because record's D6 spec check resolves `spec_path` under the project root and the live repo has no `.spec/workspaces`. All lanes' `run` inherits env (harmless: other lanes resolve nothing). The `website metadata suffix` describe uses the same `place`.

- **D10 — `reviewed-pages-stay-complete.test.ts` `pageText`** gains a body line (already has `body` param — verify: it interpolates `body`, so heading-only only if body empty; its calls pass real bodies → NO change needed). Correction: its `pageText(title, body)` already writes a body line — no edit required there. Also its `recordBefore` runs `record` in a temp project whose specs exist under `.spec/` — unaffected by D6 (specs present, `spec_path` is an absolute path that exists). Verified: `buildSite` writes specs under `project.root/.spec/workspaces/website/deliverables/writing/site-*/specs/` with absolute `spec_path` → resolves, exists.

- **D11 — Naming**: finding kinds `section_blank` and `input_changed` exactly as the brief names them. `input_changed` page field is the repo-relative input path; detail is `changed`/`added`/`removed`.

Interfaces held: `check-writing-pages` keeps `{page, unit_id, check:'section-missing', kind:'missing_sections', detail:'<id>: section is blank'}`; `check-review-edit` keeps `REVIEW_EDIT_FINDING <kind> <page> <detail>`, `record`/`check` argv, `--units` semantics (input hashing is selection-independent: all `spec_path` rows, matching design's hash-set wording); `LaneRecord` stays backward-readable (optional field). `supersedeReviewedPages` ignores `input_hashes` by construction (reads `pages[*]` only). `check-review-edit-selection`'s sibling-drift rule holds: input hashes don't depend on selection.

Exclusions (design-locked): landing/pitch/satellite lanes, sibling deliverables beyond `meta-mapping.md`, unselected-page hashing, skill prose, `extract-template-family.ts`, `unit-outcomes.json`/`manifest.yaml` in the hash set.

## Conditions traced against decisions (criterion → condition → case or reason)

- C1 "same page with body passes both": D2/D3 only fire on `hasSectionBody === false`. Case: unchanged-check test asserts exit 0/finding-absent on a body-bearing page (T1).
- C1 "with or without `---` lines and HTML comments": D1 comment/`---` stripping is the decision under test. Cases: `check-writing-pages` heading-only + comment + `---` variant (red); review-edit blank-with-end-marker + body-negative `<!-- no body -->` comment variant (red); multi-line comment case inside same tests.
- C1 check-writing-pages "fails … section is blank": D2 finding text/name locked; case asserts `objectContaining detail 'what-to-expect: section is blank'` (exact text since it's literal output text — mechanical).
- C2 "changed … by a shell command": mutations run via `sh -c` (`printf >>`, `cat >`, `rm`, `mkdir`+`printf`) so the write path is Bash-like, matching #808 (T1 cases).
- C2 added/removed files: D4 records only existing files. Cases: `sh` append to spec (changed), new business file (added), `rm` of spec (removed), meta-mapping create+edit (changed), all-unchanged → exit 0.
- C3a record-unresolvable-spec: D6. Case: manifest `spec_path` dangling → spawn `record`, assert code≠0, stderr contains the spec path, no output file (red).
- C3b check-missing-map: D5. Case: hand-built `before.json` with `input_hashes` deleted → `check` code≠0 naming `input_hashes` (red).
- C4 "recorded outcome reproduced": D7 mapping rule. Case: the four replays themselves; each regenerates records via real `record` before comparing — green both before and after implementation by construction (old code tolerates extra files it doesn't hash; check pass/fail equal).
- D4 manifest-tolerance: "no manifest.yaml or no spec_path row → no specs" — case: selection-test's manifest has no `spec_path` rows → `record` exit 0 (existing test keeps it covered).
- D4 selection-independence: `--units` still hashes every `spec_path` row (design wording; specs change only pre-review). Reachable break: `--units` run with a spec changed on an unselected unit → flagged `input_changed` — intended by design.
- C2-vs-`supersedeReviewedPages`: record shape must not break the completion path — `input_hashes` is ignored there (D-confirmed by reading `ReviewBeforeRecord`); `reviewed-pages-stay-complete.test.ts` stays green as the regression proof.
- Body rule on `<!-- /section -->`: T1 body case keeps `<!-- /section -->` lines and passes — proves end markers don't turn a section blank.

## Units and waves

- **W1-U1 `page-sections` module**: `.claude/skills/_shared/libraries/page-sections/index.ts`. No deps.
- **W2-U2 `check-writing-pages`**: `.claude/skills/test-verify/scripts/check-writing-pages.ts` (structureIssues only). Needs U1.
- **W2-U3 `check-review-edit`**: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`websitePage`, `LaneRecord`, `compareLane`, CLI). Needs U1. Disjoint owned paths with U2; both share only the W1 prerequisite → same wave 2.
- Test files (committed by this pass before product code): new `.claude/hooks/tests/review-edit-guards.test.ts`; edits in `check-writing-pages.test.ts`, `check-review-edit-selection.test.ts`, `review-copy-edit.test.ts`, `client-voice-spine.test.ts`, `website-rewrite.test.ts`, `local-area-facts.test.ts`. No worker reassignment needed at implement; workers edit only their owned source files, tests are already on the branch.

Docs: one line each — `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` (no change: same finding kind/text), `write-review-copy/SKILL.md` (no change: no prose change per design), `subroutines/lanes/website.md` (no change). No agent doc affected.

## Proof table

| # | Criterion | Boundary & observation | Command (via `akrogon run-check`) | Size | Rerun trigger |
|---|-----------|------------------------|-----------------------------------|------|---------------|
| 1a | heading-only fails writer check, body passes | `check-writing-pages` findings on ecom/lbw fixtures, before/after | `bun test .claude/hooks/tests/check-writing-pages.test.ts` | seconds | any edit to `page-sections` or `check-writing-pages.ts` |
| 1b | heading-only fails review check `section_blank`, body passes | CLI `record`→`check` on temp site | `bun test .claude/hooks/tests/review-edit-guards.test.ts -t blank` | seconds | `check-review-edit.ts`/module edits |
| 2 | input_changed on shell-changed spec/business/meta-mapping; clean when unchanged | CLI exit 1 + finding lines | same file `-t input` | seconds | hash-collection edits |
| 3 | record non-zero naming spec_path; check non-zero naming missing map | CLI stderr | same file `-t 'spec\|hash map'` | seconds | CLI/compareLane edits |
| 4 | recorded replays reproduce outcomes | generated before-record vs recorded outcome | `bun test .claude/hooks/tests/client-voice-spine.test.ts -t 'compareLane'`; `-t 'check-review-edit'`; `bun test .claude/hooks/tests/website-rewrite.test.ts -t 'r3'`; `bun test .claude/hooks/tests/local-area-facts.test.ts -t compareLane` | minutes | replay/test edits |
| reg | selection and supersede stay green | existing suites | `bun test .claude/hooks/tests/check-review-edit-selection.test.ts .claude/hooks/tests/reviewed-pages-stay-complete.test.ts .claude/hooks/tests/review-copy-edit.test.ts` | seconds | any `check-review-edit.ts` edit |

## New/changed tests this pass (red state recorded below after run)

- `review-edit-guards.test.ts` (new): blank-section check cases, input_changed cases, record/check error cases — expected RED before product code (no `section_blank`/`input_changed`/`input_hashes`/`spec` assertion exists).
- `check-writing-pages.test.ts`: +3 blank-section cases (heading-only; heading+`---`+comments; body-presence guard) — RED before D2.
- `check-review-edit-selection.test.ts`: `pageText` body line — GREEN both sides (Test-Change trailer on commit).
- `review-copy-edit.test.ts`: website lane temp project — GREEN both sides (Test-Change trailer).
- `client-voice-spine.test.ts`, `website-rewrite.test.ts`, `local-area-facts.test.ts`: replay before-record generation — GREEN both sides (Test-Change trailer).

## Implementation notes

- 2026-11-22 (check.fix): review-B F1 — `website-rewrite.test.ts` r3 must rerun `record` over the capture's pre-review pages, not the post-review tree the temp project copies. Pre-review bytes are recovered inside the test from the review transcript's `cat -n` read (`toolu_01CjPPhVz4MTm1CndppAsvLB`), pinned to the committed `rewrite-before.json` sha256s, written for the record rerun and restored for check. Brief criterion 4 requires the recorded command rerun to cover the recorded state. Proof commands also gain the `./` path prefix Bun requires (see report.md correction table).


2026-11-22, A at implement: constraints absent from the D-list, recorded here rather than in locked decisions.

- `input_hashes` map keys are `repoRelativePath(resolved)` — a spec_path stored absolute, `/.spec/...` or bare resolves to the same key across record and check. Detail strings are `changed`/`added`/`removed`.
- The `input_hashes` requirement applies only when the before record's `lane` is `website`; other lanes' committed records keep no map (D5).
- `record`'s dangling-spec_path error throws before the record file is written (test asserts no file).
- Hash candidate collection order is deterministic: sorted spec rows then sorted business files then sorted meta-mapping matches; diff output sorted by path.
- `workspace root` derivation uses the `test-meta-content-coverage-cases.ts` parent-of-`deliverables` rule on the resolved absolute target path; a target with no `deliverables` ancestor contributes no meta-mapping candidates.
- Refresh 2026-11-22: branch rebased 9c9a9f63d7 → 79ddb36cf2 (new AKROGON_BASE); tests commit is now cf1205e34f. New base commits a17c9002aa/83d9a4eea3/79ddb36cf2 are wireframe-path validation in batch-lane — disjoint from this leaf's files.

## Red-run records

- `check plan-red-guards: 1` (`bun test ./.claude/hooks/tests/review-edit-guards.test.ts`, log `implementation/check-plan-red-guards-1795356945930-526481.log`): 2 pass, 9 fail. All nine guard cases red as intended — `check` exited 0 on `section_blank`/`input_changed` breaks (no such findings exist), `record` exited 0 on a dangling spec_path, `check` exited 0 with `input_hashes` deleted. Passes: the two unchanged-behavior cases (`body text in the section is clean`, `every input unchanged is clean`). Intended red on all criteria 1b/2/3 cases.
- `check plan-red-writing: 1` (`bun test ./.claude/hooks/tests/check-writing-pages.test.ts`, log `implementation/check-plan-red-writing-1795356962073-538619.log`): 45 pass, 2 fail — exactly the two new blank-rule cases (`a section holding only its heading is blank and section-missing`, `a heading-only section stays blank with --- lines, end markers and comments inside`), each `Received: []` proving today's checker passes heading-only sections as criterion 1 states. The body-presence case passes both sides.
- `check plan-green-regression: 0` (selection + reviewed-pages-stay-complete + review-copy-edit, log `implementation/check-plan-green-regression-1795356969663-539693.log`): 29 pass, 0 fail.
- `check plan-green-replays: 0` (website-rewrite r3 incl. re-recorded `record` argv, log `implementation/check-plan-green-replays-1795356973501-549644.log`): 1 pass.
- `check plan-green-local: 0` (local-area-facts whole file incl. generated-record compareLane, log `implementation/check-plan-green-local-1795356972946-549647.log`): 5 pass.
- `check plan-green-spine: 0` (client-voice-spine all four lanes' (c) tests incl. converted website lane, log `implementation/check-plan-green-spine-1795356980721-553622.log`): 4 pass.
- `check plan-green-ecom: 0` (ecommerce check-review-edit replay, all 4 ECOM_FULL cases, log `implementation/check-plan-green-ecom-1795356984048-553624.log`): 4 pass.

Condition-to-case red coverage (beside the conditions above): the `record` non-zero-on-dangling-spec case is red because no spec assertion exists; the missing-map check case is red because no `input_hashes` requirement exists; `input_changed` cases are red because no hash diff exists; `section_blank` cases are red because no blank rule exists in `comparePage`; `check-writing-pages` blank cases are red because `sectionBody().trim() === ''` counts headings as body. Each failing output is the missing-behavior violation itself — no temporary product edit needed, and none was made.
