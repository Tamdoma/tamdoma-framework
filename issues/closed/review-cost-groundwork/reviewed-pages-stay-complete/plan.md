# Plan: reviewed-pages-stay-complete

Base: `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Worktree: `/home/ivan/.akrogon/worktrees/framework/reviewed-pages-stay-complete`. No credentials named by the design. `akrogon status` prints no `Missing:` line. No model stage, no paid or live call, no grant used.

## Read first

- `docs/reference-index.md` (grounding index), `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`.
- `learnings/LESSONS.md:26-27`: the outcome store dedupes on `(attempt_id, log_fingerprint)` and never deletes records. The supersede uses the review's own attempt id and log hash.
- `.claude/skills/write-review-copy/SKILL.md` Step 3 and Step 6 (`<log_path stem>.before.json`), `subroutines/lanes/website.md` (target is `outputs.deliverable_dir`, `manifest.yaml` sits beside the pages).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`websitePage`, `recordLane`, `resolveSelection`).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`recordOutcomes`, `revisionsMatch`, `withOutcomeLock`, `readOutcomes`, `unitStatus`, `unfinishedUnits`).
- `.claude/hooks/posttool/skill-completion.ts:278-284` (`evaluateAttempt` call) and `:415-431` (final `result`, `finalizeDispatchRecord`).
- `.claude/hooks/infrastructure/verification-gates.ts:81-106,183-220` (`readOutcomeUnits`, `unitArtifactPaths`, `problemRecordContext`).
- `.claude/skills/_shared/scripts/batch-size-fit.ts:114-125` (`createBatchItems`, the create CLI's emitted-items rule, called by `batch-lane.ts:233`).
- `.claude/workflow/orchestrator/parallel.md:114`.

## Decisions

- **D1 Before file hash.** `websitePage` adds `sha256`: raw hex sha256 of the page bytes, the same format `artifact_revision` stores. `check` never compares it, so `check` stays read-only and its findings are unchanged.
- **D2 Which completion is a passing website review** (design open question). Skill name `write-review-copy`, the final `CompletionResult` is `passed`, and the before file at `<result.log stem>.before.json` has `lane: 'website'`. The lane comes from the record the review wrote itself. `resolveDispatchRoute` is not used: it needs blueprint phase resolution and a direct-mode review has no route. The pages dir is `handoff.outputs.deliverable_dir`, resolved with `resolveRepoPathField`. It is also the writer manifest dir, so the store is `<deliverable_dir>/unit-outcomes.json`.
- **D3 Call site.** The supersede runs after the final `result` is computed and before `finalizeDispatchRecord` (`skill-completion.ts:415-431`). **Note for review:** the design places it "beside `evaluateAttempt` at :278-284", but pass/fail is unknown there. A call at that point would supersede on a failed review (violation V3 below). The design's requirement "completes and passes" wins over the placement wording.
- **D4 Supersede write.** New export in `unit-outcomes.ts`: `supersedeReviewedArtifacts(manifestDir: string, preReview: ReadonlyMap<string, string>, review: { attempt_id: string; log_path: string }): string[]`. The map goes from absolute page path to pre-review hash. It does nothing when no store file exists, and never creates one. Under `withOutcomeLock` it looks at every request's `complete` record. An `artifact_revision` key is reviewed when it resolves (`resolveDeclaredPath`) to a page in the map, its stored hash equals that page's pre-review hash, and the bytes on disk differ from it. A record with at least one reviewed key gets a new `AttemptRecord` with:
  - `disposition: 'complete'`
  - `attempt_id`: the review handoff id
  - `log_fingerprint`: sha256 of the review log
  - `artifact_revision`: the old map with reviewed keys set to the current hash
  - `input_revision`: copied unchanged
  - `evidence`: `{ log_path: <review log>, result: 'reviewed', outputs: <reviewed keys>, findings: [] }`

  The attempt is appended, and its fields are mirrored onto the top-level record as `recordOutcomes` does. Records are never deleted. A repeat with the same `(attempt_id, log_fingerprint)` is skipped. The store is written only when something changed. The function returns the superseded unit ids.
- **D5 Spec drift.** `input_revision` is copied, never recomputed, so spec drift before or after the review still voids through `revisionsMatch`.
- **D6 Older before shape** (design open question). A page entry without a string `sha256` is left out of the map and supersedes nothing.
- **D7 Errors.** On a passing `write-review-copy` completion, any error from the supersede path (missing or unparseable before file, store error) is caught at the call site, the same way the repo handles `evaluateAttempt` errors at `:278-284`. It is recorded with `recordDispatchSkillFailure(dispatch, 'review supersede error: ' + message, true)`, and the result becomes `blockedResult(skillName, 'SKILL_FAILURE', <before path>, null, <message>, logPath)`. It is loud and never success-shaped. Every lane's Step 3 writes the before file, so a missing file is a real defect.
- **D8 Other consumers** (design open question). All of these read the top-level fields that D4 mirrors, so they read the superseding record with no change:
  - `unitStatus`, `unfinishedUnits` and `readOutcomes` (`unit-outcomes.ts:730-756`)
  - `advance-phase.ts:424,530,547,666`
  - `batch-lane.ts` create through `createBatchItems` → `unfinishedUnits`, and sync through `unitStatus`
  - `verification-gates.ts:96-106,200-208` (`readOutcomeUnits`, raw store)

  The test proves `unitStatus`, `createBatchItems` and `problemRecordContext`.
- **D9 Exclusions held.** `revisionsMatch` is unchanged. `check` writes nothing. `website-rewrite.test.ts` c2 and every committed recording are unchanged. `capture-website.ts:877` edits `sports-injury.md` after the writer sync, so on the rewrite recording that page's pre-review hash will not match and it stays non-current. That is correct behavior.

## Interfaces

- `check-review-edit.ts`: `type WebsitePage = { kind: 'website'; sha256: string; frontmatter: string; section_ids: string[]; metadata_delimiters: number; approved_spans: string[] }`.
- `unit-outcomes.ts`: `export function supersedeReviewedArtifacts(manifestDir: string, preReview: ReadonlyMap<string, string>, review: { attempt_id: string; log_path: string }): string[]`.
- `skill-completion.ts`: add `supersedeReviewedArtifacts` to the existing `require('../../skills/_shared/scripts/unit-outcomes')` block (`:93`). Add one private helper that reads the before file, builds the map and calls it. Read the before JSON with the `LaneRecord`/`PageInvariants` types exported from `check-review-edit.ts`, or a local narrow shape. Treat `sha256` as possibly absent (D6).

## Waves

Wave 1 (parallel, disjoint paths, no shared live resource):
- **U1** `.claude/skills/write-review-copy/scripts/check-review-edit.ts`: D1. Depends on nothing.
- **U2** `.claude/skills/_shared/scripts/unit-outcomes.ts`: D4, D5. Depends on nothing.
- **U4** `.claude/workflow/orchestrator/parallel.md:114`: rewrite the last sentence of "Selected-page rewrite". New rule: after a passing review, the writer outcome record stays current for each page the review edited, because the review completion supersedes it with the reviewed hash. A page edited outside a review, or a unit whose spec changed, still reads pending. Depends on nothing.

Wave 2:
- **U3** `.claude/hooks/posttool/skill-completion.ts`: D2, D3, D6, D7. Depends on U2 (calls its export).

Docs: `parallel.md` (U4) is the only affected doc. `write-review-copy/SKILL.md` Step 3 and `lanes/website.md` name the command, not the record's fields, so they stay unchanged.

## Criteria → observation

Test: `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` (new, committed before product code).

Proof command: `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts`. It runs on the configured bun:test runner and takes seconds. Rerun it on any change to the four owned files or the test. The `cheap` check covers typecheck and lint.

Boundary: a temp project root. A real writer `evaluateAttempt` records units complete. The real `check-review-edit.ts record website` CLI writes the before file. The review edits pages, and the real `completeDispatchResult` completes the review dispatch with a fixture `write-review-copy` SKILL.md. Consumers are then read in the same process.

| Criterion | Before → after | Product failure caught | Cases |
|---|---|---|---|
| 1 | reviewed unit `pending` → `complete`+`current`. `createBatchItems` emits it → omits it. `problemRecordContext(...).evaluator.unit_revisions.reviewed.attempt_id` goes from writer id → review id. | Rewind after a review redoes reviewed pages (#729 obs. 1) | "the before file stores…", "a reviewed unit reads complete and current…", "batch-lane create does not re-emit…", "the verification-gate reader reads the superseding record" |
| 2 | `outside`, `after`, `specdrift` read `pending` before and after | Supersede excuses a non-review edit or spec drift | "a page edited outside the review before it…", "a page edited after the review…", "a unit whose spec input changed…" (plus "a unit the review did not edit stays complete…") |
| 3 | FAILED review: unit `pending`, store bytes unchanged | Supersede on a failing review | "a FAILED review leaves…" |
| 3/D6 | before file without `sha256`: unit `pending` | Older before shape treated as a match | "a reviewed unit recorded under the older before shape…" |
| 4 | `parallel.md` sentence says stale → says current after a passing review | Doc contradicts behavior | Read by the reviewing seat |

### Conditions checked per decision (traced, each shown red by a temporary violating edit on a throwaway implementation, all discarded before the test commit)

The throwaway implementation followed D1–D7. With it the test was green: `check green-temp-impl: 0 …/implementation/check-green-temp-impl-1795098528896-1427632.log`.

- **C1 (D4 hash guard): only a page whose stored hash equals its pre-review hash is superseded.** Violation V1 drops `pre === hash`, so any reviewed page is superseded. Red: `check red-v1-hash-guard: 1 …/implementation/check-red-v1-hash-guard-1795098526920-1426290.log`, failing "a page edited outside the review before it still reads pending" and "batch-lane create does not re-emit a reviewed unit" (11 cases, 2 fail).
- **C2 (D5): spec drift still voids.** Violation V2 recomputes `input_revision` at supersede time. Red: `check red-v2-input-drift: 1 …/implementation/check-red-v2-input-drift-1795098527300-1426531.log`, failing "a unit whose spec input changed still reads pending" and the create case (2 fail).
- **C3 (D3): no supersede unless completion passes.** Violation V3 calls the supersede on any `write-review-copy` completion with a log. Red: `check red-v3-not-passed: 1 …/implementation/check-red-v3-not-passed-1795098527736-1426698.log`, failing "a FAILED review leaves the reviewed unit pending and the store unchanged" (1 fail).
- **C4 (D6): older before shape supersedes nothing.** Violation V4 treats a missing `sha256` as a match. Red: `check red-v4-old-shape: 1 …/implementation/check-red-v4-old-shape-1795098528126-1427230.log`, failing the older-shape case (1 fail).
- **C5 (D4): a later edit still voids (reviewed hash stays checked live).** Violation V5 drops reviewed keys from the new `artifact_revision`. Red: `check red-v5-after-edit: 1 …/implementation/check-red-v5-after-edit-1795098528506-1427433.log`, failing "a page edited after the review still reads pending" and the criterion 1 cases (4 fail).
- **C6 (D4): idempotent, never deletes.** Traced: the skip on an existing `(attempt_id, log_fingerprint)` and append-only `attempts[]`. The dispatch claim already prevents a second completion of one review, so no case in the same process can reach a repeat. No separate case.

### Red on main

`check red-main: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/reviewed-pages-stay-complete/implementation/check-red-main-1795098537628-1431015.log`. 4 fail, 7 pass. The 4 failures are the before-file sha256 (`undefined`), the reviewed unit (`pending`), create re-emitting `reviewed`, and the gate reader seeing `writer-r1-pass`. The 7 negative and guard cases pass on main because nothing supersedes there. Each of them was shown red above against its violation.

Typecheck of the new test: `check hooks-typecheck: 0 …/implementation/check-hooks-typecheck-1795098553127-1432511.log`.

## Open limitations

- `advance-phase.ts:526-545` excuses a hard-broken writer dispatch only when the unit's proof `attempt_id` is a later writer dispatch. A superseded unit's `attempt_id` is the review id, so that excusal does not apply to it. Before this leaf the same unit was non-current and failed the proof anyway, so nothing gets worse.
- Committed recordings are not re-recorded. c2 stays true on its frozen tree (repeats-move-to-verify owns that update).
- B's standing dissent (off route with one parallel.md sentence) is held in the design.

## Implementation notes

- 2026-11-19: For F2, determine the full passing verdict and complete the writer outcome update before freezing or committing step outputs and advancing the blueprint. The brief's third criterion and the design's passing-completion rule require a review that reports a supersede failure to stay blocked.
- 2026-11-19: Operator correction (design.md, choice 3) narrows criterion 2. An outside edit means one made before the review's `record` step or after it completes. An in-window edit by something else is credited to the review, a documented limitation that is not tested. `parallel.md:114` is narrowed to match. No code or test change.
