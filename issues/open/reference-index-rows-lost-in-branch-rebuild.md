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
