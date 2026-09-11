# Intake: legacy-lifecycle-residue

## Scope
None proposed. Three reports about the retired issue lifecycle (issues/.scripts watchdog flake, the old .claude/docs/reference-index.md drift audit, a merged plan's stale self-description).

Territory only. Recommended disposition: drop. Each names a surface that no longer exists after the akrogon migration and the index move.

## Provenance
- Legacy path: issues/open/self-test-flake-issue-master-watchdog.md
- Legacy path: issues/open/reference-index-rows-lost-in-branch-rebuild.md
- Legacy path: issues/open/stylesheet-invariant-plan-self-description-drift.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/self-test-flake-issue-master-watchdog.md
# Self-test flake: issues/.scripts/issue-master-watchdog.ts

Filed mechanically by the quality gate flake ledger.

What happened: `issues/.scripts/issue-master-watchdog.ts` red 3 times in gate runs (kinds: assertion; last 2026-08-24T23:39:54.959Z).

What should happen: the suite passes deterministically under gate load, or its environmental sensitivity is isolated.

Standing effect: the entry is quarantined — its certificates are not adopted until two consecutive live greens.

## Source: issues/open/reference-index-rows-lost-in-branch-rebuild.md
# Seeded Issue

## Observed Behavior

The worktree-design-tokens-path branch carries no change to .claude/docs/reference-index.md. bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path returns three `added` rows for .claude/hooks/tests/test-satellite-token-output-contract.ts, test-satellite-token-location-gate.ts, and test-satellite-token-edge-registration.ts, and the Purpose text at reference-index.md:91 and :92 still describes the pre-change verifier and gate behaviour.

## Expected Behavior

The three added test files carry index rows in the column shape of the .claude/hooks/tests/test-blueprint-checkpoint-cadence.ts sibling precedent, reference-index.md:91 names the canonical-path identity check that now precedes schema validation, reference-index.md:92 names the ${output_path}/05-design-system/tokens.yaml canonical anchor, and the drift audit returns an empty rows array.

## Where It Happened

.claude/docs/reference-index.md (rows for the three added test files; Purpose text at lines 91 and 92)

Deferred non-blocking finding from series:satellite-producer-contracts:design-tokens-path at broad-review round 2 (bounce cap).

## Reproduction Context

bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path

## Urgency

Non-blocking per the reviewing slot: This exact repair was applied and verified closed earlier in the cycle (certificate V-12, rows: []), then lost when the branch was rebuilt into the single commit 2b1ff7a6 `feat(design-tokens-path): finalize changes`, which touches ten files and none of them reference-index.md. It is documentation-index drift with no runtime effect: bun run quality:maintainer (R-00 / V-11) is green at the current revision fingerprint 692950bb, all nine requirement certificates are green, and no shipped behaviour depends on the index. Non-blocking under the bounce cap at review_rounds 2 - not data loss or corruption, not breaks-main, not security - so it defers instead of bouncing.

low

## Source: issues/open/stylesheet-invariant-plan-self-description-drift.md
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

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.
