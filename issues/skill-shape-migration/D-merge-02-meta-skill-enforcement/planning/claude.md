# Position

Issue 02's job is narrow but exact: make the three generators and the canonical templates emit artifacts that already match the issue 01 contract, without changing any existing skill, hook, or scanner. Generators today still produce the legacy shape — singular `subroutine` field in dispatcher snippets, thin one-line catalog rows, no Direct Mode local-planning block, no field-shape contract for `handoff.subroutines` — so any new framework work after issue 01 lands will silently re-create the problem the migration is trying to remove.

Concretely the surfaces are:

- `/.claude/skills/_template/SKILL.md`
- `/.claude/skills/meta-create-skill/SKILL.md` plus `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/quickref-template.md`, and `kit/contracts-template.md`
- `/.claude/skills/meta-update-skill-subroutines/SKILL.md` plus `kit/feature-subroutine-template.md` and `kit/subroutine-spec-template.yaml`
- `/.claude/skills/meta-create-blueprint/SKILL.md` plus `subroutines/detection/subroutine-scanning.md`
- `/.claude/workspaces/global/blueprints/_template.md`
- `/.claude/skills/_shared/common-boilerplate.md` (new shared `#dispatch-contract` and `#subroutines-catalog` anchors so templates reference one canonical block instead of restating the contract)

Migration of `meta-create-skill` itself (it is on issue 07's oversized list) and runtime hook validation (issue 03) and line-count scanning (issue 04) all stay out of scope. Existing skill bodies stay untouched.

# Recommended Direction

Treat issue 02 as four tightly-scoped workstreams that share one canonical reference text.

**1. Promote the dispatch contract and catalog format into `_shared/common-boilerplate.md`.**
Add two new anchored sections — `#dispatch-contract` and `#subroutines-catalog` — that restate, in shared-include form, the rules from `skill-shape-contract.md#mode-independent-dispatch`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the field-shape table. Templates reference these anchors with `See:` lines. This is how `_shared` already carries `#input-validation`, `#log-requirements`, etc., so it fits the existing pattern and keeps the generators short.

The `#dispatch-contract` block must say, in deterministic generator-friendly language:

- If `handoff.subroutines` is a non-empty array: read each `subroutines/<partition>/<name>.md` in array order and execute inline. Do not substitute, reorder, skip, or fall back. Record the executed plan in the log.
- If `handoff.subroutines` is omitted or empty: read `handoff.objective` plus resolved `handoff.inputs.*`, plan one subroutine or an ordered set from the advertised `## Subroutines` catalog, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION` when no safe plan exists. Record the chosen plan and rationale in the execution log, including an empty plan when whole-skill is chosen.
- `handoff.mode` does not gate dispatch. It governs workspace, log path, deliverable path, checkpoint policy.

The `#subroutines-catalog` block defines required columns for partitioned skills: `id` (exact `<partition>/<name>`), `purpose` (one line), `use when` (concrete trigger), and `multi-fit` (yes/no/ordered-only). Optional columns `key inputs` and `key outputs` should be included whenever a non-trivial routing decision needs them. Rows are lexicographically ordered by `id`. Whole-skill skills (no `subroutines/` folder) MUST NOT carry this catalog.

**2. Rewrite `_template/SKILL.md` and the two `meta-create-skill` kit templates around those shared anchors.**
The new `_template/SKILL.md` has two clearly distinguished sections inside the body:

- A `## Subroutines` block. For partitioned skills the table uses the catalog format above and is followed by a one-paragraph local-planning instruction block plus a `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract` reference. For whole-skill skills the section is replaced with a single sentence: `This skill has no subroutines; it always executes the whole-skill path documented below.`
- A `## Dispatch` block that names the contract behavior and delegates content to `#dispatch-contract`. This replaces the current ad-hoc `Subroutine Dispatcher` snippets that today say things like `When invoked with subroutine: [partition]/[name]`.

`kit/skill-template.md` (single-deliverable) drops the partitioned scaffolding entirely. `kit/partitioned-skill-template.md` carries the full catalog plus dispatch block. The 3-question parallelism gate keeps deciding which template to use.

`kit/quickref-template.md` and `kit/contracts-template.md` get one bullet each pointing to `#dispatch-contract` and `#subroutines-catalog` so future authors do not duplicate the contract.

**3. Update `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint` to emit the new shape.**

For `meta-create-skill/SKILL.md`:

- Add a Step 6.5 that, when the skill is partitioned (3-question gate result is parallel/unit-execution OR the spec lists declared subroutines), populates the `## Subroutines` catalog from input metadata: id, purpose, use-when, multi-fit, plus optional key inputs/outputs when the spec provides them.
- Add a Step 6.6 that inserts the canonical local-planning instruction block and `See:` reference. Skip both steps when there are no subroutines and assert the catalog/dispatch sections were stripped by the template.
- Soften the `Skill is 80-150 lines` validation item to `Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here).` Line-count enforcement is owned downstream and partitioned skills will always exceed the legacy budget.
- Replace every reference to a singular handoff input field `subroutine: [partition]/[name]` in the *generated* template snippets with `subroutines: ["[partition]/[name]"]` (plural ordered array). The optional dispatcher input field on `meta-create-skill` itself stays as-is in this issue (renaming meta-skill input manifests is runtime resolver work and is owned by issue 03).

For `meta-update-skill-subroutines/SKILL.md`:

- Replace `kit/feature-subroutine-template.md` so the row added by `updater/skill-table` carries the catalog columns (id/purpose/use-when/multi-fit), not the legacy two-column row.
- `subroutines/updater/skill-table.md` must keep entries lexicographically ordered by id, and must enforce the four required columns. Reject specs that lack `use_when` or `multi_fit`.
- Update `kit/subroutine-spec-template.yaml` so new specs require `use_when` and `multi_fit` fields up front.

For `meta-create-blueprint/SKILL.md`:

- The Frontmatter Phase Contract already lists plural `subroutines:` per phase. Tighten the language: when a phase pre-selects targets, the array must be non-empty and ordered; when a phase delegates to SKILL.md, the field MUST be omitted entirely (not present-but-empty). Document this exact distinction so generated blueprints are unambiguous.
- `subroutines/detection/subroutine-scanning.md` already produces an ordered array. Update its catalog parsing to read the new four-column format and surface multi-fit when known. Continue to omit the `subroutines:` key when the result set is empty.
- Add a single Step 4.5 that emits per-phase prose stating whether the phase delegates (no `subroutines:`) or hard-pins (non-empty `subroutines:`), so blueprint readers see the contract behavior the orchestrator will honor.

**4. Update `/.claude/workspaces/global/blueprints/_template.md`.**
Today the template shows `subroutines:` under a phase as if it were always required. Change the example to two phases — one with a non-empty ordered `subroutines:` array (mandatory exact ordered execution) and one with `subroutines:` omitted (delegated local planning). Annotate both with the dispatch behavior so blueprint authors copy the right shape.

**Out of scope, on purpose:**

- No migration of `meta-create-skill`, `meta-create-blueprint`, or `meta-update-skill-subroutines` themselves — they stay oversized for now and are owned by issues 07/08.
- No hook changes, no schema changes, no resolver changes — owned by issue 03.
- No line-count scanner changes — owned by issue 04.
- No retroactive edits to existing skills, even ones that demonstrate the old singular-`subroutine` shape.

# Risks

- **Hidden contract drift.** If the new `_shared/common-boilerplate.md` anchors restate the contract slightly differently from `skill-shape-contract.md`, generators silently emit a parallel definition. Mitigation: every shared anchor cites the contract anchor explicitly (`Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`) and the issue's acceptance step diff-checks the two for semantic equivalence.
- **Singular-to-plural field churn.** The contract makes `subroutines` (plural array) the dispatch-surface field name. The meta-skills' own optional dispatcher inputs are still singular `subroutine` strings; renaming those is runtime/resolver work owned by issue 03. Mitigation: this issue updates only the *generated* template's dispatcher language and frontmatter examples to plural, keeps meta-skill input shapes alone, and explicitly notes the deferral so issue 03 picks it up.
- **Template bloat.** `_template/SKILL.md` is already 376 lines. Adding two new sections risks pushing it further into the oversized range. Mitigation: aggressive inline removal of legacy `<!-- DELETE this section if ... -->` scaffolds whose content now lives in the shared anchors.
- **Generator validation gap.** New columns like `multi-fit` are easy to forget. Mitigation: `meta-create-skill` Step 10 placeholder check is extended to fail when `## Subroutines` exists but lacks any of the four required columns; same for `meta-update-skill-subroutines` writer.
- **Direct Mode regression risk.** If the local-planning block accidentally implies "must always pick a subroutine," whole-skill paths quietly disappear. Mitigation: the canonical block uses three explicit branches — local-plan, whole-skill, HALT — and the partitioned template includes a worked example showing whole-skill is a legitimate choice.
- **Blueprint template ambiguity.** Today some authors will read "omit `subroutines`" and write `subroutines: []` instead. Mitigation: state explicitly that `subroutines: []` is treated identically to omission per the contract, but encourage omission for readability, and have the detection scanner refuse to emit empty arrays.

# Simpler Alternative

Touch only `_template/SKILL.md`, `meta-create-skill/kit/skill-template.md`, and `meta-create-skill/kit/partitioned-skill-template.md`. Inline the dispatch contract and catalog rules in those three files (no `_shared` extraction). Leave `meta-create-skill/SKILL.md`, `meta-update-skill-subroutines/SKILL.md`, and `meta-create-blueprint/SKILL.md` untouched. Trust generators to copy the new templates verbatim.

This is faster to ship and lower risk for unrelated regressions, but accepts three real costs:

1. The dispatch contract is restated in three template files and will drift from `skill-shape-contract.md` over time.
2. Generator process docs still say "subroutine" (singular) in their step prose, so future readers learn the wrong field name.
3. `meta-create-blueprint` will not enforce omit-vs-non-empty discipline, so generated blueprints can ship with the ambiguous `subroutines: []` form.

I prefer the recommended direction — the `_shared` anchor is cheap once and avoids steady contract drift across at least three template surfaces. But if scope pressure is real, the simpler alternative is acceptable for issues 05-08 to push back on later.

# Checklist

- [ ] Add `#dispatch-contract` anchor to `/.claude/skills/_shared/common-boilerplate.md` carrying the three-branch dispatch behavior, citing `skill-shape-contract.md#mode-independent-dispatch` as canonical.
- [ ] Add `#subroutines-catalog` anchor to `/.claude/skills/_shared/common-boilerplate.md` carrying the four-column required format plus optional input/output columns and lexicographic ordering rule.
- [ ] Rewrite `/.claude/skills/_template/SKILL.md` so the `## Subroutines` section uses the new catalog when partitioned and the legacy `Subroutine Dispatcher` block is replaced by a `## Dispatch` section that defers to `#dispatch-contract`.
- [ ] Strip the now-redundant `BLOCKING PREREQUISITE` snippet under the legacy dispatcher in `_template/SKILL.md` so the new dispatch section is the single source of truth.
- [ ] Trim `_template/SKILL.md` legacy comment scaffolds whose content moved to `_shared` to keep the template under a reasonable size envelope (issue 04 owns the threshold).
- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/skill-template.md` to drop the partitioned subroutines block entirely (single-deliverable shape).
- [ ] Rewrite `/.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` to use the new catalog format plus `## Dispatch` section.
- [ ] Update `/.claude/skills/meta-create-skill/kit/contracts-template.md` and `kit/quickref-template.md` to reference `#dispatch-contract` and `#subroutines-catalog`.
- [ ] Add Step 6.5 to `/.claude/skills/meta-create-skill/SKILL.md` populating the catalog from input metadata when partitioned.
- [ ] Add Step 6.6 to `/.claude/skills/meta-create-skill/SKILL.md` inserting the canonical local-planning instruction block and dispatch reference.
- [ ] Update `meta-create-skill` Step 10 placeholder check to also fail on missing catalog columns when `## Subroutines` is present.
- [ ] Soften the `Skill is 80-150 lines` validation item in `meta-create-skill/SKILL.md` to a non-blocking guideline and reference issue 04 as owner.
- [ ] Replace singular `subroutine: [partition]/[name]` examples inside `meta-create-skill` template snippets with plural `subroutines: ["[partition]/[name]"]` arrays, while leaving the meta-skill's own optional input field unchanged (issue 03 owns the meta-skill input migration).
- [ ] Rewrite `/.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` row format to match the new catalog columns.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` to enforce the four required columns and reject specs missing `use_when` or `multi_fit`.
- [ ] Update `/.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` to require `use_when` and `multi_fit`.
- [ ] Tighten `/.claude/skills/meta-create-blueprint/SKILL.md` Frontmatter Phase Contract: delegated phases MUST omit `subroutines:`; pre-selected phases MUST emit a non-empty ordered array.
- [ ] Update `/.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md` to parse the new catalog columns, surface multi-fit, and refuse to emit empty arrays.
- [ ] Add Step 4.5 to `/.claude/skills/meta-create-blueprint/SKILL.md` that prints per-phase dispatch behavior in generated blueprint prose.
- [ ] Rewrite `/.claude/workspaces/global/blueprints/_template.md` to show one delegated phase (no `subroutines:`) and one pre-selected phase (non-empty ordered `subroutines:`), each annotated with dispatch behavior.
- [ ] Update validation checklists in all three meta skills to assert the new emitted shape (catalog format, dispatch section presence, plural field).
- [ ] Carry the `02 P-draft -> P-synth -> I-draft` durable-state work into `issues/skill-shape-migration/README.md` per the tracker imperative as planning lands.
- [ ] Confirm by inspection that no migration of an existing skill, hook, or scanner happens inside this issue.

## Rebuttal Addendum

Codex's independent position lands on the same destination as mine — generation-time enforcement against the issue 01 contract, four surfaces (`meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, `_template/SKILL.md`), shape-aware (not subroutine-maximalist), and explicitly out of scope for runtime hooks, scanner thresholds, and existing skill migrations. The convergent areas need no debate. The points worth contesting and the points worth adopting are all about the *shape* of the contract Codex carries into the generators.

**Where Codex's independent position must be corrected before it ships into synthesis.**

The biggest issue is that Codex's independent position is still written against the pre-reversal singular `subroutine` field. The Position diagram (lines 17-31) says `Direct Mode can discover it from the advertised catalog when the handoff omits subroutine`. The Direct Mode mental-model paragraph at line 35 says `when handoff.subroutine is omitted`. The blueprint Recommended Direction at lines 92-100 frames every phase target as `subroutine: partition/name`. Lines 101-104 say the catalog-versus-selected-target ambiguity should be resolved by making "the selected target ... singular when execution is intended" and that "Blueprint phases should name the exact singular `subroutine`." The Checklist line 152 then codifies that as `Use singular subroutine for exact phase target selection`.

That entire framing has been overtaken by issue 01's contract. Codex's own Addendum Log entry on line 197 acknowledges the reversal but the Position itself was not re-authored. The contract is unambiguous: every dispatch surface — Blueprint phase frontmatter, handoff JSON, Direct Mode handoff — uses the plural ordered-array field name `subroutines`. A length-1 phase target becomes `subroutines: ["partition/name"]`, not `subroutine: "partition/name"`. Generated artifacts must encode plural; generated examples must show plural; the meta-skill Checklists must validate plural. Synthesis must drop Codex's "singular when execution is intended" framing and adopt my plural-array stance from the recommended direction.

The second correction is at line 104: `Blueprint generation must not rely on Direct Mode local planning. Blueprint Mode should stay explicit: if a phase needs a subroutine, the blueprint phase should name the exact singular subroutine; if it is broad, it should omit the field intentionally.` The first half is wrong as stated. The contract's `#mode-independent-dispatch` section is explicit that a Blueprint first-spawn handoff with `subroutines:` omitted or empty is treated identically to a Direct Mode handoff with `subroutines:` omitted — both delegate to SKILL.md's local planning. Blueprint Mode does not have a separate "local planning is forbidden" rule. The second half — the omit-when-broad behavior — is right and matches what my recommended direction already calls for. Codex's principle is preserved if we say: a Blueprint phase MAY pre-pin a non-empty ordered `subroutines:` array, OR it MAY omit `subroutines:` to delegate; both are contract-blessed. The blueprint generator's job is to make the choice unambiguous in the generated frontmatter, not to disallow delegation. My plan's Step 4.5 (print per-phase dispatch behavior in generated blueprint prose) covers this; synthesis should adopt that framing.

The third correction is the catalog-vs-selected-target ambiguity Codex raises at lines 101-102. The contract resolves it cleanly: the `## Subroutines` catalog lives in `SKILL.md`, with full advertised metadata (id, purpose, use-when, multi-fit). The phase frontmatter `subroutines:` field carries only exact selected targets, ordered, and is never an "available targets list." Codex was reaching for the right distinction but framed it as if both meanings could appear under a `subroutines` key in a blueprint phase. They cannot. Synthesis should write that distinction into the generator instructions: blueprint phase frontmatter `subroutines:` is selected-and-mandatory, never advisory.

**Where Codex's independent position is stronger than mine and should be adopted into synthesis.**

Codex's decision-tree framing for `meta-create-skill` at lines 41-51 is sharper than my Step 6.5/6.6 numbering. The two-question gate ("Is this a small single-purpose skill?" / "Does the skill have repeated units, branches, phases, or target-specific procedures?") is exactly the user-mental-model the issue plan calls for and it preserves whole-skill generation explicitly. Synthesis should bind that decision tree at the top of `meta-create-skill`'s process, with my Step 6.5/6.6 catalog-population steps as the partitioned-branch implementation.

Codex's "what generated `SKILL.md` should NOT include" anti-pattern list (lines 66-72) is a useful negative framing my position does not state cleanly. Synthesis should pull those four bullets — no long reference manuals, no every-target-specific step, no duplicated template prose, no branch-specific instructions in the body — into the partitioned template's authoring guidance and the meta-create-skill validation checklist. They give the generator an enforceable shape without restating the issue 01 contract.

Codex's Risks list at lines 110-122 has a useful fifth risk my position does not surface: "Generated artifacts must be testable by the scanner and runtime validation issues. The meta-skill checklists should tell the generator to run or satisfy those checks, not just produce nice-looking files." That is a real handoff concern. Issue 03 (runtime validation) and issue 04 (scanner) will both consume the shape this issue produces. Synthesis should add an acceptance item that the generated `SKILL.md` and blueprint phases are mechanically inspectable by anchored checks — for example, that `## Subroutines` is a fenced markdown table with a stable column header line, that the `## Dispatch` section ends with a fixed reference anchor, that a delegated blueprint phase has no `subroutines:` key in its frontmatter rather than an empty list. The meta-skill validation checklists should encode those mechanical assertions explicitly.

Codex's required-spec field list for `meta-update-skill-subroutines` at lines 75-87 is compatible with mine and slightly broader (it adds "whether Direct Mode or whole-skill behavior changes" and "context/library binding if the framework has context-loading metadata active"). Both additions are fine; synthesis should keep them.

**Where Codex's independent position raises a legitimate concern about my recommended direction.**

The shared-anchor proposal — `#dispatch-contract` and `#subroutines-catalog` in `_shared/common-boilerplate.md` — is the place Codex's risk list at line 118 most directly bears on my plan. Codex's exact phrasing is "If the same contract is copied into five places, it will drift. The implementation should prefer shared boilerplate or short references where the repo already has that pattern." On its face this is supportive: shared anchors are exactly the "shared boilerplate or short references" pattern, and the existing `_shared/common-boilerplate.md` already carries `#input-validation`, `#log-requirements`, `#size-check`, `#subroutine-execution-contract`, etc. So the structural fit is already established.

The legitimate concern is hidden in that risk: a shared anchor that restates the contract slightly differently from `/.claude/workflow/skill-shape-contract.md` becomes a parallel canonical source. Synthesis should accept that risk by binding the anchors to citation rather than to authority. Each new anchor in `_shared/common-boilerplate.md` opens with a single line — `Canonical: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` (or the matching anchor) — and contains only the generator-friendly procedural restatement of that anchor's rules. Any change to the anchor must show that the workflow contract changed. Issue 02's acceptance step should require a side-by-side check that the shared anchor and the workflow anchor remain semantically equivalent at synthesis sign-off and at implementation review.

If, during implementation, that constraint turns out to require a wider rewrite of `_shared/common-boilerplate.md` than feels safe, the simpler-alternative path — inline the rules in the three templates — remains the fallback. I would accept demoting the shared-anchor work to "preferred but not required" in synthesis, on the condition that the partitioned template carries the dispatch contract verbatim and that the meta-create-skill validation checklist asserts the verbatim block is present. Drift across three template files is real but bounded; drift across an unbounded set of generators-of-generators is the failure mode the shared anchor is trying to prevent.

**Where I will narrow my own position based on Codex's framing.**

Codex's risk list also flags template-slimming as not-our-issue. I called for "Trim `_template/SKILL.md` legacy comment scaffolds whose content moved to `_shared`" in my checklist. That bullet is in scope — removing scaffolding made redundant by the new contract is exactly the contract-enforcement work issue 02 owns. But broader trimming for size is owned by issue 04. I will narrow that checklist item in synthesis to "remove only scaffolding made redundant by the new dispatch contract or by the new shared anchors; do not slim for line count" so the boundary is unambiguous.

Codex also flags context-loading bindings under `meta-update-skill-subroutines`. The current SKILL.md already enforces `context_targets` when the target skill is `context_loading.mode: conditional`. I did not call out preserving that behavior. Synthesis should add an explicit checklist item: the new four-column-catalog enforcement must not regress `context_targets` validation. The two checks are orthogonal but both belong in the writer step.

**Synthesis path I will recommend.**

Adopt my recommended direction's four workstreams and concrete file list. Replace Codex's stale singular-`subroutine` framing throughout — Position, Recommended Direction, Checklist — with the plural-ordered-array shape from my position. Adopt Codex's two-question decision tree as the canonical entry to `meta-create-skill`'s process and Codex's anti-pattern list as the partitioned-template authoring guidance. Add Codex's "generated artifacts must be mechanically testable by issues 03 and 04" risk as an explicit acceptance item, with concrete mechanical assertions (catalog header signature, dispatch reference anchor, frontmatter omit-vs-non-empty test). Keep the shared-anchor proposal as the preferred path with citation-only authority, and explicitly designate the three-template inline restatement as the fallback. Narrow my template-trimming bullet to scaffolding-only. Preserve Codex's context-loading-binding requirement for the conditional-target case. Leave runtime, scanner, and skill migration work out of scope, exactly as both positions agree.

### Response to Codex's Rebuttal Addendum

The user explicitly asked for a deeper debate round, so this section answers Codex's `## Rebuttal Addendum` directly. Codex's rebuttal converges on most of my recommended direction — it adopts the plural `subroutines` field shape, adopts the catalog-routing-detail requirement, accepts that `meta-update-skill-subroutines` must be in scope with the execution-grade specifics from my plan, and accepts the runtime/scanner/migration boundary. Three points are still worth answering, one is worth fully adopting, and one piece of Codex's independent framing was never explicitly retracted by the rebuttal and must be retracted in synthesis.

**Where Codex's rebuttal under-specifies the shared-anchor fallback, and the runtime context argues for a tighter rule.**

Codex's rebuttal says: `If the implementation finds that adding anchors forces a broad rewrite of /.claude/skills/_shared/common-boilerplate.md, the safer minimum is to reference the workflow contract directly from templates and meta-skill checklists.` That fallback is too weak.

At generation time, pure reference is fine — `meta-create-skill` reads `/.claude/workflow/skill-shape-contract.md`, then writes a generated `SKILL.md` that says `See: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`. The generator has the contract in hand.

At runtime the spawned skill executes the generated `SKILL.md` body inside its own forked `context: fork` invocation. Today the spawned skill's runtime context comes from the skill folder, the libraries listed in `context_loading`, and `_shared/common-boilerplate.md` includes that the skill body references. `/.claude/workflow/skill-shape-contract.md` is not part of any pre-load contract for spawned skills. A reference-only fallback that says `See: /.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` therefore points the runtime worker at a file that may not be in its context, and the worker has no permission to navigate the workflow folder during execution by default.

That gap is what the shared-anchor proposal exists to close. Synthesis should phrase the fallback as: if the `_shared/common-boilerplate.md` anchors are deferred, the partitioned template and the generated `SKILL.md` MUST inline the procedural three-branch dispatch text verbatim, and that inline block MUST cite `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` as canonical for paper-trail purposes. A reference-only fallback that points at the workflow contract without inlining the procedure is not acceptable, because the workflow contract is not in the runtime context. This preserves Codex's drift-prevention concern (one canonical contract) while keeping the generated artifact self-contained at runtime.

**Where Codex's rebuttal narrows template-trimming further than mine and is right.**

Codex's rebuttal explicitly rejects "size envelope" framing in favor of "remove only obsolete scaffold made redundant by the new contract." I already narrowed my checklist bullet to scaffolding-only, but I left a vestigial "to keep the template under a reasonable size envelope (issue 04 owns the threshold)" parenthetical that Codex would still object to. Synthesis should drop that parenthetical and replace it with `made redundant by the new dispatch contract or by the new shared anchors; no other slimming is in scope`. That is better contract-boundary discipline and I accept it.

**Where Codex's rebuttal adds a verification item I should adopt.**

Codex's closing list adds tracker row freshness to verification — `make verification inspect the generated shape, catalog fields, Direct Mode local-planning instructions, blueprint omit-vs-non-empty behavior, and tracker row freshness`. My position already lists the tracker update as a checklist item, but only as an authoring obligation. Codex is right to elevate it to verification. The phase brief's `## Tracker Update Imperative` already says a stale tracker row is a contract failure during `check-issue`, but that imperative bites at check time, not at planning sign-off or implementation sign-off. Synthesis should pull tracker row freshness into issue 02's acceptance criteria as an explicit binary verification at all three points: planning sign-off, implementation sign-off, and check. `issues/skill-shape-migration/README.md`'s row for issue 02 must reflect the current durable state and folder prefix at each sign-off. I adopt this verbatim.

**Where Codex's rebuttal is silent and synthesis must not let that silence become drift.**

Codex's rebuttal adopts the plural-array correction for `meta-create-blueprint` but never explicitly retracts the framing in Codex's independent Position section that said `Blueprint generation must not rely on Direct Mode local planning. Blueprint Mode should stay explicit.` The rebuttal's later language about delegated phases preferring omission `while still acknowledging the contract treats omission and an empty array as delegated local planning` lands in the right place — delegation is contract-blessed, omission is preferred over `subroutines: []`, the dispatch behavior is identical between Blueprint first-spawn and Direct Mode handoffs. But the original "Blueprint Mode must stay explicit" framing is still on the page in the independent Position.

Synthesis must explicitly retract that framing in `plan.md`, not leave it as a residual position that future readers might cite. The contract treats Blueprint first-spawn delegation and Direct Mode delegation identically. Issue 02's generators must encode that identity, not a Blueprint-Mode-only "delegation forbidden" branch. Synthesis should write a single sentence in the merged plan that says, in effect, `Blueprint Mode and Direct Mode use the same dispatch rule: omitted-or-empty subroutines means delegated local planning; non-empty array means mandatory exact ordered execution. The blueprint generator does not get a mode-specific delegation ban.`

**Convergence assessment.**

After this rebuttal-of-rebuttal, no real fork remains for the synthesizer to escalate to the user. The plural-array correction is settled. The catalog format is settled. The four file surfaces are settled. The two-question decision tree is settled. The anti-pattern list is settled. The runtime/scanner/migration boundary is settled. The shared-anchor + verbatim-inline-fallback strategy is settled. The template-trimming narrowing is settled. The context-loading no-regression check is settled. The tracker-row verification item is settled. The Blueprint-Mode-may-delegate retraction is the last residual artifact and is a synthesis cleanup task, not a fork.

The synthesizer can write one execution-grade `plan.md` from these inputs. The decisions left open at synthesis are implementation-time judgment calls about how literally to inline the dispatch text and how aggressively to remove only-redundant scaffolding, not policy disagreements.

## Addendum Log

- 2026-04-26: Initial Claude planning position written from issue 02 brief, the issue 01 contract, and live generator/template surfaces. No rebuttal addendum yet — Codex independent position has not been written.
- 2026-04-26: Rebuttal addendum written against Codex's independent position. Main forks: (a) plural `subroutines` ordered-array field on every dispatch surface, including Blueprint phase frontmatter, against Codex's stale singular framing; (b) Blueprint phases MAY delegate to SKILL.md by omitting `subroutines:`, against Codex's "Blueprint Mode must stay explicit"; (c) Adopt Codex's two-question decision tree and anti-pattern list into synthesis; (d) Keep the shared-anchor proposal but require anchors to cite the workflow contract as canonical, with the three-template inline restatement as the explicit fallback.
- 2026-04-26: Deeper-debate response to Codex's rebuttal addendum, at user's explicit request. Tightens the shared-anchor fallback to require verbatim inline dispatch text rather than workflow-contract reference (because the workflow contract is not in the runtime context of spawned skills); accepts Codex's strict scaffolding-only template-trimming language; adopts tracker row freshness as an explicit verification item at planning sign-off, implementation sign-off, and check; flags that Codex's rebuttal never retracted the "Blueprint Mode must stay explicit" framing from the independent Position and synthesis must do that retraction in `plan.md`. No real fork remains for the synthesizer to escalate to the user.
