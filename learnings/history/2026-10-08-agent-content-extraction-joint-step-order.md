# Joint reference synthesis and step order

Date: 2026-10-08
Case: agent-content-extraction, review-B F7.

A post-extraction checker joined consecutive values to certify a source unit. The join loop visited source units in inventory order and emitted refs from that traversal, discarding output positions. The downstream step-order checker then saw a fabricated correct ordering.

Evidence: the existing numbered workflow fixture, with extracted values [Pressure-test, the line, Replace the, failed section, Isolate the, water supply], passed at d0faf7d06 with exit 0 and no findings. The same input was rejected at prior repair head e490d4a94. Regression commit 4af7f787c failed before the fix (expected exit 1, received 0). Fix bba913d5e excludes ordered steps from joint matching, preserving the shared checker's existing full-step order validation. The regression then passes with named unbound-unit findings, and the real writer/extraction/render proof remains green.

Learning: a synthesized reference list must preserve destination order when the downstream contract validates order. Source traversal is evidence of membership only. If a join cannot retain destination order, exclude order-sensitive units instead of reconstructing their order from the source inventory.

Applied 2026-12-01 by commit 04dca76d57, .claude/skills/dev-build-astro/scripts/check-extracted-entries.js:495-535 and :640-645: a step joins only one array item's values and refs are ordered by claimed value position; fixtures run in test:check-extracted-entries at merge verify
