# Implementation report: name-start-checked

Base: `36a8a264a523054ad7b087d8f7d663a128ab1e81` (`AKROGON_BASE` from `akrogon config`)
Committed head: `6433fa9eee0bf31ad5e2ba7112a6ae3bf29d0f3a`
Test commit already on branch before this pass: `6f54e9e11a` (planning seat, red run recorded in `plan.md`). This pass edited no test file.

## Refreshes

- Pass start: fetched `origin`; `origin/main` was still `36a8a264a523054ad7b087d8f7d663a128ab1e81`. Prior base = new base = `36a8a26`; prior head = new head = `6f54e9e11a`. No rebase move.
- Implement end, after committing `6433fa9eee`: fetched `origin` again; `origin/main` still `36a8a26`. Prior base = new base = `36a8a26`; prior head = new head = `6433fa9eee` ("Current branch name-start-checked is up to date"). `AKROGON_BASE` refreshed from `akrogon config` = `36a8a26`. No rebase move, no conflict.

## Changed files (this pass, commit `6433fa9eee`)

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` — one shared `TITLES` constant (`dr|mr|mrs|ms|prof`).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` — `labelBodyPair` reads the shared `TITLES` through a `SENTENCE_END` RegExp; behaviour unchanged.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` — `emitBlock`: a piece under `MIN_PROSE_CHARS` ending in a title or single-letter initial (preceded by start or a character that is not a letter, digit or period) with a following piece is replaced by the joined whole name (joined while it still ends in a title/initial, cut at the first `: `, outer punctuation stripped via `normalizeText`), emitted with `typed: true` so the matcher checks it below the floor. Following pieces are emitted unchanged; a skip marker still wins in the matcher, which checks skip before the floor.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — new algorithm step 10 states the name-start join; `## Prose Floor` states it as the one exception beside the floor (criterion 5).

This is the design's tried form (`issues/chart/name-coverage/slots/charting-diff.patch`); the resulting blob hashes for the three code files match that patch.

## Commands and proof results

Red run (planning seat, on base `36a8a26`): `akrogon run-check --name criteria-red -- bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` — 39 pass, 2 fail. Log cited in `plan.md`.

| Criterion | Command | Ran on | Result |
|---|---|---|---|
| 1, 2, 3 | `akrogon run-check --name criteria-green -- bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` | working tree identical to `6433fa9eee` | exit 0, 41 pass 0 fail (116 ms test-file time) |
| 1, 2, 3 (head rerun) | `akrogon run-check --name criteria-green-head -- bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` | `6433fa9eee` | exit 0, 41 pass 0 fail; log `check criteria-green-head: 0 .../implementation/check-criteria-green-head-1797430408325-198023.log` (this rerun's terminal output was piped through `tail`; the kept log and its check line carry the exit 0) |
| 4, kept fixtures | same test file run as above | `6433fa9eee` | `sentence-split`, `list-paragraphs` and `short-prose-skipped` fixtures pass within the 41 |
| 4, `Yes.` recorded run | `akrogon run-check --name criterion4-yes-head -- bun /home/ivan/Work/infra/tamdoma/framework/issues/open/name-coverage/name-start-checked/yes-recorded-run.ts` (worktree as cwd) | `6433fa9eee` | exit 0; quoted verdicts below |
| 5 | reviewing seat's reading of `INDEX.md` (evidence here, not a test) | `6433fa9eee` | step 10 and `## Prose Floor` state the rule beside the floor |

Logs: `check criteria-green: 0 .../implementation/check-criteria-green-1797430383882-190251.log`; `check criterion4-yes: 0 .../implementation/check-criterion4-yes-1797430385817-190790.log`; `check criterion4-yes-head: 0 .../implementation/check-criterion4-yes-head-1797430408481-197973.log`.

`Yes.` recorded run, quoted from the head run:

```text
cli exit=0 stdout=COVERAGE pass matched=1 missing=0 invented=1
Yes. => SKIPPED:BELOW_MIN_PROSE_CHARS
We serve all of Buffalo every day. => MATCHED
verdict unchanged from base: Yes. SKIPPED:BELOW_MIN_PROSE_CHARS, following sentence MATCHED, report pass
```

Base comparison for the same run is recorded in `plan.md` (`check criterion4-yes-base: 0 .../implementation/check-criterion4-yes-base-1797430311029-180912.log`): same three verdicts.

Full checks: `akrogon verify` on committed head `6433fa9eee` — `verify leaf 6433fa9eee0bf31ad5e2ba7112a6ae3bf29d0f3a: green`; setup log `check-setup-1797430395334-193236.log`, cheap log `check-cheap-1797430404710-193236.log`. Wall time: setup and cheap finished between 15:13:15 and 15:13:25 +0100 by log mtimes, under a minute. No `merge_checks` run by this seat.

## Known limitations (accepted in design, unchanged)

- A short sentence ending in a single letter or `ms.` (`Plan B.`, `5 ms.`) fails when a mockup separates it from its next sentence.
- A longer first piece (`Alexandria D.`) keeps its own separate check; other abbreviations keep today's skip.
- `Dr. Smith` found inside `Dr. Smithson` remains the accepted `label-sentence-end` limit.

No criterion is unverified: criteria 1-4 have the green runs above on head `6433fa9eee`; criterion 5 is the `INDEX.md` reading left to the reviewing seat, with the stated text in step 10 and `## Prose Floor`.
