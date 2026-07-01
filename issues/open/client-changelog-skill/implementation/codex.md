# Position

Codex's implementation position is that this should land as a narrow, test-backed `cast-draft-changelog` framework skill generated through `meta-create-skill`, then tightened to the smallest partitioned shape that makes the proof, rendering, and validation steps mechanically testable. New framework skill folders are created through `meta-create-skill`, and generated skills include `SKILL.md`, `kit/quickref.md`, and `scripts/.gitkeep`, so implementation should start from that path instead of hand-creating a parallel scaffold. `.claude/skills/meta-create-skill/SKILL.md`

The planning decision is already specific enough to implement without reopening architecture: the skill is `cast`, emits an artifact under the broadcasting deliverables home, reads the live session narrative for direct invocation with optional explicit `change_narrative`, and proves claims against real workspace files through a discriminated `proof_source`. `.claude/workflow/orchestrator.md`; `issues/open/client-changelog-skill/planning/plan.md`

The implementation should treat the verification gate as the core product, not as polish after rendering. `cast-pbn-status-report` already demonstrates the local pattern: gather source data, render, parse/validate, and refuse to write on failure. `cast-draft-changelog` should mirror that posture for markdown/frontmatter, proof reconciliation, canonical-link structure, and humanizer failures. `.claude/skills/cast-pbn-status-report/SKILL.md`; `.claude/skills/cast-pbn-status-report/subroutines/validation/post-render.md`

# Recommended Direction

Use a compact partitioned skill because the issue requires several independently testable gates. I would generate the first scaffold through `meta-create-skill`, then shape it roughly as:

- `phases/draft-changelog`: full direct-mode path that gathers proof, renders, validates, writes, and logs.
- `phases/dry-run`: same pipeline without writing, for fixtures and deterministic review.
- `prep/gather-change-proof`: resolve `workspace_root`, `proof_source`, file evidence, canonical-domain candidate, and deploy status evidence.
- `mapping/render-changelog`: render the markdown deliverable and frontmatter.
- `validation/post-render`: parse the rendered markdown/frontmatter and enforce proof, link, deploy-gate, and humanizer checks.
- `finalize/atomic-write`: write only after validation passes.

That is enough partitioning to make failures local without turning the skill into a mini-framework. The durable skill-shape contract allows a partitioned catalog when per-target procedure is real, and `cast-pbn-status-report` shows this exact style for a self-validating `cast` artifact. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/cast-pbn-status-report/SKILL.md`

Implementation details I would lock into the generated skill:

- Frontmatter: `name: cast-draft-changelog`, `_schema_version: "3.0.0"`, `output-type: artifact`, `workspace: cast`, `context: fork`, `disable-model-invocation: true`, and a 40-80 word description that distinguishes this from `cast-pbn-status-report` and `broadcast-issue`. `.claude/docs/naming-convention.md`; `.claude/docs/semantic-routing.md`
- Inputs: required `workspace_root` and required discriminated `proof_source`; optional `change_narrative`, `canonical_domain`, and per-change link overrides. Direct operator invocation can use live session context as the narrative, but orchestrated or deterministic runs must pass `change_narrative`. `issues/open/client-changelog-skill/planning/plan.md`; `.claude/workflow/orchestrator.md`
- Proof modes: `git-workspace` observes `git status`/diff from `workspace_root`; `provided-file-list` is only a locator and must open the real files, map claims to those files, and, when the root is a git workspace, require those paths to be modified or untracked. It must not accept the list itself as proof. `issues/open/client-changelog-skill/planning/plan.md`
- Canonical host: derive first from the Workers deploy config's required `worker.canonical_host`, then from the public `SITE` URL strategy, and use an operator `canonical_domain` only after derivation failure. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-build-astro/kit/README.md`
- Link validation: structural only: URL parses, host is canonical, and the path maps to a changed page or explicit approved override. Do not fetch live URLs. `issues/open/client-changelog-skill/planning/plan.md`
- Humanizer: reuse the shared validator rules for emitted prose and keep authenticity separate from tone; proof reconciliation catches invented changes, and the humanizer catches anti-AI phrasing. `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- Registration: add the new skill row to `.claude/docs/reference-index.md`; rely on live `SKILL.md` frontmatter/catalog discovery rather than a new registry. `.claude/docs/semantic-routing.md`; `.claude/docs/reference-index.md`
- Tests: add a local fixture runner, then wire or document the exact command alongside the existing verification sequence: `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. `package.json`

# Risks

- The largest correctness risk is accidentally treating narrative as proof. The implementation must model narrative and proof as separate objects and fail when they cannot be reconciled.
- The second risk is over-supporting workspace shapes while deriving canonical domains. Keep the first implementation to the concrete surfaces the repo actually has: Workers deploy config and `SITE`; ask for `canonical_domain` only when those do not resolve.
- `provided-file-list` is easy to make self-certifying by mistake. It should be named and implemented as a locator, with all acceptance based on real files and git state where available.
- The humanizer validator can reject terse but honest bullets if the fixture set is too polished. Include a passing terse fixture so implementation does not tune the skill toward marketing copy instead of client clarity.
- A generated skill may include `targeted/apply-change` by default for artifact-producing categories, but this `cast` skill does not need to participate in mini-blueprint bounded code edits unless a later plan explicitly routes it there. Avoid adding that wrapper unless generation requires it and the final scanner accepts the shape. `.claude/skills/meta-create-skill/SKILL.md`; `.claude/skills/admin-design-mini-blueprint/SKILL.md`

# Simpler Alternative

The simpler alternative is a whole-skill `SKILL.md` with only prose instructions and no deterministic scripts. I do not recommend it because this issue is about preventing invented changes and broken production links. A prose-only gate would recreate the memory-based discipline the issue exists to retire.

A better "simple but real" version is a small partitioned skill plus one fixture runner. Keep the renderer and validator plain TypeScript helpers, avoid new dependencies, and reuse existing package dependencies such as `js-yaml` where frontmatter parsing needs structure. `package.json`

# Checklist

- [ ] Run `meta-create-skill` for `cast-draft-changelog` with `output-type: artifact`, specific process steps, and validation checks from the planning decision.
- [ ] Shape the generated folder under `.claude/skills/cast-draft-changelog/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, deterministic scripts/helpers as needed, and no placeholders.
- [ ] Define the input manifest for `workspace_root`, discriminated `proof_source`, optional `change_narrative`, optional `canonical_domain`, and optional per-change URL overrides.
- [ ] Implement proof gathering so `git-workspace` reads git state and `provided-file-list` reopens real files and requires git-modified/untracked evidence when git is present.
- [ ] Implement canonical-host derivation from `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` / `worker.canonical_host`, then `SITE`, then explicit override only after failure.
- [ ] Render the markdown deliverable at `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` with defined frontmatter and grouped client-facing sections.
- [ ] Validate the rendered artifact before write: frontmatter shape, every claim sourced, every cited URL canonical and mapped, deploy-gate note present when needed, and humanizer hard-fail rules pass.
- [ ] Add fixtures for pass, unsourced claim fail, malformed or non-canonical link fail, no-link non-site work, unpublished-site deploy-gate output, and humanizer fail.
- [ ] Register the skill in `.claude/docs/reference-index.md` and confirm catalog discovery via the existing skills scanner.
- [ ] Run the generated skill's fixture command, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is strongest where it turns the planning decision into mechanical surfaces: the typed claim-to-source binding, the humanizer CLI envelope, the explicit rule-subset decision, and the `cast-pbn-status-report`-style validate-before-write pipeline are all correct implementation constraints. The current `cast` precedent really does use deterministic scripts, typed state, post-render validation, fixtures, and atomic write as the product boundary, so the implementation plan should absorb those details rather than leaving "verify honesty" as prose. `.claude/skills/cast-pbn-status-report/SKILL.md`; `.claude/skills/cast-pbn-status-report/scripts/lib/state-types.ts`; `.claude/skills/cast-pbn-status-report/subroutines/validation/post-render.md`

My one material pushback is on wording the narrative lane as "`change_narrative` is the primary resolved input." That is operationally useful for spawned, testable, and orchestrated runs, but it must not demote the planning decision that direct operator use reads the live session by default. The live framework has two relevant truths: skill discovery supports direct invocation by naming the skill, while orchestrated framework skill execution uses a handoff-driven forked worker whose `context: fork` isolates execution from orchestrator context. `.claude/docs/semantic-routing.md`; `.claude/workflow/orchestrator.md`; `.claude/skills/_template/SKILL.md`

The implementation contract should therefore say: direct/operator invocation captures the live session narrative by default at the invocation boundary; `change_narrative` is the explicit resolved input for spawned, headless, deterministic, or re-run paths; and the skill halts with a specific missing-narrative error if neither source is available. That preserves the approved UX without pretending a forked worker can always see ambient chat. `issues/open/client-changelog-skill/planning/plan.md`; `.claude/workflow/orchestrator.md`

I agree with Claude that the humanizer cannot be treated as a vague "tone pass." The shared validator parses markdown between YAML frontmatter and `<!-- METADATA -->`, supports `--rules`, and exits `0` for pass, `1` for blocking findings, and `2` for usage/configuration halt. The changelog implementation should render a validator-specific temporary markdown envelope for the client prose, decide the applicable rule subset in implementation, and include the list-paragraphs edge fixture so terse bullets are not accidentally rejected as website-paragraph prose. `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`; `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts`; `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/edge/list-paragraphs/sample.md`

I also agree that the honesty gate needs a typed intermediate object, but I would keep the first implementation slightly narrower than Claude's schema analogy unless the code boundary requires a JSON Schema. Strong TypeScript types plus fixture assertions are enough for internal render-to-validate handoff; add a schema only where the object is persisted or accepted as external input. The important invariant is not the format, it is that every rendered claim carries source-file evidence consumed by the proof gate before write. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/cast-pbn-status-report/data/network-state.schema.json`

Net: Claude's rebuttal-worthy contribution is real implementation hardening, not an architecture fork. The synthesis should adopt the typed claim model, humanizer wrapper details, no `targeted/apply-change`, an added `provided-file-list` negative fixture, and the validate-before-write ordering. It should reject only any phrasing that makes `change_narrative` the sole normal user path or reopens the settled "live session by default" decision.

## Addendum Log

- 2026-07-01 - Placeholder scaffold created during issue import. Inert until planning is approved.
- 2026-07-01 - Codex independent implementation position written from the implementation scaffold, synthesized planning brief, and live framework grounding.
- 2026-07-01 - Codex rebuttal addendum written against Claude's independent implementation position.
