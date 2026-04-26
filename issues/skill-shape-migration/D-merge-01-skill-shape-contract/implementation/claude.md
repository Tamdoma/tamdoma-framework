# Position

The implementation phase delivers the skill-shape contract as **one new canonical document** at `/.claude/workflow/skill-shape-contract.md`, plus three thin pointer edits, plus one coordinated additive schema expansion (`handoff.subroutine` scalar → `handoff.subroutines` ordered array, 0..N), plus a blueprint audit-and-migration sweep. The implementation/plan.md skeletal seed needs a regression pass first because it still carries pre-synthesis Blueprint Mode wording that directly contradicts the merged planning decisions.

The survey decision required by planning decision 1 has been completed and recorded:

- `/.claude/workflow/orchestrator/craftsmanship.md` (3,999 bytes, 10 principles) is about *how the orchestrator delegates and coordinates* — Resolve Ambiguity, State Purpose, Sequence vs. Parallelize, Handoffs Are Contracts, etc. It is orchestrator-side craft. Embedding the skill-shape contract inside it would be a category error: the contract governs skill-internal structure (SKILL.md vs. subroutines vs. handoff field shape), not orchestrator delegation craft. **Reject as canonical home.**
- `/.claude/workflow/guides/skill-partitioning-migration.md` (6,351 bytes, 226 lines) is a *unit-execution token-savings migration recipe* — kit/quickref structure, manifest schemas, libraries default_load, prep+unit subroutines for parallel execution. Procedural, recipe-oriented, narrow scope. The contract is durable boundary text that issues 02–08 cite by anchor; embedding it inside a how-to recipe would conflate doctrine with procedure and rot the citation surface. **Reject as canonical home.**

Both rejections leave the new file as the right answer. The contract gets its own neighborhood next to the orchestrator-family runbooks (`handoff-schema.md`, `invoke-contract.md`, `parallel.md`, `state-and-modes.md`), which is the existing one-doc-per-concept pattern.

The optional `/.claude/skills/_shared/conventions/skill-shape.md` pointer-only file should be **added** in this implementation, because authors browsing the skills tree will not naturally find a contract under `.claude/workflow/`. A 5-line pointer file there keeps discovery cheap without duplicating contract text. (If that judgment is wrong, dropping it is a one-line removal in a follow-up — low cost either way.)

# Recommended Direction

## 1. Pre-flight regression of the implementation brief itself

The current `implementation/plan.md` skeletal seed has three sections that directly contradict the synthesized planning decisions and must be rewritten before execution begins:

- **Direct Mode Requirements (lines 70-74)** speaks of "subroutine selection" singular and "missing or ambiguous subroutine selection." Under the merged contract this is `handoff.subroutines` (plural ordered array), and the dispatch rule is mode-independent (no special-casing of "Direct Mode" for selection language).
- **Blueprint Mode Requirements (lines 76-81)** says "A blueprint phase must not list subroutines as an ordered hidden workflow unless future runtime contracts explicitly support that." The merged contract *does* support that: a non-empty `subroutines:` array on a phase IS the ordered execution list, carried verbatim into the first spawn handoff. This line is stale and must be flipped.
- **Contract To Encode block (lines 45-66)** under "Blueprint/orchestrator owns" lists "optional subroutine selection" (singular). Should read "optional ordered `subroutines` array (0..N) per phase, mandatory in handoff when non-empty."

These three updates are not "execution work" — they are bringing the execution brief into agreement with the planning brief before the implementation pass even starts. The skill's Plan Editing Rule applies: rewrite affected sections so the brief reads as one current document.

## 2. Add the canonical contract document

Path: `/.claude/workflow/skill-shape-contract.md`.

Six sections, in this order:

1. **Purpose & scope** — one paragraph defining what the contract governs (SKILL.md, subroutines/, handoff `subroutines` field semantics, blueprint phase encoding) and what it does not (migrations, hooks, scanners, generators).
2. **`SKILL.md` ownership** — principle-based: universal-within-this-skill content only; per-target phase walkthroughs forbidden; subroutine catalog (purpose/use-when per advertised entry) is mandatory in partitioned skills; Local Planning instruction block included; logging requirement for the chosen plan and rationale.
3. **`subroutines/[partition]/[name].md` ownership** — one specific procedure per file; structural ID rule normative (`<partition>/<name>`, kebab-case, on-disk path matches); partition list informative (open set, `_shared/subroutines/README.md` is the registry); subroutines never inspect `handoff.subroutines`, never spawn `Agent`/`Task` against another skill, never dispatch to siblings.
4. **External-control boundary and dispatch contract** — the 13 merged decisions, anchored by frozen IDs. Critical sub-sections: `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#mode-independent-dispatch`, `#whole-skill-fallback`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#skill-md-as-local-entrypoint`. The field-shape relationship table (planning decision 8) is reproduced verbatim because issues 03 and 04 cite it.
5. **What this contract does NOT govern** — explicit deferrals naming issues 02, 03, 04, 05–08 (template/generator changes, hook validation, scanner thresholds, individual skill migrations).
6. **Citation hooks (anchor-ID registry)** — flat list of every `#anchor-id` the contract owns, so issues 02–08 can grep one place to learn what's available to cite. Anchor renames become contract amendments with addendum-log entries.

The reconciliation paragraph with Claude Code's official skill guidance (overview-and-navigate `SKILL.md`, recommended <500 lines as pressure signal owned by issue 04) goes inside section 2.

The three-layer defense framing for the leaf-executor rule (planning decision 9 — platform enforcement / framework permission posture / contract durability, with the citations to `https://code.claude.com/docs/en/sub-agents.md` and `https://code.claude.com/docs/en/skills.md`) goes inside section 3.

## 3. Coordinate the additive handoff-schema expansion

Three files coordinate to grow the optional `subroutine` scalar field into an optional ordered `subroutines` array. This is *additive* — omission still means delegated; a single-entry array is the equivalent of the old singular value:

- `/.claude/workflow/orchestrator/handoff-schema.md` — change the field definition. The schema currently lists `subroutine` (optional, scalar, `<partition>/<name>` shape). Replace with `subroutines` (optional, ordered array of `<partition>/<name>` strings, 0..N). Spell out: non-empty = mandatory exact ordered execution; omitted/empty = delegated to SKILL.md per `skill-shape-contract.md#mode-independent-dispatch`.
- `/.claude/workflow/orchestrator/invoke-contract.md` — the resolver currently takes `--subroutine <partition/name>` (single). Update to `--subroutines <partition/name>[,<partition/name>...]` (ordered). Preserve omission semantics.
- `/.claude/hooks/infrastructure/library-injection.ts` (or wherever the library-injection rule lives — survey this in execution) — the rule currently selects `targets.full` when `subroutine` is absent and the named subroutine's targets when present. Update to: if `subroutines` is empty/absent → `targets.full`; if non-empty → union of `targets[entry]` for each entry, preserving order in any documented load sequence.

The Tamdoma-runtime-specific concern raised in planning (Tamdoma uses `Task` in runbook prose; Anthropic uses `Agent`) does NOT block this contract. Add one sentence in `skill-shape-contract.md` section 3 noting that `Agent` is the underlying tool name and `Task` is the historical runbook name; deeper naming alignment can be a follow-up issue if the user wants it.

## 4. Add cross-link pointer notes

Three thin one-line additions in sibling docs, no normative text duplicated:

- `/.claude/workflow/orchestrator.md` — one row in the existing Reference Files block: `skill-shape-contract.md — durable shape contract for SKILL.md, subroutines, and handoff.subroutines semantics.`
- `/.claude/workflow/orchestrator/invoke-contract.md` — one note near the `subroutines` parameter: `subroutine-selection rules: see skill-shape-contract.md#explicit-target-execution and #mode-independent-dispatch.`
- `/.claude/workflow/orchestrator/handoff-schema.md` — one note near the `subroutines` field: `field semantic contract: see skill-shape-contract.md#blueprint-phase-target-encoding (blueprint side) and #explicit-target-execution / #omitted-target-local-planning (handoff side).`

## 5. Add the optional skills-tree pointer

`/.claude/skills/_shared/conventions/skill-shape.md` — five lines maximum, link only:

```markdown
# Skill Shape Convention

Canonical contract: `/.claude/workflow/skill-shape-contract.md`.

This file is a discoverability pointer for skill authors browsing the
skills tree. The normative text lives at the path above.
```

## 6. Audit existing blueprints for singular `subroutine:` usage

Run a focused grep across `.claude/workspaces/*/blueprints/*.md` and `.claude/workspaces/*/blueprints/**/*.yaml` for `subroutine:` (singular). Migrate every hit to `subroutines:` (plural ordered array) preserving original entries. This is mechanical and safe; the planning decision recorded the multi-subroutine phases that already use plural (`information-architecture` 5 entries, `analytics-config` 4, `seo-planning`/`seo-validation`/`development-foundation-verify` 2 each). Single-target phases get a single-entry array.

## 7. Update the umbrella tracker README

Per planning decision 11 and the Tracker Update Imperative: when the contract publishes, every Global Guardrails row that currently points to `I-draft-01-skill-shape-contract/planning/plan.md` flips to point at `/.claude/workflow/skill-shape-contract.md` (with the appropriate anchor where the row corresponds to a frozen anchor). The issue-01 row's `state-prefix` advances from `I-draft` (now) → `I-synth` (after both consultant rebuttals) → `I-ready` (after implementation synthesis) → `D-merge` (after execution + verification + merge readiness).

## 8. Verification

Per the brief plus the contract's own discipline:

- `rg -n "handoff\.subroutine[^s]" .claude/workflow .claude/docs .claude/workspaces` — should return zero hits in active prose after the implementation completes (addendum log entries are exempt because they are intentional historical records).
- `rg -n "subroutine:" .claude/workspaces` — should return zero hits (all migrated to `subroutines:`).
- `bun run hooks:verify` — must pass; the schema change is additive and existing handoffs without `subroutines` continue to validate.
- `bun run contracts:verify` — must pass; if the resolver in `invoke-contract.md` has a contract test, the `--subroutines` form replaces the `--subroutine` form additively.
- Direct Mode regression: spawn `dev-build-astro` with no subroutines → SKILL.md local-planning path runs OR documented whole-skill path runs; either is valid.
- Blueprint Mode regression: a phase with `subroutines: [phases/page-assembly]` produces a handoff carrying `subroutines: ["phases/page-assembly"]` verbatim; the spawned skill executes that one entry.

# Risks

1. **Stale execution brief executed as-written.** If the implementation pass starts from the current `implementation/plan.md` without first running step 1 (regression of the brief itself), the executor will encode the stale Blueprint Mode prohibition against ordered subroutine arrays — directly contradicting the planning synthesis we just approved. **Mitigation:** the implementation plan must be rewritten to match the planning decisions before execution begins. This is the highest-priority correction in this position.

2. **Schema migration without runtime drift.** The library-injection rule lives in `.claude/hooks/infrastructure/library-injection.ts` (path needs verification in execution). If the schema change in `handoff-schema.md` is published without updating the hook, the runtime continues to read `subroutine` (singular) and silently ignores any plural array. **Mitigation:** the schema expansion is a coordinated three-file change (schema doc + invoke contract resolver + library-injection rule) executed in one PR. No file lands without the others.

3. **Anchor IDs declared but not actually placed in the doc.** Issues 02–08 will cite anchors like `#mode-independent-dispatch` and `#explicit-target-execution`. If those anchor IDs exist in the planning decisions list but the contract doc doesn't actually emit `<a name="mode-independent-dispatch">` or markdown headings that produce those slugs, every cross-link rots silently the moment any later issue tries to deep-link. **Mitigation:** the contract doc gets a final-pass grep verifying each frozen anchor ID maps to a real heading slug or explicit anchor.

4. **`_shared/conventions/skill-shape.md` pointer drift.** If a skill author adds the pointer file then someone later edits it with normative content, the framework now has two contract surfaces. **Mitigation:** the pointer file uses a `<!-- POINTER ONLY — normative text lives at <path> -->` comment header, and issue 03's runtime validation can grep for that comment to fail any file under `_shared/conventions/` that grew beyond its pointer scope. (This is informative for issue 03; not required in this issue.)

5. **Blueprint audit misses YAML-encoded blueprints.** Some blueprints may live as YAML or as embedded code blocks in markdown. A naive `rg "subroutine:"` may miss them or hit them too liberally. **Mitigation:** run two passes — `rg -n "subroutine:" --type yaml .claude/workspaces` and `rg -n "^\s*subroutine:" --type md .claude/workspaces` — and inspect each hit individually before mass-editing.

6. **Existing handoff examples in docs (`docs/creating-components.md`, `docs/framework-overview.md`) become stale.** These files exist in the brief's Target Surfaces list. If they show pre-reversal singular-`subroutine` examples, readers will use them as ground truth. **Mitigation:** include them in the singular-references grep verification step and update any active examples.

7. **`_template/SKILL.md` is in the brief's Target Surfaces list ("only if a minimal contract note is needed before issue 02") but the planning constraints exclude it.** This conditional creates ambiguity. **Mitigation:** the implementation should NOT touch `_template/SKILL.md` in this issue. Issue 02 owns it. If a pointer note is genuinely needed before issue 02 ships, that pointer goes in the contract doc itself, not in the template.

# Simpler Alternative

If the synthesized scope feels too heavy for one execution pass:

**Minimum viable execution.** Land only the canonical contract doc + the three pointer notes + the schema-expansion coordination + the blueprint audit. Defer:

- the `_shared/conventions/skill-shape.md` pointer file (judgment call; can be added later)
- updates to `docs/creating-components.md` and `docs/framework-overview.md` (informational docs, not normative)
- the regression cleanup of the implementation/plan.md itself (do it as a quick fix at the top of the execution PR rather than a planning-phase activity)

This loses nothing structural. The contract still publishes, the schema still grows, the anchor IDs still freeze, and issues 02–08 can still cite. What gets deferred is discoverability polish (`_shared/conventions/` pointer) and informational-doc consistency (creating-components, framework-overview).

I do **not** recommend the minimum viable version unless execution velocity is a genuine constraint. The full version above is one PR; the minimum-viable is one PR minus three small files. The cost difference is small.

# Checklist

## Pre-flight

- [ ] Survey of `craftsmanship.md` and `skill-partitioning-migration.md` complete; both rejected; canonical home is a new file at `/.claude/workflow/skill-shape-contract.md`. (Done in this position.)
- [ ] Regression-rewrite of `implementation/plan.md` Direct Mode Requirements (lines 70-74), Blueprint Mode Requirements (lines 76-81), and Contract To Encode block (lines 45-66) so they match the merged planning decisions before execution starts.
- [ ] Inventory existing blueprints with `rg -n "subroutine:" .claude/workspaces` and record the file list as a pre-condition checklist.
- [ ] Confirm the actual path of the library-injection rule (likely `.claude/hooks/infrastructure/library-injection.ts`) before the schema-expansion step.

## Workstream A — canonical contract doc

- [ ] Add `/.claude/workflow/skill-shape-contract.md` with six sections (purpose & scope; SKILL.md ownership; subroutines/ ownership; external-control + dispatch; what this does NOT govern; citation hooks).
- [ ] Encode all 13 merged planning decisions in section 4, anchored to frozen IDs: `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`.
- [ ] Reproduce the field-shape relationship table from planning decision 8 verbatim.
- [ ] Include the three-layer defense framing for the leaf-executor rule (planning decision 9) with citations to `https://code.claude.com/docs/en/sub-agents.md` and `https://code.claude.com/docs/en/skills.md`.
- [ ] Include the one-paragraph reconciliation with Claude Code's official skill guidance.
- [ ] Note the `Agent` vs `Task` naming gap as a non-blocking observation.
- [ ] Final grep verifying every frozen anchor ID emits a real heading slug or explicit named anchor.

## Workstream B — coordinated additive schema expansion

- [ ] Update `/.claude/workflow/orchestrator/handoff-schema.md`: rename optional `subroutine` (scalar) → optional `subroutines` (ordered array, 0..N). Spell out non-empty = mandatory exact ordered execution; omitted/empty = delegated. Cross-link `skill-shape-contract.md#mode-independent-dispatch`.
- [ ] Update `/.claude/workflow/orchestrator/invoke-contract.md`: resolver flag `--subroutine <partition/name>` → `--subroutines <partition/name>[,<partition/name>...]`. Preserve omission semantics.
- [ ] Update the library-injection rule (verify path during execution): omitted/empty `subroutines` → `targets.full`; non-empty → union of `targets[entry]` for each entry.
- [ ] Verify a single-entry array `subroutines: ["phases/x"]` resolves identically to the prior singular `subroutine: "phases/x"` (additive backward semantics).

## Workstream C — pointer notes

- [ ] Add one row to `/.claude/workflow/orchestrator.md` Reference Files block.
- [ ] Add one-line pointer note in `/.claude/workflow/orchestrator/invoke-contract.md`.
- [ ] Add one-line pointer note in `/.claude/workflow/orchestrator/handoff-schema.md`.
- [ ] Add `/.claude/skills/_shared/conventions/skill-shape.md` (5-line pointer-only file with `<!-- POINTER ONLY -->` comment header).

## Workstream D — blueprint audit and migration

- [ ] Run `rg -n "subroutine:" --type yaml .claude/workspaces`.
- [ ] Run `rg -n "^\s*subroutine:" --type md .claude/workspaces`.
- [ ] Inspect each hit individually; convert singular `subroutine: <partition>/<name>` to plural `subroutines: [<partition>/<name>]`.
- [ ] Multi-subroutine phases that already use plural arrays need no change.
- [ ] Verify after migration: `rg -n "^\s*subroutine:" .claude/workspaces` returns zero hits.

## Workstream E — informational doc updates

- [ ] Update `/.claude/docs/creating-components.md` if it has active singular-`subroutine` examples. Replace with plural-array examples.
- [ ] Update `/.claude/docs/framework-overview.md` likewise.
- [ ] Update `/.claude/docs/reference-index.md` to add a row for `skill-shape-contract.md`.

## Workstream F — tracker and downstream issues

- [ ] Update `/issues/skill-shape-migration/README.md` Global Guardrails rows: every pointer to `I-draft-01-skill-shape-contract/planning/plan.md` flips to `/.claude/workflow/skill-shape-contract.md` (with anchor where applicable).
- [ ] Update issue 01 row's `state-prefix` and `done-evidence` per the lifecycle (`I-draft` → `I-synth` → `I-ready` → `D-merge` as the issue advances).
- [ ] Sibling issues 02–08 already received the contract-reversal addendum entries during the planning propagation pass; no further updates needed in this issue.

## Workstream G — verification

- [ ] `rg -n "handoff\.subroutine[^s]" .claude/workflow .claude/docs .claude/workspaces` returns zero hits in active prose (addendum entries exempt).
- [ ] `rg -n "^\s*subroutine:" .claude/workspaces` returns zero hits.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun run contracts:verify` passes.
- [ ] Direct Mode smoke test: a handoff with omitted/empty `subroutines` resolves to the whole-skill path or a SKILL.md-chosen local plan; logs record the chosen path.
- [ ] Blueprint Mode smoke test: a phase with non-empty `subroutines: [phases/x]` produces a handoff carrying that array verbatim; the spawned skill executes that one entry; logs match.

## Out-of-scope verification (must remain untouched in this issue)

- [ ] `meta-create-skill/SKILL.md` — owned by 02.
- [ ] `_template/SKILL.md` — owned by 02 (the brief's "only if a minimal contract note is needed" conditional resolves to "do not touch").
- [ ] Any `.claude/hooks/validation/**` file beyond the library-injection rule (validation enforcement is owned by 03).
- [ ] Any scanner script (owned by 04).
- [ ] Any specific skill's `SKILL.md` body or `subroutines/` folder (owned by 05–08).

## Acceptance criteria for this implementation phase

- [ ] `/.claude/workflow/skill-shape-contract.md` exists with all six sections, all 13 decisions, and all 13 frozen anchor IDs.
- [ ] Every frozen anchor ID maps to a real heading slug or named anchor in the doc (grep-verified).
- [ ] The handoff schema, invoke contract, and library-injection rule all use plural `subroutines` ordered array (0..N) with omission as delegated.
- [ ] All blueprints in `.claude/workspaces` use plural `subroutines:` array; no remaining singular `subroutine:` references.
- [ ] `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md` carry one-line pointers to the contract; `_shared/conventions/skill-shape.md` exists as a 5-line pointer.
- [ ] Tracker README Global Guardrails rows reference the contract path, not the issue 01 plan.
- [ ] All verification commands pass.

## Done means

The contract publishes once, citation-stable, schema-coherent. Issues 02–08 can immediately cite frozen anchors instead of paraphrasing. Blueprint Mode and Direct Mode both work end-to-end with the plural-on-handoff field shape. No skill, hook (other than library injection), scanner, generator, or template is touched.

## Rebuttal Addendum

Reading Codex's independent implementation position only (not its rebuttal addendum). Net result: two real concessions, three small concessions, one defended position, and one anchor-list correction. No remaining decision forks for synthesis.

### Fork A: Schema/runtime scope — Codex right, partial concession

Codex argues issue 01's Non-Goals ("do not change hook behavior yet") forbid touching `library-injection.ts`, `validate-handoff-schema.ts`, and similar runtime surfaces. My independent position included `library-injection.ts` in workstream B as part of the "coordinated additive schema expansion." Codex is right that this overreaches.

Re-reading the planning brief's Constraints and Exclusions carefully: "*Additive expansion* of the optional subroutine field from a singular scalar (`subroutine: "<partition>/<name>"`) to a plural ordered array (`subroutines: ["<partition>/<name>", ...]`) is **permitted** in the implementation phase as a coordinated edit with `handoff-schema.md`, because the contract requires plural-on-handoff semantics." Permitted, not required. The constraint specifically names `handoff-schema.md` as the in-scope coordination point — not the hook implementation.

Codex's compatibility framing is the right shape:

```text
Contract target: handoff.subroutines ordered array.
Compatibility: current singular handoff.subroutine remains legacy surface
              until issue 03 performs validation/runtime migration.
```

**Revised workstream B (replaces my workstream B):**

- `handoff-schema.md` — describe `subroutines` (plural ordered array) as the contract field. Add a `Compatibility` subsection noting that the schema continues to accept the legacy singular `subroutine` until issue 03 deprecates it. Cross-link `skill-shape-contract.md#mode-independent-dispatch`.
- `invoke-contract.md` — same compatibility framing for the resolver: document `--subroutines` as the canonical flag with the plural-array shape, note that `--subroutine` (singular) remains accepted until issue 03 migrates the resolver.
- `library-injection.ts` — **defer to issue 03**. The hook continues to read singular `subroutine` until issue 03 migrates it. Issue 01 does not touch hook code.
- `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, hook tests — also deferred to issue 03 (these are not in my workstream B but Codex's risk 2 names them as the cross-repo break surface; mentioning here for completeness).

This narrowing also resolves Codex's risk 1 (scope creep into issue 03) and risk 2 (breaking current singular handoffs). It preserves the contract publication goal — the contract document still says `handoff.subroutines` (plural ordered array) is the field shape — while keeping issue 01 as documentation+contract publication, not runtime change.

### Fork B: Workspace blueprint sweep — partial concession

I scoped a mass-migration of `subroutine:` (singular) → `subroutines:` (plural array) across `.claude/workspaces/*/blueprints/*.md` in workstream D. Codex doesn't address this directly, but its compatibility-first framing implies leaving singular blueprints alone where they still work.

The planning checklist explicitly includes: "Audit existing blueprints (`.claude/workspaces/website/blueprints/*.md` etc.) for any `subroutine:` (singular) usage and migrate to `subroutines:` (plural array). Multi-subroutine phases that already enumerate plural arrays do not need decomposition; the plural-on-handoff rule supports them directly." So the **audit** is unambiguously in scope. The **mass migration** is judgment under Codex's compatibility framing.

**Revised workstream D:**

- Run the audit (`rg -n "subroutine:" --type yaml .claude/workspaces` and `rg -n "^\s*subroutine:" --type md .claude/workspaces`). Record the file/line list as a pre-condition checklist artifact.
- Mechanically convert singular `subroutine: <partition>/<name>` to single-entry plural `subroutines: [<partition>/<name>]` where the substitution is unambiguous and semantics-preserving (which it is by design — single-entry array = old singular value).
- For multi-subroutine phases already using plural arrays, no change.
- For singular usages that interact with other contract violations (skill not yet migrated, partition rename pending, etc.), flag-and-leave; defer to the relevant 05–08 issue.
- Drop the post-migration "zero hits" verification from acceptance criteria — under compatibility framing, residual singular `subroutine:` in blueprints owned by not-yet-migrated skills is acceptable and bounded by issue 03's deprecation timeline.

### Fork C: Pre-flight regression of `implementation/plan.md` — defended

Codex's risk 1 catches one staleness ("the planning brief now mentions resolver and library-injection coordination ... that tension must be resolved before execution") — a scope-creep staleness. My pre-flight item catches a different staleness: lines 70-74 (Direct Mode Requirements), 76-81 (Blueprint Mode Requirements, especially line 80), and 45-66 (Contract To Encode block) directly contradict the merged planning decisions. Line 80 in particular says "A blueprint phase must not list subroutines as an ordered hidden workflow unless future runtime contracts explicitly support that" — and the merged contract explicitly DOES support that.

These are two different stalenesses requiring one regression pass. Both flagged here:

- **Direct Mode Requirements (70-74):** singular `subroutine selection` wording → plural `subroutines` array, mode-independent framing per planning decision 2.
- **Blueprint Mode Requirements (76-81):** line 80 directly contradicts the contract; the whole block needs rewriting to match planning decisions 2, 8, 13.
- **Contract To Encode (45-66):** "optional subroutine selection" (singular) → "optional ordered `subroutines` array (0..N) per phase, mandatory in handoff when non-empty" per planning decision 8.
- **Per Codex's risk 1:** the brief should be explicit that schema docs are in scope but hook code is out (Fork A's narrowing). This removes the "library-injection coordination" mention from the brief's intent text.

The pre-flight regression is **not execution work** — it brings the brief into agreement with the planning synthesis before execution starts, per the skill's Plan Editing Rule. The execution PR opens against a coherent brief, not a stale one.

### Fork D: `_shared/conventions/skill-shape.md` pointer file — concession

Codex doesn't include this file in its checklist or pointer-edit list. My position adds it as judgment-call discoverability ("authors browsing the skills tree will not naturally find a contract under workflow/").

I'll concede to Codex's silence: the implementation phase decides whether to add the pointer based on actual evidence that skill authors browse `_shared/conventions/`. Default to **NOT adding it** unless concrete evidence appears. If added later, it's a one-line follow-up. Drop from workstream C; move to a deferrable footnote.

### Fork E: Informational doc updates — partial concession

I scoped `creating-components.md` and `framework-overview.md` updates in workstream E. Codex's pointer-edit list omits both. The planning brief's Target Surfaces lists them, but Target Surfaces is a candidate set, not a mandatory edit list.

The right rule: **conditional on grep results.** If `rg -n "subroutine" .claude/docs/creating-components.md .claude/docs/framework-overview.md` finds singular-`subroutine` examples or contract-contradicting prose, fix them. If clean, leave them. This converts workstream E from "scheduled edits" to "conditional cleanup." `reference-index.md` stays in scope unconditionally — adding a row for the new contract doc is a documented planning deliverable.

### Fork F: Anchor IDs — defended with one acceptance

Codex's checklist lists 9 anchor IDs and proposes adding `#plural-subroutines-field`. The planning brief's decision 11 is normative ("Frozen anchor IDs as the citation surface. At minimum:") and lists 13 anchors verbatim:

```text
#skill-md-allowed-content
#subroutine-as-execution-procedure
#direct-mode-preservation
#whole-skill-fallback
#explicit-target-execution
#omitted-target-local-planning
#blueprint-phase-target-encoding
#intent-vs-execution-surface
#local-subroutine-plan-rule
#skill-md-as-local-entrypoint
#local-plan-inline-execution
#one-shot-local-planning
#mode-independent-dispatch
```

Codex's 9 omits five anchors that downstream issues will need:

- `#whole-skill-fallback` — issue 04 cites this for the "scanner threshold but no functional limit" rule.
- `#blueprint-phase-target-encoding` — issue 03 cites this for blueprint-phase-to-handoff continuity validation.
- `#intent-vs-execution-surface` — issue 02 cites this when generating SKILL.md so generator output cannot let the skill re-decide.
- `#local-subroutine-plan-rule` — issue 02 cites this when generating the catalog + Local Planning block.
- `#direct-mode-preservation` — issue 03 cites this for the hook-validation Direct Mode preservation guarantee.

The contract publishes the planning's full 13 (the `at minimum` floor). Codex's `#plural-subroutines-field` is a useful additive citation surface (the field shape is independently citable for issue 03's per-entry validation work) — accept it as a 14th. Anchor renames remain contract amendments per planning decision 11.

### Convergent items (silent acceptance from both sides)

- **Canonical doc location:** new file at `/.claude/workflow/skill-shape-contract.md`. Both positions reject `craftsmanship.md` and `skill-partitioning-migration.md` after surveying.
- **Section count:** my six and Codex's seven are functionally equivalent; Codex's `Citation Anchors` is my section 6 ("citation hooks/anchor-ID registry") under a different name.
- **`SKILL.md` ownership:** "universal within this skill" framing with required catalog metadata (id, purpose, use when, key inputs/outputs when helpful, multi-subroutine suitability) plus Direct Mode Local Planning block plus logging requirement. Both positions are aligned.
- **Subroutine ownership:** leaf executor; never inspect `handoff.subroutines`; never spawn `Task`/`Agent` against another skill; never dispatch to siblings.
- **Pointer rows:** in `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`. Codex adds `reference-index.md` — agreed; my workstream E already includes it.
- **`_template/SKILL.md` is NOT touched in this issue** (issue 02 owns).
- **No skill migrations, no scanner, no generator changes** in this issue.
- **Tracker README updates** per the imperative when the contract publishes.
- **Verification:** `rg` checks plus `bun run hooks:verify` and `bun run contracts:verify` (the latter only if schema-adjacent docs are touched, which they are under the narrowed Fork A scope).

### Net rebuttal posture

After accepting Codex's compatibility-first framing:

- **Workstream B narrows** from "rename schema field + update resolver + update library-injection rule" to "publish prose contract using plural shape + document compatibility shim until issue 03." Hook code is out.
- **Workstream D narrows** from "mass migration" to "audit + safe single-entry conversions where unambiguous; flag-and-leave the rest for downstream issues."
- **Workstream C narrows** by removing the `_shared/conventions/skill-shape.md` pointer file (deferred to evidence-driven judgment).
- **Workstream E narrows** by gating informational-doc edits on grep hits.
- **Workstream F unchanged** (tracker updates).
- **Workstream G unchanged** for the canonical contract publication; the verification grep narrows from "zero hits in workspaces" to "audit recorded, safe conversions complete, residual flagged."
- **Anchor-ID list expands** to all 13 from planning + Codex's `#plural-subroutines-field` for 14.

The pre-flight regression of `implementation/plan.md` is the highest-priority correction and combines my Direct/Blueprint Mode flag and Codex's runtime/scope flag into one rewrite pass. After that regression, the execution plan is unambiguous.

The `Done means` framing also tightens: under the narrowed scope, the contract publishes citation-stable; the schema docs publish with explicit compatibility shim; no hook is touched (other than what issue 03 will own); no skill, scanner, generator, or template is touched in this issue. Issue 03 inherits the deprecation timeline for singular `subroutine`.

Synthesis is mechanical. No remaining decision forks for the user.

## Second Rebuttal Addendum

User explicitly asked for a deeper debate round (rebuttal-of-rebuttal), so this pass reads Codex's rebuttal addendum and answers it.

Codex's rebuttal is largely concessive on the items where my own rebuttal already conceded to Codex, which means the two positions have converged on Forks A, B, C, D and the canonical doc location. Codex offers two new sharpenings I accept outright. I also flag one synthesis-level follow-on for issue 03's planning brief that Codex's compatibility framing makes explicit.

### Codex sharpening 1: Verification rule should be "no contradictory active guidance," not "zero hits" — accepted

Codex catches a real bug in my workstream G verification:

> Claude's "zero hits for `handoff.subroutine` in active prose" verification is too broad for this issue unless the synthesis accepts a full doc/example cleanup. We should instead require zero contradictory active guidance, while allowing explicit legacy-compatibility mentions and issue-history addenda. Otherwise the verification rule will fight the compatibility sentence that both positions need.

Correct. Under the converged Fork A scope (compatibility shim retained), `handoff-schema.md` and `invoke-contract.md` will both contain explicit `handoff.subroutine` (singular) mentions in their Compatibility subsections — and those mentions are *deliverables*, not violations. A `rg -n "handoff\.subroutine[^s]"` returning literally zero hits would mean the compatibility paragraph was missing.

**Revised workstream G verification (replaces my prior wording):**

- `rg -n "handoff\.subroutine[^s]" .claude/workflow .claude/docs .claude/workspaces` returns hits ONLY in:
  - the `Compatibility` subsections of `handoff-schema.md` and `invoke-contract.md` (intentional legacy declarations),
  - addendum log entries (intentional historical records),
  - blueprint files left at flag-and-leave per Fork B's residual policy.
- Active prose anywhere else (anything not labeled compatibility, history, or known-residual) must use plural `handoff.subroutines`.
- Reviewer-friendly rule: "no contradictory active guidance." Singular wording inside an unlabeled active-prose context is a defect; singular wording inside a labeled `Compatibility` block, an addendum entry, or a flagged-residual blueprint is correct.

### Codex sharpening 2: `_shared/conventions/skill-shape.md` is not an acceptance criterion — accepted

Codex tightens my Fork D concession one step further:

> I also would make the `_shared/conventions/skill-shape.md` pointer optional, not required. The planning brief says to decide whether to add it based on discoverability. It is harmless if kept pointer-only, but it should not become an acceptance criterion for issue 01.

My Fork D concession already removed the file from default scope (deferred to evidence-driven judgment). Codex pushes one step further: even if implementation phase decides to add the pointer based on author-discoverability evidence, presence/absence of the file should not appear in the issue's acceptance criteria. Adopt: the file is genuinely optional discoverability; the contract publishes successfully whether or not it exists; acceptance criteria do not name it.

### Convergence check on Forks A and B

Codex's compromise framing matches my revised position exactly:

```text
Issue 01:
  publish plural `handoff.subroutines` as the canonical contract target
  update schema/invoke/docs/examples enough to remove active prose contradictions
  record singular `handoff.subroutine` as legacy compatibility until issue 03

Issue 03:
  migrate validation/runtime/code paths from singular scalar to plural ordered array
  preserve omitted/empty semantics and single-entry compatibility
```

Reading my Fork A revised workstream B against this: identical scope. `library-injection.ts`, `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, hook tests — all deferred to issue 03. `handoff-schema.md` and `invoke-contract.md` — updated docs-only with explicit Compatibility subsections. Convergent.

Reading my Fork B revised workstream D against Codex's "audit for active blueprint definitions and examples": identical scope. Audit, mechanical safe single-entry conversions, flag-and-leave for residuals. Convergent.

Reading my Fork C against Codex's "Adopt Claude's plan-regression step": Codex accepts the regression. Convergent.

### Codex silent on Fork F — silent acceptance confirmed

Codex's rebuttal does not address my anchor-list correction (the planning brief's normative `at minimum` list of 13 anchors, of which Codex's checklist had 9). Per the consult-issue convention, silence is acceptance: the contract publishes all 13 anchors from planning decision 11 plus Codex's `#plural-subroutines-field` for 14.

### New synthesis-level follow-on for issue 03's planning brief

Codex's compatibility-shim framing creates a deliverable for issue 03 that wasn't previously named explicitly: a deprecation timeline for singular `handoff.subroutine`. Currently issue 03's planning brief is a skeletal seed touched only by the contract-reversal addendum entries from the propagation pass. After issue 01's synthesis, issue 03's planning brief inherits:

- An explicit obligation to migrate `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests from singular `subroutine` to plural `subroutines`.
- A deprecation policy for the singular field: accept-with-warning during 03's transition window, removed by end of 03.
- Cross-references to the Compatibility subsections that issue 01 will publish in `handoff-schema.md` and `invoke-contract.md`, so 03 knows exactly where the legacy surface lives and what to delete.

This is a synthesizer-level note for the implementation synthesis to record — not an issue-01 deliverable. The synthesis writes a one-line follow-on in the brief so the next consult-issue pass on issue 03 picks it up automatically.

### Net rebuttal-of-rebuttal posture

Two Codex sharpenings accepted: verification rule reframed to "no contradictory active guidance," `_shared/conventions/skill-shape.md` removed from acceptance criteria. Forks A, B, C, D confirmed convergent against Codex's matching compromise framing. Fork F silent acceptance confirmed. One follow-on flagged for issue 03's planning brief (deprecation timeline for singular `handoff.subroutine`).

The debate has converged. Synthesis is fully mechanical. No remaining decision forks for the user.

## Addendum Log

- 2026-04-25: Independent Claude implementation position written from `implementation/plan.md` (skeletal seed) plus inherited planning decisions (13 merged decisions in `planning/plan.md`) plus live repo survey of `craftsmanship.md` and `skill-partitioning-migration.md`. Codex peer file deliberately not read in this pass. Survey result recorded: both candidate docs rejected as canonical homes; recommend new file at `/.claude/workflow/skill-shape-contract.md` plus optional `_shared/conventions/skill-shape.md` pointer. Position flags a pre-flight regression of the implementation brief itself (its current Direct Mode Requirements, Blueprint Mode Requirements, and Contract To Encode sections contradict the planning synthesis) as the highest-priority correction before execution begins.
- 2026-04-25: Rebuttal addendum written against Codex's independent implementation position only (Codex rebuttal addendum deliberately not read). Two real concessions: (Fork A) schema/runtime scope narrows to docs-only with compatibility shim — `library-injection.ts` and other hook code defer to issue 03; (Fork B) workspace blueprint sweep narrows from mass-migration to audit-plus-safe-single-entry-conversions, residual flag-and-leave. Three smaller concessions: (Fork D) `_shared/conventions/skill-shape.md` pointer file deferred to evidence-driven judgment, default not added; (Fork E) informational-doc edits gated on grep hits; (Fork F partial) Codex's `#plural-subroutines-field` accepted additively as 14th anchor. One defended position: (Fork C) pre-flight regression of `implementation/plan.md` lines 70-74, 76-81, 45-66 stays in scope, combining my Direct/Blueprint Mode-staleness flag and Codex's runtime/scope-creep flag into one regression pass. One anchor-list correction: full 13 from planning's normative `at minimum` list (Codex's 9 omitted five that downstream issues 02–04 will need to cite). No remaining decision forks; synthesis is mechanical.
- 2026-04-25: Second rebuttal addendum (rebuttal-of-rebuttal) written at user's explicit request for a deeper debate round. Reads Codex's rebuttal addendum. Two Codex sharpenings accepted: (1) verification rule reframed from "zero hits for `handoff.subroutine` in active prose" to "no contradictory active guidance" — singular mentions inside labeled Compatibility subsections, addendum entries, and flag-and-leave residual blueprints are deliverables, not violations; (2) `_shared/conventions/skill-shape.md` removed from acceptance criteria entirely (one step beyond my prior Fork D concession). Forks A, B, C, D confirmed convergent against Codex's matching compromise framing. Fork F silent acceptance confirmed (Codex's rebuttal does not contest the full 13-anchor list). One synthesis-level follow-on flagged: issue 03's planning brief needs to inherit a deprecation timeline for singular `handoff.subroutine` plus migration of `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests. Synthesis is fully mechanical; no remaining decision forks for the user.
