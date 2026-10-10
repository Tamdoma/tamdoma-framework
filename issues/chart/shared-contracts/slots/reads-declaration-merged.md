# Reads declaration, merged (A, B, C), 2026-10-10

Sources: reads-declaration-B.md, reads-declaration-C.md, A's inspection (skill.schema.yaml:250-288, generate-skill-deps.ts, skill-dependencies.yaml, test-audit-satellite-network/SKILL.md:50-60 route table).

## Agreed
- Findings set the exit code, never warnings; contracts:verify already runs in checks.contracts and framework:verify:fast (B,C,A). Existing subroutine shape checks at contracts-verify.ts:171-240 only warn (C).
- Reader code must consume the shared schema (import or derived type); hand-written reader interfaces for declared reads are not allowed. Metadata agreement alone repeats #184 (B R1, C pick, A).
- Pairing is never by filename alone (B O3, C, A).
- Outside inputs and terminal human outputs are legitimate endpoints, declared at the boundary, not invented edges (B Q1/R4, C Q2).
- Timing (when a read file must exist) belongs to step-checks; the same declaration feeds both checks (B R5, C Q3).
- `context` gets added to skill.schema.yaml in the same leaf (B E4, C Q3).
- Test fixtures for declared reads validate against the same schema; run-fixtures.ts:488,1468,1731 write `{urls}` today (C), real artifact through real reader test at the owning chart (B R1).
- Byte-only reads (hashing) are not parsed reads and do not declare (C).

## Options
- O1 Skill level: extend `produces` with a schema reference as the one artifact contract surface, readers declare reads in SKILL.md frontmatter with key, path binding, origin, schema and version; pair by producer skill + artifact key (B). Cost: SKILL.md has no path grammar today; produces is key-level, handoff-bound (C).
- O2 Subroutine level: `reads:` in subroutine frontmatter beside `inputs`/`outputs_written` (path, schema, format) plus `schema:` on `outputs_written`; pair by schema file path (C). Grounds: 348 of 537 subroutines declare inputs, 70 declare outputs_written, 151 skill-local *.schema.json exist, dilutors.schema.json already exists and the reader never names it (C). Cost: subroutine grammar lives only in contracts-verify.ts:171-240, no schema file (C).
- A: existing `produces.consumers` -> skill-dependencies.yaml maps handoff input keys to producers (16 skills use produces, 2 use consumers); it is shape-blind and handoff-only (A,C).

## Coverage
- K1 Every executable skill declares operational reads, explicit empty list, migrate all before the check blocks (B). Cost: repo-wide inventory.
- K2 Writer-driven: when a cross-skill output gains `schema:`, every other skill whose scripts name that output's path tail must declare the read or fail (`undeclared-cross-skill-read`); intra-skill reads exempt; first set = five satellite site files audit-core.ts:677-681 plus deploy-accounts.yaml (C). Cost: scan of skill scripts; 828 parsed-read call sites exist, only matches are in scope (C).

## Points where slots differ
- Declaration home: skill level (B) vs subroutine level (C).
- Pairing key: producer identity + artifact key (B) vs schema file path (C).
- Coverage: all skills before blocking (B) vs writer-driven, cross-skill only (C).
- Completeness: B says static checks cannot find hidden reads, review plus behavior tests remain; C's basename scan claims to catch undeclared cross-skill reads.

## Open questions
- Where schema files live: writer skill, readers import across skills (C) vs not stated (B).
- Finite migration boundary if staged (B Q4).
- Non-skill writers/readers (handoff infrastructure, outside tools) representation (B Q3).
