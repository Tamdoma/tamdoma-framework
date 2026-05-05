# Position

The implementation should not execute directly from the current `implementation/plan.md` because that file is still placeholder text. The inherited `planning/plan.md` is the real contract for this pass, and it is detailed enough to produce an implementation position, but the next synthesis must first rewrite `implementation/plan.md` into an execution-grade brief before the issue can become `I-ready`.

My implementation position is: build `.claude/skills/arch-discover-page-schema/` as a new, self-contained, data-first skill, but tighten the execution contract around the handful of places where the planning brief still mixes product intent with runnable framework reality.

The core shape is correct:

- Keep `test-audit-technical-seo` untouched.
- Generate the skill shell through the existing `meta-create-skill` shape, then direct-author the schema-specific enrichment files.
- Use `mapping.json` as the single source of truth for the 15 `(site_type, page_kind)` cells.
- Use JSON template skeletons under `templates/`, not TypeScript modules.
- Emit a site-level `02-schema/schema.json` keyed by page slug.
- Keep reviewer `Person` names in this leaf and provider business names in Leaf 4's `sitemap.json`.
- Treat type-purity as the primary invariant, with both positive `top_entity` checks and negative forbidden-type checks.

The execution plan needs three corrections before implementation:

1. **Frontmatter schema version must follow the repo, not the leaf version.** Existing generated-skill patterns use skill `version` for the new skill's own release and `_schema_version: "3.0.0"` for the framework skill schema. Both `.claude/skills/arch-create-ia/SKILL.md` and `.claude/skills/meta-create-skill/kit/skill-template.md` support that. So the new skill can be `version: "0.1.0"`, but `_schema_version` should be `"3.0.0"`, not `"0.1.0"`.
2. **The URL/base-URL source must be made explicit.** JSON-LD `@id` and `url` fields cannot be correct without a site base URL or a documented token. Leaf 4's planning shape provides slugs and page structure, not a domain. The implementation plan should either add a required `site_base_url` input or state that the sitemap contains a validated base URL field. I prefer `site_base_url` as a required input because it keeps URL identity local to this leaf and avoids guessing from output paths.
3. **Verification should distinguish skill data from runtime code.** The planning decision correctly rejects skill-internal `.ts` template modules. Implementation can still add small test fixtures or a repo verification script if needed, but the shipped skill should remain a procedure-plus-data artifact. The acceptance checks should validate static templates, examples, slot enums, and type-purity fixtures without implying that the skill owns a separate Bun runtime.

# Recommended Direction

Rewrite `implementation/plan.md` around this ordered execution:

1. **Inventory first.** Confirm `.claude/skills/arch-discover-page-schema/` is absent, read `.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/arch-create-ia/SKILL.md`, Leaf 4's planning brief, and the existing `test-audit-technical-seo` schema recommendation only as reference.
2. **Scaffold the skill shell.** Use the `meta-create-skill` contract or reproduce its whole-skill output exactly if the implementation environment cannot safely delegate. The generated shell should include `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md`.
3. **Normalize frontmatter during enrichment.** Set `name: arch-discover-page-schema`, `version: "0.1.0"`, `_schema_version: "3.0.0"`, `model: opus`, `tools: Read, Write`, `allowed-tools: [Read, Write]`, `output-type: artifact`, `workspace: architecture`, and `argument-hint: "[handoff-json-path]"`.
4. **Declare exact inputs.** Required inputs should include `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, and `site_base_url` unless the synthesized implementation brief proves sitemap owns the base URL. Optional `nap_override` is acceptable only as an explicit operator resume path, not fallback behavior.
5. **Author the data contract before examples.** Create `mapping.json`, `slots.md`, and `schema.schema.json` first so every template and example has a stable target.
6. **Author all 15 templates as JSON data.** Use flat token placeholders for values this skill owns at runtime and `{"$ref": "content-weaver:<slot>"}` only for deferred prose/content values. Keep `Review.author.name` literal from the reviewer pool.
7. **Author fabrication and pools.** Add deterministic NAP strategy, street pools, reviewer pools, denylist rules, locality bounds wording, and the known residual-risk section naming `cf-domain-purchaser`.
8. **Author full-coverage examples.** Provide one example per site type with every page kind covered: 6 fake-business pages, 5 review/comparison pages, and 4 info/blog pages.
9. **Add verification fixtures.** Include positive examples, negative type-purity fixtures, slot enum consistency checks, deterministic seed examples, same-page `@id` resolution checks, and schema validation against `schema.schema.json`.
10. **Run framework verification.** At minimum: `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

# Risks

1. **Placeholder implementation brief.** The current implementation plan has not inherited the planning synthesis yet. If execution begins from that file, the implementer will miss required deliverables and acceptance criteria.
2. **Wrong `_schema_version`.** Stamping `_schema_version: "0.1.0"` would likely fail framework skill scanning or create a one-off skill shape inconsistent with current repo conventions.
3. **Missing base URL.** Without `site_base_url`, the skill cannot produce stable JSON-LD `@id` values or page `url` fields. This is the clearest execution blocker.
4. **Over-promising runtime validation.** The skill can ship data templates, examples, and QA fixtures. It should not imply it owns a separate renderer runtime unless the implementation intentionally adds and verifies that runtime.
5. **Schema.org validation scope creep.** `schema.schema.json` can validate the local artifact envelope and closed `$ref` vocabulary. It should not attempt to encode all of Schema.org. Type recognition can be a curated enum check for the emitted entity types.
6. **Template/entity drift.** If `mapping.json.entities`, `template_id`, and actual template `@type` values are hand-maintained separately, they can drift. Verification must compare all three.
7. **Reviewer/provider boundary regression.** Provider names must come from `sitemap.json[page].provider_name`; reviewer names come from this leaf. Mixing those pools would blur the cross-leaf contract.

# Simpler Alternative

If the team wants the smallest execution slice, implement only the data contract first:

- scaffold `arch-discover-page-schema`;
- create `mapping.json`, `slots.md`, `schema.schema.json`, and the 15 templates;
- add the three full-coverage examples;
- defer large curated pool expansion and determinism fixtures to a follow-up.

I do not recommend that as the final execution plan because NAP fabrication and reviewer identity are part of the planning acceptance criteria, but it is the safest fallback if implementation time is constrained.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the planning synthesis before execution approval.
- [ ] Confirm same-slug issue root remains synced as `I-draft` until both implementation consultant files have independent positions and rebuttal addendums.
- [ ] Confirm `.claude/skills/arch-discover-page-schema/` does not already exist.
- [ ] Confirm `test-audit-technical-seo` remains untouched.
- [ ] Resolve `site_base_url` source explicitly in the implementation synthesis.
- [ ] Use `_schema_version: "3.0.0"` and skill `version: "0.1.0"` in the generated skill frontmatter.
- [ ] Author `mapping.json` before templates, with all 15 cells and forbidden-entity rules.
- [ ] Author `slots.md` and keep it character-identical to `$defs.contentWeaverRef` enum values.
- [ ] Author 15 JSON template skeletons; do not introduce `.ts` template modules.
- [ ] Ensure every template's actual `@type` values match `mapping.json.entities`.
- [ ] Ensure every page's top entity matches `mapping.json.top_entity`.
- [ ] Ensure `LocalBusiness` never appears in `info_or_blog` payloads.
- [ ] Ensure `LocalBusiness` appears in `review_or_comparison` only as `Review.itemReviewed` on `provider_review`.
- [ ] Ensure every `@id` reference resolves within the same page `@graph`.
- [ ] Ensure `Review.author.name` is literal and drawn from this leaf's reviewer pool.
- [ ] Ensure provider names are consumed from sitemap `provider_name`.
- [ ] Add examples covering 6 + 5 + 4 page kinds.
- [ ] Add negative fixtures for forbidden type-purity failures.
- [ ] Add deterministic fabrication examples for repeated seeds.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent implementation position is mostly right and should be merged into the execution brief. The strongest additions are the "closed system" framing for `mapping.json` + `slots.md` + `schema.schema.json` + templates, the warning not to over-encode type-purity in JSON Schema, the reviewer-pool tie-break rule, and the authoring order that lets examples and templates validate each other. I would carry those forward.

I would adjust five points before synthesis:

1. **Keep Codex's base-URL blocker.** Claude names the `@id` convention as `{site_url}#organization` / `{site_url}#publisher`, but does not declare where `site_url` comes from. The implementation plan must add a required `site_base_url` input or prove that `sitemap.json` owns a validated base URL. Without that, the skill cannot produce correct `@id` or `url` values.
2. **Fix the stale `_schema_version` checklist item.** Claude's checklist repeats `_schema_version: 0.1.0` from the planning brief. Repo evidence points the other way: current skill shape uses `_schema_version: "3.0.0"` for framework compatibility and `version: "0.1.0"` for the new skill's own release. Synthesis should resolve this explicitly.
3. **Soften the `arch-define-entity` grep requirement.** Claude is right that determinism should match the persona leaf, but `.claude/skills/arch-define-entity/` does not exist yet in this worktree. The execution brief should say: if the skill exists by implementation time, read it and match its exact convention; otherwise use the planning-locked `sha256(persona.id|geography|seed)` convention and record the cross-leaf dependency for Leaf 2.
4. **Do not let fixtures imply an undeclared runtime.** Claude correctly says templates render by procedure, not code, but then asks for rejected negative fixtures and byte-identical template-render comparisons. That is fine as documented fixture material or as static/manual verification, but if the plan requires executable fixture checks, it must also define the verification surface. The skill itself should still remain data-first and should not quietly acquire a Bun renderer.
5. **Reference examples location needs a firm choice.** Claude's `fixtures/examples/` proposal is cleaner than putting example files under a runtime-looking `02-schema/` folder. I support `fixtures/examples/` as the synthesized location, with filenames preserving the logical `schema.example.json` meaning.

Net: Claude adds useful execution discipline; Codex adds the missing runtime-input and framework-shape corrections. The merged implementation plan should use Claude's authoring order and cross-file drift controls, but must explicitly resolve `site_base_url`, `_schema_version`, and the no-runtime fixture boundary before the issue advances to `I-ready`.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal resolves the implementation debate. The remaining work is synthesis, not more argument.

Codex accepts Claude's concessions and additions:

- `_schema_version` should be `"3.0.0"` while the new skill release `version` is `"0.1.0"`.
- `site_base_url` ownership must be resolved during synthesis by checking Leaf 4's sitemap shape first; if Leaf 4 does not carry a validated base URL, this leaf must add `site_base_url` as a required input.
- The explicit verification commands should be locked after confirming `package.json` defines them.
- `schema.schema.json` should validate the deliverable envelope and use a curated `knownSchemaType` enum for emitted `@type` values, while type-purity itself remains declared in `mapping.json` and asserted in `process.md`.
- The implementation checklist should include both triple-drift verification (`mapping.json.entities` / `template_id` / template `@type`) and the broader closed-system checks (`slots.md` / `$defs.contentWeaverRef` / template `$ref` strings).
- Reviewer and provider pools must remain separate and must be verified as disjoint.
- The meta-create-skill path should be the committed generation path; do not hand-reproduce generated output as an ordinary fallback.
- NAP fabrication and reviewer-pool generation stay in scope for the implementation PR; only optional per-region pool expansion is safe to defer.
- The reviewer-pool deterministic tie-break algorithm belongs in `fabrication.md`.
- `process.md` must be written as a precise numbered procedure because it is the runtime contract for a data-first skill.

Codex also agrees with Claude's push-back on Codex's simpler alternative. Deferring NAP fabrication or reviewer-pool ownership would undercut the leaf's deterministic producer contract. A trimmed implementation can ship a strong default street pool and document regional extension, but it cannot leave NAP or reviewer identity unresolved.

One small synthesis nuance: executable fixtures versus documented fixtures should be phrased carefully. If synthesis requires byte-identical render comparisons or rejected negative fixtures as runnable checks, it must name the runner or verification surface. If the skill remains strictly data-first, those checks should be documented as implementation-time/static verification obligations rather than as an undeclared skill runtime.

Net decision for synthesis: merge Claude's execution ordering and drift-control checklist with Codex's base-URL, `_schema_version`, and runtime-boundary corrections. No open implementation fork remains from Codex's side.

## Addendum Log

- 2026-05-05: Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and local repo evidence without reading `implementation/claude.md`.
- 2026-05-05: Implementation rebuttal addendum written after reading Claude's independent implementation position only; Claude's rebuttal addendum was not read or answered.
- 2026-05-05: Rebuttal-of-rebuttal addendum written after the user explicitly requested a deeper implementation debate round and after reading Claude's rebuttal addendum.
