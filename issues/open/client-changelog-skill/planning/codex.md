# Position

Codex agrees with the planning brief's direction: `cast-draft-changelog` should be created as a first-class `cast` skill through `meta-create-skill`, not as an inline habit, a mini-blueprint side effect, or a new registry surface. The framework already treats `cast` as the broadcasting/external-communication category and routes it to `/.spec/broadcasting/`, with `cast-pbn-status-report` as the only current cast skill, so a client-facing changelog skill fits the missing surface without changing the category model. `.claude/workflow/orchestrator.md`

The highest-risk planning point is session-context access. The skill should not depend on unstated live-chat memory being available inside the forked skill. It should require an explicit client-change narrative input from the invoking agent or operator, then reconcile every claim against a concrete proof source from the workspace. `meta-create-skill` skills load handoff inputs before work, Direct Mode local planning depends on resolved inputs, and catalog discovery depends on the generated skill's frontmatter rather than ambient context. `.claude/skills/meta-create-skill/SKILL.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/docs/semantic-routing.md`

The proof-source contract should be explicit rather than clever. Codex recommends a discriminated proof mode in the skill instructions: a git workspace mode that reads modified file names/diffs from the target root, and a provided-file-list mode for workspaces where the invoking agent already has a concrete changed-file list. The skill should never silently fall back from proof to narrative-only output. The planning brief already found no live `change_surface` field, and a fresh repo grep confirmed `change_surface` does not exist outside the issue artifacts, so introducing that state field would add framework surface area for no gain.

The deliverable should land at `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` with local frontmatter owned by the skill, not in a central deliverable-type registry. `deliverable_type` is only a free-form batch manifest field, and skill discovery is filesystem/catalog based through `SKILL.md` frontmatter plus the reference index. `.claude/schemas/batch.schema.yaml`; `.claude/docs/semantic-routing.md`; `.claude/docs/reference-index.md`

The verification shape should mirror the existing cast skill's self-contained validation posture: render, validate, and refuse to write on failure. `cast-pbn-status-report` runs a post-render validation subroutine before atomic write, and `cast-draft-changelog` can use the same pattern for truth, link shape, and humanizer checks without adding a global posttool gate. `.claude/skills/cast-pbn-status-report/SKILL.md`; `.claude/skills/cast-pbn-status-report/subroutines/validation/post-render.md`

# Recommended Direction

Proceed with the issue as planned, with three implementation-planning refinements:

1. Define the skill input contract as explicit handoff data: `change_narrative`, `workspace_root`, `proof_source`, optional `canonical_domain`, and optional per-change URL overrides. The invoking agent supplies the narrative; the skill proves it against files.
2. Make proof reconciliation a hard gate before rendering. Every bullet in the changelog must point back to at least one real changed file, and every cited production link must be structurally valid against the canonical domain and mapped to a changed user-visible route.
3. Register only through existing shared surfaces: create `.claude/skills/cast-draft-changelog/`, update `.claude/docs/reference-index.md`, and rely on the generated skill catalog. Do not add `change_surface`, a deliverable-type registry, or a new routing table.

For skill shape, Codex prefers a small partitioned skill only if implementation needs reusable validation/rendering procedures. A whole-skill scaffold is acceptable if the final steps remain readable, but the verification logic should still be mechanically testable. `meta-create-skill` supports both whole-skill and partitioned templates and requires `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, process steps, and validation checks. `.claude/skills/meta-create-skill/SKILL.md`

For naming, `cast-draft-changelog` is the right resolved name. It follows the top-level pattern, uses the controlled verb `draft` for written content, and avoids the object-first `cast-client-changelog` shape. `.claude/docs/naming-convention.md`

# Risks

- If the skill treats "what happened in this session" as implicit memory, it will be hard to test and easy to make dishonest when invoked from a forked context.
- If the proof-source mode is not explicit, non-git or generated-output workspaces may drift into narrative-only output. That would violate the issue's core honesty requirement.
- If URL proofing tries live HTTP checks at author time, unpublished work will fail for the wrong reason. Structural canonical-domain checks plus a deploy-gate note better match the planning brief.
- If the humanizer gate is treated as the authenticity gate, the skill can still produce polished falsehoods. Source reconciliation and prose quality must remain separate checks. `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- If implementation creates a central deliverable registry, it will overbuild a surface the current framework does not have. `.claude/schemas/batch.schema.yaml`

# Simpler Alternative

The smallest acceptable version is a whole-skill `cast-draft-changelog` scaffold with one deterministic render-and-validate script, a `kit/quickref.md`, and fixtures for pass, unsourced-claim fail, malformed/non-canonical-link fail, and humanizer fail. It still must use explicit handoff inputs and refuse to write on failed validation.

The alternative I would reject is a documentation-only checklist or prompt template. That would preserve the current problem: client changelogs would still depend on agent memory and discipline rather than an invocable, reusable skill.

# Checklist

- [ ] Create the skill through `meta-create-skill` using the resolved name `cast-draft-changelog`, `output-type: artifact`, a 40-80 word description, process steps, and validation checks. `.claude/skills/meta-create-skill/SKILL.md`
- [ ] Define explicit required inputs for the client-change narrative, workspace root, and proof-source mode; do not rely on ambient session memory.
- [ ] Define optional inputs only for real unresolved derivations: canonical domain and per-change production URL overrides.
- [ ] Write the deliverable contract for `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`, including frontmatter for `deliverable_type`, `created`, optional `canonical_domain`, and status/deploy-gate fields.
- [ ] Implement hard-fail validation for unsourced claims, malformed or non-canonical links, fabricated URLs, and humanizer hard-fail findings.
- [ ] Reuse the shared `humanizer-validator` library for prose checks instead of duplicating tone rules. `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- [ ] Update `.claude/docs/reference-index.md` so the catalog and docs point to the new skill. `.claude/docs/reference-index.md`
- [ ] Verify the generated skill appears through the existing skill registry/catalog path rather than a new registry. `.claude/docs/semantic-routing.md`
- [ ] Preserve `cast-pbn-status-report`, `batch.schema.yaml`, and the humanizer library contracts unchanged.
- [ ] Add fixtures or smoke tests for success, unsourced claim failure, non-canonical link failure, no-link non-site work, unpublished-site deploy-gate output, and humanizer failure.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` after implementation planning produces the execution contract.

## Rebuttal Addendum

Claude's independent position is directionally right on the main architecture: this should be a first-class `cast-draft-changelog` skill, generated through `meta-create-skill`, kept general rather than website-only, and backed by an in-skill hard-fail gate. That matches the live category mapping, the meta skill creation path, and the existing `cast-pbn-status-report` pattern of validating before write. `.claude/workflow/orchestrator.md`; `.claude/skills/meta-create-skill/SKILL.md`; `.claude/skills/cast-pbn-status-report/SKILL.md`

The place I would sharpen Claude's take is the input/proof contract. Claude says "explicit change narrative + workspace root for modified-files proof," and I agree, but implementation planning should not leave proof as a loose git/dist phrase. The new skill should name a discriminated proof source up front: `git-workspace` when the target root has a meaningful diff, and `provided-file-list` when the invoking agent already has concrete affected files from a non-git or generated-output flow. The skill should hard-fail if the selected proof source cannot prove the narrative, rather than degrading into narrative-only output. The framework handoff model already treats inputs as resolved execution surfaces before a forked skill runs, so this makes the "session context" requirement testable instead of ambient. `.claude/workflow/skill-shape-contract.md`; `.claude/docs/semantic-routing.md`

I would not adopt Claude's simpler alternative as the planned minimum if it drops auto-derivation entirely. The planning brief has already settled conditional canonical-domain and link derivation with operator override only when derivation fails. A conservative first implementation can emit no link for changes that do not map cleanly to a user-visible route, but it should still attempt the owned derivation path for site changes. Otherwise the skill would shift too much proof labor back to the operator and preserve part of the current manual habit.

Claude's warning about humanizer false positives on short changelog bullets is worth carrying forward. The implementation plan should include terse-bullet fixtures that pass the reused validator, alongside unsourced-claim, bad-link, no-link non-site, unpublished-site deploy-gate, and humanizer-fail fixtures. That keeps authenticity and tone separate while proving the validator is usable for this deliverable shape. `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`

Net: accept Claude's thin general skill framing, keep Codex's stricter explicit proof-mode requirement, and preserve the brief's conditional link auto-derivation instead of downgrading it preemptively.

### Second-Layer Addendum

Claude's rebuttal improves the plan on one important point: the session-context item should no longer be treated as a residual unknown. Framework skills run through the canonical spawn lane with `context: fork`, `disable-model-invocation: true`, and resolved handoff inputs, so `cast-draft-changelog` cannot responsibly depend on reading the parent chat. The plan should say the invoking agent converts session context into an explicit `change_narrative` input, then the skill verifies that narrative against workspace proof. `.claude/workflow/orchestrator.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/skills/meta-create-skill/SKILL.md`

I also accept Claude's sharpening of `provided-file-list`: it must be a locator for proof, not proof by itself. In `git-workspace` mode, the gate observes the changed files through git status or diff. In `provided-file-list` mode, the gate must still verify those paths against the real workspace and, when the workspace is also under git, reject a list that claims modified files the workspace does not show as changed. If a generated artifact or non-git workspace cannot provide observable file/deliverable evidence, the skill should hard-fail or treat the change as out of scope rather than inventing an asserted-proof lane.

On canonical domain handling, Claude's auto-derive-first framing is the right final wording and does not actually conflict with my optional-input stance. `canonical_domain` should be derived from the workspace's deploy/SITE configuration when that surface exists, and an operator-supplied value should be accepted only with an explicit derivation failure. The live framework has both a public `SITE` production URL strategy and a Workers deploy `canonical_host`, so implementation planning should define an ordered derivation attempt before falling back to operator override. `.claude/skills/dev-build-astro/kit/README.md`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Claude's extra residual about external-system or no-file changes is useful, but it should stay a boundary note, not a new proof mode in this issue. The current issue is about client changelogs from real workspace changes; if a future workflow needs to summarize external-system actions, it needs its own explicitly verifiable proof source. That preserves the core honesty guarantee instead of widening the first skill until proof becomes negotiable.

Net after the second layer: update synthesis to resolve session context as explicit handoff input, adopt `provided-file-list` with real-workspace re-verification, word canonical domain as auto-derived first with override only on derivation failure, and keep external/no-file changes out of scope unless implementation can prove them through real deliverable evidence.

## Addendum Log

- 2026-07-01 - Codex independent planning position written from `planning/plan.md` and grounded live framework surfaces without reading `planning/claude.md`.
- 2026-07-01 - Codex planning rebuttal addendum written against Claude's independent planning position only.
- 2026-07-01 - Codex second-layer planning addendum written against Claude's rebuttal addendum at explicit operator request.
