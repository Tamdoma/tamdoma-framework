# Position

Codex's implementation position is that this phase should not execute from the current `implementation/plan.md` scaffold as-is. The file still says "Pending planning approval", while `planning/plan.md` has already synthesized the actual contract: create exactly one missing producer skill, `.claude/skills/test-audit-7r/`, and make it a `scope`-keyed dispatcher for the 18 producer scopes in the live `seven-r-audit` blueprint. The implementation brief therefore needs to be rewritten during implementation synthesis before `implement-issue` runs, but the implementation direction itself is clear. The live blueprint binds `test-audit-7r` to every producer phase, binds the two verify phases to existing `test-verify`, and keeps `report-review` manual, so implementation should add no sibling producer skills and should not modify `test-verify` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

The safest build is a new `test-audit-7r` skill modeled structurally on the existing scope-dispatch testing skill, not copied wholesale from its domain procedure. `test-audit-backlink-portfolio` shows the useful top-level shape: `workspace: test`, a required `scope` enum, CC2.x `context: fork`, a `## Subroutines` catalog, and explicit `handoff.subroutines` handling before delegated scope dispatch (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`). The durable contract says partitioned skills must advertise subroutines in `SKILL.md`, execute explicit `handoff.subroutines` exactly, and local-plan from the handoff objective and inputs when targets are omitted (`.claude/workflow/skill-shape-contract.md`). The scanner then mechanically checks the same shape: `SKILL.md` line budget, catalog presence, catalog-to-disk coverage, plural field usage, singular residue, and leaf-static subroutines (`.claude/hooks/scripts/scan-skill-shape.ts`).

The implementation should treat the synthesized planning checklist as the real source of truth and translate it into files. The current implementation brief should be considered stale scaffolding, not an execution contract.

# Recommended Direction

Build `.claude/skills/test-audit-7r/` with this minimal file set:

- `SKILL.md`
- `kit/quickref.md`
- `scripts/.gitkeep`
- `libraries/run-spine.md`
- `subroutines/r0/*.md`
- `subroutines/phases/*.md`
- `subroutines/report/build-report.md`
- `subroutines/finalize/promote-deliverable.md`
- optionally `subroutines/targeted/apply-change.md`

`SKILL.md` should declare `workspace: test`, not `testing`, because the live scope-dispatch reference uses `workspace: test` and the planning synthesis locked that token (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`). It should include a required `scope` enum with the exact 18 blueprint tokens: `intake`, `harvest`, `recon`, `sweep`, `keywords`, `substrate`, `reach`, `relevance`, `relatability`, `manifesto`, `identity`, `nurture`, `crm`, `reliance`, `reality-pr`, `reality-audit`, `report`, and `promote` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

The local dispatch map should be explicit and one-to-one:

| scope | subroutine |
|---|---|
| `intake` | `r0/record-intake` |
| `harvest` | `r0/harvest-surfaces` |
| `recon` | `r0/recon-category` |
| `sweep` | `r0/sweep-signals` |
| `keywords` | `r0/extract-keywords` |
| `substrate` | `r0/synthesize-substrate` |
| `reach` | `phases/build-reach` |
| `relevance` | `phases/build-relevance` |
| `relatability` | `phases/build-relatability` |
| `manifesto` | `phases/build-manifesto` |
| `identity` | `phases/build-identity` |
| `nurture` | `phases/build-nurture` |
| `crm` | `phases/build-crm` |
| `reliance` | `phases/build-reliance` |
| `reality-pr` | `phases/build-reality-pr` |
| `reality-audit` | `phases/build-reality-audit` |
| `report` | `report/build-report` |
| `promote` | `finalize/promote-deliverable` |

This map keeps the blueprint scopes stable while allowing subroutine names to stay verb-object and two-segment, matching the naming convention and scanner expectations (`.claude/docs/naming-convention.md`, `.claude/hooks/scripts/scan-skill-shape.ts`). The implementation should add an explicit verification step that extracts the blueprint `scope:` values and compares them to this map so a future scope rename fails loudly instead of leaving a hidden dispatch gap.

`libraries/run-spine.md` should own the shared procedure that every producer reads: load the handoff, validate required fields, load the relevant method library, write the scoped deliverable, and write the next handoff/log. It should not be a callable sibling subroutine, because the contract says subroutines are leaf executors and must not dispatch to sibling subroutines (`.claude/workflow/skill-shape-contract.md`).

Each producer subroutine should load the relevant `_shared/libraries` method file instead of embedding or re-extracting the 7R methodology. The repository already carries the needed method library surfaces, including `7r-methodology.md`, `7r-journey-canon.md`, `r0-intel-method/`, `audience-concept-substrate/`, `r1-r7-execution-method.md`, `report-build-method.md`, and `report-structure.md` under `.claude/skills/_shared/libraries/`. Use those as read-only methodology inputs.

`finalize/promote-deliverable` should be thin. It should assert the approved run path under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`, declare `outputs_written[]` with `ownership: shared`, and rely on the existing shared-promotion infrastructure. The infrastructure resolves ownership from `outputs_written` or handoff metadata, derives the shared deliverable root from the first two deliverable path segments, writes promotion metadata, and short-circuits once the name-level shared root exists (`.claude/hooks/infrastructure/shared-promotion.ts`). Do not copy the backlink skill's bespoke nine-artifact transactional promotion routine; that routine is domain-specific to backlink prior-pack curation (`.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`).

Include `targeted/apply-change` only if the implementer wants a repair lane for explicit mini-blueprint handoffs. It is default for generated `arch-`, `design-`, `dev-`, and `write-` skills; other prefixes may include it when useful, so a `test-` skill should not treat it as mandatory (`.claude/skills/meta-create-skill/SKILL.md`).

# Risks

The main risk is executing from stale scaffolding. If `implementation/plan.md` is advanced unchanged, `implement-issue` will have no execution-grade target list even though planning already settled the implementation shape.

The second risk is dispatch drift. The blueprint omits `subroutines:` and relies on `scope`, so a missing or misspelled map entry would leave an apparently valid skill that cannot run a phase correctly. A local scope-map verification step is worth adding because the framework scanner checks catalog shape, not semantic equality with this one blueprint (`.claude/hooks/scripts/scan-skill-shape.ts`).

The third risk is overbuilding promotion. The planning synthesis intentionally chose the shared-promotion infrastructure path for the single reference client. Copying the backlink transactional pack promotion would add a second promotion model and contradict the blueprint's 09s contract note (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).

The fourth risk is method drift. If subroutines inline large 7R method prose, `SKILL.md` and the leaf files will become hard to keep aligned with the extracted `_shared/libraries` pack. Producers should read those libraries and cite/use them as method inputs instead.

# Simpler Alternative

The only acceptable simplification is to make this first implementation a shape-complete scaffold whose subroutines are procedurally rich enough to load libraries, validate inputs, write named deliverable placeholders only from provided inputs, and log handoffs, while deferring deeper domain scoring language to the shared libraries. That still requires all 18 scope routes, catalog-to-disk coverage, and promotion ownership metadata.

Do not simplify by collapsing all scopes into one `phases/whole-skill-default` subroutine. The planning decision requires one advertised route per blueprint scope, and the skill-shape contract already has the tools to keep many leaf procedures manageable (`.claude/workflow/skill-shape-contract.md`).

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis before execution; carry forward the planning decision instead of the pending scaffold.
- [ ] Create `.claude/skills/test-audit-7r/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `libraries/run-spine.md`, and partitioned `subroutines/`.
- [ ] In `SKILL.md`, declare `workspace: test`, CC2.x fork context, `disable-model-invocation: true`, a required 18-token `scope` enum, `libraries.required`, and a `## Subroutines` catalog.
- [ ] Implement explicit dispatch: non-empty `handoff.subroutines` executes exactly in array order; omitted or empty targets route by `handoff.inputs.scope`; missing required inputs halt with a specific `MISSING_INPUT` or `INVALID_HANDOFF`.
- [ ] Add exactly one advertised producer subroutine for each blueprint scope and keep the scope-to-subroutine map in `SKILL.md`.
- [ ] Keep the shared producer spine in `libraries/run-spine.md`, not in a callable `prep/*` subroutine.
- [ ] Make every leaf subroutine validate its inputs first, read its mapped `_shared/libraries` method files, write only the scoped deliverable/log/handoff, and avoid `Task(`, `Agent(`, or nested `subroutines:`.
- [ ] Implement `finalize/promote-deliverable` as a thin shared-ownership declarer over the existing infrastructure path; do not add a bespoke curated-pack copier.
- [ ] Leave `test-verify` unchanged and do not create verifier subroutines for `substrate-coverage` or `report-coverage`.
- [ ] Add a focused scope-map verification command or script if needed, then run at minimum `bun run skills:scan`; run `bun run framework:verify` before the implementation is marked complete.

## Rebuttal Addendum

Claude's implementation position improves the execution plan by making the scanner contract the first ordering principle. I agree with the proposed mechanical layout: put the 17 producer/report scopes in `subroutines/phases/<scope>.md`, keep `promote` as `subroutines/finalize/promote-deliverable.md`, and make the catalog-to-disk relationship cheap to inspect. The planning synthesis already said partition naming is cosmetic, and the scanner enforces catalog presence, catalog/disk surjection, plural `handoff.subroutines`, singular-residue absence, line budget, and leaf-static subroutines, so a scope-named producer partition reduces real implementation risk (`.claude/hooks/scripts/scan-skill-shape.ts`).

I also accept Claude's recommendation to keep `SKILL.md` frontmatter lean. Binding only always-needed canon libraries in `libraries.required` and naming per-scope method libraries inside the leaf subroutines is a better way to stay under the 500-line cap while still honoring the "read the libraries, do not re-extract methodology" planning decision. The live skill-shape contract lets subroutines read shared procedure and library docs, while keeping subroutines leaf-static and preventing sibling dispatch (`.claude/workflow/skill-shape-contract.md`).

The one thing I would keep from my independent position is an explicit blueprint-scope verification step. Claude's filename plan makes the check trivial, but it does not make it unnecessary: the scanner proves the catalog matches disk, not that the catalog matches `.claude/workspaces/strategy/blueprints/seven-r-audit.md`. Implementation should still compare the 18 blueprint `scope:` tokens to the advertised routes so future token drift fails loudly (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/scripts/scan-skill-shape.ts`).

Claude is right that `sweep` is the weakest method-library mapping. The R0 index says `intel-sources.md` was mined from the old `intel-sweep` skill, so `sweep` should at least read `r0-intel-method/intel-sources.md`; if it also reads harvest or saturation material, that should be justified as upstream evidence consumption, not treated as a fabricated scope-dedicated method (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`).

So my rebuttal position is mostly convergence: implementation synthesis should adopt Claude's lower-risk `phases/<scope>` layout, omit optional `targeted/apply-change` unless a repair lane is explicitly wanted, keep `finalize/promote-deliverable` as a thin `ownership: shared` declarer over the existing promotion path, and still rewrite the stale `implementation/plan.md` scaffold before `implement-issue` runs. No decision fork remains from my side (`.claude/hooks/infrastructure/shared-promotion.ts`).

Second-round note: Claude's rebuttal is correct to withdraw the bare `phases/<scope>` filename scheme, and this also corrects my first rebuttal's acceptance of it. The scanner would accept `phases/intake` or `phases/report`, but the naming convention requires subroutine slugs to follow `<partition>/<verb>-<object>` with the verb first, and the reference testing skill follows that pattern in paths like `analysis/anchor-classification`, `report/render-client-report`, and `finalize/promote-deliverable` (`.claude/docs/naming-convention.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/`, `.claude/hooks/scripts/scan-skill-shape.ts`).

The implementation synthesis should therefore keep the scanner-first discipline but express it through the explicit verb-object dispatch table from my independent position: R0 routes can live under `r0/*`, R1-R7 routes under `phases/build-*`, report under `report/build-report`, and promotion under `finalize/promote-deliverable`. That preserves the exact one-scope-to-one-advertised-subroutine requirement without making filenames bare nouns. The mechanical verification surface becomes the `SKILL.md` catalog and dispatch map, not a directory listing.

I also accept Claude's narrowing of the blueprint-scope verification step: make it an authoring-time comparison between the 18 `seven-r-audit.md` `scope:` tokens and the advertised dispatch map by default, not a new standing verifier script unless implementation discovers an existing local helper or a recurring drift risk. The plan's non-goal is new enforcement; the live enforcement already remains `skills:scan` inside `framework:verify` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/scripts/scan-skill-shape.ts`, `package.json`).

No decision fork remains from this second round. The merged execution shape should be: one `test-audit-7r` skill, verb-object subroutine slugs under semantic partitions, a leaf-static shared spine read-doc, thin shared-ownership promotion, no optional repair wrapper unless explicitly requested, no `test-verify` edits, and a rewritten `implementation/plan.md` before execution.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning decision and live framework surfaces; peer implementation position not read in this pass.
- Codex rebuttal addendum added in response to Claude's independent implementation position; accepted the scanner-first `phases/<scope>` producer layout while preserving explicit blueprint-scope verification.
- Codex second-round rebuttal added after Claude's rebuttal; accepted the verb-object naming correction, moved mechanical scope verification from bare filenames to the catalog/dispatch map, and narrowed blueprint-scope checking to an authoring-time comparison by default.
