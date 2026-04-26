# 01 Skill Shape Contract Planning

## User Intent Snapshot

**Requested change:** Define the durable skill-shape contract before migration work depends on it.
**Outcome sought:** A shared, citeable boundary for `SKILL.md`, subroutines, blueprints, Direct Mode routing, and handoffs that issues 02–08 reference instead of paraphrasing.
**Why this matters now:** Later enforcement (03), generation (02), scanning (04), and migrations (05–08) need one vocabulary and one set of frozen anchor IDs.
**Constraints and exclusions:** Do not migrate any skill, do not add or change scanners, do not change hook behavior, do not modify `meta-create-skill` or `_template/SKILL.md`, do not redefine the handoff schema's existing semantics. *Additive expansion* of the optional subroutine field from a singular scalar (`subroutine: "<partition>/<name>"`) to a plural ordered array (`subroutines: ["<partition>/<name>", ...]`) is permitted in the implementation phase as a coordinated edit with `handoff-schema.md`, because the contract requires plural-on-handoff semantics.
**Decision trigger:** Approve the merged contract-definition scope and let the implementation phase encode it.
**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Scope

- Pin the durable ownership boundary between `SKILL.md`, the `subroutines/` folder, and the external controllers that select into them.
- Pin the runtime invariants every later subissue depends on: Direct Mode preservation, optional + exact ordered-array subroutine targeting (0..N entries per handoff), omitted-target local planning (mode-independent), and blueprint phases SHOULD encode exact targets when targeted work is intended.
- Pin the citation surface (frozen anchor IDs) that issues 02–08 cite verbatim.
- Decide where the contract lives: a single canonical document, with the implementation phase choosing between a new `/.claude/workflow/skill-shape-contract.md` and extending an existing skill-doctrine doc (`craftsmanship.md` or `guides/skill-partitioning-migration.md`) after surveying both.
- Decide what cross-link pointers go into sibling orchestrator docs without distributing the normative text.

## Non-Goals

- No skill is migrated in this issue (issues 05–08 own that).
- No hook code is added or changed (issue 03).
- No scanner is built and no line-count threshold is set (issue 04).
- `meta-create-skill` and `_template/SKILL.md` are untouched (issue 02).
- The handoff schema and invoke contract are not redefined; this contract defers to them.

## Deliverables

- One canonical contract document containing six sections (purpose & scope; SKILL.md ownership; subroutines/ ownership; explicit-target execution vs. omitted-target local planning; what this contract does NOT govern; citation hooks).
- Frozen anchor IDs naming the rules issues 02–08 will cite.
- One-paragraph reconciliation with Claude Code's official skill guidance.
- Cross-link pointer rows in `orchestrator.md` Reference Files plus one-line pointer notes in `invoke-contract.md` and `handoff-schema.md`.
- Optional `/.claude/skills/_shared/conventions/skill-shape.md` pointer file (deferred to implementation judgment based on discoverability inside the skills tree).
- Tracker README rows for issue 01 reflect the contract's existence as the canonical source for the relevant guardrail rows.

## Inputs Reviewed

- `planning/plan.md` (this file, prior version).
- `planning/claude.md` independent position + rebuttal addendum + second rebuttal addendum + third rebuttal addendum.
- `planning/codex.md` independent position + rebuttal addendum + rebuttal of Claude's rebuttal.
- `issues/skill-shape-migration/README.md` umbrella tracker.
- Live repo: `.claude/skills/_template/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/design-create-mockup/SKILL.md`, `.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/_shared/subroutines/README.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`.
- External: Claude Code's published skill guidance (overview/navigation `SKILL.md` shape, recommended <500-line size).

## Findings

- Today's oversized skills (`dev-build-astro` at 2,136 lines, `design-create-components` at 769, `design-create-mockup` at 667, `meta-create-skill` at 612, `test-audit-technical-seo` at 639, `arch-design-landing-wireframe` at 533) all share one structural failure: per-subroutine procedures live inside `SKILL.md` rather than inside `subroutines/[partition]/[name].md`, even when the `subroutines/` folder already exists.
- The runtime *already* supports most of the merged shape. The handoff schema treats `subroutine` as an optional scalar field; the library-injection rule already loads `targets.full` when no subroutine is selected; the dispatcher pattern (`subroutines/[partition]/[name].md`) is documented in `_template/SKILL.md` and `_shared/subroutines/README.md`. The one runtime gap the implementation phase must close is expanding the optional `subroutine` scalar into an optional ordered `subroutines` array so a single handoff can carry 0..N mandatory targets.
- The framework already has the *intent vs. execution surface* split implicitly: blueprint phases or Direct-mode user requests are intent sources; the handoff JSON encodes that intent into the execution channel. No doc states this explicitly, which lets authors imagine the skill itself can re-decide. With the plural-on-handoff field, blueprint phases that already enumerate multiple subroutines (`information-architecture` with 5, `analytics-config` with 4, `seo-planning`/`seo-validation`/`development-foundation-verify` with 2 each) can map directly to a handoff without per-subroutine sub-phase decomposition.
- User clarification after synthesis: SKILL.md dispatch is a single mode-independent rule keyed on the presence/non-emptiness of `handoff.subroutines`. Subroutines listed in a Blueprint phase are mandatory in that phase's first spawn handoff because they are listed (the orchestrator MUST carry them verbatim into the handoff; SKILL.md MUST execute each entry exactly in array order). A Blueprint phase that omits subroutines, a follow-up orchestrator dispatch inside an active Blueprint phase, and a Direct Mode handoff all reach SKILL.md the same way — with no `subroutines` entries — and trigger the same delegated path: SKILL.md may local-plan one or more advertised subroutines, fall through to whole-skill, or HALT. This keeps the orchestrator lean (it does not read SKILL.md to pick subroutines) and keeps the dispatch contract uniform across all handoff origins.
- The migration tracker README already enforces "obligations relocated, never deleted" and "line count is a pressure signal, not the migration's objective." The contract elevates these from tracker prose to normative guarantees.

## Judge Synthesis

Both consultant positions converged after three rebuttal rounds with zero remaining decision forks. The merged decisions, traceable to whichever round established them:

1. **One canonical contract document.** Both rounds agree. Implementation phase surveys `craftsmanship.md` and `guides/skill-partitioning-migration.md` first; if either is a natural fit, extend it; otherwise add `/.claude/workflow/skill-shape-contract.md`. Either way, one canonical anchor surface, with cross-link pointers from sibling orchestrator docs. Distributing normative text across multiple docs is rejected (citation rot, category errors).

2. **Explicit-target execution vs. omitted-target local planning (mode-independent).** The discriminator for SKILL.md dispatch behavior is the presence/non-emptiness of `handoff.subroutines`, not `handoff.mode`. The field is an optional ordered array of `<partition>/<name>` entries (0..N), and it carries authority in two complementary ways:
   - **`handoff.subroutines` non-empty (N ≥ 1) → MANDATORY exact ordered execution.** SKILL.md MUST dispatch to each listed `<partition>/<name>` subroutine, in array order, inline within the single skill invocation. No substitution, no reorder, no skip, no whole-skill fallback. The controller (blueprint phase or orchestrator) made the choice; the skill obeys exactly.
   - **`handoff.subroutines` omitted or empty → DELEGATED choice.** SKILL.md is authorized to choose: explicit dispatch is unavailable, so it does bounded local planning over its own advertised catalog (one or more subroutines, in an order it chooses), falls through to whole-skill/default when no subroutine improves the fit, or HALTs for clarification when no safe plan exists.

   This rule applies identically in both modes:
   - **Blueprint Mode, first spawn of a phase that lists `subroutines:`** = handoff carries those entries verbatim → mandatory. Subroutines are mandatory because the blueprint phase listed them; the orchestrator MUST carry them verbatim and MUST NOT substitute or re-order; SKILL.md MUST execute them exactly in array order.
   - **Blueprint Mode, first spawn of a phase that does NOT list `subroutines:`** = handoff carries empty/omitted subroutines → delegated. SKILL.md may local-plan or run whole-skill (same as Direct Mode).
   - **Blueprint Mode, follow-up orchestrator dispatch inside an active phase** (e.g., a follow-up user question) = handoff carries omitted/empty subroutines unless the orchestrator explicitly adds entries → delegated.
   - **Direct Mode + explicit target** = mandatory exact ordered execution.
   - **Direct Mode + omitted target** = delegated (local planning or whole-skill or HALT).

   `handoff.mode` is still a real first-class field. It governs orchestrator-side concerns — workspace resolution, deliverable-path selection, log path resolution, downstream verification context, checkpoint policy — and SKILL.md MAY read it for those purposes (e.g., to pick the correct deliverable directory). What SKILL.md MUST NOT do is branch its dispatch decision (mandatory vs. delegated) on the mode flag. Dispatch authority is exclusively encoded by `handoff.subroutines`.

3. **Omitted-target behavior = best-fit local subroutine plan OR whole skill (mode-independent).** When `handoff.subroutines` is omitted or empty, the skill should first consider whether one or more advertised subroutines are the best fit for the user's request. This applies wherever the handoff arrives empty: Direct Mode, a Blueprint phase that did not list subroutines, or a follow-up orchestrator dispatch inside an active Blueprint phase. The local plan may contain one subroutine or an ordered set of multiple subroutines. The skill uses the whole-skill/default path when no advertised subroutine improves the task fit, when the broad path is explicitly better, or when the task is naturally whole-skill. The skill must not use subroutines from another skill, invent a nonexistent target, or bypass startup, logging, and verification.

   Bounding rules for the local plan:
   - **Input surface.** The SKILL.md uses `handoff.objective` plus the resolved `handoff.inputs.*` to drive local planning. The orchestrator must include `handoff.objective` (the request being acted on) whenever it omits `handoff.subroutines`, regardless of mode; without it, the skill HALTs with `NEEDS_CLARIFICATION`. No new handoff field is added; this pins existing optional-field usage.
   - **Inline execution.** A multi-subroutine plan — whether mandatory (carried by the handoff) or delegated (chosen locally) — executes **inline within the single skill invocation**. SKILL.md reads each `subroutines/[partition]/[name].md` file in order and runs it. The skill MUST NOT spawn additional `Task`/`Agent` subagents to chain its own subroutines. Spawning would re-create the orchestrator role inside the skill (and is also blocked at the platform layer per decision 9).
   - **One-shot planning.** Local planning happens once at SKILL.md entry, before any subroutine runs. A subroutine that executes during a local plan does NOT trigger another local-planning pass. This prevents recursion loops.

4. **Direct Mode preservation as a normative user-facing guarantee.** A direct user request must remain usable without the user knowing subroutine IDs. This guarantee is delivered by decisions 2 and 3 (omitted/empty target → local planning OR whole-skill), which apply mode-independently. When `handoff.subroutines` is absent or empty, the skill must either choose a best-fit local plan from its own advertised subroutine catalog (one or more subroutines), run a documented whole-skill/default path when that is the better fit, or halt with `NEEDS_CLARIFICATION` / `INVALID_HANDOFF` when no safe plan exists. Phrasing is "absent or empty array" — verified against the existing handoff schema's optional-field convention, extended to ordered-array semantics.

5. **`SKILL.md` ownership boundary: "universal within this skill" vs. "specific to one subroutine target" (Codex round 2 correction).** Skill-wide invariants like `dev-build-astro`'s render-coverage rule belong in `SKILL.md` because they apply regardless of which subroutine is selected. The earlier "nothing task-specific" phrasing was sloppy and is replaced. The contract states the principle normatively; the current section list (Purpose, Subroutines dispatcher/catalog, Direct Mode Local Planning, Subroutine Execution Contract pointer, Input, Step 0 / Step 0.5 / Process startup, Output, Pre-Write Size Check, Validation Checklist, Quality Criteria, Sources) is illustrative, not a frozen heading enum.

6. **Subroutine ownership.** One specific procedure for one specific work target. Subroutines may include shared procedures by reading `_shared/subroutines/[partition]/[name].md`. They may not inspect `handoff.subroutines` to switch behavior, may not spawn `Task`/`Agent` against another skill, and may not dispatch to a sibling subroutine. Multi-subroutine composition — whether mandatory (handoff carries the ordered array) or delegated (SKILL.md plans locally) — is owned by the parent SKILL.md, executed inline within the single skill invocation, not by a subroutine chaining its siblings.

7. **Subroutine ID structural rule (Claude round 2 sharpening).** Subroutine IDs are exactly two segments, `<partition>/<name>`, matching the on-disk path `subroutines/<partition>/<name>.md`. This is **normative** because the dispatcher's load instruction depends on it. The recognized partition list (`phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, `conventions`) is **informative** — adding a new partition is a `_shared/subroutines/README.md` edit, not a contract amendment.

8. **Vocabulary discipline and plural-on-handoff rule.**
   - The abstract noun `subroutine` refers to one specific procedure at a `<partition>/<name>` path.
   - The field name across every surface that carries selected procedures is plural: `subroutines`. It is also catalog vocabulary (SKILL.md table, partition list, migration tracker).
   - **Handoff carries 0..N mandatory subroutines as an ordered array.** When `handoff.subroutines` is non-empty, SKILL.md MUST execute each listed `<partition>/<name>` exactly, in array order, inline within the single skill invocation. When it is omitted or empty, SKILL.md is delegated to plan locally (per decisions 2–4).
   - **Order semantics.** When the array carries multiple entries, the array order IS the execution order. Authors MAY rely on inputs and outputs flowing in that order. SKILL.md MUST NOT reorder, skip, or substitute entries. Order is optional only in the trivial sense that a single-entry array is unambiguous; multi-entry arrays are always sequenced.
   - **Blueprint-to-handoff continuity.** When a blueprint phase enumerates `subroutines:` (ordered array, 0..N), the orchestrator MUST carry that array verbatim into the spawned handoff. The skill receives the same ordered list; it does not compress, split, or filter. A blueprint phase MAY omit `subroutines:` to delegate selection to SKILL.md.
   - Field-shape relationship across surfaces:
     | Surface | Field | Cardinality | Authority |
     |---|---|---|---|
     | Blueprint phase | `subroutines:` (plural ordered array) | 0..N | Author-time exact target list, ordered. When non-empty, the orchestrator MUST carry the array verbatim into the first spawn handoff for that phase (no substitution, no reorder). When omitted/empty, the phase has not pre-selected subroutines and the first spawn handoff carries no entries. |
     | Handoff JSON | `subroutines:` (plural ordered array) | 0..N | Non-empty = mandatory exact ordered execution. Omitted/empty = delegated to SKILL.md (may local-plan one or more subroutines, fall through to whole-skill, or HALT). The same rule applies to first-spawn-of-Blueprint-phase handoffs, follow-up dispatches inside an active Blueprint phase, and Direct Mode handoffs. |
     | SKILL.md | `## Subroutines` catalog | 0..N | Full advertised catalog; the local-planning candidate set when the handoff delegates. |
   - **Schema migration note (implementation-phase concern).** The current handoff schema's optional `subroutine` (singular scalar) grows to optional `subroutines` (plural ordered array). This is an additive expansion, not a redefinition: omission still means delegated; a single-entry array is the equivalent of the old singular value. The implementation phase coordinates the rename with `handoff-schema.md`, the library-injection rule, the invoke contract resolver, and any existing blueprints.
   - The contract does not say "always use a subroutine"; it says when a handoff carries non-empty `handoff.subroutines`, the skill executes those targets exactly and in the given order, and when it does not, the skill chooses per decisions 2–4.

9. **Negative tests as behavior indicators, not literal-string bans (Codex round 3 correction, refined for omitted-target local planning).** A subroutine may legitimately have `### Phase 1: Setup` for its own local procedure; the forbidden behavior is *misplaced procedure*, not the literal substring. The contract states:
   - `SKILL.md` MUST NOT contain per-target phase walkthroughs (procedure that only applies when one specific subroutine is selected).
   - `SKILL.md` MUST dispatch to each entry in `handoff.subroutines`, in array order, when the array is non-empty (mandatory exact ordered execution). When `handoff.subroutines` is omitted or empty, SKILL.md MAY choose between local planning over its own catalog, whole-skill/default, and HALT. This presence/non-emptiness inspection is the **only** dispatch authority granted to SKILL.md at runtime. SKILL.md MUST NOT branch dispatch on `handoff.mode` (it MAY still read `handoff.mode` for non-dispatch concerns like deliverable-path selection).
   - A subroutine MUST NOT inspect `handoff.subroutines` to switch its own behavior. (Subroutines never choose; SKILL.md is the only local entrypoint that may.)
   - A subroutine MUST NOT spawn another agent (the `Agent` tool — referred to as `Task` in this framework's runbooks for historical reasons; the underlying mechanism is the same) against another skill. This prohibition is enforced at THREE layers:
     1. **Platform enforcement (Anthropic).** Skills declaring `context: fork` run as subagents, and the platform itself blocks subagents from spawning other subagents. Quoted from Anthropic's published guidance: *"This prevents infinite nesting (subagents cannot spawn other subagents)"* (https://code.claude.com/docs/en/sub-agents.md). The `Agent` tool is mechanically unavailable inside a forked skill context regardless of what `allowed-tools` declares.
     2. **Framework permission posture.** Every framework skill today omits `Agent` (and `Task`) from its `allowed-tools` and sets `disable-model-invocation: true`. The latter additionally (a) prevents auto-invocation by relevance, (b) suppresses the skill description from session-start context, (c) prevents the skill from being preloaded into subagents (https://code.claude.com/docs/en/skills.md).
     3. **This contract.** Even if a future Anthropic platform change relaxed (1), or a future skill author altered (2), this contract makes the leaf-executor rule durable. The rationale: state/audit visibility, recursion bounds, PROCEED authority gating, blueprint phase governance, and domain-routing all assume single-level delegation. Allowing skills to spawn skills would undermine each.
   - A subroutine MUST NOT dispatch to a sibling subroutine (chooser behavior).
   - A `SKILL.md` running a local plan MUST NOT spawn additional `Task` subagents to chain its own subroutines; multi-subroutine plans run inline within the single skill invocation.
   - A local plan MUST NOT choose from another skill's subroutines, invent nonexistent subroutines, skip required startup, or hide the chosen subroutine sequence from the execution log.

10. **Reconciliation with Claude Code's official skill guidance.** The contract carries one short paragraph: Tamdoma adopts Claude Code's overview-and-navigate `SKILL.md` shape and adds Tamdoma-specific obligations on top (Task envelope, handoff validation, library injection, log verification). The 500-line guideline is a pressure signal owned by issue 04 as a scanner threshold, not a functional limit; obligations are relocated to subroutines, never deleted to satisfy a line budget.

11. **Frozen anchor IDs as the citation surface.** At minimum: `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`. Anchor renames are contract amendments with addendum-log entries.

12. **Local subroutine planning at SKILL.md (mode-independent).** `SKILL.md` must keep a compact advertised subroutine catalog with enough purpose/use-when detail for the LLM running the skill to choose locally whenever `handoff.subroutines` is omitted or empty. The `SKILL.md` structure should include:
   - a subroutine catalog row for each advertised subroutine: ID, purpose, use when, key inputs/outputs when helpful, and whether it can participate in multi-subroutine local plans;
   - a `Local Planning` instruction block: when `handoff.subroutines` is absent or empty (regardless of mode or origin), look for the best possible advertised subroutine or ordered set of advertised subroutines that can help with the task before using the whole-skill/default path;
   - a logging requirement: record the chosen local plan (the ordered list and rationale) in the execution log.
   The orchestrator should not read the full skill to make this choice; the cost of discovery sits inside the spawned skill, which already has SKILL.md loaded. If no advertised subroutine helps, the skill uses the whole-skill/default path when safe; if no safe plan exists or required inputs are missing, it halts for clarification instead of pretending the request is complete.

13. **Mental model: SKILL.md as local entrypoint, subroutine as leaf executor (replaces round-3 "skill never re-decides" framing).** The earlier round-3 phrasing — "the skill executes against the handoff and never re-decides" — was correct only for handoffs that already encode explicit targets. The user's clarification reveals it was overstated whenever `handoff.subroutines` is omitted/empty (which can happen in either mode: a blueprint phase that intentionally omits, an ad-hoc orchestrator dispatch during a phase, or a Direct Mode user request the orchestrator could not pre-target). The accurate model after this synthesis:
   - **SKILL.md is the local entrypoint.** It is the only runtime surface allowed to choose between explicit dispatch, local planning over its own catalog, and whole-skill execution. It chooses by inspecting only the presence/non-emptiness of `handoff.subroutines` (no other choice authority for dispatch).
   - **Subroutines are leaf executors.** A subroutine receives a handoff and executes one specific procedure. It never chooses among siblings, never inspects `handoff.subroutines`, never spawns Task/Agent. Subroutine behavior is identical regardless of how it was reached — explicit dispatch or as part of a local plan.
   - **The orchestrator never re-decides at the skill level.** The orchestrator chooses the skill and writes the handoff; from the moment Task spawns, decision authority is transferred to SKILL.md (bounded to the rules above) and is never reclaimed mid-invocation.
   - **Invocation rule, mode-independent:**
     - `handoff.subroutines` non-empty (mandatory): one invocation = exactly that ordered list of subroutines, executed inline within the single skill invocation. Subroutines are mandatory because they are listed in the handoff — whether they got there from a Blueprint phase's first spawn, an explicit Direct Mode target, or an orchestrator follow-up dispatch that explicitly added them.
     - `handoff.subroutines` omitted/empty (delegated to SKILL.md): one invocation = whole skill OR an ordered local plan of one or more own-catalog subroutines, executed inline. Applies to first spawns of Blueprint phases that did not list subroutines, follow-up dispatches inside an active phase, and Direct Mode handoffs alike.

   The mode flag (`handoff.mode`) is still a first-class handoff field that drives orchestrator-side concerns (workspace resolution, deliverable-path selection, log path, downstream verification context, checkpoint policy). SKILL.md MAY read it for those non-dispatch concerns. What SKILL.md MUST NOT do is use it as a dispatch discriminator.

## Decision

Proceed with a contract-only issue that publishes one canonical skill-shape contract document containing the thirteen decisions above, exposes them via frozen anchor IDs, and adds cross-link pointers from sibling orchestrator docs. The implementation phase surveys `craftsmanship.md` and `guides/skill-partitioning-migration.md` to decide between extending an existing doc and adding a new `/.claude/workflow/skill-shape-contract.md`; the survey result, not authorship preference, makes the call.

The implementation phase additionally coordinates the additive expansion of the optional handoff field from singular `subroutine` (scalar) to plural `subroutines` (ordered array) with `handoff-schema.md`, `invoke-contract.md`, the library-injection rule, and any existing blueprints that already enumerate subroutines.

No skill, hook, scanner, or generator is touched in this issue. `_template/SKILL.md` and `meta-create-skill` remain untouched (issue 02 owns those edits).

## Dependencies

- Inherits: `00-skill-shape-tracker` (merged, supplies the umbrella tracker the contract references).
- Blocks: `02-meta-skill-enforcement` (cites SKILL.md ownership rules and Direct Mode route table generation), `03-runtime-validation` (cites subroutine behavior rules + Direct Mode guarantee + route validation), `04-skill-size-scanner` (cites whole-skill fallback + line-count posture), `05-dev-build-astro-migration` (first migration to apply the contract).

## Detailed Checklist

### Planning-phase decisions (this synthesis pass — all confirmed)

- [x] Single canonical contract document, location decided in implementation after surveying existing docs.
- [x] Mode-independent dispatch model adopted: discriminator is presence/non-emptiness of `handoff.subroutines`, not `handoff.mode`.
- [x] Omitted/empty-target behavior = best-fit local subroutine plan (one or more) OR whole skill, in either mode.
- [x] Direct Mode preservation as a normative user-facing guarantee, delivered by the mode-independent omitted-target rule; phrasing is "absent or empty array".
- [x] SKILL.md ownership boundary stated as principle ("universal within this skill" vs. "specific to one target"), not as a frozen heading list.
- [x] Subroutine ownership rules enumerated.
- [x] Subroutine ID two-segment structural shape normative; partition enumeration informative.
- [x] Vocabulary discipline (abstract noun vs. plural field name) pinned.
- [x] **Plural-on-handoff rule adopted: `handoff.subroutines` is an optional ordered array (0..N), non-empty means mandatory exact ordered execution.** Replaces the prior one-subroutine-per-execution-unit decision.
- [x] Order semantics pinned: array order = execution order; SKILL.md must not reorder, skip, or substitute.
- [x] Blueprint-to-handoff continuity rule pinned: orchestrator carries non-empty blueprint `subroutines:` array verbatim into the spawned handoff.
- [x] Negative tests phrased as behavior indicators.
- [x] Claude Code guidance reconciliation included; line count owned by issue 04.
- [x] Frozen anchor IDs listed.
- [x] Local subroutine planning added after user clarification, scoped to "whenever `handoff.subroutines` is omitted or empty" — applies in both modes.
- [x] Local plan and mandatory plan execution mode pinned: both run inline within single invocation; no Task/Agent spawns from inside a skill.
- [x] Local planning input surface pinned: `handoff.objective` + resolved inputs; HALT when objective absent.
- [x] Local planning is one-shot at SKILL.md entry, not recursive.
- [x] Mental model updated: SKILL.md as local entrypoint, subroutines as leaf executors (replaces round-3 "skill never re-decides" framing).
- [x] "What this contract does NOT govern" section enumerated, naming issues 02, 03, 04, 05–08.

### Implementation-phase deliverables (encoded by issue 01's implementation phase, not now)

- [ ] Survey `.claude/workflow/orchestrator/craftsmanship.md` and `.claude/workflow/guides/skill-partitioning-migration.md` to decide canonical-file location.
- [ ] Write the canonical contract text containing the six normative sections and the thirteen merged decisions, with the frozen anchor IDs above, at the chosen location.
- [ ] Add one row to `.claude/workflow/orchestrator.md` Reference Files block pointing at the contract.
- [ ] Add one-line pointer note in `.claude/workflow/orchestrator/invoke-contract.md` ("subroutine-selection rules: see skill-shape-contract.md") and one in `.claude/workflow/orchestrator/handoff-schema.md` ("`subroutines` field semantic contract: see skill-shape-contract.md").
- [ ] Coordinate the additive schema expansion of the optional handoff field from singular `subroutine` (scalar) to plural `subroutines` (ordered array, 0..N) by editing `handoff-schema.md`, the resolver in `invoke-contract.md`, and the library-injection rule. Preserve omitted-field semantics (delegated). Single-entry array is the equivalent of the prior singular value.
- [ ] Audit existing blueprints (`.claude/workspaces/website/blueprints/*.md` etc.) for any `subroutine:` (singular) usage and migrate to `subroutines:` (plural array). Multi-subroutine phases that already enumerate plural arrays do not need decomposition; the plural-on-handoff rule supports them directly.
- [ ] Decide whether to add `/.claude/skills/_shared/conventions/skill-shape.md` as a pointer-only file based on discoverability judgment; if added, it must not duplicate contract text.
- [ ] Update `issues/skill-shape-migration/README.md`: when the contract publishes, the "canonical text in `P-synth-01-skill-shape-contract/planning/plan.md`" pointers in Global Guardrails flip to point at the contract path; the issue-01 row's `state-prefix` and `done-evidence` advance per the tracker imperative.

### Follow-on obligations for later issues

- [ ] Issue 02 updates `meta-create-skill`, `meta-update-skill-subroutines`, and templates so partitioned skills include a compact advertised subroutine catalog with purpose/use-when detail and explicit instruction to choose one or more helpful subroutines (in execution order) when `handoff.subroutines` is omitted or empty.
- [ ] Issue 02 updates `meta-create-blueprint` guidance to keep Blueprint Mode explicit (use `subroutines:` ordered arrays in phases) and not rely on Direct Mode local planning.
- [ ] Issue 03 validates advertised subroutine catalog entries: every listed subroutine ID uses `<partition>/<name>` and resolves to an on-disk subroutine file.
- [ ] Issue 03 preserves Direct Mode omitted/empty-subroutine handoffs while ensuring every entry in a non-empty `handoff.subroutines` array still validates exactly (path resolves; no duplicates unless explicitly intended; same-skill only).
- [ ] Issues 05–08 must either preserve a real whole-skill Direct Mode path or declare safe Direct Mode local routes for migrated skills.

### Out-of-scope verification (must remain untouched in implementation)

- [ ] `meta-create-skill/SKILL.md` — owned by 02.
- [ ] `_template/SKILL.md` — owned by 02.
- [ ] Any `.claude/hooks/**` file — owned by 03.
- [ ] Any scanner script — owned by 04.
- [ ] Any specific skill's `SKILL.md` body or `subroutines/` folder — owned by 05–08.
- [ ] Handoff schema or invoke contract field definitions — they exist; the contract defers.

## Acceptance Criteria

- The contract document publishes one canonical anchor per rule. Issues 02, 03, 04, and 05–08 can each cite *one* anchor for the rule they enforce, generate, scan for, or comply with.
- The contract does not require any user to choose a subroutine in Direct Mode; when `handoff.subroutines` is omitted or empty, a migrated skill looks for the best-fit local plan (one or more subroutines) from its own advertised catalog, uses the whole-skill/default path when better, or halts for clarification.
- The contract permits 0..N mandatory subroutines per handoff via the optional ordered array `handoff.subroutines`. Existing multi-subroutine blueprint phases continue to work without sub-phase decomposition.
- No skill, hook, scanner, or generator is touched. `_template/SKILL.md` and `meta-create-skill` remain untouched (issue 02 owns those edits). The handoff schema receives an additive expansion (singular scalar → optional ordered array) coordinated in the implementation phase.
- The umbrella tracker README's Global Guardrails rows reference the contract path (not this `plan.md`) once the implementation publishes.
- The contract's "What this contract does NOT govern" section explicitly defers to issues 02, 03, 04, and 05–08 by name.

## Done Means

Planning is complete when this `plan.md` records the thirteen merged decisions (with decision 8 reflecting the plural-on-handoff rule) plus the implementation checklist, and the implementation phase can encode the contract by writing one document, three pointer edits, and one coordinated additive schema expansion (`subroutine` scalar → `subroutines` ordered array) without touching any skill, hook, scanner, or generator. Approval of this synthesis advances the issue from `P-synth` to `I-draft`.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- External Claude Code documentation reference recorded for implementation: `SKILL.md` is the required overview and navigation entrypoint, and Claude's public guidance recommends keeping it under 500 lines. This motivates the framework's stricter contract: universal rules remain in `SKILL.md`, while task-specific execution procedures move to exact subroutine targets.
- 2026-04-25: Planning synthesis pass merged Claude and Codex independent positions plus three rebuttal rounds (one standard, two user-requested deeper-debate rounds). Zero remaining decision forks; eleven merged decisions recorded in `## Judge Synthesis`. Issue root `P-synth-01-skill-shape-contract` already reflects synthesis-next durable state. Awaiting user approval to advance to `I-draft`.
- 2026-04-25: User clarified that Direct Mode should encourage the skill/LLM to find the best possible advertised subroutine, or multiple subroutines, when they can help with the task and `handoff.subroutine` is omitted. Rationale: do not pollute orchestrator context by forcing the orchestrator to read full skills to choose subroutines; Blueprint Mode already carries exact targets in blueprints/phases. Planning brief updated with Direct Mode local planning as the bounded solution: skill-local advertised catalog only, best-fit subroutine planning encouraged, no cross-skill discovery, chosen plan/rationale logged, missing inputs halt.
- 2026-04-25: Claude integration pass after Codex's Direct Mode clarification. Added four sharpening refinements to the merged decisions: (a) inline execution rule for multi-subroutine local plans (no new Task spawns from inside a skill, prevents the skill becoming a hidden orchestrator); (b) input surface for local planning pinned to existing `handoff.objective` + resolved inputs, with HALT on missing objective; (c) one-shot rule (local planning happens once at SKILL.md entry, not recursive); (d) mental-model update — SKILL.md as local entrypoint with bounded choice authority, subroutines as leaf executors that never choose. Replaces the round-3 "skill never re-decides" framing, which was overstated for Direct Mode + omitted target. Three new anchor IDs added: `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`. Decision count grows from twelve to thirteen.
- 2026-04-25: User clarification — the local-planning rule is mode-independent: it triggers whenever `handoff.subroutine` is omitted, regardless of `handoff.mode`. Rationale: blueprint phases that intentionally omit a subroutine, and orchestrator ad-hoc dispatches inside an active blueprint phase (e.g., follow-up user questions during a phase), should benefit from the same SKILL.md local-planning behavior. Decisions 2, 3, 4, 9, 12, 13 reframed: discriminator is presence/absence of `handoff.subroutine`, not `handoff.mode`. Anchor IDs renamed: `#exact-subroutine-targeting` → `#explicit-target-execution`, `#direct-mode-local-planning` → `#omitted-target-local-planning`, `#blueprint-mode-exact-targeting` → `#blueprint-phase-target-encoding`. New anchor `#mode-independent-dispatch` added.
- 2026-04-25: Further user clarification — `handoff.subroutine` carries authority semantics: present = MANDATORY exact execution, absent = DELEGATED choice to SKILL.md. `handoff.mode` is not "informational only" — it remains a first-class field driving orchestrator-side concerns (workspace, deliverable paths, log paths, checkpoint policy) that SKILL.md MAY read; what SKILL.md MUST NOT do is use it as a dispatch discriminator. Decisions 2, 9, 13 tightened to use mandatory/MUST/MAY language explicitly.
- 2026-04-25: User confirmed preference for "one subroutine per sub-phase" architecture instead of plural-on-handoff. Decision 8 rewritten with explicit one-execution-unit-per-handoff rule plus the field-shape relationship table across blueprint, handoff, and SKILL.md surfaces. Multi-subroutine workflows MUST be expressed by sub-phase decomposition. The plural-on-handoff proposal from the prior turn is withdrawn. Follow-on: existing multi-subroutine blueprint phases (`information-architecture` with 5, `analytics-config` with 4, `seo-planning`/`seo-validation`/`development-foundation-verify` with 2 each) need decomposition in a future blueprint-refactor issue (not in scope for this contract). The `information-architecture` phase has conditional sequencing (detection step routes to mapping step variant) which will require blueprint state-machine support beyond linear sub-phase chaining.
- 2026-04-25: Authoritative Anthropic documentation lookup (via claude-code-guide agent) confirmed Case A — skills spawning other skills via `Agent`/`Task` tool — is enforced by Anthropic platform: subagents cannot spawn other subagents (https://code.claude.com/docs/en/sub-agents.md). Decision 9 rewritten with three-layer defense framing: platform enforcement (Anthropic), framework permission posture (no Agent in allowed-tools, `disable-model-invocation: true`), and contract durability. Anthropic terminology (`Agent`) noted alongside framework terminology (`Task`); naming alignment deferred to implementation phase.
- 2026-04-25: User reversed the prior "one subroutine per sub-phase" decision and reinstated plural-on-handoff. Rationale: blueprints already enumerate multiple subroutines per phase (`information-architecture` 5, `analytics-config` 4, others 2), and decomposing them into N sub-phases is unnecessary complexity when the handoff field can simply carry the ordered array. New rule: when subroutines are listed in the blueprint they MUST be carried in the handoff verbatim and are mandatory; when omitted, SKILL.md may choose one or more subroutines locally and is encouraged to do so. Decision 8 rewritten around `handoff.subroutines` (plural ordered array, 0..N). Decisions 2, 3, 4, 6, 9, 12, 13 updated to use the plural field name and to describe ordered-mandatory execution. Field name on every surface (blueprint, handoff, SKILL.md catalog) is plural `subroutines`; the abstract noun `subroutine` still refers to a single procedure. Order semantics: array order = execution order; SKILL.md must not reorder, skip, or substitute. The schema expansion (singular scalar → optional ordered array) is additive, coordinated by the implementation phase with `handoff-schema.md`, the resolver, library injection, and existing blueprints. The follow-on "blueprint-refactor issue for multi-subroutine phases" recorded in the prior addendum is **withdrawn** — no decomposition is needed under plural-on-handoff. Decision count remains thirteen; anchor IDs unchanged.
- 2026-04-25: User clarification on Blueprint Mode mandatoriness: subroutines are mandatory only when the Blueprint phase lists them. The first spawn of a phase that lists `subroutines:` carries them verbatim into the handoff and they are mandatory there. Blueprint phases that don't list subroutines, follow-up orchestrator dispatches inside an active phase, and Direct Mode handoffs all reach SKILL.md with omitted/empty `subroutines` and trigger the same delegated-picking path. An earlier draft of this synthesis briefly added a "planned Blueprint phase that omits subroutines = whole-skill, no picking" exception; that exception is **withdrawn**. The dispatch rule is mode-independent and origin-independent: the discriminator is solely the presence/non-emptiness of `handoff.subroutines`. Decisions 2, 3, 4, 8, 12, 13 reverted to the simpler single-rule shape.
