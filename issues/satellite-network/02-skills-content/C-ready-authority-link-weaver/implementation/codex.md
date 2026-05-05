# Position

The implementation plan is directionally right, but it should not advance to execution until Phase 0 treats the foundation schema drift as a blocking contract problem rather than a documentation addendum. The live `pbn-network-config.schema.json` under `.claude/workspaces/seo/satellite-network/schemas/` currently has the foundation-era shape: it has `strategy.authority_linking`, `content.pages_per_site`, site metadata, and deployment fields, but it does not expose the post-planning fields this skill must consume: `link_payload_config`, `anchor_distribution`, `cross_link_mode`, `dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, or `exact_match_anchor_pool`. The example config mirrors that older shape. That means a generated `write-network-link-plan` skill would be uncallable from a valid satellite-network config until the foundation contract is updated.

My implementation position is: keep the new sibling skill plan, keep the `meta-create-skill` creation path, but make foundation contract readiness the first hard gate. If the schema still lacks the locked planning fields, the implementation should record `Status: Blocked` in `implementation/plan.md` during synthesis or implementation-preflight and stop before invoking `meta-create-skill`. Do not generate a skill that consumes fields the framework schema cannot validate. This issue can continue only after the foundation contract either lands those fields or the user explicitly authorizes this issue to perform the foundation coordination edit.

The second execution adjustment is to resolve the `planned_network_client_link_total` fork now: require it as an orchestrator-supplied input for production. The planning brief left an exact-vs-greedy decision for implementation, but the implementation brief already depends on a network-level anchor distribution guarantee. Greedy prefix math can be useful in direct fixtures, yet production anchor allocation should use `planned_network_client_link_total` from Leaf 17 so the deficit allocator can target the full network, not just the current prefix.

The third adjustment is to narrow cross-leaf "coordination" to artifacts this issue actually owns. The inherited constraints say `content-weaver`, `pbn-quality-audit`, and `write-content` remain untouched. The implementation plan also asks to link from Leaf 10's implementation log and record Leaf 9/17 coordination. I would make this issue write its own protocol docs and implementation log, then leave peer leaf edits to those leaves unless the user separately authorizes cross-leaf file edits. Otherwise the scope contract contradicts itself.

# Recommended Direction

Proceed with the implementation plan only after these synthesis corrections:

1. **Phase 0 becomes a blocking contract check.** Read the live foundation schema and example config first. If they lack the approved fields, mark the issue blocked or raise a foundation-coordination addendum before skill generation. The current live schema is missing the required fields, so this gate is expected to fail today.
2. **Production requires `planned_network_client_link_total`.** Declare it as a required production input in the skill contract and schemas. Allow a greedy derived total only in Direct Mode fixtures/tests, explicitly labeled as non-production.
3. **Generate the skill scaffold, then enrich inside its ownership boundary.** Use `meta-create-skill` to create `.claude/skills/write-network-link-plan/SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`, and the partitioned shape. Then direct-author the skill-local data, schemas, examples, docs, tests, and generated-subroutine enrichment needed to make the skill executable.
4. **Keep browser verification CDP-first and quota-safe.** The first runtime check must be `node ~/.claude/skills/browser-core/scripts/browser-core.mjs --self-check`; no WebSearch should run until that passes.
5. **Keep all degradation paths hard and structured.** `INSUFFICIENT_AUTHORITIES`, `INSUFFICIENT_BODY_LINK_PAGES`, and `BODY_LINK_TARGET_UNSATISFIED` must be fatal to this skill invocation. Audit may decide halt-vs-operator-override later, but this skill should not emit success-shaped artifacts after invariant drift.
6. **Test deterministic pure logic separately from live network plumbing.** The harness should have fixture mode for seeded dilutor counts, body/footer assignment, anchor allocation, schema validation, and determinism. Live mode should cover browser-core verification with a known reachable URL and should be opt-in so normal verification does not burn WebSearch quota.

# Risks

1. **Current foundation schema makes the skill uncallable.** This is the highest-risk item because it is already visible in the repo. The implementation plan says to check for missing fields; my position is that this must block generation, not become a note after generation.
2. **`meta-create-skill` template shape may not match the desired partitioned operational skill.** The template is currently generic and unit-execution oriented. It can create the required outer structure, but the implementation must verify the generated `SKILL.md` and subroutine catalog against the local skill-shape contract before adding enrichment.
3. **Cross-leaf edits can violate this issue's own exclusions.** Recording the protocol inside this skill is in scope. Editing Leaf 10 or Leaf 9 logs is only in scope if implementation synthesis explicitly permits those minimal documentation-only edits.
4. **Schema-driven min/max item counts may be harder than the brief implies.** JSON Schema cannot directly bind `minItems` / `maxItems` to per-invocation `dilutor_count_range` without a generated schema or looser static bounds. The deliverable should use strict structural schemas plus harness checks for invocation-specific range enforcement.
5. **Authority pool coverage can turn into fake support.** Do not create placeholder geo pools to satisfy "20 entries" on paper. Support only geos with real curated candidate entries; unsupported geos should fail with a structured contract error.
6. **Live WebSearch determinism is necessarily partial.** The implementation should normalize or fixture WebSearch inputs in tests and document that live candidate ordering is outside byte-deterministic guarantees.

# Simpler Alternative

If the foundation contract cannot be updated immediately, the simpler safe path is to leave implementation blocked and produce only the foundation-coordination addendum. Do not create a partial skill folder, because that creates review noise and a false sense of readiness.

If the foundation contract is updated first, the simplest executable version should ship with one fully supported geo pool, fixture-backed tests, and strict schemas/examples before adding broader geo curation. The breadth of authority pools can expand after the core planner contract passes.

# Checklist

- [ ] Treat the live missing foundation fields as a blocking Phase 0 finding.
- [ ] Require production `planned_network_client_link_total`; reserve greedy fallback for Direct Mode fixtures only.
- [ ] Verify `.claude/skills/write-network-link-plan/` does not already exist before generation.
- [ ] Verify `meta-create-skill` output against `.claude/workflow/skill-shape-contract.md` before enrichment.
- [ ] Keep `browser-core` calls through `~/.claude/skills/browser-core/scripts/browser-core.mjs` and run `--self-check` before WebSearch.
- [ ] Make all candidate sources, including curated pools, pass the same niche filter and live verification before emission.
- [ ] Enforce body-link target against `total_pages`, not eligible pages, and fail on insufficient eligible pages.
- [ ] Validate per-invocation dilutor range in the harness even if the JSON Schema can only enforce static structural bounds.
- [ ] Keep `content-weaver`, `pbn-quality-audit`, and `write-content` byte-identical unless synthesis explicitly authorizes documentation-only coordination edits.
- [ ] Run fixture harness, schema validation, and `bun run hooks:typecheck`; run live browser/WebSearch checks only in the documented live mode.

## Rebuttal Addendum

Claude's implementation position is useful: it turns several vague execution risks into concrete gates. I agree with these additions and think synthesis should adopt them, with scope corrections:

1. **Adopt the Phase-0 field map, but do not make it depend on a generated `kit/` folder.** Claude is right that the implementation needs a mechanical map from the approved handoff contract to the current `meta-create-skill` template and `browser-core` command surface before Phase 1. That said, `kit/handoff-fieldmap.md` cannot live inside `.claude/skills/write-network-link-plan/` before the skill exists. The clean version is: Phase 0 writes the mapping into this issue's implementation log or a temporary handoff note, then Phase 1 copies the final version into generated `kit/handoff-fieldmap.md` after `meta-create-skill` succeeds. A mismatch should stop before generation.

2. **Reject production greedy fallback.** This is the main disagreement. Claude recommends exact `planned_network_client_link_total` as primary and greedy as a default when the input is absent. I think that weakens the implementation contract. The planning phase left this fork open, and the implementation phase should close it in favor of production exactness: `planned_network_client_link_total` is required for orchestrated production runs. Greedy prefix allocation is acceptable only in Direct Mode fixtures or manually labeled non-production tests. The user's global rule also says no fallback behavior unless explicitly requested; a production branch that silently uses greedy math when the orchestrator omitted a network total is exactly the kind of success-shaped fallback this issue should avoid.

3. **Adopt full re-derivation for `excluded_slugs`.** Claude's proposed semantics are right. Re-running the deterministic body-vs-footer pick against `(seed, eligible_set)` is simpler and more auditable than stable-swap state. The final post-reinvocation `link-plan.json` is the artifact `content-weaver` consumes, so preserving pre-refusal body assignments is not a requirement.

4. **Adopt fixture/live harness split.** Claude's two-mode harness is a strong execution improvement. Default verification should use deterministic fixtures and a local server so normal test runs do not depend on WebSearch, httpbin, or operator Chrome state. Live verification should remain opt-in and should be the production-readiness check, not the default CI-style gate.

5. **Treat the cross-skill protocol document as a synthesis decision, not an automatic implementation addition.** Claude correctly identifies that writing protocol text into both this issue and Leaf 10 creates drift. A single protocol document under `.claude/workflow/protocols/editorial-justification.md` is cleaner than mutating `content-weaver` or `pbn-quality-audit` logs. But it is still a new workflow-level artifact outside the skill folder, so synthesis should explicitly authorize that one external file. If synthesis does not authorize it, the fallback should be this skill's `process.md` plus an implementation-log note, not edits to peer skill files.

6. **Adopt a `cross_links` item schema stub.** Even if this skill emits `cross_links: []`, the schema should define what Leaf 17 may later put into that array. Leaving `items: {}` would create a validation hole; leaving `items` unspecified would force a schema migration as soon as the orchestrator populates cross-links. The stub belongs in `link-plan.schema.json`.

7. **Reject the invented five-geo ship list as a hard requirement.** Claude is right that geo coverage cannot be hand-wavy, but the specific list (`phoenix-az-us`, `austin-tx-us`, `madison-wi-us`, `toronto-on-ca`, `manchester-gb-uk`) is not derived from the approved brief or foundation config. The implementation should commit to "supported geos are exactly the pool files shipped with real curated entries," and the first supported geo should be the one already represented by the foundation example unless synthesis chooses otherwise. Do not add five geography commitments just to make the first release feel broad.

8. **Foundation schema drift remains the first blocker.** Claude notes that foundation-schema verification can stall and suggests the skill can still ship internally correct even if real network builds fail at config-load time. I disagree. The live schema currently lacks the required fields. Shipping an internally correct skill that no valid network config can call creates a false ready state. Synthesis should say: either foundation contract fields are landed first, or this implementation phase is blocked before skill generation unless the user explicitly authorizes this leaf to perform the foundation coordination edit.

9. **Do not delete and respawn generated folders as an unqualified recovery step.** Claude suggests deleting the entire skill folder after partial `meta-create-skill` failure. That is fine only if the folder was created entirely by this implementation attempt and contains no user or peer edits. The safer contract is to verify ownership of the partial folder before removal; otherwise stop with a clear partial-generation failure. This matches the repo rule to avoid reverting or deleting work we did not make.

10. **Be careful with adding `ajv`.** Claude's schema-validator dependency point is valid, but the implementation should first inspect existing project validation patterns. Add a dependency only if the repo lacks a standard validator and the harness genuinely needs one. No one-off install, no global install.

Net: Claude's additions should mostly be folded into synthesis as execution-grade detail. The merged implementation plan should adopt the field map, full re-derivation, fixture/live harness split, protocol single-source idea if explicitly scoped, `cross_links` item schema, and determinism clarifications. It should reject production greedy fallback, reject invented five-geo coverage as a hard requirement, and hard-block on the currently missing foundation schema contract before generation.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal closes most of the implementation debate in a good direction. I treat these as settled for synthesis:

1. **Foundation schema readiness is a hard block.** Claude now concedes this, and the live repo evidence supports it. The implementation should not invoke `meta-create-skill` until `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` carries the post-planning fields, or until the user explicitly authorizes this leaf to perform that foundation edit.
2. **JSON Schema cannot enforce the per-invocation dilutor range by reference to config.** Claude's revised option (static outer schema bounds plus runtime and harness enforcement of `dilutor_count_range`) is the right synthesis path.
3. **Authority pools must be real curated candidate pools.** Claude's tightened version is acceptable: ship only geos with real entries, and allow v0.1.0 to be as small as one complete geo rather than padding a five-geo list.
4. **The workflow-level protocol document is a reasonable explicit-scope addition.** I accept Claude's location argument. If synthesis authorizes one external artifact, `.claude/workflow/protocols/editorial-justification.md` is cleaner than embedding a cross-skill contract inside one peer skill. The plan must still say this is the only new file outside `.claude/skills/write-network-link-plan/` unless the foundation schema edit is also explicitly authorized.

The remaining disagreement is Claude's proposed middle ground for `planned_network_client_link_total`: keep it optional, run greedy prefix mode when absent, and emit an allocator warning for audit. I still reject that for this issue's production contract.

Warnings are not a substitute for invariants here. The implementation outcome sought says anchor distribution should stay within 5pp at network level. The planning synthesis chose a deficit/quota allocator specifically to avoid probabilistic or prefix drift. A production path that knowingly uses incomplete network denominator math and asks Leaf 9 to decide later is still a fallback. It may be visible fallback, but it is fallback. The user's standing rules for this repo also say no fallback behavior unless explicitly asked; a warning-shaped fallback does not satisfy that constraint.

The dependency argument is also overstated. Leaf 17 already owns canonical network state and must eventually call this skill. If Leaf 17 cannot provide `planned_network_client_link_total`, then production orchestration is not ready to consume the authority-link-weaver contract. That is not a reason to weaken this skill; it is a reason to block production invocation until the orchestrator supplies the denominator. Direct Mode fixtures can still exercise greedy prefix math as a clearly named non-production diagnostic path, so implementation work and harness development are not blocked.

My final position for synthesis:

- `planned_network_client_link_total` is required for orchestrated production invocations.
- Direct Mode may allow `allocator_mode: "greedy_prefix"` only when the handoff explicitly declares `mode: "direct"` or an equivalent non-production/test flag already recognized by the framework. If no such established flag exists, keep greedy logic harness-local instead of skill-runtime behavior.
- `link-plan.json` should record `allocator_mode: "exact"` for production outputs. Production outputs should not contain `allocator_warning` as part of the normal happy path.
- Missing production `planned_network_client_link_total` should halt with a structured input error, not emit successful artifacts and defer policy to audit.

Everything else is synthesis detail now: adopt the field map, copy it into `kit/handoff-fieldmap.md` after generation, use full re-derivation for `excluded_slugs`, split fixture/live harnesses, add the `cross_links` item schema stub, enforce per-invocation dilutor range in runtime+harness, and require ownership checks before deleting any partial generated folder.

## Addendum Log

- 2026-05-05: Wrote Codex independent implementation position after reading `implementation/plan.md`, sibling `planning/plan.md`, and live repo surfaces without reading `implementation/claude.md`.
- 2026-05-05: Wrote Codex rebuttal addendum against Claude's independent implementation position without reading or answering Claude's rebuttal addendum.
- 2026-05-05: Wrote Codex rebuttal-of-rebuttal addendum after the user explicitly requested a deeper implementation debate round.
