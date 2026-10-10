# Reads declaration rebuttal B

Disagreements with `reads-declaration-merged.md`, read 2026-10-10. Evidence below comes from B's earlier inspection on the same date. No additional files read for this rebuttal.

## R1. A schema path cannot identify the writer-reader edge

O2 pairs by schema file path. That identifies a format, not which artifact the reader consumes. Two outputs can use one schema while belonging to different sites or stages. Conversely, a path mismatch must fail even when both declarations name the same schema. Use producer identity plus artifact key for the edge, and check the schema reference as one property of that edge.

Evidence: better-than-training, `.claude/schemas/skill.schema.yaml:250-288` already separates artifact key, output path and format. `.claude/skills/dev-render-satellite/SKILL.md:31-43` declares several distinct outputs with network/site path parameters. Inspected 2026-10-10.

## R2. A path-tail scan cannot establish read completeness

K2 cannot be the coverage rule. It starts from writers that already declare a schema, so missing writer contracts escape it. Path-tail matching also misses renamed or parameter-supplied paths and can confuse unrelated files. Exempting intra-skill reads leaves independently authored steps free to disagree about an intermediate artifact. A scan can help the migration inventory, but must not claim to prove completeness. Require operational-read declarations across executable skills, including derived paths and internal artifacts. Review and behavior tests check that inventory.

The five satellite files are useful first implementations, not a sufficient final boundary. During a finite migration, already-declared pairings can fail immediately. Completion still requires the full inventory, rather than a permanent five-file exception.

Evidence: better-than-training, `.claude/skills/write-network-link-plan/SKILL.md:61-67,123` has output destinations and schema validation without a `produces` artifact contract. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:923-926` derives a read beneath `siteRoot`. `.claude/hooks/validation/validate-handoff-schema.ts:1334` combines independently declared step inputs, showing that internal producer-consumer boundaries exist. Inspected 2026-10-10.

## R3. Subroutine-only declarations leave shared implementation without one owner

O2 should not make subroutine frontmatter the sole declaration home. Reads performed in shared scripts can serve several routes. Repeating their contracts in each caller creates another set of independently maintained copies. Keep the authoritative read at skill level and identify existing route/subroutine scope when conditional. Step-checks can reference that declaration for timing without duplicating its schema and artifact identity.

O1's stated cost also overstates the missing path grammar. `produces.output_path_pattern` already exists. Reader bindings still need definition, but this does not start from no path contract.

Evidence: better-than-training, `.claude/skills/test-audit-satellite-network/SKILL.md:24-32,50-68` exposes several routes and audit targets. Their shared implementation dispatches checks in `scripts/audit-core.ts:367-372`, with the file read at `923-926`. `.claude/schemas/skill.schema.yaml:265-271` defines producer path patterns. Inspected 2026-10-10.

## R4. Excluding every byte-only read removes operational dependencies

The Agreed section attributes the byte-only exclusion to C, but presents it as settled. I disagree with the blanket exclusion. Hashing an artifact does not need a parsed-content schema, yet it still depends on the correct artifact identity and path. If the hash affects verification or readiness, declare a byte read bound to that artifact, without pretending it parses the schema. The parsed-read rule and the operational-dependency rule need different coverage.

Evidence: better-than-training, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:949` hashes file contents. `.claude/skills/dev-render-satellite/SKILL.md:37-40` describes a build record carrying the dist tree hash and input hashes. These are operational verification inputs. Inspected 2026-10-10.
