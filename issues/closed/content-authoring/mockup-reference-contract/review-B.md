# Review B: mockup-reference-contract

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: f89b1cbe3

## Done-criteria check

1. SKILL.md declares `reference_site_path`/`reference_url` under `inputs.optional`, `one_of` `exactly_one` group, `shared_inputs` entries, and a Universal Rules row stating the reference is a constraint, not inspiration — PASS.
2. `kit/contracts.md` "Reference Section Mapping" defines source resolution, ordered enumeration, `data-section` mapping before writing, one-to-one order/spacing, `UNMAPPED_REFERENCE_SECTION` findings — PASS. Blocking steps wired before the write step in all four HTML-writing subroutines (variant-builder 8.5, page-builder 5.5, homepage-variants 4.5, page-mockups 6.5).
3. `contracts:verify` ok; `hooks:parity` 36/0; `hooks:selftest` 1455/0; fixture `invalid-missing-reference.json` returns `valid:false` with only the `exactly_one` error — PASS.

## Findings

### Nits

- N1: `one_of` on `finalize/*`, `prep/page-planner`, and `targeted/apply-change` manifests is broader than the done-criteria need (those handoffs don't write HTML). It is uniform with the plan's recorded open limitation — every routed handoff carries a reference — so it is consistent, not a defect. If refine/targeted flows legitimately run reference-free, a `when_mode` carve-out is follow-up work.
- N2: `variant-builder.md` Validation section now has a lone checklist bullet after prose that defers to the canonical checklist in contracts.md — the line duplicates contracts.md verbatim. Harmless redundancy.

### Fixes

None.

## Verification evidence

- `bun run hooks:parity` — 36 pass, 0 fail
- `bun run contracts:verify` — contracts: ok (pre-existing test-audit-backlink-portfolio warnings only)
- `bun run hooks:selftest` — 1455 pass, 0 fail
- `bun test --isolate .claude/hooks/tests/handoff-fixtures.test.ts` — 2 pass, 0 fail
- Direct `validateHandoffSchema` on fixture — `valid:false`, sole error `exactly_one` group
- `bun run skills:scan` — 78 compliant, 0 failures
- No AREA.md files in diff; no doc/index updates owed.

## Verdict

nits
