# Report: rubric-content-pin

Serial-solo run (one unit, per plan Waves). Base `048383df93`, head `f2a550be1`. No refresh needed — `origin/main` was already `048383df93` (fetch, implement pass). No grants, no paid launches, no env names; no count lines.

## Changed files and why

- `.claude/workflow/scripts/lib/rendered-review-case.ts` — `RENDERED_REVIEW_RUBRIC_REL` + `gitBlobId` (D1): the one exported pure id function (sha1 of `blob <len>\0` + bytes) shared by driver and pin.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — `runKind` exported with a trailing `launcher` param defaulting to `launchSkillSession` (D2); `rubricBlob` computed from the consumer's rubric bytes immediately before the launcher call for `rendered-review` only, written as `rubric_blob` beside `source_revision` (D3); `copyEvidenceToFixtures` moved to `main`'s kind loop so an exported `runKind` can never overwrite committed recordings (D4); `KINDS`, `KindSpec`, `KindSeed`, `KindRunResult` exported (D5).
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — test commit `2d810372e` (Test-Change trailer): pin rewritten to `rubric_blob` content-id comparison with named-failure collection; negative naming test; `gitBlobId`/`hash-object` agreement; `runKind` seam test with mid-launch rubric rewrite.
- Four `recording/evidence.json` — `"rubric_blob": "c3b6e4e18895dad26b9838b61fb03c225b0f9c43"` added (D10); nothing else touched (proven below). First write escaped an em-dash to `\u2014`; redone with `ensure_ascii=False`.
- Four `recording/README.md` — undated binding-rule sentences name `rubric_blob`; a rubric-pin note appended per file; dated re-derivation notes kept as history.

## Commands run

- `check rubric-pin-tests: 0` — the 4 new/rewritten tests green in worktree.
- `check unit-outcome-proof-full: 0` — all 46 tests in the touched file green (replay + case machinery unaffected).
- `check c3-evidence-diff: 0` — `git diff 048383df93..HEAD -- '*/recording/evidence.json'` shows only `+ "rubric_blob"` lines ×4.
- `check c1-depth1-clone-pin: 0` — `git clone --depth 1 -b rubric-content-pin file:///home/ivan/Work/infra/tamdoma/framework` (head `f2a550be1`, ~3.5 min wall incl. `bun install`): `git cat-file -e 97d9a9ebb51d` absent, pin tests green. The criterion-1 scenario.
- `bun run hooks:typecheck` — clean.
- `akrogon verify` — `verify leaf f2a550be196aafea1f6bc5d04f17b488afac998f: green` (includes the configured `cheap` check; logs `check-setup-…`/`check-cheap-…`).

## Criteria

1. Depth-1 clone pin pass + main-checkout pass — green (clone run above; worktree run in `rubric-pin-tests`). No `git show`/revision resolution on the pin path.
2. Byte change fails naming each bad recording with re-derive + `rubric_blob` guidance — the naming test green; sabotage reds recorded in `plan.md` (always-pass and dropped-missing-check both detected).
3. Four recordings carry `c3b6e4e…`; `source_revision`/`re_derived` unchanged — pin green asserts the value; diff shows the only evidence.json change is the added field.
4. Driver writes `rubric_blob` from the consumer rubric immediately before launch; shared pure function equals `git hash-object` — `runKind` test green (scratch rubric id, immune to mid-launch rewrite, absent on `extraction-review`); agreement test green on 4 byte cases.

## Limitations

- None open. `runKind`'s `run` path is proof-covered by the seam test, not by a live session (no paid lane needed; standing design forbids re-recording).
