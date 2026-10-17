# Reads declaration

## Question
What does a skill's file-read declaration hold, which skills must declare it, and does contracts-verify fail on an unpaired or mismatched writer and reader?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a: no new registry file
- `context` is enforced by contracts-verify.ts:330-334 but absent from skill.schema.yaml (C systems rebuttal R2)

## Findings
- Writer side declared: write-network-link-plan/SKILL.md:61-64; reader side prose only: test-audit-satellite-network/SKILL.md:56 (C R3)
- First instance: satellite-deploy-truth #184, audit-core.ts:144,925 reads `urls`, producer writes pages[].dilutors[] (A,B,C)
- Exchange 2026-10-10: notes [B](../slots/reads-declaration-B.md), [C](../slots/reads-declaration-C.md), [merged](../slots/reads-declaration-merged.md), rebuttals [B](../slots/reads-declaration-rebuttal-B.md), [C](../slots/reads-declaration-rebuttal-C.md).
- Existing pieces (A,C): `produces` + `consumers` generate workflow/skill-dependencies.yaml mapping handoff input keys to producers, shape-blind; 16 skills use produces, 2 use consumers. Subroutines: 348 of 537 declare inputs, 70 declare outputs_written, 0 outputs_written carry a schema; 151 skill-local *.schema.json (C). Subroutine checks at contracts-verify.ts:171-240 only warn (C).
- dilutors.json has two writers: write-network-link-plan and write-satellite-content/scripts/finalize-network.ts:5-9,366-376 (C rebuttal R2).
- Fixtures write the rejected `{urls}` shape: test-audit-satellite-network/test/run-fixtures.ts:488,1468,1731 (C).
- Differ: home skill (B) vs subroutine (C); edge = producer + artifact key (B) vs schema path (C), B R1 same schema can serve different artifacts; coverage all skills before blocking (B) vs writer-driven cross-skill scan plus reader-must-import check (C); byte reads declared (B R4) vs exempt (C).

## Taken
2026-10-10, operator: "1a | 2a | 3a |"

1. 1a: the read note lives in subroutine frontmatter as `reads:` beside `inputs` and `outputs_written`; `outputs_written` entries gain `schema:`. A reader pairs with a writer only when both name the same schema file and the same location (matched on the path tail). The reader's script must load that schema file and derive its type from it; hand-written reader shapes fail. The subroutine grammar moves from contracts-verify.ts:171-240 into a subroutine schema file, and `context` joins skill.schema.yaml in the same leaf. Foreclosed: 1b skill-level reads, 1c schema-only pairing.
2. 2a (seed set and first pass replaced by [reads coverage](reads-coverage.md) Taken, 2026-10-16): every subroutine that parses a file another skill writes must declare it. contracts-verify finds readers by scanning skill scripts for each schema-bearing output's path tail (last two segments) and fails, as findings that set the exit code: undeclared cross-skill read, unpaired read, schema or location mismatch, reader not loading the schema, missing schema file. The first pass covers every one of the 70 subroutines that declare outputs_written, not only the satellite set. Intra-skill reads are exempt. Behavior tests at each owning chart remain, since the scan is a net, not proof. Fixtures for declared reads validate against the same schema. Foreclosed: 2b all skills with explicit empty lists, 2c satellite readers only.
3. 3a: hash-only reads declare as `mode: bytes` with location and no schema. Foreclosed: 3b exempt.
