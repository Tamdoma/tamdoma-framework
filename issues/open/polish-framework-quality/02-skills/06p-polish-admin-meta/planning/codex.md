# Position

Proceed with this leaf, but correct the planning scope from the stale "21 skill folders" count to the live path set: 25 `admin-*` skill folders plus 4 `meta-*` skill folders, excluding fixture corpora as the brief already says. The path glob in the brief is the right authority; the numeric count is not. `.claude/skills/`, `.claude/docs/reference-index.md`

The implementation should treat this as behavior-preserving polish, not modernization. The durable contracts are skill discovery metadata, handoff startup, halt codes, alias wrappers, checkpoint behavior, subroutine dispatch shape, schema field names, and fixture expectations. Those contracts are explicit in the quality protocol, the skill-shape contract, and the live admin/meta skill surfaces. `.claude/docs/quality-standards.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/admin-pbn-network-teardown/SKILL.md`, `.claude/skills/meta-create-skill/SKILL.md`

The highest-risk areas are not the longest prose files by themselves; they are the files where prose describes executable safety boundaries. `admin-pbn-network-teardown` has stable destructive-operation halt codes and a 23-subroutine dispatch catalog, `admin-apply-framework-update` owns set-aware state reconciliation with protected frontmatter rules, `admin-factory-update` composes update steps around an exact two-tree merge range, and the meta skills encode generator/template behavior that can change future framework output if loosened. `.claude/skills/admin-pbn-network-teardown/SKILL.md`, `.claude/skills/admin-apply-framework-update/SKILL.md`, `.claude/skills/admin-factory-update/SKILL.md`, `.claude/skills/meta-update-skill-subroutines/SKILL.md`

# Recommended Direction

Use a risk-banded polish plan.

1. Start with a live inventory and frozen-token map. Record all 29 in-scope skill folders, their SKILL.md line counts, scripts, subroutines, aliases, frontmatter keys, halt codes, gate names, schema keys, command strings, and package-script-backed fixture runners before editing. `.claude/skills/`, `package.json`
2. Polish tiny PBN operator wrappers as a group only after proving repeated wording is genuinely equivalent. Keep each wrapper as its own skill, preserve aliases, `intent_id`, command intent, checkpoint effects, and delegation to the network teardown owner. `.claude/skills/admin-pbn-teardown/SKILL.md`, `.claude/skills/admin-pbn-approve/SKILL.md`, `.claude/skills/admin-pbn-reject/SKILL.md`
3. Polish ordinary admin lifecycle skills with Part II first: clearer startup wording, shorter paragraphs, one term per concept, and description rewrites within the allowed description exemption. Do not alter frontmatter values except `description`. `.claude/docs/quality-standards.md`, `.claude/docs/llm-context.md`
4. Handle script-bearing admin skills as separate review lanes. Apply Part I only where the script itself is touched, and require parity notes for `run-reconcile.ts`, `run-delta-scan.ts`, PBN teardown connectors/core, approval/rejection/resume scripts, and the operator design-system bootstrap library. `.claude/docs/quality-standards.md`, `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
5. Treat meta skills as generator-contract surfaces. Preserve template paths, selected-target field semantics, local-planning behavior, context-loading metadata, and routed-owner decisions; polish prose only after checking it against the skill-shape contract. `.claude/workflow/skill-shape-contract.md`, `.claude/skills/meta-create-blueprint/SKILL.md`, `.claude/skills/meta-create-extension/SKILL.md`, `.claude/skills/meta-create-skill/SKILL.md`
6. Update reference-index rows only when a purpose statement actually changes. The framework uses direct invocation and catalog registry descriptions rather than semantic search, so discovery text matters but should not become a parallel behavior spec. `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`

# Risks

- Scope drift: using the stale count could leave 8 live admin/meta folders outside the implementation audit even though the brief's path glob includes them. `.claude/skills/`
- Wrapper over-polish: the thin PBN aliases look repetitive, but they carry distinct aliases, intent ids, state preconditions, and checkpoint side effects. `.claude/skills/admin-pbn-teardown/SKILL.md`, `.claude/skills/admin-pbn-reject/SKILL.md`
- Safety contract erosion: teardown prose, halt codes, cooldown checks, archive manifests, and Cloudflare retirement behavior are load-bearing. Any rewrite that changes freedom level around confirmation or stage ordering is a behavioral change. `.claude/skills/admin-pbn-network-teardown/SKILL.md`, `.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`
- Generator drift: meta skills write future framework artifacts, so "simplifying" local-planning or template instructions can change outputs beyond this leaf. `.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- Verification gap: `framework:verify` includes factory-update and apply-framework-update fixture runners, but the PBN teardown fixture runner is exposed separately as `test:pbn-network-teardown`; the implementation plan should run it explicitly when teardown files change. `package.json`

# Simpler Alternative

If implementation time is constrained, do not touch scripts on the first pass. Polish SKILL.md and subroutine prose only, update descriptions, run `bun run skills:scan`, and record script-quality findings as deferred work. This is lower risk but leaves Part I incomplete for the script-bearing admin folders. `.claude/docs/quality-standards.md`, `package.json`

# Checklist

- [ ] Replace the brief's stale numeric target with the live inventory in the implementation plan or implementation notes before execution.
- [ ] Build the frozen-token map for all in-scope files before editing.
- [ ] Preserve all non-description frontmatter values, aliases, `intent_id` values, halt codes, gate names, schema keys, command strings, and package script names.
- [ ] Keep PBN wrapper skills separate; do not merge them structurally.
- [ ] For `admin-pbn-network-teardown`, preserve the `handoff.subroutines` dispatch rule, stage actions, confirmation requirements, cooldown semantics, archive/report artifact names, and stable halt-code set.
- [ ] For update skills, preserve exact merge-range semantics, set-aware reconciliation, protected frontmatter handling, and manual-attention behavior.
- [ ] For meta skills, preserve generator template paths, local-planning behavior, selected-target plural semantics, and routed-owner boundaries.
- [ ] Add a parity note for every changed file explaining why observable behavior is unchanged.
- [ ] Run `bun run skills:scan`, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Run `bun run test:pbn-network-teardown` if any teardown owner, wrapper, connector, or teardown fixture-adjacent contract changes.
- [ ] Run `bun run test:factory-update-delta-scan` and `bun run test:apply-framework-update-reconcile` if update-flow scripts or their owner prose changes.
- [ ] Diff-audit frontmatter, aliases, halt codes, schema keys, dispatch tables, and fixture expectations after edits.

## Rebuttal Addendum

Claude's position adds useful concrete frozen-surface detail, especially the bootstrap halt tuple, teardown halt-code union, PBN `intent_id` coupling, `context_loading.mode` registry values, and fixture/test surfaces. Those should be folded into synthesis as implementation-plan checklist items because they turn the brief's generic "frozen-token map" into checkable targets. `.claude/skills/admin-bootstrap-operator-ds/libraries/admin-bootstrap-operator-ds-core.ts`, `.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/hooks/infrastructure/skill-registry.ts`

The material correction is scope. Claude's position repeats the brief's stale `21`-folder count, but the live path glob currently resolves to 25 `admin-*` folders plus 4 `meta-*` folders. Synthesis should make the path glob authoritative and treat numeric counts as derived inventory, otherwise eight live admin/meta folders can escape audit even though they are inside the leaf's stated scope. `.claude/skills/`

I would also narrow two Claude-proposed "consistency gap" items before they become execution work. Adding missing `version:` frontmatter is outside this leaf because the brief freezes all frontmatter values except `description`, and adding new frontmatter keys changes the skill shape rather than polishing prose. Adding an `## Input` section to a wrapper may be acceptable only if the implementation plan classifies it as prose-shape clarification and proves `skills:scan` plus sibling wrapper parity; it should not be batched with frontmatter changes. `.claude/docs/quality-standards.md`, `.claude/hooks/scripts/scan-skill-shape.ts`

Claude's boilerplate-dedup direction is reasonable with one guard: replace repeated Step-0 prose with existing `common-boilerplate.md` pointers only where the live skill ecosystem already uses that pointer form, and keep literal return tokens visible wherever a skill or spawned agent must emit `DONE` and `Log:` exactly. The common boilerplate anchor exists, but Part III still treats matched strings and output templates as byte-frozen behavioral surfaces. `.claude/skills/_shared/common-boilerplate.md`, `.claude/docs/quality-standards.md`

For synthesis, merge the two positions as: live 29-folder inventory first; frozen-token map expanded with Claude's concrete surfaces; no new frontmatter except description; PBN wrapper and common-boilerplate cleanup only with grep-backed equivalence; all script-idiom changes treated as per-file parity edits, not broad modernization. Verification should include `bun run skills:scan`, `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`, plus `bun run test:pbn-network-teardown` because that runner is not part of `framework:verify`. `package.json`

### Rebuttal Of Rebuttal

Claude's rebuttal resolves two real forks rather than reopening them: the live scope is 29 folders, and `test:pbn-network-teardown` must be named explicitly because `framework:verify` does not run it. I accept both points as synthesis inputs. `.claude/skills/`, `package.json`

Claude is also right that the implementation plan should carry file-level findings instead of stopping at risk bands. The synthesis should keep the Step-0 dedup candidates, `meta-create-blueprint` Pure-Manifest duplication, `meta-update-skill-subroutines` `5b` numbering hazard, `require.main`/`import.meta.main` script-idiom drift, and `run-delete-worker.ts` `_shared` coupling as evidence-backed audit targets. The guard is that each target remains conditional on live grep, scanner, and parity proof before it becomes an edit. `.claude/docs/quality-standards.md`, `.claude/hooks/scripts/scan-skill-shape.ts`

The remaining disagreement is narrower than Claude frames it. The primary plan should inspect every in-scope script against Part I and record a pass, edit, or deferred finding; it should not mechanically edit every script merely because Part I was reviewed. That distinction honors the brief's Part I deliverable while preserving the behavior-first rule that only free prose/code around frozen surfaces changes, every changed file gets a parity note, and equivalence is proven per change. `.claude/docs/quality-standards.md`

I still reject adding `version:` frontmatter as part of this leaf. Even if `skills:scan` tolerated the added key, the planning brief freezes frontmatter values except `description`, and Part III treats frontmatter fields as byte-frozen machine-adjacent surfaces. The only frontmatter lane synthesis should authorize is meaning-preserving `description` rewrite within the schema bound. `.claude/docs/quality-standards.md`

So the merged answer should be: use Codex's live-scope and behavior-preserving boundary, use Claude's concrete file-level evidence and explicit extra gates, inspect all scripts under Part I, and only edit scripts or prose where the audit finds a scoped, parity-provable polish change. `.claude/docs/quality-standards.md`, `package.json`

## Addendum Log

- Codex initial independent planning position written from `planning/plan.md` and grounded live repo context; peer consultant file was not read.
- Codex planning rebuttal added against Claude's independent planning position; Claude's rebuttal addendum was not read.
- Codex rebuttal-of-rebuttal added at operator request, reading Claude's rebuttal as the explicit deeper-debate exception.
