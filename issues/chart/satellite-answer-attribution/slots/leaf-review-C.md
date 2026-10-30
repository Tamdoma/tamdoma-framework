# Leaf review, slot C: local-qa-answer-attribution (disagreements only)

## R1. Done-criterion 6 names a merge-checks command instead of a behavior

Criterion 6 reads: "`bun run test:satellite-fixture-network` passes at the new renderer version." That command already runs in the verify pipeline: it is a member of `framework:verify:cheap`, and `framework:verify` runs the cheap set, so the merge turn executes it whether or not the leaf names it. As written the criterion pins a command name and adds no behavioral requirement beyond what the leaf already states: the pooled fixture `site-4` recorded build keeps passing with its client author (design, Leaf architecture) and the homepage-chain audit-evidence manifest is re-captured at the new version (design, Owned surfaces). Restate criterion 6 as that behavior, or delete it.

Evidence:
- Draft `brief.md` Done-criteria, item 6, read 2026-10-29 (subject of this review).
- `[code]` `package.json` scripts, inspected 2026-10-29: `test:satellite-fixture-network` is `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`; the `framework:verify:cheap` script list includes `test:satellite-fixture-network`; `framework:verify` runs `framework:verify:cheap` then `framework:verify:core`.
- Draft `design.md` Standing design, read 2026-10-29, itself notes `test:satellite-fixture-network` is "(in `framework:verify:cheap`)".
