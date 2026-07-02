# Position

Codex supports the planning brief's direction with one tightening: treat this leaf as a contract-preserving documentation and small-script polish pass, not as a content-methodology redesign. The six scoped write skills are a real first-class skill family in the framework index, and the framework model routes phase work through specialized skills and their subroutines rather than broad shared prose surfaces. `.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`

The implementation plan should require an inventory-first pass before any prose edit. That inventory must separate frozen machine surfaces from free explanatory prose: frontmatter keys and non-description values, skill and subroutine IDs, schema keys, halt codes, validator-matched strings, fixture expectations, sentinels, audit fields, and command names are frozen by the series seed and by Part III of the quality standard. `.claude/docs/quality-standards.md`; `package.json`

The strongest planning choice is to deduplicate humanizer guidance only after proving the duplicated wording is either verbatim or safely reducible to a reference. The live validator is the enforcement surface; its index says it enforces humanizer-contract pass-1 rules plus paragraph-structure rules, while `write-content` owns the writer-facing content contracts and the timing of paragraph validation. `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`; `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`; `.claude/skills/write-content/kit/contracts.md`

The PBN write skills raise the risk level because they include executable contracts, not just agent-facing prose. `write-pbn-content` freezes link sentinels, refusal rendering, drift halt codes, and dry-run reports in code, and `write-pbn-drip-cadence` freezes preflight, cap, stale-inventory, sibling-target, provenance, audit-log, and `--apply` ledger boundaries. `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts`; `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`

The plan is ready to move toward synthesis once the peer consultant has independently judged the same brief. The expected synthesis should keep the brief's Part II prose-polish lane, but make the evidence ledger and frozen-token proof mandatory execution prerequisites.

# Recommended Direction

Use a four-lane planning contract:

1. Inventory the six write-skill folders and classify every touched file as agent Markdown, schema/data, script/code, fixture/test, or generated example. Exclude fixture corpora and generated artifacts before editing.
2. Build a frozen-surface ledger before edits. Include validator-matched humanizer and paragraph strings, body-link sentinels, PBN halt codes, schema keys and enum values, prompt-template version lines, audit-log field names, CLI flags, package-script names, and fixture expected values.
3. Apply Part II to free prose only. Front-load goals, use one term per concept, trim duplicated methodology only with evidence, and replace restated shared rules with direct references when the source contract remains in the shared or owning file.
4. Apply Part I only to in-scope scripts that are touched by the polish pass. Keep behavior unchanged, avoid JS-to-TS conversion unless the file is already substantially restructured, and record any larger bug or operator-rule violation as a deferred finding rather than fixing semantics.

The implementation plan should name scoped verification explicitly: `bun run test:content-quality`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun run skills:scan`, and the repo gates required by the series seed. `package.json`

# Risks

- High: A wording cleanup can silently change a writer contract if it edits examples, templates, section-shape wording, or validator-parallel prose without a frozen-token diff.
- High: Treating "humanizer-validator rules" as the source prose could duplicate or drift the actual source contracts; the resolved vocabulary is humanizer-contract pass-1 rules plus paragraph-structure rules enforced by the validator.
- Medium: `write-content` has many repeated unit-subroutine passages. Bulk edits risk losing page-type nuance unless the implementation records why each deletion is verbatim duplication or covered by an owning reference.
- Medium: `write-pbn-content` and `write-pbn-drip-cadence` contain script-level contracts where names are behavior. Prose polish must not normalize halt codes, sentinels, CLI flags, or audit fields.
- Low: Description polish is allowed, but only meaning-preserving and schema-bounded. It should not become a feature summary rewrite that changes discovery behavior.

# Simpler Alternative

The simpler alternative is a prose-only pass over `SKILL.md`, `kit/quickref.md`, and subroutine Markdown, with no script restructuring and no cross-file moves. This reduces risk and still improves the heaviest reading surfaces, but it leaves duplicated writer methodology inside unit subroutines unless the implementation can prove verbatim replacement safely.

# Checklist

- [ ] Confirm the leaf stays scoped to `.claude/skills/write-*/**` and excludes fixture corpora and generated artifacts.
- [ ] Inventory all six skill folders and mark each file as editable prose, frozen contract, script/code, schema/data, test/fixture, or generated example.
- [ ] Create a frozen-surface ledger before editing, covering halt codes, schema keys, frontmatter keys and non-description values, validator-matched strings, sentinels, prompt-template versions, CLI flags, package scripts, and fixture expectations.
- [ ] Resolve "humanizer-validator rules" vocabulary as humanizer-contract pass-1 rules plus paragraph-structure rules enforced by the shared validator.
- [ ] For each prose edit, record a parity note that states why behavior, output shape, and validator expectations cannot change.
- [ ] Replace duplicated methodology with references only when the source text is verbatim duplicated or the owning source contract is clearly identified.
- [ ] Keep `write-content` render-ready, paragraph-validation, section-pattern, metadata-delimiter, and SEO-evidence contracts intact.
- [ ] Keep `write-network-link-plan` body-link planning, dilutor, anchor-allocation, and fixture/live-test boundaries intact.
- [ ] Keep `write-pbn-content` body-link sentinel, refusal, drift, dry-run, reroll, and render contracts intact.
- [ ] Keep `write-pbn-drip-cadence` cap, stale-inventory, sibling-domain, provenance, audit-log, dry-run, and `--apply` ledger boundaries intact.
- [ ] Run scoped verification plus the series-required repo gates, and record any skipped command with the concrete blocker.

## Rebuttal Addendum

Claude's position usefully sharpens the plan's vaguest fork: the biggest dedup opportunity is not merely "humanizer prose exists in several files," but two concrete repeated blocks across the `write-content/subroutines/units/*` files plus the repeated Spec-First execution contract. I agree those blocks should become the first Workstream A proof target, because Part III allows deletion or merging only with evidence, and Claude supplied a plausible evidence shape: enumerate instances, prove byte identity, and freeze the source contract before editing. `.claude/docs/quality-standards.md`; `.claude/skills/write-content/subroutines/units/`

I also agree with Claude's mechanism gate, and the live framework makes that gate stricter than the peer wording implies. The durable skill-shape contract says selected `handoff.subroutines` are executed inline in order, but the current `write-content` frontmatter uses `context_loading.mode: legacy_full`, and the library-injection rule blocks `legacy_full` skills when selected subroutines are present. That means a reference-only dedup is not safe until implementation proves the exact execution path still loads the humanizer and reconciliation libraries for the unit context; absent that proof, the safe outcome is byte-identical canonicalization of the repeated blocks or deferral, not reference replacement. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/write-content/SKILL.md`; `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`

Where I would tighten Claude's plan is scope discipline. The peer lists several real code-quality and drift findings, but many are deliberately behavior-changing if fixed: the broad catch in `competitor-content-metrics.js`, the `anthropic.ts` model fallback, the missing `main()` catch in drip cadence, and the write-network schema-version outlier. These belong in the deferred-findings ledger, not in the execution checklist as repair work, because the leaf's contract is quality-standards polish with content contracts preserved. `.claude/docs/quality-standards.md`; `.claude/skills/write-pbn-content/scripts/llm/anthropic.ts`; `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`

I would accept Claude's ordering adjustment with one caveat. Small-skills-first is good for learning the pattern cheaply, but the duplicate-block proof in `write-content` should be front-loaded as an inventory/prototype gate before broad prose polish, because it determines whether the largest reduction lane is reference replacement, canonicalization, or deferral. After that gate, implementation can proceed from smaller skills toward `write-content` without leaving the hardest contract question to the end.

Net: Claude strengthens the plan by turning the dedup lane into a concrete mechanical gate. The synthesis should merge that specificity into my frozen-surface ledger approach: inventory and duplicate proof first, verify `write-content` unit load mechanics, then polish free prose and only touch code where Part I can be applied without changing observable behavior.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Codex independent planning position written from the planning brief and live codebase grounding; peer consultant file intentionally not read.
- Codex rebuttal written against Claude's independent planning position; peer rebuttal addendum intentionally not read.
