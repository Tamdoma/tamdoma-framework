# Leaf split

## Question

Q1. One leaf for all five seeds, or separate leaves (pairing #774 apart from classification and matching)?

### Carries

- Signposts 5a: one leaf per independently checkable outcome; blocked-by only on consumed output.
- forks/action-ids.md, forks/lock-corrections.md.

## Findings

- B (map F7) and D (map F6, rebuttal) hold one leaf: #766 and #771 D1 edit the same `classifyLeaf` lines, #767 is proven by D3, #774 D2's `home` key sits on the `SECONDARY_PROSE_KEYS` line and its pairing test asserts no unclassified, one fixture root. A's map leaned two or three leaves by outcome.
- Charting observation 2026-11-20 (free, A): `bun run validators:verify-render-coverage-fixtures` on main a8273211f1, bun 1.4.5, local shell, no credential: exit 0, 16 PASS; `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts`: 136 pass, 0 fail. Cleanup: none (temp dirs). Limits: baseline only; proves the existing runner and tests the done-criteria use, not the new rules.

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 1a, one leaf `render-coverage-truth` in issue `render-coverage-truth`, completion owner of #766, #767, #770, #771, #774.

Reason: signpost 5a's independently checkable outcomes are kept as separate done-criteria inside one leaf; a split costs a second lifecycle run and a rebase over the same lines with no consumed output between parts (speed, price). Rejected 1b (#774 apart).

Standing dissent: none.

Correction 2026-11-20, A's, from leaf review (B F4, D D1): the one leaf is named `render-coverage-shapes`, in issue `render-coverage-truth`; it owns all five seeds.
