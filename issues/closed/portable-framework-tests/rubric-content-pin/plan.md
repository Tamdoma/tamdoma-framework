# Plan: rubric-content-pin

Slot A synthesis from `brief.md` + `design.md` (locked: test-portability.md Q4a). No dissent between brief and design. `akrogon status` shows no `Missing:` env lines; `grants: []`, no paid or covered launches in this plan, so no count lines are required.

## Read-first

- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — the driver; `runKind`, `KINDS`, `fixtureRelFor`, `copyEvidenceToFixtures`.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — the pin test (`recording revisions pin the current rubric`, the only `git show` consumer here) and the replay `describe.each`.
- `.claude/workflow/scripts/lib/rendered-review-case.ts` — `renderedReviewCaseDirs` enumerates `<kindRoot>/<name>/recording/` dirs (case/ may be absent); both driver and test already import it.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15,photo-carry,nav-wrap}/recording/{evidence.json,README.md}` — the four recordings; none carries `rubric_blob` today; all four READMEs carry re-bind instructions naming `re_derived`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — env `CLAUDE_PROJECT_DIR` pins the root when it isn't a git checkout (no guard); `setRepoRootOverride` is what `main` uses.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt` writes only under the manifest dir of the handoff's `manifest_path`; a missing manifest parses as `{}`.
- `docs/reference-index.md`, `learnings/LESSONS.md` — read; no lesson changes this design.

## Decisions

- D1 `lib/rendered-review-case.ts` gains `export const RENDERED_REVIEW_RUBRIC_REL = '.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md'` and `export function gitBlobId(bytes: Uint8Array): string` — sha1 hex over `"blob " + bytes.length + "\0"` + bytes. One pure function, used by driver and pin check (criterion 4). Module already imports `crypto`.
- D2 `run-unit-outcome-proof.ts`: `runKind` becomes `export`, signature gains trailing `launcher: (l: SkillLaunch) => Promise<SessionRecord> = launchSkillSession`; the `launchSkillSession(...)` call inside goes through `launcher`. `main`'s call site is unchanged.
- D3 `runKind` reads `<consumerRoot>/RENDERED_REVIEW_RUBRIC_REL` and computes `rubricBlob = gitBlobId(...)` immediately before the launcher call, only when `spec.kind === 'rendered-review'`; `evidence` gains `rubric_blob` beside `source_revision` under the same condition. A missing rubric throws before any launch (malformed consumer; no fallback, matching the driver's refuse-early style).
- D4 `copyEvidenceToFixtures` moves from `runKind`'s return expression into `main`'s kind loop (same order, same args). Reason: the criterion-4 test calls `runKind` over a scratch consumer; without the move it would overwrite the committed `stub` recording. `KindRunResult.fixtureDir` stays, populated in `main`.
- D5 Export `KINDS` and types `KindSpec`, `KindSeed`, `KindRunResult`, so the test uses the real rendered-review spec instead of a driftable copy.
- D6 Pin test rewritten as `recording rubric_blob pins the current rubric`: helper `rubricPinFailures(kindRoot, expectedBlob)` in the test file collects `<name>: rubric_blob missing` / `<name>: rubric_blob <a> != current rubric <b>` for every recording dir (no early return — criterion 2 names each), `pinFailureText(failures)` appends `PIN_GUIDANCE` ("Re-derive the recording under the current rubric and update rubric_blob in its evidence.json"), `expect(failures, pinFailureText(failures)).toEqual([])`. `expectedBlob = gitBlobId(current rubric bytes)` via dynamic import. No `git show`, no revision resolution anywhere on the pin path. Comment block above updated to the content-id binding.
- D7 Negative test `the rubric pin names each recording whose rubric_blob is wrong or missing`: scratch `kindRoot` of `<name>/recording/evidence.json` files (renderedReviewCaseDirs needs only `recording/`), blobs fabricated via `git hash-object --stdin`; asserts the named lines for wrong, missing, and all-recordings-on-flipped-rubric, plus `pinFailureText` containing each name, `re-derive` and `rubric_blob`.
- D8 Criterion-4 test `runKind writes rubric_blob from the consumer rubric before the session launches`: scratch consumer carrying only `RENDERED_REVIEW_RUBRIC_REL` (bytes distinct from the repo's); `CLAUDE_PROJECT_DIR` pinned to it (non-git temp, guard inert) + `resetRepoRootCache` before/after, same pattern as the replay test; literal `KindSeed` (`snapshotRoots: []`, manifestRel `m.yaml` absent → evaluator sees `{}` and its outcome write lands in scratch); injected launcher rewrites the rubric file, then throws. Asserts `evidence.rubric_blob === gitBlobId(pre-launch bytes)`, `!== gitBlobId(post-launch bytes)`, `failures` names `launchSkillSession threw`, and a second `runKind` on the `extraction-review` spec writes no `rubric_blob`.
- D9 `gitBlobId` agreement test: empty, 1-byte, repeated-text and random 1 KiB inputs equal `git hash-object --stdin` output.
- D10 Hand-write `"rubric_blob": "c3b6e4e18895dad26b9838b61fb03c225b0f9c43"` beside `source_revision` in the four `evidence.json` (standing-design sanctioned one-time metadata write; the pin check verifies it). `source_revision`/`re_derived` untouched. Update the four recording `README.md` re-bind instructions to name `rubric_blob`.
- D11 Open question resolved: no strict parser of these `evidence.json` exists (`unit-outcome-spine.test.ts` casts; the `additionalProperties: false` schema at `satellite-review-records.ts:541` covers `site-review.json`, not evidence). No schema change.

## Waves

One unit, serial-solo (shared files, sequential criteria): `implement-issue` A implements directly.

| Unit | Owns |
|---|---|
| U1 | `lib/rendered-review-case.ts` (D1), `run-unit-outcome-proof.ts` (D2–D5), `check-unit-outcome-proof.test.ts` (D6–D9), the four `evidence.json` + `README.md` (D10) |

## Docs

Affected human docs: the four `rendered-review/*/recording/README.md` (D10). No agent doc (`SKILL.md`, `AREA.md`, `AREA`, orchestrator) mentions the rubric pin — none affected.

## Done-criteria → proof

### C1 — pin passes in depth-1 clone and in the main checkout

- Observation: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t 'rubric_blob pins'` exits 0 in a `git clone --depth 1 -b rubric-content-pin file:///home/ivan/Work/infra/tamdoma/framework` scratch dir (after `bun install --frozen-lockfile --backend=copyfile`), and in this worktree. Boundary: the real pin test over the real committed fixture tree; clone uses file:// transport so depth-1 is real (no `--local` fallback). Before: red — `git show 97d9a9ebb51d:<rubric>` fails, object absent (readiness P6). After: green with no git-object lookup. Product failure caught: rubric drift silently unbound; clone-only breakage (the original defect class). Size: minutes. Rerun trigger: any edit to rubric bytes, `rubric_blob` values, `gitBlobId`, or `rubricPinFailures`.
- Conditions traced: (a) pin path must not resolve commits — only D6 touches it; the rewritten code path contains no git spawn (asserted by the clone run itself); (b) all four recordings must match — `rubricPinFailures` iterates `renderedReviewCaseDirs` and collects, never short-circuits (D7's all-flipped sub-case fails when a recording is skipped). Red proof: recorded below (missing export before D1 lands; missing `rubric_blob` ×4 once the function exists).

### C2 — one rubric byte fails the pin, naming each bad recording, with re-derive guidance; wrong or missing `rubric_blob` fails

- Observation: D7 negative test exits 0: three named failure lines for missing/wrong/all-flipped, and `pinFailureText` carries each name plus `re-derive`/`rubric_blob`. Boundary: the same helper the pin assertion runs. Before: the old test stopped at the first mismatch and named no field. After: green. Failure caught: stale or absent `rubric_blob` passing silently; single-name-only reporting. Command: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t 'names each recording'`. Size: seconds. Rerun trigger: edits to `rubricPinFailures`/`pinFailureText` or `evidence.json` readers.
- Sabotage red (temporary edits, discarded before the test commit): (a) `rubricPinFailures` returns `[]` unconditionally → test red on missing names; (b) missing-blob check dropped → test red on `missing-blob`. Outputs recorded below.

### C3 — four recordings carry `rubric_blob: c3b6e4e…`; `source_revision`/`re_derived` unchanged

- Observation A: pin test green (c3b6e4e is the current rubric's id, per `git hash-object --no-filters` observed this pass). Observation B: `git diff 048383df936e0e4031a137472ba9aef0713990dc -- '*/recording/evidence.json'` shows only `+ "rubric_blob"` lines. Boundary: the committed files. Failure caught: provenance rewrite, wrong id value. Size: seconds. Rerun trigger: evidence.json edits.
- Conditions: `source_revision`/`re_derived` unchanged — only D10 writes these files and it adds one line; proven by the diff command, no extra test.

### C4 — rendered-review `runKind` writes `rubric_blob` from the consumer's rubric immediately before launch; shared pure function equals `git hash-object`

- Observation: D8 test green — scratch-rubric id in `evidence.json`, unchanged by mid-launch rubric rewrite, absent for `extraction-review`; D9 test green on fixed bytes. Boundary: the real `runKind`/`gitBlobId` exports, launcher seam (design: ordinary test seam). Before: red, `runKind`/`gitBlobId`/`KINDS` not exported. After: green. Failures caught: rubric read from repo instead of consumer; read after launch; field written for the wrong kinds; `evidence.json` lost on failed launch; sha1 framing bugs. Command: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t 'runKind writes rubric_blob'` and `-t 'hash-object'`. Size: seconds. Rerun trigger: driver or id-function edits.
- Conditions: "immediately before launch" — D8's launcher mutation makes any later read produce a different id; "only rendered-review" — the extraction-review sub-call; "same id as git" — D9. `runKind` writing to committed fixtures cannot happen post-D4 (call moved to `main`).

## Post-implementation checks

- `akrogon run-check --name 'cheap' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` — the configured `checks` command; brief names no whole run, nothing further.

## Red-run log

`bun test` needs a `./` path prefix (a bare relative path is treated as a name filter and matches 0 files); `-t 'pin the current rubric'` matched 0 tests — the name is `recording rubric_blob pins the current rubric`, so the filter is `-t 'rubric_blob pins'`.

- `pin-red-missing-exports` (check …052936-2327348.log): `recording rubric_blob pins the current rubric` red — `RENDERED_REVIEW_RUBRIC_REL`/`gitBlobId` undefined (ERR_INVALID_ARG_TYPE at line 463). Intended pre-implementation red for D1. Post-implementation red becomes `rubric_blob missing` ×4 until D10 lands.
- `gitblobid-red-missing-export` (check …055334-2328978.log): `gitBlobId is not a function` — intended red for D1.
- `runkind-red-missing-export` (check …055343-2328980.log): path.join throws on undefined `RENDERED_REVIEW_RUBRIC_REL`; `runKind`/`KINDS` not exported — intended red for D2–D5.
- `bun run hooks:typecheck` on the test-only tree: 12 errors, each naming a planned export (`gitBlobId`, `RENDERED_REVIEW_RUBRIC_REL`, `KINDS`, `KindSeed`, `runKind`) — interface red consistent with the test design.
- `pin-negative-baseline` (check …057099-2330274.log): the naming test green on its own helpers, 6 expects.
- `pin-negative-sabotage-always-pass` (check …060773-2332427.log): temporary `return []` in `rubricPinFailures` → test red (expected 2 named lines, got []). Discarded.
- `pin-negative-sabotage-no-missing-check` (check …065272-2335683.log): missing-blob branch dropped → test red (`rubric_blob undefined` reported instead of `rubric_blob missing`). Discarded.
- `pin-negative-restored` (check …069269-2337554.log): green after revert, 6 expects.

Test commit: `2d810372e test(rubric-content-pin): pin rendered-review recordings by rubric blob id` (Test-Change trailer), before any product code.
