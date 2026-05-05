# Position

The implementation brief is still a placeholder, but the approved planning synthesis is concrete enough to define the execution posture. My position is that implementation must be contract-first and verification-first: author the blueprint-local schemas, examples, template, ownership map, intent map, and README as the stable foundation package; then generate `admin-init-seo-network` through `meta-create-skill`; then prove the contracts and generated skill can initialize one empty network without creating any downstream leaf behavior.

The highest-risk detail is path discipline. The `seo` workspace manifest declares `default_artifact_root: seo/`, and framework activation materializes that folder at the project root. Therefore the implementation plan must treat these as two different roots:

```text
control state:
.spec/workspaces/seo/satellite-network/<network_id>/

hard SEO artifacts:
seo/satellite-network/<network_id>/<site_id>/
```

No implementation step should place generated site folders under `.spec/workspaces/seo/deliverables/...`. `.spec/workspaces/seo/` is runtime/control-plane state for the workspace. The actual site files are project-root artifacts.

I did not read `implementation/claude.md` for this pass.

# Recommended Direction

Rewrite `implementation/plan.md` into an execution-grade plan before coding. The current placeholder cannot safely drive implementation. The plan should inherit the approved planning decisions verbatim, especially the root `seo/` artifact placement correction.

The implementation should run in this order:

1. Create the foundation package layout under `.claude/workspaces/seo/blueprints/satellite-network/`.
2. Direct-author the JSON schemas, reference examples, contracts, template folders, and README.
3. Add project-local JSON Schema validation support, likely `ajv`, in `package.json`/lockfile rather than a global install.
4. Add a narrow foundation verifier script if needed so schema/example/contract validation is reproducible.
5. Generate `admin-init-seo-network` through `meta-create-skill` using a handoff that names both roots: `.spec/workspaces/seo/satellite-network/<network_id>/` and `seo/satellite-network/<network_id>/`.
6. Enrich the generated skill only where necessary to point at the foundation schemas, contracts, template, and exact idempotency/divergent-config behavior.
7. Prefer no temporary blueprint stub. Only ship `.claude/workspaces/seo/blueprints/satellite-network.md` if a concrete resolver test proves leaves 02-05 need early `admin-select-blueprint satellite-network` discoverability before Leaf 17.
8. Verify with schema checks, contract checks, skill registry/shape checks, and an initialization smoke test that asserts the expected tree.

The initialization smoke test needs special care. Because `seo/` is a project-root artifact path and is not ignored like `.spec/`, the implementation should either use an explicit disposable network id and clean the generated runtime/artifact tree after assertions, or record intentionally retained fixture output in the implementation plan. My preference is a smoke test that cleans up after itself so the framework repo does not accidentally accumulate runtime network output.

# Risks

1. **Wrong artifact root regression**: If any implementation step uses `.spec/workspaces/seo/deliverables/seo/satellite-network/` or `.spec/workspaces/seo/deliverables/satellite-network/`, it contradicts the approved user correction. Mitigation: grep for those old paths during verification.

2. **Meta-skill generation mistaken for behavior**: Creating `.claude/skills/admin-init-seo-network/SKILL.md` is not enough if the generated instructions do not clearly validate config, create both roots, copy per-site folders, write a valid ledger, and refuse divergent re-init. Mitigation: review the generated skill content and run an initialization smoke test.

3. **Schema vs cross-field invariant gap**: JSON Schema can validate shape and enums, but package size equals site count, exact `site-1..site-N`, and override references are cleaner in init validation. Mitigation: put shape in schemas and cross-field invariants in the generated skill/verifier contract.

4. **Ledger breadth without precision**: The wider ledger is correct, but vague nullable blobs would be weak contracts. Mitigation: close every object with `additionalProperties: false`, name lifecycle fields explicitly, and ensure examples exercise the initialized shape.

5. **Optional stub scope creep**: A temporary blueprint stub could look runnable and mislead downstream leaves. Mitigation: default to no stub; if shipped, make it schema-valid, inert, temporary, and explicit that Leaf 17 replaces it through `meta-create-blueprint`.

6. **Verification residue**: Running the init skill in the framework repo can create `seo/satellite-network/...` output. Mitigation: cleanup or consciously exclude/handle generated smoke-test output.

# Simpler Alternative

The simplest safe implementation is:

- no temporary blueprint stub;
- one blueprint-local foundation package;
- one generated `admin-init-seo-network` skill;
- one project-local validation path for schemas/examples/contracts;
- one disposable initialization smoke test that proves both roots and then removes its test output.

This avoids global schema migrations, avoids command files, avoids runtime write-boundary enforcement, and avoids building any downstream leaf behavior while still giving later leaves stable contracts to bind to.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning synthesis before execution.
- [ ] Preserve the root path split exactly:
  - control state: `.spec/workspaces/seo/satellite-network/<network_id>/`
  - artifacts: `seo/satellite-network/<network_id>/<site_id>/`
- [ ] Create `.claude/workspaces/seo/blueprints/satellite-network/schemas/`.
- [ ] Create `.claude/workspaces/seo/blueprints/satellite-network/examples/`.
- [ ] Create `.claude/workspaces/seo/blueprints/satellite-network/contracts/`.
- [ ] Create `.claude/workspaces/seo/blueprints/satellite-network/per-site-template/`.
- [ ] Author `schemas/pbn-network-config.schema.json` with draft 2020-12 and strict object closure.
- [ ] Author `examples/pbn-network-config.example.json` and validate it.
- [ ] Author `schemas/ledger.schema.json` with the full lifecycle state vocabulary and strict object closure.
- [ ] Author `examples/ledger.example.json` and validate it.
- [ ] Author all eight `.gitkeep` markers under the per-site template.
- [ ] Author `contracts/site-folder-ownership.json` for all eight phase folders.
- [ ] Author `contracts/operator-intents.json` with the required intent ids and non-normative example commands only.
- [ ] Author `README.md` explaining schema usage, slug rules, control state, artifact root, ownership, intents, and non-goals.
- [ ] Add project-local JSON validation support in project config if missing.
- [ ] Generate `admin-init-seo-network` through `meta-create-skill`; do not hand-author the initial skill.
- [ ] Ensure the generated skill references the config schema, ledger schema, per-site template, ownership contract, and operator intent contract.
- [ ] Ensure the generated skill validates cross-field invariants not fully handled by JSON Schema.
- [ ] Ensure the generated skill is idempotent for identical config and refuses divergent config with `network_id`, existing config path, and differing fields in the error context.
- [ ] Prefer no temporary blueprint stub; only add one if a concrete resolver/discoverability check requires it.
- [ ] If a stub is required, validate it against `.claude/schemas/blueprint.schema.yaml` and make it explicitly non-runnable.
- [ ] Verify no files are placed under `.claude/blueprints/satellite-network/`.
- [ ] Verify no runtime state is placed under `.spec/workspaces/seo/orchestrator/`.
- [ ] Verify no generated site folders are placed under `.spec/workspaces/seo/deliverables/`.
- [ ] Run contract validation for schemas, examples, ownership map, and operator intents.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-init-seo-network` after generation.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Run a disposable init smoke test or document why execution cannot be automated in this phase.
- [ ] Clean or account for any generated `seo/satellite-network/<network_id>/` smoke-test output.

## Rebuttal Addendum

Claude's implementation position is directionally strong and I agree with its central claim: this phase is not a redesign phase. The implementation plan should be rewritten from the approved planning synthesis, then executed as a sequencing and verification problem. I also agree with Claude on three important specifics: no temporary blueprint stub by default, cross-field invariants belong to `admin-init-seo-network` rather than the schema alone, and the generated skill must be treated as a real meta-skill dispatch with a real handoff file and post-generation review.

I would adjust four parts of Claude's proposed execution plan before synthesis.

First, the meta-skill handoff path should not be `.spec/workspaces/seo/handoffs/admin-init-seo-network.handoff.json`. The live spec-path validator allows workspace handoffs under `.spec/workspaces/<workspace>/orchestrator/handoffs/*.json`, and `admin-activate-workspace` creates `orchestrator/handoffs/`, not a workspace-root `handoffs/` directory. The implementation plan should use:

```text
.spec/workspaces/seo/orchestrator/handoffs/admin-init-seo-network.handoff.json
```

and a matching log path under the same workspace runtime convention. This keeps the handoff inside the existing orchestrator control plane instead of inventing a sibling handoff root.

Second, dependency management should follow the repository that is actually in front of us. Claude says to run `bun install` and commit `bun.lock`, but this repo currently has `package-lock.json` and no `bun.lock`. The implementation plan should not introduce a second lockfile unless the repo has already standardized on one. If `ajv` and `ajv-formats` are added, use the existing project dependency path and update `package.json` plus `package-lock.json`. The verification commands can still run through Bun because the existing scripts already do.

Third, I do not think the dense combined slug regex should replace the planning rule. The approved rule is clearer and less brittle as four checks:

- anchored lexical pattern;
- at least one hyphen;
- no `--`;
- terminal `YYYY-qN` or `YYYY-MM` token.

In JSON Schema this can be expressed with `allOf`/multiple anchored `pattern` checks, and in the bootstrap skill it can be repeated as named predicate checks that produce better operator-facing errors. A single compact regex is harder to review, harder to explain in README prose, and easier to drift from the approved max-length rule. Foundation is freezing a contract for 16 downstream leaves; readability matters more than cleverness here.

Fourth, I would avoid wiring a satellite-network-specific `schemas:verify` into global `framework:verify` unless the verifier is shaped as a general schema verification surface or a narrowly named script whose cost and ownership are clearly acceptable. The planning acceptance criteria require the examples and contracts to be validated, and the checklist already requires `framework:verify` to pass. It does not require every framework verification run forever to know about this one blueprint package. Synthesis should choose one of two clean shapes:

- a general reusable schema verifier script that `framework:verify` can reasonably call; or
- a blueprint-specific verification script invoked explicitly by this issue's implementation checklist and smoke tests.

I lean toward the second unless implementation finds an existing framework pattern for registry-style schema checks.

I also want to tighten one small scope point in Claude's proposal. If cross-field checks are implemented as code, keep the helper skill-local or blueprint-package-local unless there is a real reuse point. Exporting a shared workflow helper just so future readers can call it risks turning a foundation leaf into a global validation architecture change. The accepted plan explicitly avoids global framework schema migration outside what is needed to validate this issue's local artifacts.

Net: Claude's plan is the right skeleton, but synthesis should correct the handoff location, lockfile/dependency path, slug validation shape, and global verification scope before turning it into the implementation contract.

## Synthesis Revision Addendum

This addendum is forward-only history. The Position, Recommended Direction, Risks, Simpler Alternative, Checklist, and Rebuttal Addendum sections above remain immutable. They describe the consultant's reasoning at the time each pass was written.

After the implementation synthesis closed and produced a five-phase / fourteen-deliverable execution plan (tooling foundation with Ajv 2020 + shared validator + `schemas:verify` integration, package skeleton, schemas/examples/contracts/README, bootstrap skill via `meta-create-skill` handoff, verification with smoke test and grep audit), the user surfaced the framework-pattern mismatch on the planning side and chose Option A: blueprint manifests stay one markdown file (Leaf 17's output via `meta-create-blueprint`), and foundation contract artifacts move to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. A series-wide cross-reference audit confirmed that the bootstrap skill `admin-init-seo-network`, the two JSON contract files (`operator-intents.json`, `site-folder-ownership.json`), the Ajv dependency, the validator wrapper, and the blueprint-local verifier/smoke scripts had **zero references** in any of leaves 02-17, while schemas and the per-site template are load-bearing in 6+ leaves.

The implementation plan was rewritten in place from a five-phase / fourteen-deliverable shape to a three-phase / six-deliverable shape:

- **Phase 1** (foundation umbrella skeleton) — create `.claude/workspaces/seo/satellite-network/` with `schemas/`, `examples/`, `per-site-template/`; ship the eight `.gitkeep` markers.
- **Phase 2** (schemas, examples, README) — direct-author the two schemas, the two reference examples, and the README.
- **Phase 3** (verification) — one-off schema/example validation, regression checks on `hooks:typecheck` and `framework:verify`, and confirmation that no out-of-scope files were created.

This consultant's load-bearing contributions to the original synthesis are mostly preserved or rendered moot:

- **Two-root path discipline** is preserved as documentation in the README.
- **The handoff path correction** (`.spec/workspaces/seo/orchestrator/handoffs/...` per the spec-path validator) becomes moot because no handoff JSON is written in this issue. If the responsibility resurfaces in a future leaf, the same correction applies.
- **Lockfile discipline** is preserved as a regression-checklist item: no `bun.lock`; `package.json` and `package-lock.json` unchanged because Ajv is not added.
- **Slug rule as four named anchored predicates** is preserved verbatim in the schema's `allOf` block and in the README.
- **Blueprint-local verifier should not wire into global `framework:verify`** is preserved by dropping the verifier entirely; `framework:verify` runs unchanged.
- **Cross-field invariant helpers stay skill-local** is rendered moot because no skill is generated. The init-time invariants are documented in the README as "Leaf 17 phase 1 inherits these checks".
- **Smoke-test cleanup discipline** is rendered moot because no smoke test is committed. If a future leaf needs a smoke test, the disposable-network-id cleanup discipline this consultant proposed remains the right design.

The phase state stays at `I-synth`. This revision is a user-driven correction of synthesis wording, not a fresh rebuttal round; no new rebuttal-of-rebuttal pass was opened.

## Addendum Log

- Wrote Codex's independent implementation position from `implementation/plan.md`, the approved sibling `planning/plan.md`, and live framework surfaces including `seo` workspace manifest, `meta-create-skill`, `admin-activate-workspace`, `package.json`, `.gitignore`, and path validation behavior.
- Added Codex's implementation rebuttal after reading Claude's independent implementation position only, focusing on handoff path, dependency lockfile, slug validation, and verification-scope corrections.
- Synthesis revision addendum written after the user surfaced the framework-pattern mismatch and chose Option A. The implementation plan was rewritten from five phases / fourteen deliverables to three phases / six deliverables, dropping the bootstrap skill, the JSON contract files, the Ajv dependency, the validator wrapper, the blueprint-local verifier, and the smoke test. Earlier independent position and rebuttal preserved as immutable history.
