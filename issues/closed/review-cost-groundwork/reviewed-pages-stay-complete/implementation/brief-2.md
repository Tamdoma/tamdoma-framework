# Brief U2: supersede write for reviewed writer artifacts

## 1. Goal
Plan D4, D5. Add `supersedeReviewedArtifacts` to `unit-outcomes.ts`. It updates a complete writer record for each page a passing review edited, when the record's stored hash equals that page's pre-review hash. Records are never deleted.

## 2. Acceptance criteria
1. Export `supersedeReviewedArtifacts(manifestDir: string, preReview: ReadonlyMap<string, string>, review: { attempt_id: string; log_path: string }): string[]`. `preReview` maps an absolute page path to its pre-review raw-hex sha256. It returns the sorted superseded unit ids.
2. No `<manifestDir>/unit-outcomes.json` → returns `[]` and creates no file (no lock file either).
3. Under `withOutcomeLock`, for every request and every record with `disposition === 'complete'`: an `artifact_revision` key is *reviewed* when `resolveDeclaredPath(key)` is in `preReview`, its stored hash equals that pre-review hash, and the current file bytes exist and hash differently. Records with no reviewed key are untouched.
4. A record with at least one reviewed key gets a new `AttemptRecord` appended to `attempts`:
   - `kind`: the record's kind
   - `disposition: 'complete'`
   - `attempt_id`: `review.attempt_id`
   - `artifact_revision`: the old map with each reviewed key set to the current hash, other keys kept
   - `input_revision`: copied unchanged, never recomputed (D5: spec drift must still void)
   - `evidence`: `{ log_path: review.log_path, result: 'reviewed', outputs: <reviewed keys>, findings: [] }`
   - `recorded_at`: now ISO
   - `log_fingerprint`: sha256 hex of the review log bytes

   Then mirror it onto the top-level record (`Object.assign(record, attempt)`), as `recordOutcomes` mirrors a winning attempt.
5. Skip a record already holding an attempt with the same `(attempt_id, log_fingerprint)` (LESSONS.md:26-27). Write the store (`writeStoreAtomic`) only when something was superseded.
6. Nothing else in the file changes. `revisionsMatch` stays as is.

## 3. Read first
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `recordOutcomes` (pattern to copy for attempt append and mirror), `withOutcomeLock`, `writeStoreAtomic`, `fileBytes`, `sha256Hex`, `resolveDeclaredPath`, `revisionsMatch`
- /home/ivan/.claude/skills/implement-issue/ponytail.md

## 4. Change list and interfaces
- Owned path: `.claude/skills/_shared/scripts/unit-outcomes.ts` only. Place the function just before `export function readOutcomes`.
- The consumer (unit U3, a later wave) calls it from `skill-completion.ts` with `manifestDir` = the review's resolved `outputs.deliverable_dir` (the writer pages dir, which holds manifest.yaml and unit-outcomes.json).
- Must land first: nothing. Shared test resource: none. Worktree created at: 6fb1f5a3abcf3aa6f5225da9b2e005f7c63f2117.

## 5. Do-not
- Return a mismatch with evidence to A instead of changing scope, an interface or another unit's file. Exception: a revised brief from A.
- Write and edit no test. `.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` is A's. If it is wrong or stays red once your code is right, return a mismatch.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make one unit commit.
- Stop no process by command-line pattern.
- Add no co-author line to the commit.
Reasons restated: scope stays in plan.md; tests are locked after planning; the stash is shared; pattern kills hit other runs. Exception for each is a revised brief from A.

## 6. Steps
1. Add the function per criteria 1-5.
2. Run the section 7 commands.
Advisory size: 1 file, under 8 turns.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/unit-outcome-consumers.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts` (must stay green)
- `bun run hooks:typecheck`

The leaf test `reviewed-pages-stay-complete.test.ts` needs U3 too, so it is not yours to run green.

## 8. Done-when and report
Criteria 1-6 shown by code and the commands above.
Keep command output only through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
