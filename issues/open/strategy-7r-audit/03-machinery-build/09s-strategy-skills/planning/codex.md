# Position

Codex recommends narrowing 09s to the live 08s contract: build one primary skill, `.claude/skills/test-audit-7r/`, and do not build a parallel family of `arch-*`, `write-*`, `dev-*`, `intel-*`, or `strategy-*` skills for the 7R phases. The live `seven-r-audit` blueprint references `test-audit-7r` for every producing phase, `test-verify` for the two verifier phases, and `manual` for the report review phase; no existing `arch-create-ia`, `write-content`, `test-audit-technical-seo`, or `test-audit-backlink-portfolio` binding appears in the actual blueprint contract (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

That means the planning brief's older "reuse existing skills via blueprint binding" wording should be treated as stale inherited material, not as the implementation target. Reuse should happen by copying proven local patterns from existing skills, not by changing the blueprint's skill map unless synthesis explicitly reopens 08s. The live reference index also names `.claude/workspaces/strategy/blueprints/seven-r-audit.md`, while the 08s and 09s briefs sometimes use the older `7r-audit.md` filename; implementation should follow the live path and frontmatter name (`.claude/docs/reference-index.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

The new skill should be a partitioned `test-*` skill because the deliverable is a quality/audit product, the allowed naming prefixes do not include `intel` or `strategy`, and the 08s gap analysis already selected `test-audit-7r` as the missing skill (`.claude/docs/naming-convention.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). It should keep `SKILL.md` as the overview, startup, input, dispatch, and catalog surface, and push R0 through R7 procedures into subroutines so the skill-shape scanner can enforce the 500-line threshold, catalog presence, catalog-to-disk bijection, plural `handoff.subroutines`, no singular selected-target residue, and leaf-static subroutine rules (`.claude/workflow/skill-shape-contract.md`, `.claude/hooks/scripts/scan-skill-shape.ts`).

# Recommended Direction

Build `.claude/skills/test-audit-7r/` as the only new skill for this leaf.

The skill should have:

- `SKILL.md` with valid frontmatter, `context: fork`, explicit allowed tools, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`, `workspace: testing`, an input manifest keyed around `scope`, client/run paths, methodology-library paths, and optional ordered `subroutines`.
- `kit/quickref.md` with the compact operator and implementer reference.
- `scripts/.gitkeep`; add executable scripts only if verification needs a deterministic helper.
- A `## Subroutines` table whose rows map the live blueprint scopes to procedures.
- Subroutine files under exactly two-segment paths like `prep/load-run-context`, `analysis/harvest-signals`, `analysis/synthesize-substrate`, `phases/audit-reach`, `phases/build-report`, `finalize/promote-deliverable`, and `targeted/apply-change`.

The blueprint omits `subroutines:` for `test-audit-7r`, so dispatch should local-plan from `handoff.objective` plus `handoff.inputs.scope`; non-empty `handoff.subroutines` must still execute exactly in order (`.claude/workflow/skill-shape-contract.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). This mirrors the mode-by-scope pattern in `test-audit-technical-seo`, where Direct Mode remains usable without the caller knowing subroutine IDs (`.claude/skills/test-audit-technical-seo/SKILL.md`).

The procedure split should be scope-driven:

- R0 scopes (`intake`, `harvest`, `recon`, `sweep`, `keywords`, `substrate`) get explicit R0 intelligence subroutines.
- R1 through R7 producer scopes get subroutines that read the landed 7R libraries and write the corresponding audit part.
- `report` fans in all approved reach outputs into the client-facing report.
- `promote` runs only after `report-review` approval and should be a `finalize/promote-deliverable` path.
- `targeted/apply-change` should wrap the shared focused-change skeleton so later bounded edits have a familiar repair surface, matching the generator expectation for artifact-producing skills (`.claude/skills/meta-create-skill/SKILL.md`).

For promotion, prefer an explicit `finalize/promote-deliverable` subroutine modeled after the backlink audit skill's curated-pack promotion shape, while still declaring `outputs_written[].ownership: shared` so the framework ownership resolver sees the intended shared output (`.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`). The live blueprint already warns that framework-level promotion slices only `deliverables/<category>/<name>` and is safe for the single reference client, while future per-client promotion needs skill-owned curation (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

# Risks

- **Stale reuse language:** The 09s planning brief says existing skills may be bound in the blueprint, but the live blueprint does not bind them. Building around the stale reuse list would create unused skills or force an out-of-scope blueprint rewrite (`issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/planning/plan.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Oversized entrypoint:** R0 through R7 plus report and promotion can easily push `SKILL.md` over the scanner threshold. The safe shape is a compact entrypoint plus rich subroutines (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`).
- **Promotion granularity:** A naive `ownership: shared` declaration can promote at the `audit/7r-audit` name level. That is acceptable for the single reference pack but not enough for future per-client prior-state updates, so the promote subroutine must document and verify the curated reference-pack boundary (`.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Verifier scope confusion:** 09s should not create fake `test-verify` subroutines named `substrate-coverage` or `report-coverage`; the live blueprint uses those as `scope:` values only, and the 08s gap notes explicitly avoid claiming new verifier subroutines (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- **Methodology drift:** The new skill should read the landed `_shared/libraries` method and must not re-extract or rewrite the 7R canon. Otherwise 09s becomes a second knowledge-authoring pass instead of machinery build (`issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/planning/plan.md`).

# Simpler Alternative

The simpler alternative is to create a minimal `test-audit-7r` skill with one `phases/whole-skill-default` procedure that switches internally on `scope`.

Codex does not recommend that as the main path. It would likely keep the initial file count down, but it would put many R-specific procedures inside one entrypoint, fight the 500-line scanner threshold, and obscure which scope owns which audit output. A partitioned single-skill design is still simple because it creates only one skill, but it keeps each scope's method in a small leaf executor that the scanner can verify (`.claude/workflow/skill-shape-contract.md`, `.claude/hooks/scripts/scan-skill-shape.ts`).

# Checklist

- [ ] Treat `.claude/workspaces/strategy/blueprints/seven-r-audit.md` as the authoritative 08s skill-gap surface; do not target the stale `7r-audit.md` filename.
- [ ] Create only `.claude/skills/test-audit-7r/` as the new skill for 09s.
- [ ] Do not create `dev-build-report`, `arch-crm-model`, `write-nurturing-flows`, `write-pr-backlink-plan`, `intel-*`, or `strategy-*` skills unless synthesis explicitly changes the live 08s contract.
- [ ] Scaffold `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and partitioned `subroutines/`.
- [ ] Keep `SKILL.md` under 500 lines and include the `## Subroutines` catalog, local-planning dispatch, plural `handoff.subroutines`, startup validation, and return/log contract.
- [ ] Map every live blueprint `test-audit-7r` `scope:` value to an advertised route or local-planning branch.
- [ ] Keep subroutine IDs exactly two-segment kebab paths and keep catalog rows in sync with on-disk files.
- [ ] Ensure subroutines are leaf executors: no `Task(`, no `Agent(`, and no nested `subroutines:` arrays.
- [ ] Bind the landed 7R shared libraries as method sources; do not re-extract methodology.
- [ ] Implement `finalize/promote-deliverable` with explicit curated-pack verification and shared ownership declaration.
- [ ] Add `targeted/apply-change` only as the bounded repair surface expected for artifact-producing skills.
- [ ] Verify with `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's position correctly tightens the plan around the landed 08s blueprint: 09s should build exactly one new skill, `test-audit-7r`, with scope-keyed dispatch over the live blueprint's `scope:` tokens, and should not pursue the planning brief's stale reuse list (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/planning/plan.md`). Codex accepts that correction fully. The stale text is not just imprecise; it is a real implementation hazard because the live blueprint contains no `arch-create-ia`, `write-content`, `test-audit-technical-seo`, or `test-audit-backlink-portfolio` producer bindings (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

The strongest part of Claude's recommendation is the explicit scope enum. The 18 `test-audit-7r` scopes should be copied verbatim from the blueprint frontmatter and verified as a bijection against the skill's local dispatch map: `intake`, `harvest`, `recon`, `sweep`, `keywords`, `substrate`, `reach`, `relevance`, `relatability`, `manifesto`, `identity`, `nurture`, `crm`, `reliance`, `reality-pr`, `reality-audit`, `report`, and `promote` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). That is more precise than my earlier "R0 scopes / R1-R7 scopes" grouping and should be adopted in synthesis.

Codex also agrees that the skill should local-plan from `handoff.objective` plus `handoff.inputs.scope` when `handoff.subroutines` is omitted, while executing non-empty `handoff.subroutines` exactly in order. That is the mode-independent dispatch contract, and it fits this blueprint because the phases carry `scope:` values but no `subroutines:` arrays (`.claude/workflow/skill-shape-contract.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). The backlink audit skill is the right structural analog for that scope-dispatch shape, not a dependency to reuse at runtime (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`).

The one point I would adjust in Claude's position is the promotion wording. I agree that 09s should not implement a backlink-style transactional curated-pack copier for the single reference-client infrastructure path. The live blueprint explicitly says the framework shared-promotion path promotes at the `audit/7r-audit` name level and that this is correct for the 10s reference client (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/infrastructure/shared-promotion.ts`). My earlier "modeled after backlink" language should therefore be narrowed: create a `finalize/promote-deliverable` subroutine because `scope=promote` still needs an execution procedure and `outputs_written[].ownership: shared` declaration, but keep that procedure a thin verifier/declarer around the existing infrastructure promotion path rather than a bespoke file-copy transaction (`.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/workflow/skill-shape-contract.md`).

Two synthesis fixes follow from this:

- Rewrite the planning brief's scope, findings, recommended direction, checklist, and acceptance criteria so "small set of skills plus existing-skill reuse" becomes "one new `test-audit-7r` skill plus existing `test-verify` and `manual` blueprint actors."
- Preserve Claude's exact scope-token map and standard infrastructure promotion stance, while keeping Codex's emphasis on scanner compliance: compact `SKILL.md`, catalog-to-disk bijection, two-segment subroutine IDs, plural `handoff.subroutines`, no singular residue, and leaf-static subroutines (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`).

Net: Claude's independent position is the better articulation of the live 08s contract, with the promotion nuance clarified above. The merged planning decision should choose the single-skill `test-audit-7r` path, update the stale brief language, and avoid both unused skill creation and bespoke promotion machinery unless a later issue targets multi-client promotion.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex planning position added after reading the 09s planning brief, 08s planning synthesis, live `seven-r-audit` blueprint, framework grounding docs, skill-shape scanner, promotion infrastructure, and nearby skill patterns.
- Codex rebuttal addendum added after reading the phase brief, Codex position, Claude's independent position, the live `seven-r-audit` blueprint, dispatch contract, skill-shape scanner, scope-dispatch audit analog, and shared-promotion infrastructure.
