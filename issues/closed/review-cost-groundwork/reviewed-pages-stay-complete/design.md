# Design: reviewed-pages-stay-complete

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### Review edits and writer outcome records (forks/writer-outcomes.md, Taken)

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: check-review-edit.ts `record` also stores each website page's pre-review sha256 in the before file; when a website write-review-copy run completes and passes in skill-completion.ts, a unit-outcomes write supersedes the record of each complete writer unit whose stored revision equals that pre-review hash, with the reviewed hash and the review log as its source. Any other edit or spec drift still voids. c2's re-emit expectation is false after this change and is replaced by the leaf's own red-first test; the leaf checks verification-gates.ts reads a superseded record. Deterministic, no paid run. Reason: the seed's expected outcome ("its edits do not leave writer units pending"); a rewind is a supported move (rewind-phase.ts) and the consumer paid 22 writer units for it; the fix sits where the stale state is created. Signpost: 3a.
- Rejected: off route with a parallel.md line (keeps the paid redo); relaxing revisionsMatch (shared by four batch lanes); writing records from `check` (read-only contract, fixture replays).
- Standing dissent: B (off route once PR1 shows rewind only).

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- skill-completion.ts reads the review's `<log_path stem>.before.json` (SKILL.md Step 3), not the capture harness's `.temp/` before files (C 3).
- c2 (website-rewrite.test.ts:243-263) stays unchanged in this leaf: it replays a frozen recording whose outcomes were never superseded, so it stays true until repeats-move-to-verify re-records the chain and updates it (C 2). This leaf proves the supersede with its own red-first boundary test.
- This leaf owns parallel.md:114's sentence that the writer outcome record is stale after a review, and rewrites it to the new rule (B C3).
- capture-website.ts:877 edits sports-injury.md after the writer sync, so that page's pre-review hash will not match and stays non-current on a recording; the leaf states this (C 3).

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): verification-gates.ts:81-106 reading the superseding record is a done-criterion, not open for the plan (C).

Correction 2026-11-19 (operator's words, relayed by the watch session w-framework t1xw and pasted into the door t1xr): "operator picks option (3) from implementation/report.md: accept the in-window race. Narrow criterion 2 to edits made before the review records or after it completes; F1 becomes a documented limitation."

- Effect: criterion 2's "page edited outside a review" covers an edit made before the review's `record` step or after the review completes. A page saved by something else between the review's `record` and its completion is credited to the review; this is a documented limitation (check.review F1, implementation/report.md "2026-11-19 check.fix (A): F1 blocked on a locked decision", choice 3). No new attribution source, no change to write-review-copy instructions, `check` stays read-only.

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: repeat-decider, review-pin, pin-tests, review-process, agent-launches, ledger-order (other leaves). website-rewrite.test.ts c2 stays unchanged here (repeats-move-to-verify updates it with its re-recording).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the supersede has one right answer per state, so a red-first test at the `skill-completion.ts` boundary proves it, with the negative cases written here as criteria. The committed recordings are not re-recorded (c2 replays a frozen tree whose outcomes were never superseded and stays true). No model stage, no paid call.

## Held disagreements

- not a decision, the decision stands. Against forks/writer-outcomes.md Taken a. B: probe PR1 shows only a rewind (or a whole-manifest sync parallel.md warns against) reaches the refusal, so one parallel.md sentence would do. State: settled by A's pick, B's dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`record` adds a per-page `sha256` to the website before file; `check` stays read-only, :8), `.claude/skills/_shared/scripts/unit-outcomes.ts` (a supersede write for reviewed artifacts; records are never deleted, only superseded, :1-5), `.claude/hooks/posttool/skill-completion.ts` (calls it on a passing website write-review-copy completion, beside `evaluateAttempt` at :278-284), `.claude/workflow/orchestrator/parallel.md` ("Selected-page rewrite" closing paragraph, :114), and the leaf's test.

State changed and its consumers: a writer unit's current `artifact_revision`. Consumers: `unitStatus` and `unfinishedUnits` (unit-outcomes.ts:730-756), `advance-phase.ts` coverage and proven-complete checks, `batch-lane.ts` create/sync, `verification-gates.ts:81-106` (reads `artifact_revision`). Open for the plan: confirm the other consumers read the superseding record (verification-gates.ts is a done-criterion); which completion fields name a passing website review and its log path; the before file's older shape without `sha256` (a review recorded before this leaf) supersedes nothing.

Known recording detail (C): `capture-website.ts:877` edits `sports-injury.md` after the writer sync, so on the rewrite recording that page's pre-review hash will not match and stays non-current; that is correct behavior.

Exclusions: `revisionsMatch` stays as it is (shared by four batch lanes); `check-review-edit.ts check` writes nothing; c2 and every committed recording unchanged.

