# Skill Shape Contract

## Purpose and Scope

This contract defines the durable shape for framework skills: what belongs in `SKILL.md`, what belongs in `subroutines/<partition>/<name>.md`, how subroutine selection is encoded through blueprint phase `route:` keys resolved against the skill's `routes:` frontmatter map, and how a dispatched skill behaves when the resolved route carries explicit entries or none. It does not migrate any skill, change hook/runtime validation, set scanner thresholds, or update generators/templates, except that issue `skill-invocation-lane` adds cross-skill lane guidance to the authoring templates; line-budget enforcement and skill-shape verification live in `.claude/hooks/scripts/scan-skill-shape.ts`, and exemption rows, when needed, are operator-supplied via the scanner's `--tracker <path>` flag.

<a id="skill-md-allowed-content"></a>
## SKILL.md Ownership

`SKILL.md` is the local entrypoint for the skill. It contains guidance that is universal within that skill: startup rules, handoff-reading rules, logging requirements, verification rules, skill-wide invariants, and navigation into the skill's advertised subroutine catalog.

A skill that declares an exclusive baseline producer must state whether reruns preserve downstream-owned regions or halt.

`SKILL.md` must not contain per-target phase walkthroughs: procedure that only applies when one specific subroutine is selected belongs in `subroutines/<partition>/<name>.md`. Obligations are relocated, never deleted.

Partitioned skills must include a `## Subroutines` catalog with enough metadata for local planning:

| Field | Purpose |
|---|---|
| `id` | Exact `<partition>/<name>` target. |
| `purpose` | What the subroutine does. |
| `use when` | When this subroutine is a good fit. |
| `key inputs/outputs` | Include when useful for safe routing. |
| `multi-subroutine fit` | Whether it can participate in an ordered local plan. |

`SKILL.md` must include a local-planning instruction block. When the resolved route carries no entries, regardless of mode or handoff origin, the skill first looks for the best advertised subroutine or ordered set of advertised subroutines. The `default` route carries the whole-skill outcome path; the skill uses it when that broad path is the better fit. It halts with `NEEDS_CLARIFICATION` when no safe plan exists or required inputs are missing.

The forked worker's context arrives through the handoff skill's ten ordered SKILL.md `!` page lines: `inject-context.ts` prints the handoff first, then the resolved route's subroutine documents and libraries into the fork, paged across those lines (see Step 0 Library Discovery). Positional skills carry no `!` lines.

`SKILL.md` must record the chosen plan and rationale in the execution log. The log contract requires a `Route:` line naming the executed subroutines, or `local-plan: <list>` when the skill local-planned; the run-trace-and-advance leaf owns the log validator for this line.

<a id="cross-skill-lane-annotation"></a>
### Cross-Skill Lane Annotation

Any `SKILL.md` directive that uses the base-form verb `Run`, `Invoke`, `Delegate`, `Dispatch`, or `Spawn` followed by a backticked name resolving to a registered framework skill must carry the following sentence verbatim at its form-specific adjacency position:

> Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the `Skill` tool with the handoff path as the argument.

For a list item, adjacency means the directive line and its indented continuation lines before the next blank line or list marker. For a paragraph, adjacency means the containing block or the next non-empty block. For a table directive, adjacency means the same cell. A directive is a list item only when its own line begins with a list marker and a table directive only when its own line begins with `|`, in both cases ignoring leading indentation, so an indented list item and an indented table row keep their own form; every other directive, including one on a list-item continuation line, takes the paragraph rule. Every adjacency window opens at the directive itself, so text preceding a directive never annotates it, and ends at the next directive, so one directive's annotation never satisfies another. The scanner matches the sentence exactly; a paraphrase is a violation. Third-person descriptions such as `invokes` and `runs` are not directives. New scanner finding kinds default to blocking unless the contract explicitly classifies them as report-only.

Directives inside fenced code blocks are exempt; both backtick and tilde fences are recognized. Four-space-indented code blocks are not recognized as code, because an indented block is indistinguishable from a list-item continuation line without a full markdown parser, which this contract does not require. Write example directives in fenced blocks.

When a skill carries a local handoff JSON Schema, that schema owns only `handoff.inputs`. It must not close or redeclare the canonical envelope; envelope fields and their validation belong to `orchestrator/handoff-schema.md` and the live handoff hook.

Tamdoma follows Claude Code's overview-and-navigation `SKILL.md` shape and adds framework obligations on top: canonical Skill-lane envelope, handoff validation, context injection, log verification, and Direct Mode preservation. The recommended size guideline is a pressure signal owned by issue 04, not a functional limit; obligations move to the right file rather than disappearing to satisfy a line budget.

<a id="subroutine-as-execution-procedure"></a>
<a id="skill-md-as-local-entrypoint"></a>
## Subroutine Ownership

Each `subroutines/<partition>/<name>.md` file owns one specific execution procedure for one specific work target.

Subroutine IDs are normative: exactly two segments, `<partition>/<name>`, matching the on-disk path `subroutines/<partition>/<name>.md`. The partition segment is kebab-case. The name segment is kebab-case with underscores allowed only when the target name must preserve an upstream canonical enum token such as `page_kind`. The dispatcher load instruction depends on this shape.

Recognized partitions are informative, not exhaustive: `phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, and `conventions`. Adding a partition is a `_shared/subroutines/README.md` update, not a contract amendment.

Subroutines may include shared procedure by reading `_shared/subroutines/<partition>/<name>.md`.

Subroutines must not:

- inspect the resolved route to switch their own behavior
- dispatch to a sibling subroutine
- invoke another skill through the `Skill` tool

The leaf-executor rule has three defenses:

1. Platform: Claude Code documents that subagents cannot spawn other subagents, so a forked skill cannot invoke `Skill` even when permitted. See <https://code.claude.com/docs/en/sub-agents>.
2. Framework permission posture: forked skills' `allowed-tools` omit `Skill`. See <https://code.claude.com/docs/en/skills>.
3. Contract: even if platform or permissions changed later, subroutines remain leaf executors because state/audit visibility, recursion bounds, blueprint phase governance, and domain routing assume single-level delegation.

The canonical Skill lane is the only framework-owned delegation lane for skill workers. It owns handoff validation, the Skill-lane gate set, `!`-line context injection, and declared-output windows.

### The `lane` frontmatter field

`lane` selects who executes a skill: `fork` (the default when the field is absent) dispatches the skill through the `Skill` tool with `context: fork`; `script` means the orchestrator runs the skill itself as two Bash calls — run the script, read the log — with no `Skill` call and no worker. `lane: script` is reserved for skills whose work is one runnable script per route — the audited set is the non-forked admin skills plus `dev-build-redirects` and `dev-build-emdash`. Script-lane skills omit `context` and `allowed-tools`, which only apply to a forked worker.

### Step 0 Library Discovery

Context delivery for `argument-kind: handoff` is exactly ten SKILL.md `!` page lines in ascending order 1..10, each a strict `bun ` call to `.claude/skills/_shared/scripts/inject-context.ts <skill> "$ARGUMENTS" --page N` on the bare argument. Each page line prints one page of the injected context ending in a `<!-- tamdoma-context page N of 10 length=<full> sha256=<hash> -->` fingerprint line; slot skills page the slot render instead through `inject-context.ts --render <slot> "$ARGUMENTS" --page N`. The injector resolves the route (see Named Routes) and the joined pages print the handoff first, then principles, kit quickref and contracts, the route's libraries, and the route's subroutine documents into the fork. Over-limit context is refused before dispatch and again by every page line. A page line that exits 1, or a missing or misordered page line, means the fork's context is visibly broken, not silently absent. Framework skills deliver context only under Claude Code. `argument-kind: positional` skills carry no `!` lines and read `$ARGUMENTS` in the body.

## External-Control Boundary and Dispatch Contract

<a id="mode-independent-dispatch"></a>
<a id="explicit-target-execution"></a>
<a id="omitted-target-local-planning"></a>
### Mode-Independent Dispatch

After a handoff passes admission, the discriminator for worker dispatch behavior is the resolved route — `handoff.route` when present, else the blueprint phase's `route:` key resolved against the skill's `routes:` frontmatter map — not `handoff.mode`. A blueprint phase on a skill with a `routes:` map that omits `route:` is refused; no `default` fallback exists. The handoff carries no subroutine field.

When the resolved route carries entries, they are the mandatory ordered execution list. `SKILL.md` must dispatch to each listed `<partition>/<name>` subroutine, in route order, inline within the single skill invocation. It must not substitute, reorder, skip, or fall back to another route. The controller made the choice; the skill obeys exactly.

When the resolved route carries no entries, target choice is delegated to `SKILL.md`. The skill may local-plan one or more advertised subroutines, run the whole-skill path when that is the better fit, or halt when no safe plan exists.

This rule applies to every handoff origin:

| Origin | Resolved route | Dispatch result |
|---|---|---|
| Blueprint first dispatch from a phase with `route:` | the named route | mandatory exact ordered execution |
| Blueprint first dispatch from a phase without `route:` | none — refused | a routed skill phase must name `route:` |
| Follow-up dispatch from an active Blueprint phase | `handoff.route` when present, else the phase's `route:` | same rule: entries = mandatory exact ordered execution; empty = delegated local planning |
| Direct Mode | `handoff.route` (required when the skill has a `routes:` map) | mandatory exact ordered execution of the resolved entries; delegated local planning when the resolved route is empty |

An explicit `route-name` argument to `inject-context.ts` overrides this resolution for context printing; an override, `handoff.route`, or phase `route:` value naming no declared route is an error, never a silent `default`.

`handoff.mode` remains first-class. Before worker execution, it participates in admission, including blueprint-phase route continuity; after admission, it governs workspace resolution, deliverable paths, log paths, downstream verification context, checkpoint policy, and other non-dispatch concerns. `SKILL.md` may read it for those concerns, but must not use it to choose mandatory vs. delegated dispatch.

<a id="direct-mode-preservation"></a>
<a id="whole-skill-fallback"></a>
### Direct Mode Preservation

Direct Mode remains usable without the user knowing subroutine IDs. A Direct Mode handoff must name `handoff.route` when the skill has a `routes:` map (writing `default` is valid and resolves the whole-skill outcome path); a missing route on a routed skill is refused. When the resolved route carries no entries, the skill chooses a best-fit local plan from its own advertised catalog, runs a documented whole-skill path when that is better, or halts with `NEEDS_CLARIFICATION`/`INVALID_HANDOFF` when the request or inputs are insufficient. Removing the delegated-planning path without replacement violates this contract.

<a id="local-subroutine-plan-rule"></a>
<a id="local-plan-inline-execution"></a>
<a id="one-shot-local-planning"></a>
### Local Planning Bounds

`SKILL.md` uses `handoff.objective` plus resolved `handoff.inputs.*` to plan when the resolved route carries no entries. The orchestrator must include `handoff.objective` whenever the resolved route carries no entries, regardless of mode. Without an actionable objective, the skill halts with `NEEDS_CLARIFICATION`. When the resolved route carries entries, `handoff.objective` is scoping context and creates no execution obligation.

Local plans run inline within the single skill invocation. The skill reads each selected `subroutines/<partition>/<name>.md` file in order and runs it. It must not invoke additional skills to chain its own subroutines.

Local planning happens once at `SKILL.md` entry, before any subroutine runs. A subroutine reached through a local plan does not trigger another planning pass.

<a id="parallel-execution-mandate-carve-out"></a>
### Parallel-Execution Mandate Carve-Out

For a target skill that declares `parallelizable: true` plus `unit_execution.batching`, the bounded-batch mandate applies only when the resolved dispatch carries unit evidence. The four signals are: at least one truthy `handoff.work.items` entry; presence of `inputs.unit_spec_path`; presence of `inputs.batch_assignments_path`; or a resolved `batch/*` or `units/*` route entry. Reserved input keys signal intent by presence even when their values are malformed, leaving the existing lane validation to report the error.

Once the mandate fires, the resolved route must enter `batch/*`, `units/*`, or an explicitly listed `unit_execution.allowed_prep` entry; zero resolved entries and other partitions remain refused with `PARALLEL_EXECUTION_MANDATE_VIOLATION`, and the bounded lane keeps its required inputs. Allowed-prep membership is admission inside an already-fired gate, not evidence that fires it.

`manifest_path`, allowed-prep membership, an empty resolved route, and resolved non-batch entries are not unit-evidence signals. Neither scope nor prompt prose changes that boundary. A dispatch without unit evidence follows the normal exact-route or delegated local-planning contract. This leaves a known direct-dispatch amplification hole: a controller could conceal per-unit work as repeated no-evidence direct dispatches, so controllers must represent a real unit inventory in `work.items` rather than relying on prompt prose.

When a target skill declares `parallelizable: true` plus `parallel_mode: internal`, the orchestrator uses that internal parallel lane rather than inventing a whole-skill fallback. See [parallel.md](./orchestrator/parallel.md) for the runtime checklist and [handoff-schema.md](./orchestrator/handoff-schema.md) for the bounded `options.parallel_override` compatibility surface.

<a id="intent-vs-execution-surface"></a>
### Intent vs. Execution Surface

Intent comes from a blueprint phase or a Direct Mode user request. The blueprint phase's `route:` key encodes that intent into one execution surface, resolved against the skill's `routes:` map; `handoff.route` overrides it for targeted follow-up dispatches. When the resolved route carries entries, the skill executes them exactly; when it carries none, the skill uses its bounded local-planning authority.

<a id="blueprint-phase-target-encoding"></a>
### Blueprint Phase Target Encoding

Blueprint phases encode subroutine selection with `route:` as a single route name resolved against the skill's `routes:` frontmatter map. An ordinary blueprint handoff carries the phase identity; `handoff.route` may override the phase's declared route. The route resolves at dispatch and the injector prints the resolved route's ordered subroutine documents into the fork. The skill receives that ordered list and does not compress, split, filter, reorder, or substitute it. A blueprint phase on a non-batch skill with a non-empty `routes:` map must name `route:`; omitting it is an error even when the handoff sets `route`. A `route:` value naming no declared route is an error, never a silent `default`.

### Field-Shape Relationship

| Surface | Field | Cardinality | Authority |
|---|---|---|---|
| Blueprint phase | `route:` (route name only) | 0..1 | Author-time route selection. Required when the skill has a `routes:` map; absent is an error there. A name not declared in the skill's `routes:` map is an error. |
| Handoff JSON | `route` (route name only) | 0..1 | Required without `blueprint` for a non-batch skill with a non-empty `routes:` map. Blueprint handoffs resolve from phase identity (`blueprint`, `phase`, `scope`), with `route` available to override a declared phase route. No subroutine or target field. |
| SKILL.md | `routes:` frontmatter map | 0..N routes, each an ordered list | The catalog of named routes; `default` is required when the skill has a `subroutines/` folder and carries the whole-skill outcome path. |
| SKILL.md | `## Subroutines` catalog | 0..N | Full advertised catalog; the local-planning candidate set when the resolved route delegates. |

<a id="plural-subroutines-field"></a>
### Plural Handoff Field

The handoff carries no target field; route names live on the blueprint phase's `route:` key or `handoff.route`, and the ordered entry lists live in the skill's `routes:` frontmatter map. Route order is execution order. `SKILL.md` must not reorder, skip, or substitute entries. The singular noun `subroutine` refers to one procedure at one `<partition>/<name>` path; a route names an ordered list of them.

<a id="named-routes"></a>
### Named Routes

A skill with a `subroutines/` folder declares a `routes:` frontmatter map: route name to ordered list of subroutine targets (`<partition>/<name>` tokens, same shape as `context_loading.targets.subroutines`). `default` is required on every such skill and carries the whole-skill outcome path — the `whole-skill-*` subroutine where one exists, else the ordered set the SKILL.md local-planning block names for the full skill outcome.

Named routes describe the work and are authored per skill; they are not derived from blueprint phase scope or name. A blueprint phase names a route by name only, and a phase on a skill with a `routes:` map must name one. The injector (`.claude/skills/_shared/scripts/inject-context.ts`) resolves the route in order: an explicit `route-name` argument, then `handoff.route`, then the handoff's `blueprint`+`phase`(+`scope`) against the phase record's `route:` key; a phase record without `route:` fails. It prints that route's subroutine documents. An explicit argument, `handoff.route`, or phase `route:` value that names no declared route is an error, never a silent `default`.

<a id="execution-log-route-line"></a>
### Execution Log Route Line

Every skill execution log carries exactly one `Route:` line in the body before `## Summary`, enforced at write time by `.claude/hooks/validation/validate-log-route.ts`. Accepted forms:

- `Route: <route-name>` — a key in the skill's `routes:` frontmatter map; every subroutine id in that route must resolve to a file.
- `Route: local-plan: <partition>/<name>[, <partition>/<name>...]` — every listed id must resolve to a file.
- `Route: whole-skill` — literal, valid only when the skill has no `subroutines/` directory or the route resolves empty.

Subroutine ids resolve skill-locally: flat `subroutines/<id>.md`, then nested `subroutines/<id>/SKILL.md`. The skill name comes from the `logs/<skill-name>/` path segment.

<a id="execution-log-coverage-line"></a>
### Execution Log Coverage Line

Every log carrying a `Route:` line ends its `## Summary` section with exactly one `Coverage:` line as the last non-empty line, enforced at write time by `.claude/hooks/validation/validate-log-route.ts`. Accepted forms:

- `Coverage: complete` — the route executed every objective obligation.
- `Coverage: residue: <obligation>[; <obligation>]` — names each objective obligation the route did not execute.

The returned summary ends with the same `Coverage:` line as its last line. A residue log carries `status: partial` and `result: PARTIAL`, is not DONE evidence, and does not advance the phase. Reconciliation stays with the dispatching layer.

## What This Contract Does Not Govern

This contract deliberately defers implementation work:

- issue 02 owns generator and template changes, including `meta-create-skill/SKILL.md` and `_template/SKILL.md`, except for the cross-skill lane guidance owned by issue `skill-invocation-lane`
- issue 03 owns hook validation, schema validation, context embedding, shared promotion, resolver migration, deprecation of legacy singular surfaces, and hook tests
- issue 04 owns scanner thresholds and line-count enforcement
- issues 05-08 own individual skill migrations
- `handoff-schema.md` remains the handoff schema definition surface; this contract defines field-shape semantics

Scripts that consume handoff path fields must resolve them through `.claude/skills/_shared/libraries/repo-paths`; applying `node:path.resolve` directly to a handoff value violates the runtime contract. Existing skill-local imports of `.claude/hooks/infrastructure/paths` are a bounded legacy exemption pending their dedicated migration; new consumers must use the shared library.

The static verification surface is `.claude/hooks/scripts/scan-skill-shape.ts`, wired into `framework:verify` through `bun run skills:scan`. That scanner owns line-budget enforcement, cross-skill lane annotations, optional operator-supplied tracker exemptions, catalog presence, ID surjection, plural-field visibility, singular-field residue, and leaf-static checks. The six legacy static shape finding kinds remain report-only until the relevant tracker row moves to `migrated` under an explicit `--tracker` config; new finding kinds default to blocking unless this contract explicitly says otherwise.

## Citation Anchors

These anchor IDs are frozen. Renaming one is a contract amendment and requires an addendum-log entry.

- `#skill-md-allowed-content`
- `#subroutine-as-execution-procedure`
- `#direct-mode-preservation`
- `#whole-skill-fallback`
- `#explicit-target-execution`
- `#omitted-target-local-planning`
- `#blueprint-phase-target-encoding`
- `#intent-vs-execution-surface`
- `#local-subroutine-plan-rule`
- `#skill-md-as-local-entrypoint`
- `#local-plan-inline-execution`
- `#one-shot-local-planning`
- `#mode-independent-dispatch`
- `#plural-subroutines-field`
- `#named-routes`
- `#execution-log-route-line`
- `#execution-log-coverage-line`
- `#parallel-execution-mandate-carve-out`
- `#cross-skill-lane-annotation`
