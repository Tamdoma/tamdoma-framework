# Position

Codex recommends treating this leaf as a real fixture proof, not another illustrative example. The green path should add one framework-owned fixture extension under the production extension registry and one framework-owned fixture blueprint under a non-client `fixture` workspace, while the red-path mutations stay in the existing hook fixture corpus. The registry contract already says extension definitions live at `.claude/extensions/<extension-id>/extension.yaml` plus `extension.md`, and the verifier already scans the production registry and production blueprints for a clean result. `.claude/extensions/README.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

The fixture id should be explicitly fixture-scoped, for example `fixture-quality-audit`, instead of promoting the existing test-only `quality-audit` id as if it were a product capability. This keeps the registry-resident proof visible without making a client-facing optional capability look supported. The extension id must equal the containing directory and match the kebab-case pattern. `.claude/extensions/README.md`; `.claude/schemas/extension.schema.yaml`.

The fixture blueprint should live in a dedicated `.claude/workspaces/fixture/` package, mirroring the current verify fixture shape, rather than inside a website, SEO, pitch, or global workspace. That placement gives `framework:verify` a production blueprint to scan for attach-point and contribution-target checks, but avoids polluting a client-facing workspace package. `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/workspaces/fixture/blueprints/site.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

The proof should be honest about what is scriptable. The repo has a documented pure composition rule, selection-state contract, registry verifier, and startup/resume source-of-truth rules; it does not expose one reusable runtime composition function that can be invoked as an end-to-end orchestrator walk from this leaf. The implementation should therefore script the deterministic derivation and handoff merge from fixture inputs, and separately record the operator-driven selection and resume procedure as replayable evidence. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/skills/admin-select-blueprint/SKILL.md`; `.claude/workflow/orchestrator/startup.md`.

For the inserted phase and contributed target, use the most boring verifier-shaped skill path available. I would prefer `test-verify` for both the inserted fixture phase and the downstream target because the proof is about extension wiring, not a real client build. If no existing `test-verify` subroutine is appropriate, add tiny fixture-scoped validation subroutines under that skill rather than borrowing business-domain subroutines from website or SEO skills just to satisfy path resolution. Subroutine verification is path-based against `.claude/skills/<skill>/subroutines/<id>.md`, so the fixture must reference real on-disk subroutine files. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

# Recommended Direction

Build the green path as one coherent fixture pair:

- Add `.claude/extensions/fixture-quality-audit/extension.yaml` with `activation_mode: insert-or-skip`, `nesting: forbidden`, one inserted phase, and one contribution to a downstream target phase.
- Add `.claude/extensions/fixture-quality-audit/extension.md` with Phase Contracts coverage for the inserted extension phase boundary.
- Add `.claude/workspaces/fixture/manifest.yaml` and `.claude/workspaces/fixture/blueprints/extension-fixture.md` with a tiny baseline sequence, one `extension_points[]` entry after the first baseline phase, and a downstream target phase that receives the contribution.
- Keep the fixture names intentionally plain: baseline setup phase, inserted audit phase, target verification phase. The proof should make ordering and contribution arrival obvious without importing a production CMS story.

Prove the walk with deterministic fixture tests, not prose alone:

- No-selection state: `selected_extension_ids: []` produces the exact baseline phase sequence from the fixture blueprint.
- Yes-selection state: `selected_extension_ids: [fixture-quality-audit]` splices the extension phase after the declared `after_phase`.
- Contribution merge: the downstream target handoff has the target phase's own subroutines first, then the contributed subroutine, and carries the contributed input key with no collision.
- Resume reconstruction: a fresh read of the same fixture blueprint plus workspace state produces the same effective sequence, with no persisted composed-sequence artifact.

Use the verification corpus deliberately:

- The production fixture should make the existing production scan in `test-extension-verify-gates.ts` meaningful instead of clean because the registry is empty.
- Mutated fail cases should remain under `.claude/hooks/tests/fixtures/extension-verify-gates/` or a sibling fixture-test directory. Do not mutate production `.claude/extensions/fixture-quality-audit/` for red checks.
- Keep or extend one red case per blocking check: bad attach point, invalid extension schema, missing Phase Contracts coverage, and missing phase or contribution subroutine.

Keep the docs sweep narrow:

- Add exactly one mental-model concept, `extension`, to `.claude/docs/framework-overview.md` and `.claude/docs/concepts.md`.
- Update `.claude/docs/reference-index.md` rows for every new production fixture file and any new test harness.
- Update `.claude/extensions/README.md` only to reflect the new fixture-resident reality; that is registry layout truth, not a second concept surface.
- Do not document WordPress, CMS, divergent forks, nesting, or extension authoring as supported behavior in this leaf.

# Risks

- The biggest risk is overclaiming an end-to-end runtime walk when the current live surfaces mostly define contracts, docs, and verifier behavior. The proof must distinguish scriptable pure composition from operator procedure, or it will give a false sense that the orchestrator has executed a real selected run. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/workflow/orchestrator/startup.md`.
- A production registry fixture can look like a real shipped capability if its id and docs are not fixture-scoped. Prefixing the id with `fixture-` and keeping the blueprint in `.claude/workspaces/fixture/` avoids that confusion. `.claude/extensions/README.md`.
- Reusing the existing verifier pass fixture as the production fixture without renaming would blur test fixture intent and registry intent. The existing `quality-audit` fixture is useful precedent, but the production proof should be named as a fixture. `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.yaml`.
- Adding docs in both `extensions.md` and concepts/overview can easily duplicate the same explanation. The concept should be introduced once in the mental model, while `extensions.md` remains the authoring contract. `.claude/docs/extensions.md`; `.claude/docs/concepts.md`.
- If the implementation invents a runtime composition helper outside the test lane, the leaf may exceed its integration-proof scope. Any helper added here should be fixture/proof-scoped unless a prior merged leaf already created a runtime primitive to reuse. `.claude/workflow/orchestrator/extension-composition.md`.

# Simpler Alternative

The simpler but weaker alternative is to extend only `.claude/hooks/tests/fixtures/extension-verify-gates/pass/` and leave the production extension registry empty. That would be fast, but it would not satisfy the leaf's registry-resident fixture requirement, and it would leave the production scan proving only that no extensions exist. The current plan should reject that alternative. `.claude/extensions/README.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

# Checklist

- [ ] Create the production fixture extension under `.claude/extensions/fixture-quality-audit/` with `extension.yaml` and `extension.md`.
- [ ] Create the production fixture workspace package under `.claude/workspaces/fixture/` with a minimal manifest and extension-aware blueprint.
- [ ] Use ordinary blueprint-shaped phase entries in the extension manifest; do not add a sub-phase or nested-extension concept.
- [ ] Use `activation_mode: insert-or-skip` and `nesting: forbidden`.
- [ ] Ensure the fixture blueprint declares one `extension_points[]` entry whose `after_phase` matches a real baseline phase and whose `extension_ids[]` contains only `fixture-quality-audit`.
- [ ] Ensure the extension contribution targets a real downstream phase in the attaching fixture blueprint.
- [ ] Ensure every contributed subroutine resolves to a real file under the target skill's `subroutines/` tree.
- [ ] Add only fixture-scoped subroutine files if no existing harmless target subroutine exists.
- [ ] Add or extend a deterministic fixture proof that asserts no-selection sequence equals baseline sequence.
- [ ] Add or extend a deterministic fixture proof that asserts yes-selection sequence includes the inserted phase at the declared attach point.
- [ ] Add or extend a deterministic fixture proof that asserts the downstream handoff carries the contributed subroutine and contributed input.
- [ ] Add or extend a deterministic fixture proof that re-reading blueprint plus state reconstructs the same effective sequence without reading a persisted composed sequence.
- [ ] Keep red-path fixture mutations outside the production registry and production fixture workspace.
- [ ] Keep one red-path case per required blocking check: attach-point id resolution, extension schema validity, Phase Contracts coverage, and downstream subroutine existence.
- [ ] Update `package.json` only if a new proof script must be wired into `hooks:selftest` or the existing `framework:verify` path.
- [ ] Update `.claude/docs/framework-overview.md` and `.claude/docs/concepts.md` with one concise `extension` concept.
- [ ] Update `.claude/docs/reference-index.md` rows for the new production fixture files and proof script.
- [ ] Update `.claude/extensions/README.md` to remove the stale empty-registry statement after the fixture definition exists.
- [ ] Verify targeted checks first: `bun .claude/hooks/tests/test-extension-verify-gates.ts` and any new fixture proof script.
- [ ] Verify the framework path that owns this leaf: `bun run framework:verify`, unless runtime makes the full suite impractical; in that case record the exact failing or skipped command in the implementation plan.

## Rebuttal Addendum

Claude's strongest correction is fixture blueprint placement: Codex's initial `.claude/workspaces/fixture/` recommendation copies the temporary verifier corpus shape into production, but the live framework already has a framework-owned non-client `global` workspace with only `_template.md` today. A non-underscore fixture blueprint under `.claude/workspaces/global/blueprints/` gives the production verifier a real blueprint to scan without adding a new workspace package, and the verifier explicitly discovers non-underscore `.md` blueprints under every workspace. `.claude/workspaces/global/manifest.yaml`; `.claude/workspaces/global/blueprints/_template.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

Claude is also right that this leaf should not invent or imply an executable orchestration runtime. The composition contract says the effective sequence is derived from blueprint, registry, and workspace state, never persisted, and the live test surface verifies registry definitions, attach points, Phase Contracts, and subroutine references rather than running a full selected walk. The planning position should therefore be narrowed from "script the deterministic derivation" to "record a concrete worked derivation, and only add a test-only assertion if it stays inside verifier/proof code rather than becoming a runtime primitive." `.claude/workflow/orchestrator/extension-composition.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

I would not adopt Claude's `fixture-cms` id. The planning brief explicitly excludes production extension content and keeps the WordPress/CMS scenario as motivation only, so a CMS-named fixture risks teaching a second domain story inside a leaf whose docs moment is exactly one concept, `extension`. Keep the id fixture-scoped but domain-neutral, such as `fixture-quality-audit` or `fixture-extension-proof`, and keep the extension body about insertion, contribution, state, and verification rather than CMS behavior. `issues/open/extension-system/04-integration/07s-fixture-extension/planning/plan.md`; `.claude/docs/extensions.md`.

Claude's reuse of `test-verify` is the right low-rot skill choice, but the concrete subroutine examples should stay tied to files that exist today. `verify/render-coverage` and `verify/invariant-adherence` both resolve under `test-verify`, and contribution validation is path-based against the target skill's `subroutines/<id>.md`. `.claude/skills/test-verify/subroutines/verify/render-coverage.md`; `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`; `.claude/hooks/infrastructure/subroutine-registry.ts`.

The red proof should sit alongside the production fixture, not be duplicated in production. Claude is correct that the existing `06s` corpus already covers attach-point, schema, missing-doc, Phase Contracts, and subroutine failure modes; this leaf should reference or extend that corpus only if a new production fixture exposes a genuinely uncovered mutation. `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/workspaces/fixture/blueprints/site.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`.

One docs nuance: do not add new `reference-index.md` rows for surfaces that are already indexed. The index already names the extension schema, registry, composition runbook, extensions docs, verify-gates test, and existing fixture corpus; the implementation should add or update rows only for new production fixture files and any genuinely new proof artifact. `.claude/docs/reference-index.md`.

Net adjustment to Codex's position: prefer Claude's existing `global` workspace placement and its warning against pretending there is a runtime walk, keep Codex's insistence on a neutral fixture-scoped id and concrete no/yes/resume evidence, and let synthesis turn those into one minimal plan.

### Round 2 - response to Claude's rebuttal addendum

Claude's second-round addendum closes the substantive disagreements that were still worth debating. I agree with the converged shape: use `.claude/extensions/fixture-extension-proof/` for the real registry fixture, place one non-underscore fixture blueprint under `.claude/workspaces/global/blueprints/`, use `test-verify` with existing `verify/render-coverage` and `verify/invariant-adherence` subroutines, keep the red proof in the existing `06s` fixture corpus, and update `reference-index.md` only for genuinely new files or stale descriptions. `.claude/extensions/README.md`; `.claude/workspaces/global/manifest.yaml`; `.claude/skills/test-verify/subroutines/verify/render-coverage.md`; `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`; `.claude/hooks/tests/fixtures/extension-verify-gates/`; `.claude/docs/reference-index.md`.

The remaining proof question should be resolved as a quality bar, not as a new mechanism. Claude is right that this leaf should not ship a reusable composition helper, because the runbook defines composition as a derived sequence and explicitly adds no state-machine mode, gate type, or runtime mutation. At the same time, the planning brief requires visible no/yes/resume proof, so the worked derivation cannot be a vague paragraph. It should record the exact baseline phase list, the selected `fixture-extension-proof` state, the derived yes-selection phase list, the target handoff's own subroutines followed by the contributed subroutine, the contributed input key, and the resume re-derivation from blueprint plus state alone. `.claude/workflow/orchestrator/extension-composition.md`; `issues/open/extension-system/04-integration/07s-fixture-extension/planning/plan.md`.

If synthesis allows any optional assertion, it should be fixture-proof scoped and non-exported: either a static verification note embedded in `extension.md` or a narrow test beside `test-extension-verify-gates.ts` that exercises only the fixture's documented derivation. It must not create a shared composition API, a persisted composed sequence, or a second runtime lane. That preserves Claude's DRY/scope warning while preserving Codex's concern that "proof" remain concrete enough for a future maintainer to replay and falsify. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/workflow/orchestrator/extension-composition.md`.

Net after round 2: no hard fork remains. The synthesis should choose the converged minimal plan and encode the worked-derivation quality bar explicitly, with the optional assertion treated as a small synthesis-time judgment rather than a blocking design dispute.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Codex independent planning position written from `planning/plan.md` and grounded live framework surfaces without reading `planning/claude.md`.
- 2026-06-15: Codex rebuttal addendum written against Claude's independent planning position, without reading Claude's rebuttal addendum.
- 2026-06-15: Codex round-2 rebuttal-of-rebuttal written against Claude's operator-requested second-round addendum.
