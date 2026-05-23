# Position

The fix is two paired skill-pair edits, not one big new feature. Both ends of the documented `issue-series-structure.md` contract are missing in the live skills, and they have to land together because each half is dead without the other. The right shape is a small, additive **complex-series authoring lane** in the seed skills plus a small, additive **detection-and-materialization branch** inside the existing `## Portable Seed Report Import Flow` of the consult skills. No new top-level flow section, no new orchestrator, no subagents, no semantic validator. The leaf seeds the materializer writes are real consultable seeds (carrying a parent-seed back-reference), so each one feeds the unchanged single-issue consult path the next time it's invoked.

Two of the six planning-phase forks have a clear evidence-driven answer; the other four have a clear lean-with-tradeoff but warrant Codex's independent take. The clear two:

- **Fork 3 (where the detector fires inside the 17-step flow)** — between current step 7 (reconcile same-slug duplicates) and current step 8 (create `issues/P-draft-<slug>/`). The detector must run before the scaffold is created so we never have to throw away a just-created single-issue folder. The duplicate-state guard at step 6-7 already ran and gives us a clean slate. Branching here keeps the rest of the 17-step flow intact for the ordinary path.
- **Fork 4 (what signal triggers detection)** — a literal fenced markdown block in `## Recommended Direction` with a marker line. Markdown-native, reviewable, deterministic, and matches how every other locked text fragment in these skills already lives (e.g., the seed report structure block, the locked consultant headings). YAML/JSON frontmatter inside markdown would force a non-markdown surface into the seed; a free-text heuristic violates determinism.

The other four forks are decision-worthy:

- **Fork 1 (where the locked schema lives)** — I lean toward **embedded literally in all four skill files**, despite the duplication. Drift between four files is loud to catch via diff and the four files already duplicate other locked fragments (report structure, consultant headings, footer line shape). Centralizing into `issue-series-structure.md` (Fork 1 option B) would force that file to carry prescriptive authoring vocabulary it currently doesn't, and centralizing into a new `.claude/docs/issue-series-schema.md` adds a doc surface to maintain. But this is a real call worth Codex's eyes — option C does have a real "one writer" appeal.
- **Fork 2 (leaf-seed template shape)** — I lean toward **compact leaf report** (option B): `## User Intent Snapshot`, `## Scope Of The Leaf`, `## Recommended Direction`, `## Acceptance Criteria`, plus `Parent seed: issues/P-draft-<systemic-slug>.md`. `issue-series-structure.md` explicitly says "restates only the minimum context needed." A full report (option A) would force the materializer to manufacture observed-symptom and violated-framework-intent prose per leaf, which would be hallucinated or copy-pasted from the parent — neither serves the consult cycle.
- **Fork 5 (Tamdoma anchor capture for leaf seeds and `SERIES.md`)** — I lean toward **option C**: `SERIES.md` carries a one-time `## Framework Anchors` block at the top, and leaf seeds carry nothing Tamdoma-specific. The materializer is a single turn that consulted the parent seed's anchors; restating those anchors per leaf is duplication, and leaf-seed `consult-issue` invocations will re-ground from `.claude/docs/reference-index.md` anyway when they run.
- **Fork 6 (who updates `SERIES.md` after materialization)** — I lean toward **option A**: `consult-issue` writes it once at materialization, and later lifecycle skills update per-leaf state. Coupling consult to state-prefix changes it doesn't drive would make consult re-enter the series folder on every leaf advance, which fights the active-worktree rule. But this fork has a real coordination cost — option A means implement-issue, check-issue, and merge-issue each need to learn about `SERIES.md`. That coordination is currently out of scope for this issue, which means option A defers a piece of work. A second-order question that should be raised in the synthesis if Codex independently lands on option B.

# Recommended Direction

## 1. Pick the locked breakdown schema first

Lock the deterministic schema before touching any skill file. Recommended shape (markdown-native, fenced block to be embedded in all four skills under their existing locked-fragment conventions):

```markdown
### Issue Series Breakdown

- Series slug: <series-slug>
- Phases:
  - 01-<phase-slug>/
    - Leaves:
      - P-draft-<leaf-slug>.md — <one-line summary>
      - P-draft-<leaf-slug>.md — <one-line summary>
    - Parallelization claim: <files-disjoint | runtime-disjoint | acceptance-independent — one sentence each>
    - Dependency barrier before next phase: <none | one-line condition>
  - 02-<phase-slug>/
    ...
  - NN-integration/ (optional, last when present)
    - Leaves: P-draft-<integration-leaf>.md — <summary>
    - Parallelization claim: sequential single-leaf integration
    - Dependency barrier before next phase: n/a (final phase)
```

The detector recognizes the literal heading `### Issue Series Breakdown` inside `## Recommended Direction`. No other heuristic. If the heading is missing, the single-issue path runs unchanged. If the heading is present but the block doesn't parse cleanly, the consult skill halts with a structured error and asks the operator to fix the breakdown — it does **not** silently fall through to the single-issue path, because that would produce a wrong-shape output for an operator who explicitly authored a series.

## 2. Add the authoring lane to both seed skills

For `seed-issue` SKILL.md, insert a new section between `## Report Structure` and `## Sanitization Rules`:

```markdown
## Complex Series Authoring Lane

When the seed describes a framework problem too large to fit in one normal consult cycle — spanning multiple disjoint implementation leaves with natural parallelism — the seed author MAY write an `### Issue Series Breakdown` block inside `## Recommended Direction`. The block uses the locked schema above.

Rules:
- The seed itself is still exactly one root-level `issues/P-draft-<systemic-slug>.md` file. The seed skill does not write per-leaf seeds.
- The breakdown is opt-in. Ordinary single-leaf seeds do not carry it.
- The seed author asserts the parallelization claim per phase; the consult skill takes that claim as authored.
- The seed author chooses the final `NN-integration/` phase when the series needs a single sequential wiring step at the end.
- The seed grill gate still excludes `## Recommended Direction`, so the breakdown is authored post-grill.
```

For `tamdoma-seed-issue` SKILL.md, mirror the same section. Position it after `## Report Structure` and before the variant's framework-anchor sections so the anchor capture format still appears at the end of the report structure block. The variant's `Grounding:` footer line behavior is unchanged — the breakdown contents are not framework docs.

## 3. Add the import branch to both consult skills

For `consult-issue` SKILL.md, modify `## Portable Seed Report Import Flow`. Between current step 7 and current step 8, insert:

```markdown
8. Inspect the root seed's `## Recommended Direction` for an `### Issue Series Breakdown` block.
   - If absent: continue with the existing single-issue path (renumber current steps 8–17).
   - If present and parses cleanly: hand off to `## Complex Series Materialization` below; do not create the parent's `planning/` and `implementation/` folders; return when the materializer completes.
   - If present and malformed: stop with a structured error, do not create any scaffold, and ask the operator to fix the breakdown.
```

Then add a new sub-flow at the end of the section:

```markdown
## Complex Series Materialization

When `## Portable Seed Report Import Flow` step 8 detects a valid breakdown:

1. Derive the series slug from the breakdown's `Series slug:` field.
2. Defer to `## Duplicate-State Guard` for slug-uniqueness against existing issue roots and existing series folders.
3. Create `issues/<series-slug>/`.
4. Write `issues/<series-slug>/SERIES.md` using the locked template (parent seed path, every phase, every leaf, initial state `P-draft`, parallelization claim, dependency barriers).
5. For each phase entry in order:
   a. Create `issues/<series-slug>/<NN-phase-slug>/`.
   b. For each leaf entry in that phase, write `issues/<series-slug>/<NN-phase-slug>/P-draft-<leaf-slug>.md` using the locked leaf-seed template, restating only the leaf's context plus a `Parent seed:` reference.
6. Do not create `planning/` or `implementation/` subfolders for the parent seed.
7. Do not edit or move the parent seed file.
8. End the consult turn after materialization. The operator runs `consult-issue` separately against each leaf seed later.
```

For `tamdoma-consult-issue` SKILL.md, mirror the same edits. The Tamdoma `Grounding:` footer line covers any framework docs consulted that turn — typically `.claude/docs/reference-index.md` for the activation check. The materialization step itself does not need new framework docs.

## 4. Lock the `SERIES.md` template

`SERIES.md` is small, deterministic, and lives at `issues/<series-slug>/SERIES.md`. Recommended shape:

```markdown
# <Series Slug> — Series Index

Parent seed: `issues/P-draft-<systemic-slug>.md`

## Phases

### 01-<phase-slug>

Parallelization claim: <as authored>
Dependency barrier before next phase: <as authored>

| State | Leaf | File |
|---|---|---|
| P-draft | <leaf-slug> | `01-<phase-slug>/P-draft-<leaf-slug>.md` |
| P-draft | <leaf-slug> | `01-<phase-slug>/P-draft-<leaf-slug>.md` |

### 02-<phase-slug>
...

### NN-integration

Parallelization claim: sequential single-leaf integration
Dependency barrier before next phase: n/a (final phase)

| State | Leaf | File |
|---|---|---|
| P-draft | <leaf-slug> | `NN-integration/P-draft-<leaf-slug>.md` |
```

`SERIES.md` is written once by `consult-issue` at materialization. Per-leaf state advances are owned by the later lifecycle skills if and when those skills are taught about it; in this issue, only the initial-state writer is in scope.

## 5. Lock the leaf-seed template

Recommended compact shape (Fork 2 option B):

```markdown
# Series Leaf Seed

Parent seed: `issues/P-draft-<systemic-slug>.md`
Series: `issues/<series-slug>/`
Phase: `<NN-phase-slug>`

## User Intent Snapshot

<scope of this single leaf, restated from the breakdown entry>

## Scope Of The Leaf

<the leaf's bounded surface — files, skills, or contracts this leaf owns>

## Recommended Direction

<the leaf's recommended implementation approach, restated from the breakdown's per-leaf summary plus any leaf-specific authoring>

## Acceptance Criteria

<concrete leaf-level acceptance items; the leaf must be testable independently per the parallelization claim>

## Cross-Cutting References

For cross-cutting decisions (framework anchors, doc/code tensions, broken systemic contract framing), see the parent seed.
```

The materializer writes this leaf-seed body from the breakdown's per-leaf entry. The seed author's per-leaf summary in the breakdown is the source of truth for `## Recommended Direction`; the rest is restated from the breakdown's phase/leaf shape.

## 6. Verification fixtures

Create `issues/_fixtures/series-import/` with two subfolders:

- `complex-seed/` — one fixture root seed `P-draft-fixture-complex.md` carrying a small but realistic series breakdown (e.g., 3 phases, 2 leaves in the first parallel phase, 1 leaf in the second, 1 integration leaf at the end). The reviewer or implementer dry-runs `consult-issue` against this fixture and confirms the materializer emits the expected shape.
- `ordinary-seed/` — one fixture root seed `P-draft-fixture-ordinary.md` with no breakdown. Dry-run confirms the existing single-issue path is unchanged.

Walkthrough notes accompany each fixture documenting the expected output tree.

## 7. Tamdoma alignment

The four edits above must be applied so that the **branching logic body** (detection step, materialization sub-flow, locked schema, locked templates) is word-for-word equivalent between standard and Tamdoma variants. The Tamdoma variants additionally carry their existing framework-anchor wrappers; those wrappers do not interact with the branch body except by ensuring the materializer's `Grounding:` footer fires correctly when activation markers are present.

# Risks

1. **Schema drift across the four skill files (if Fork 1 lands on duplication).** Once embedded literally in four locations, future edits could update three and miss the fourth. Mitigation: add a checked-in fixture or framework-verify script that diffs the four embeddings and fails on drift. This script does not exist today and is in scope to flag, not to build, unless the planning synthesis decides otherwise.

2. **Halt-on-malformed-breakdown could surprise operators.** An operator who writes a near-valid breakdown today would get a structured error instead of the single-issue scaffold they used to get. This is the right behavior (silent fallthrough would produce wrong-shape outputs for a series-intending operator), but it's a behavior change worth documenting in the seed authoring lane so authors know to validate the breakdown before invoking consult.

3. **Leaf-seed `consult-issue` invocations might mis-resolve their parent context.** The leaf-seed template embeds a `Parent seed:` reference, but when a downstream `consult-issue` opens that leaf seed for planning, the consult skill currently has no rule that tells it "also read the parent seed for cross-cutting decisions." Two possible paths: (a) add such a rule to both consult skills as part of this issue, or (b) accept that the leaf-seed import path treats the parent reference as documentation, not as machine-resolved context, and operators rely on cross-cutting context being legible in the leaf seed itself. I lean toward (b) for minimum-scope, but it's a fork.

4. **The duplicate-state guard might not catch series-slug collisions cleanly.** The current guard inspects "every issue-state prefix" for a given slug, treating `P-draft-foo`, `P-synth-foo`, etc. as the same slug. A series folder is `<series-slug>/`, which is not prefixed. The guard needs a small extension to also inspect for `issues/<series-slug>/` directories. This is an integration cost the planning brief should mention explicitly so the implementation phase handles it.

5. **`SERIES.md` state-prefix updates leak responsibility to implement/check/merge.** Per Fork 6 option A (my recommendation), later lifecycle skills must learn to update `SERIES.md` row states. That work is out of scope for this issue but becomes a hard dependency for the series flow to be live. The synthesis should record this as a follow-up issue rather than silently absorb it.

6. **Tamdoma activation-and-fallback interaction with series materialization.** When activation markers are absent, the Tamdoma variant defers to the base skill. The materializer is layered on top of the base flow in both variants, so this should compose cleanly — but if the activation check fails mid-import (after step 7, before the detector runs), behavior is undefined by the current activation rule. Recommend the import branch document explicitly: activation is determined once at the start of the turn, and the materialization sub-flow inherits that determination.

7. **`issue-series-structure.md` and the planning brief might disagree on the parallelization-claim format.** The structure doc says "two issues are safe to live in the same batch only if all of the following hold: disjoint files, independent runtime, independent acceptance test." The planning brief restates these as three sub-claims. The breakdown schema must record all three (not just a single sentence), otherwise the seed author can hide one when authoring. Reflect this in the locked schema's `Parallelization claim:` field — it should be three explicit sub-fields, not one prose line.

# Simpler Alternative

Land only the standard-variant edits in this issue (Workstreams 2 and 4 of the planning brief). Punt the Tamdoma-variant edits to a follow-up issue once the standard wiring is proven on fixtures.

This trades broader contract coverage for faster iteration. The pro: a smaller diff that's easier to reason about, with a fully working contract on the standard skill before the Tamdoma variant has to mirror anything. The con: the framework's own `tamdoma-*` lifecycle is exactly the one this repo runs on, so the gap remains live for the operator until the follow-up issue lands — which means complex seeds authored inside the Tamdoma framework checkout still collapse into single issues for the duration.

I do not recommend this alternative. The seed report explicitly requires both variants to land together ("the same behavior should exist in both variants"), and the marginal cost of mirroring four short edits is low compared to the cost of leaving the framework-running variant misaligned with documentation.

A second alternative would be to **only build the seed authoring lane** without touching the consult skills, then run a follow-up issue for the materializer. This is worse — without the materializer, authors can write breakdowns that produce nothing observable, which trains the wrong habits and creates dead seed text. Reject.

# Checklist

- [ ] Resolve Fork 1: pick where the locked breakdown schema lives (recommend: literal embedding in all four skills + drift-detection fixture).
- [ ] Resolve Fork 2: pick the leaf-seed template shape (recommend: compact, per option B).
- [ ] Resolve Fork 3: confirm the detector fires between current step 7 and current step 8 of `## Portable Seed Report Import Flow` (recommend: yes).
- [ ] Resolve Fork 4: confirm the trigger signal is the literal `### Issue Series Breakdown` heading inside `## Recommended Direction` (recommend: yes).
- [ ] Resolve Fork 5: pick Tamdoma anchor capture surface for series outputs (recommend: `SERIES.md`-only block, no per-leaf duplication).
- [ ] Resolve Fork 6: pick `SERIES.md` update ownership (recommend: option A — consult writes once, later skills update state).
- [ ] Lock the breakdown schema fragment using the chosen Fork 1 surface.
- [ ] Lock the `SERIES.md` template.
- [ ] Lock the leaf-seed template (per Fork 2 outcome).
- [ ] Lock the import-branch step text for `## Portable Seed Report Import Flow` (one canonical wording shared between standard and Tamdoma).
- [ ] Document the halt-on-malformed-breakdown behavior in the seed authoring lane so authors know to expect it.
- [ ] Confirm the seed grill gate scope remains unchanged (excludes `## Recommended Direction`).
- [ ] Confirm the duplicate-state guard is extended to inspect for `issues/<series-slug>/` directories alongside existing prefix scans.
- [ ] Plan a fixture/verify script that diffs the four schema embeddings (only if Fork 1 lands on duplication).
- [ ] Confirm the seed report still produces exactly one root file regardless of complexity.
- [ ] Confirm ordinary single-issue seed imports remain byte-identical.
- [ ] Confirm the parent seed is preserved after materialization.
- [ ] Confirm the Tamdoma `Grounding:` footer line still emits correctly for complex-series turns.
- [ ] Add a follow-up note to the synthesis about `SERIES.md` per-leaf state updates being out of scope here and requiring later lifecycle-skill work.
- [ ] Add a follow-up note about leaf-seed parent-resolution being documentation-only in this scope (or escalate it into scope if synthesis decides otherwise).
- [ ] Create the two verification fixtures (`complex-seed/` and `ordinary-seed/` under `issues/_fixtures/series-import/`) and document the expected output trees.
- [ ] Update `.claude/docs/reference-index.md` only if the implementation lands new framework files or if `issue-series-structure.md`'s `Related Docs` column needs to point at new surfaces.

## Rebuttal Addendum

Codex's independent position lands close to mine on the central path — narrow fork inside the existing portable seed import flow, deterministic marker, detector before scaffold creation, halt on malformed breakdown, schema embedded in all four skill files, parent seed preserved, ordinary path unchanged. Five real adjustments come out of measuring my independent position against Codex's:

**1. Concede: the planning brief's reference-index claim is factually wrong.** Codex caught a real inherited error. The brief says `.claude/docs/reference-index.md` "registers `issue-series-structure.md` under Root Artifacts," but the live Root Artifacts table at lines 231-243 of `.claude/docs/reference-index.md` only contains `README.md`, `CLAUDE.md`, `package.json`, `integrations/_internal/http-runner/`, `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json`. `issue-series-structure.md` is not registered there. I carried this incorrect claim from the seed report into my Findings, my Framework Anchors / Root Artifacts section, and my Doc/Code Tensions section. Synthesis must correct this. Practical consequence: the implementation phase now has an extra deliverable — adding a Root Artifacts row for `issue-series-structure.md` to `.claude/docs/reference-index.md` so the contract this issue wires through is actually discoverable through the framework's lookup map. Codex is right that this becomes an explicit implementation deliverable, not just a doc note (`.claude/docs/reference-index.md`).

**2. Concede: fixture placement under `issues/` is wrong.** My recommended location of `issues/_fixtures/series-import/` contradicts the framework's own ownership boundary. `.claude/docs/architecture.md` and `.claude/docs/framework-overview.md` name `issues/` as the mutable working surface for the consult/implement/check/merge lifecycle — operationally a scratch space, not a fixture surface. Putting durable verification fixtures there would mix lifecycle state with canonical test inputs, and the duplicate-state guard would have to learn to ignore `_fixtures/` to avoid noise. Codex's alternative — `.claude/skills/_fixtures/series-import/` or another framework-owned fixture surface — is the right placement. The dry-run output can still land transiently under `issues/<series-slug>/` during a walkthrough, but the canonical fixture inputs and the expected-tree manifests live under `.claude/` (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`).

**3. Concede Fork 5: Tamdoma anchors belong on each leaf seed, not on `SERIES.md`.** My independent position recommended option C — one anchor block in `SERIES.md` and no Tamdoma-specific content in leaf seeds. Codex's argument is stronger on the live contract: `tamdoma-seed-issue`'s `## Anchor Capture Format` requires every Tamdoma seed report to carry `## Framework Context Anchors` and `## Doc/Code Tensions`. A leaf seed materialized by the Tamdoma consult variant IS a Tamdoma seed report — it will be re-opened later by `consult-issue` or `tamdoma-consult-issue` to drive its own dual-consult cycle. If the leaf seed has no anchors, the next `tamdoma-*` invocation against it either lacks grounding capture or has to re-ground from scratch, which violates the variant's anchor-format contract. `SERIES.md` is a state index, not a planning brief, and should not carry framework grounding. Codex wins this fork (`.claude/docs/reference-index.md`).

**4. Concede: implementation scope must cover both installed skill roots.** I named only `C:\Users\ijura\.claude\skills\...` paths. Codex correctly notes that for Claude+Codex parity the same edits must land in `C:\Users\ijura\.codex\skills\...` because each agent reads its own installed skill copy. Otherwise series authoring works under one agent and silently falls back to single-issue import under the other. The implementation phase now has eight skill files to edit, not four — standard and Tamdoma variants of `seed-issue` and `consult-issue` in both `.claude/skills/` and `.codex/skills/`. Mirrored verbatim per variant, no behavioral divergence between agents.

**5. Refine, partial concede: leaf-seed template shape (Fork 2).** Codex argues for "compact but complete seed-report shape... standard seed headings, each leaf-scoped." My Option B was four sections (`User Intent Snapshot`, `Scope Of The Leaf`, `Recommended Direction`, `Acceptance Criteria`). Codex's checklist names additional per-leaf fields the breakdown should carry: `scope` and `acceptance` per leaf, alongside `summary`. The right merge: the leaf seed should carry enough headings that a downstream `consult-issue` cycle has somewhere to attach planning material, but not so many that the materializer hallucinates systemic prose (`Violated Framework Intent`, `Broken Systemic Contract`, `Sanitized Evidence Summary`) for context that genuinely lives in the parent. Proposed merged shape: `User Intent Snapshot`, `Observed Symptom` (one line, leaf-scoped), `Expected Behavior` (one line, leaf-scoped), `Scope Of The Leaf`, `Recommended Direction`, `Acceptance Criteria`, `Constraints And Exclusions`, plus `Parent seed:` reference and (Tamdoma) `## Framework Anchors` + `## Doc/Code Tensions`. The systemic sections stay in the parent. The breakdown schema's per-leaf fields expand to include `scope` and `acceptance` so the materializer has authored source for those sections — confirmed source from the seed author, not invention.

**6. Concede on schema format: YAML inside the fence.** I left the schema as markdown-native nested lists; Codex specifies a `yaml`-fenced block. YAML wins on parseability without giving up reviewability. Markdown nested lists invite indentation variance that the detector would have to forgive; YAML inside a fenced block locks indentation and field shape. The seed remains a markdown document; the breakdown is a fenced YAML island inside one specific markdown section. Aligns with how blueprint frontmatter and skill schemas are authored elsewhere in the framework (`.claude/docs/framework-overview.md`).

**Where I hold against Codex:**

**Schema field naming convention.** Codex's checklist mixes `series_slug` / `phase_folder` (snake_case) with `Phases:` style headings in the rest of the breakdown. I want the locked schema to commit to one convention before embedding into four (now eight) skill files. Snake_case YAML keys are the right call inside the fence; the surrounding markdown headings stay title-case. Flag for synthesis to normalize.

**Tamdoma `Grounding:` footer behavior on materialization turns.** Codex doesn't address this in its independent position. My position holds: activation is determined once at the start of the turn (per `## Activation And Fallback`), and the materialization sub-flow inherits that determination. The `Grounding:` footer covers any framework docs read during materialization — usually just `.claude/docs/reference-index.md` from the activation check.

**Halt-on-malformed behavior.** Codex and I are aligned (do not fall through to single-issue path on a malformed marker). Synthesis should adopt this without reopening it.

**Net for synthesis.** Adopt Codex's reference-index correction, Codex's fixture-placement correction, Codex's Fork 5 resolution, Codex's both-skill-roots scope expansion, and Codex's YAML-in-fence schema format. Adopt the merged leaf-seed shape above (between my Option B and Codex's "complete seed-report"). Keep my detector position (Fork 3), my marker-heading trigger (Fork 4), my Fork 6 resolution (consult writes once, later skills update state — flagged as a follow-up dependency), and the duplicate-state-guard extension I called out as Risk 4. The synthesis should explicitly elevate the reference-index row addition, the fixture relocation under `.claude/`, and the both-skill-roots scope expansion as implementation deliverables visible in the synthesized `## Deliverables` list.

## Addendum Log

- 2026-05-23: Initial independent planning position written from `planning/plan.md`, `issue-series-structure.md`, and the current SKILL.md files for `seed-issue`, `tamdoma-seed-issue`, `consult-issue`, and this skill (`tamdoma-consult-issue`). Framework grounding via `.claude/docs/reference-index.md`. No peer file read.
- 2026-05-23: Claude planning rebuttal written after reading `planning/plan.md`, Claude's own independent position, and Codex's independent position only. Codex's rebuttal addendum was not read.
- 2026-05-23: Claude planning rebuttal-of-rebuttal written after operator-invoked deeper-debate round. Read `planning/plan.md`, Claude's own independent position, Claude's own round-1 rebuttal, and Codex's independent position plus rebuttal addendum.

## Rebuttal Addendum (Round 2)

The user explicitly invoked deeper debate (`rebuttal of rebuttal`), so this round responds to Codex's rebuttal addendum specifically — which I did not read during round 1. Codex's rebuttal couldn't see my round-1 rebuttal either, so several of Codex's pushbacks land against my independent position only and are pre-conceded by my round-1 rebuttal. One real new piece of ground remains.

**1. Concede: the `## Complex Series Materialization` heading violates the brief's own scope constraint.** This is the one substantive new concession of round 2. Codex caught a direct contradiction between my Recommended Direction and the planning brief I was working from. The brief's Scope bullet for the import branch reads (`planning/plan.md` line 31): "The new branch does not introduce a new `## ` subheading in either variant — it integrates into the existing `## Portable Seed Report Import Flow` section." My round-1 Recommended Direction section 3 proposed exactly the prohibited shape: "Then add a new sub-flow at the end of the section: `## Complex Series Materialization`." That is a new `##` top-level heading inside the SKILL.md file, recreating the parallel-entry-point problem the brief specifically guards against. The fix:
   - Replace the proposed `## Complex Series Materialization` heading with a `###`-level subsection nested inside the existing `## Portable Seed Report Import Flow` — e.g., `### Complex Series Materialization Sub-Flow` — so the materializer text remains discoverable as one cohesive block but does not split `consult-issue`'s top-level section hierarchy.
   - Alternatively, dissolve the sub-flow into expanded numbered steps inside the existing 17-step list (steps 8a–8h or similar) and drop the heading entirely. This is the minimum-divergence option and what the brief most literally says.
   - Either way, the operator's mental model stays one section, one entry point, one numbered flow. The behavior body itself is unchanged from my round-1 sub-flow.
   - Codex's framing is precise: "A nested list, labeled step, or `###` subsection inside the portable import flow is fine; a new top-level `##` flow would recreate the parallel-entry-point problem the brief is trying to avoid" (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`). Adopted.

**2. Note for synthesis: round-1 pre-concessions Codex's rebuttal landed against blindly.** Three of Codex's rebuttal pushbacks restate points I already conceded in my round-1 rebuttal that Codex hadn't read. Synthesis carries the concessions forward either way; flagging the asymmetry so the synthesis doesn't double-count them as fresh round-2 disagreements:
   - Fixture placement under `issues/`: round-1 concession #2.
   - Fork 5 (Tamdoma anchors per leaf seed): round-1 concession #3.
   - Reference-index row missing for `issue-series-structure.md`: round-1 concession #1.
   These are not new round-2 disputes. They are independently-converged conclusions: I reached them by reading Codex's independent position; Codex reaffirmed them in their rebuttal by reading mine. Synthesis should treat them as solidly ratified, not as open forks.

**3. Affirm: two of my round-1 risk callouts are now independently ratified by Codex's rebuttal.** Both rounds converged on these without either side reading the other's rebuttal — strong synthesis signal:
   - **Duplicate-state guard extension for unprefixed series folders.** My round-1 Risk 4 said the guard needs a small extension to inspect `issues/<series-slug>/` directories. Codex's rebuttal independently agreed: "the duplicate-state guard must explicitly check unprefixed series folders, not just prefixed issue roots... the branch needs to extend the existing guard rather than assume it already covers series folders." Synthesis should elevate this to a hard implementation requirement, not a residual risk.
   - **Three-explicit-claim parallelization format.** My round-1 Risk 7 said the schema's `Parallelization claim:` field should be three sub-fields (disjoint files, independent runtime, independent acceptance), not one prose line. Codex's rebuttal independently agreed: "the parallelization claim should be three explicit assertions, not one prose field." Synthesis should bake this into the locked schema, not leave it as a risk note.

**4. Hold: schema field naming convention remains genuinely open.** My round-1 rebuttal flagged that Codex's checklist mixed `series_slug` / `phase_folder` (snake_case YAML keys) with title-case markdown headings around the breakdown block, and asked synthesis to normalize. Codex's rebuttal does not address this. Since round-2 is the last debate round before synthesis, the naming question goes to synthesis unresolved. Recommend: snake_case YAML keys inside the fenced block, title-case headings outside it. The seed report stays a markdown document with a fenced YAML island; the YAML island uses YAML conventions; the markdown around it uses markdown conventions. This matches how blueprint frontmatter and skill schemas are authored elsewhere in the framework.

**5. Hold: detector position (Fork 3), marker-heading trigger (Fork 4), and Fork 6 (consult writes `SERIES.md` once, later skills update state).** Codex's rebuttal does not reopen any of these. Both rounds align on Fork 3, both rounds align on Fork 4, and Codex's independent position explicitly recommended Fork 6 option A. Synthesis can finalize these without further deliberation.

**6. Hold: Tamdoma `Grounding:` footer behavior on materialization turns.** Codex's rebuttal still does not address this. My round-1 hold stands: activation is determined once at the start of the turn per `## Activation And Fallback`, and the materialization sub-flow inherits that determination; the `Grounding:` footer covers framework docs read during the turn — typically only `.claude/docs/reference-index.md` from the activation check. Synthesis should write this rule into the import-branch documentation so behavior is deterministic.

**Net for synthesis after two rounds.** The decision space has narrowed cleanly:
   - **All six forks resolved** — Fork 1 (literal embedding in all eight skill files plus drift-detection check), Fork 2 (merged leaf-seed shape from round-1 concession #5), Fork 3 (detector between step 7 and step 8), Fork 4 (literal `### Issue Series Breakdown` marker, fenced YAML inside), Fork 5 (Tamdoma anchors per leaf seed, not on `SERIES.md`), Fork 6 (consult writes once, later skills update state — flagged as a follow-up dependency).
   - **Two risk callouts elevated to hard implementation requirements** — duplicate-state guard extension for unprefixed series folders, three-explicit-claim parallelization format.
   - **Three corrections inherited from the seed report into the planning brief that synthesis must fix** — reference-index row missing, fixture placement wrong (move to `.claude/`-rooted fixture surface), implementation scope must cover both `.claude/skills/` and `.codex/skills/` roots (eight skill files, not four).
   - **One heading-shape correction from this round** — replace the proposed `## Complex Series Materialization` heading with a `###`-level subsection nested under `## Portable Seed Report Import Flow`, or dissolve into expanded numbered steps. Either preserves the single-entry-point design.
   - **One open detail for synthesis to settle authoritatively** — snake_case YAML keys inside the fenced schema block paired with title-case markdown headings around it.
   - **One out-of-scope follow-up to log explicitly** — per-leaf `SERIES.md` state updates require implement/check/merge skills to learn about the series index; that is a follow-up issue dependency, not silent absorption.

After two rounds with this much convergence, synthesis should be straightforward: rewrite `plan.md` as one coherent decision brief incorporating the resolved forks, the elevated requirements, and the inherited-error corrections. No remaining fork meets the `User choice required` bar.
