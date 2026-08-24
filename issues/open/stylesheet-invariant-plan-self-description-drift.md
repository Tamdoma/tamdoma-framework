# Seeded Issue

## Observed Behavior

The merged implementation plan for anonymize-stylesheet-invariant carries three stale self-descriptions of its own delivered work. (1) `## Grounding Anchors` lists `issues/open/anonymize-stylesheet-invariant.md`, a seed the same branch deleted in commit `9acd5540`, and which `grounding-reference.md` excludes from grounding surfaces outright. (2) Packet P1 `#### Done` says `the eight new cases all pass` while `## Done Means` in the same document says ten and the landed suite holds ten. (3) `### Quality Self-Check` says `the anonymizer suite passed all 56 tests` in the same sentence that says the matrix grew to 10; the suite measures 58 pass / 0 fail.

## Expected Behavior

The plan document describes the revision it shipped: no grounding-anchor row pointing at a deleted path, one consistent new-case count across P1 `#### Done` and `## Done Means`, and a quality self-check whose suite count matches the measured run.

## Where It Happened

issues/open/anonymizer-pipeline-integrity/01-anonymizer/03s-anonymize-stylesheet-invariant/implementation/plan.md lines 338, 246, and 348.

Deferred non-blocking finding from series:anonymizer-pipeline-integrity:anonymize-stylesheet-invariant at broad-review round 2 (bounce cap).

## Reproduction Context

In the control root run: grep -n `issues/open/anonymize-stylesheet-invariant.md` on the plan (a `## Grounding Anchors` row is returned), grep -n `eight new cases` (returns line 246), grep -n `56 tests` (returns line 348), then `bun test ./.claude/skills/dev-anonymize-dom/test/` in issues/worktrees/anonymize-stylesheet-invariant (58 pass / 0 fail).

## Urgency

Non-blocking per the reviewing slot: Documentation-consistency drift confined to the source issue`s own plan artifact; no shipped code, test, or check contract is affected, so it is neither data loss, breaks-main, nor security.

Low. Deferred by the bounce cap at round 2; three one-line edits, best folded into whatever pass next touches this plan or its archive.
