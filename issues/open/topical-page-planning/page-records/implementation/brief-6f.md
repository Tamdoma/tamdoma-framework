# Brief U6f: order-independent peer exclusion (fix)

## 1. Goal

Fix the C3/QP-O1 defect in the U6 commit: peer record exclusion must cover ALL peers regardless of config order. Only affected-after-affected exclusion follows config order.

## 2. Numbered acceptance criteria

1. An affected site excludes records held by a peer ordered AFTER it in config order (the disjoint test arranges the peer after an affected site and asserts no affected sitemap contains a peer-held `record_id`).
2. All 15 existing `network-plan.test.ts` cases stay green (extended, not weakened).
3. Persona and blacklist behavior is byte-identical: the pass-1 loop keeps its exact order and pushes; the fix adds only a record-id pre-pass.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (pass-1 loop plus `peerState`)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (the disjoint test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `network-plan.ts` (pre-pass only), `network-plan.test.ts` (peer ordering in the disjoint test). Starting state: this retained worktree already contains the U6 commit; build on it. Prerequisites: none beyond the tree state.

Binding fix: before the pass-1 loop, collect `peerRecordIds` for every non-affected site by reading `<artifactRoot>/<site_id>/03-ia/sitemap.json` pages' `record_id` values (skip missing keys, reuse the same missing-file halt shape as `peerState` for absent files). The affected branch passes the FULL pre-collected set plus `drawnRecordIds` so far. Leave the in-loop `peerState` call and blacklist pushes exactly as they are (a second small read per peer is acceptable; do not refactor `peerState`).

## 5. Do-not, reasons and exceptions

- Do not restructure the pass-1 loop or blacklist order: persona assignment depends on config-order pushes.
- Do not touch any other file: minimal fix.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict, return a mismatch with file, line, and smallest fix; the exception is a revised brief from B.
- Restated: the loop stays ordered because personas depend on it; scope stays minimal because this is a surgical fix; `issues/` stays out because the gate rejects it; mismatches return to B.

## 6. Ordered steps

1. Reorder the disjoint test so the peer sorts after an affected site; watch it fail red (criterion 1).
2. Add the pre-pass and use it in the affected branch (criteria 1, 3).
3. Run section 7; repair only this unit's files. Under 10 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
