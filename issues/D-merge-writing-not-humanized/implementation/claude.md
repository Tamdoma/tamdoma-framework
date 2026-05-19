# Position

The planning decision is implementation-ready as-is on substance, but two points in the planning brief need fixing at execution time and three exact-text decisions need to be committed before any file is touched.

The execution should land as one atomic commit with six file groups in dependency order: (1) the new reconciliation library, (2) `_principles/principles-write.md`, (3) `write-content/SKILL.md`, (4) the 16 unit subroutines, (5) `subroutines/batch/batch-writer.md`, (6) `.claude/docs/reference-index.md`. Verification runs `bun run hooks:verify` (`.claude/workflow/orchestrator.md`) plus a Grep fixture pass across the 16 unit files to confirm zero drift. No staged-rollout, no feature-flag — the framework files are read at Task spawn time and a partial commit would leave the writer in an inconsistent state.

Two corrections to the planning brief before any edit lands:

1. **Version source.** Planning says the batch log's `humanizer_contract_version` is "sourced from `humanizer-contract/INDEX.md` frontmatter". `INDEX.md` has no frontmatter — it opens with `# Humanizer Contract Index` and goes straight to the rules table (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`). The actual version `2.5.1` lives in `humanizer-contract/SKILL.md` frontmatter (`.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`). The implementation reads `SKILL.md` for the version string even though `INDEX.md` remains the bound contract surface for at-draft composition. One-line fix in the batch-writer edit; no planning re-debate needed.
2. **Step location for the batch-writer change.** Planning says "Step 5 gains one field". The live file puts the `batch_summary` YAML data structure inside Step 4 "Compute Batch Results" at line 184-196 and the markdown log block inside Step 5 "Write Batch Summary to Log" at line 204-225 (`.claude/skills/write-content/subroutines/batch/batch-writer.md`). The new field has to land in both places — the YAML at Step 4 (the data the writer constructs) AND the markdown summary at Step 5 (the rendered log). One field, two touches.

Three exact-text decisions the implementation pass commits to:

1. **Step 3 informational line** in every unit subroutine, placed after the existing `kit/contracts.md` block: ``From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.`` One sentence, no path noise, names both bound surfaces, references the writer's actual action (compose).
2. **Step 9a mechanical-check line** in every unit subroutine, placed immediately after the existing `Apply structure/paragraph-validation with fix_mode: true` instruction: ``Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.`` Three sentences; mirrors the existing inline-citation style for `structure/paragraph-validation`; names the two-tier severity model without paraphrasing the cumulative-signals caveat.
3. **The `principles-write.md` new section** is additive and lands at the bottom as a sixth section titled `## Avoid AI-tells at draft time`. The five existing principles are untouched. The new section names the eleven rule_ids from `INDEX.md`, separates hard-fail rules (chatbot-artifacts, knowledge-cutoff) from density-capped rules (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells), and ends with the composition order: contracts first, brand voice underneath. The principles file is auto-injected by `library-injection.ts` lines 229-245 based on the skill prefix `write` so every `write-content` spawn loads the updated section without any frontmatter edit (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`).

# Recommended Direction

## Resolver path verification before any frontmatter change

Before touching `write-content/SKILL.md`, verify the resolver path mechanically. `library-injection.ts` line 47-59 implements `loadLibraryByPath(skillPath, libPath)` as `path.join(skillDir, libPath)` where `skillDir = path.dirname(skillPath)` resolves to `.claude/skills/write-content/`. For the new entry `path: ../_shared/libraries/humanizer-contract/INDEX.md`, `path.join` resolves to `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` which is the live file (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`). The resolver therefore accepts the planned path on the filesystem side.

There is a second resolution layer at line 165-176 — `getSkillLibraries(skillName, { loadContent: true, defaultLoadOnly: true })` — which goes through the skill registry, not directly through `loadLibraryByPath`. The skill registry behavior for relative-escape paths is not inspected in this hook file. The verification step: run `bun run hooks:verify` after the frontmatter edit and confirm the `library-injection` rule emits a `library-injected` notice naming the humanizer library, not a `library-injection-missing` block (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` lines 253-260).

If `getSkillLibraries` rejects the relative-escape path, the fallback is a one-line transclusion stub at `.claude/skills/write-content/libraries/humanizer-contract.md` whose entire content is one Markdown reference pointing to the canonical shared library. No rule prose is copied; the stub exists only to give the resolver a skill-local path that ultimately injects the canonical content. The `libraries.required` entry then points at `libraries/humanizer-contract.md` (skill-local) instead of `../_shared/libraries/humanizer-contract/INDEX.md` (relative-escape).

This verification step costs one minute and removes one of the load-bearing planning risks. Do it first.

## Atomic-commit ordering

The order matters because each later edit cites surfaces created or extended by earlier edits.

1. **Create `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`** with the six concrete carve-outs, the cumulative-signals caveat quoted verbatim from `INDEX.md` lines 137-138, and the version pair (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`). Prose-only for v1.
2. **Update `.claude/skills/_principles/principles-write.md`** with the new `## Avoid AI-tells at draft time` section. Existing five principles untouched.
3. **Update `.claude/skills/write-content/SKILL.md`** frontmatter `libraries.required` (add two entries, both with `default_load: true`), body Step 2 (name all three bound libraries), body Step 4 (split into 4a SEO / 4b Humanizer with one preceding paragraph naming the reconciliation file), Validation Checklist Content Quality (add humanizer pass-1 rule-id checks), and Quality Criteria Strong/Weak content lists.
4. **Update all 16 unit subroutines under `subroutines/units/*.md`** with the exact Step 3 line and the exact Step 9a line specified in `# Position` above. Uniform shape across all 16 files; a Grep fixture confirms zero drift before commit.
5. **Update `subroutines/batch/batch-writer.md`** Step 4 `batch_summary` YAML block (line 184-196) and Step 5 markdown log block (line 204-225) to include `humanizer_contract_version`, sourced from `humanizer-contract/SKILL.md` frontmatter `version` field, not `INDEX.md`.
6. **Update `.claude/docs/reference-index.md`**: extend `write-content/` row's `Related Docs` column to add `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`; extend the `_principles/principles-write.md` row's `Related Docs` to add `.claude/skills/_shared/libraries/humanizer-contract/`. The current `write-content/` row reads ``| `.claude/skills/write-content/` | Writes website copy for local, national, and ecommerce scopes. | `.claude/skills/_shared/subroutines/targeted/apply-change.md` |`` (`.claude/docs/reference-index.md` line 62), so the Related Docs cell extends with semicolon-separated entries matching the format used by sibling rows.

## Schema-enforced default_load on all three entries

`library-injection.ts` line 155-163 fails the spawn if any `libraries.required` entry in a `legacy_full` skill is missing `default_load: true`. `write-content/SKILL.md` is `context_loading.mode: legacy_full` at line 147-148 (`.claude/skills/write-content/SKILL.md`). The existing `seo-conversion-blueprint.md` entry, the new humanizer-contract entry, and the new reconciliation entry must ALL declare `default_load: true`. Final frontmatter shape:

```yaml
libraries:
  required:
    - path: libraries/seo-conversion-blueprint.md
      default_load: true
    - path: ../_shared/libraries/humanizer-contract/INDEX.md
      default_load: true
    - path: libraries/humanizer-seo-reconciliation.md
      default_load: true
```

A failed-closed hook is the verification signal: if the path or `default_load` shape is wrong, `bun run hooks:verify` blocks with a clear message before any consumer ever spawns the skill.

## Reconciliation file shape (prose v1)

The reconciliation file at `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` is approximately 60-80 lines of markdown, structured as:

```markdown
# Humanizer ↔ SEO Conversion Blueprint Reconciliation

This file documents how to compose `_shared/libraries/humanizer-contract/`
(at `INDEX.md` v2.5.1) with `libraries/seo-conversion-blueprint.md` v6.0
at draft time inside `write-content`. Both contracts are bound through
`libraries.required: default_load: true`. This file resolves the six
concrete conflict points between them.

Library versions pinned: humanizer-contract@2.5.1, seo-conversion-blueprint@6.0.

## Cumulative-signals caveat (quoted verbatim from humanizer-contract/INDEX.md)

> No single rule in this contract is dispositive on its own. Em dashes alone
> are not proof of AI. Banned vocabulary alone is not proof. The contract
> works on cumulative signals, which is why thresholds are density-based
> rather than binary. The kit must store this caveat verbatim so future
> maintainers do not turn a probabilistic checklist into a brittle banlist.

## Carve-outs

### 1. Rule-of-three (humanizer §10) vs SEO §2 semantic clustering
[Two paragraphs: conflict definition + resolution rule.]

### 2. Significance-inflation (humanizer §1, §7) vs SEO §5 entity anchoring
[Two paragraphs.]

### 3. Signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs
[Two paragraphs.]

### 4. Copula avoidance (humanizer §8) vs SEO §3 SPO Integrity
[Two paragraphs.]

### 5. Hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds
[Two paragraphs.]

### 6. Em-dash density (humanizer §14) vs SEO blueprint authorial emphasis
[Two paragraphs.]

## Composition order

Contracts first (SEO blueprint + humanizer-contract), brand voice underneath.
Brand voice can influence specific local choices inside pass-1 density-capped
rules (which adjective, which sentence break, which hyphen to drop) but cannot
override pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) and
cannot exempt a section from cumulative-signals thresholds. See
`_principles/principles-write.md §Avoid AI-tells at draft time` for the
two-tier severity distinction.
```

The bracketed prose paragraphs are placeholders for the actual carve-out text — those land during the file write. The structural shape above is what the implementation commits to.

# Risks

1. **Skill registry rejecting the relative-escape path.** `loadLibraryByPath` handles `path.join` of `../_shared/...` correctly on the filesystem side. But `getSkillLibraries` at line 165-176 may apply additional registry validation (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`). The verification step (`bun run hooks:verify` after frontmatter edit) catches this fail-closed before any consumer spawns the skill. Fallback is the one-line transclusion stub at `libraries/humanizer-contract.md`. Severity: low, fully detected.
2. **`humanizer-contract/INDEX.md` has no frontmatter** so the version-source citation has to read from `SKILL.md` even though the bound surface is `INDEX.md`. Documentation-discipline risk, not a runtime risk — the file write either gets it right or fails the regression check. The planning plan's Addendum Log should note this fix. Severity: low.
3. **Sixteen unit subroutines getting two uniform lines each is drift-prone.** Mitigation: a Grep fixture pass before commit. ``grep -c "compose under humanizer pass-1 rules" .claude/skills/write-content/subroutines/units/*.md`` should return one match per file. Add this as a verification check in Workstream 4. Severity: medium, fully detectable.
4. **The reconciliation file's prose paragraphs are not yet drafted.** The six carve-out sections need concrete text that resolves each conflict without ambiguity. A future verifier (companion seed) will read this file and base false-positive exceptions on its content. Vague prose means the verifier handoff fails later. Mitigation: each carve-out is two paragraphs — first names the conflict, second names the resolution rule. Implementation review reads each block end-to-end before commit. Severity: medium.
5. **Step 4 / Step 4a-4b naming choice in `write-content/SKILL.md`.** Planning offered "rename to 'Apply SEO Blueprint and Humanizer Contract'" or "split 4a/4b". Both work; the split is clearer for the writer because the SEO blueprint already enumerates twelve principles and the humanizer contract enumerates eleven rule_ids, and conflating them into one section dilutes both. Recommend the split (4a "Apply SEO Blueprint", 4b "Apply Humanizer Contract") with one preceding paragraph stating that both compose at draft time per `libraries/humanizer-seo-reconciliation.md`. Severity: low; style choice with no runtime consequence.
6. **Step 9a positioning vs `Step 9b: Output Metadata Delimiter`.** The humanizer mechanical-check line lands as part of Step 9a, immediately after `structure/paragraph-validation` and before Step 9b. Verify the addition does not push down the existing Step 9b numbering. The current shape (Step 9a → Step 9b → Step 10) is preserved by additive text inside Step 9a (`.claude/skills/write-content/subroutines/units/service-page.md`). Severity: low.

# Simpler Alternative

The minimum-viable implementation skips two planning items without changing the substance:

1. Skip the `principles-write.md` edit. The library injection at lines 229-245 still auto-loads `principles-write.md`, but with no humanizer section the writer is informed only through the bound `INDEX.md` and the reconciliation file. The two-tier severity distinction is then expressed only inside `humanizer-seo-reconciliation.md`'s Composition Order section.
2. Skip the Step 3 informational line in unit subroutines. The bound libraries are loaded at spawn time before Step 1 runs, so the writer sees them in context regardless of Step 3 wording. Keep only the Step 9a mechanical-check line.

Trade-off: skipping the principles edit weakens the framework's contract surface — the index would still link `principles-write.md` to humanizer-contract but the live file would still not mention it (preserves the existing doc/code tension), and any future writing skill loading the principles file would miss the two-tier guidance. Skipping the Step 3 informational line saves 16 lines of edits but loses one moment of in-flow reinforcement during drafting. I do not recommend either skip; the merged planning shape is already minimal. The full plan is the right plan.

# Checklist

## Verification gates (run first)

- [ ] Run `bun run hooks:verify` against the current (pre-edit) framework to establish a green baseline.
- [ ] Verify `humanizer-contract/SKILL.md` frontmatter contains `version: 2.5.1` (planning-brief expectation confirmed in worktree).
- [ ] Verify `humanizer-contract/INDEX.md` has no frontmatter and that the version source is therefore `SKILL.md`.
- [ ] Verify `write-content/SKILL.md` is `context_loading.mode: legacy_full` and the existing `seo-conversion-blueprint.md` entry already declares `default_load: true`.

## Workstream 1 — Reconciliation library

- [ ] Create `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`.
- [ ] Open with one paragraph naming both bound contracts and pinning versions.
- [ ] Quote the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md` lines 137-138 inside a blockquote.
- [ ] Write the six carve-out sections, one heading per conflict pair, two paragraphs each (conflict definition + resolution rule).
- [ ] Close with the Composition Order section: contracts first, brand voice underneath, two-tier severity distinction.
- [ ] Read the file end-to-end and confirm no ambiguity in any of the six carve-outs.

## Workstream 2 — Principles

- [ ] Append `## Avoid AI-tells at draft time` section to `.claude/skills/_principles/principles-write.md`.
- [ ] Cross-reference the eleven rule_ids in `humanizer-contract/INDEX.md`.
- [ ] Name hard-fail rules (chatbot-artifacts, knowledge-cutoff) as absolute.
- [ ] Name density-capped rules (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells) as cumulative-signal.
- [ ] State the composition order explicitly: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules.
- [ ] Verify the five existing principles are unchanged.

## Workstream 3 — SKILL.md

- [ ] Add the two new `libraries.required` entries (humanizer-contract INDEX, reconciliation file), both with `default_load: true`.
- [ ] Run `bun run hooks:verify` and confirm `library-injection` emits a `library-injected` notice naming all three libraries. If `library-injection-missing` or `library-default-load-required` blocks fire, fix before continuing.
- [ ] Update Process Step 2 "Load Kit Context" to name all three bound libraries.
- [ ] Split Process Step 4 into "4a: Apply SEO Blueprint" and "4b: Apply Humanizer Contract" with one preceding paragraph naming the reconciliation file.
- [ ] Extend Validation Checklist "Content Quality" with humanizer pass-1 rule-id check items (zero matches for chatbot-artifacts and knowledge-cutoff; cumulative-signal compliance for the seven density-capped rules).
- [ ] Extend Quality Criteria Strong/Weak content lists to name humanizer compliance.

## Workstream 4 — Unit subroutines (all 16 files)

- [ ] Add the exact Step 3 informational line to all 16 unit files: `service-page.md`, `location-page.md`, `core-homepage.md`, `core-about.md`, `core-contact.md`, `core-pricing.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `case-study-page.md`, `legal-page.md`, `product-page.md`, `category-page.md`, `comparison-page.md`, `commerce-functional.md`, `buying-guide.md`.
- [ ] Add the exact Step 9a mechanical-check line to the same 16 files, immediately after the existing `Apply structure/paragraph-validation with fix_mode: true` line.
- [ ] Run Grep fixture: ``grep -c "compose under humanizer pass-1 rules" .claude/skills/write-content/subroutines/units/*.md`` returns one match per file (16 total).
- [ ] Run Grep fixture: ``grep -c "pass-1 mechanical checks" .claude/skills/write-content/subroutines/units/*.md`` returns one match per file (16 total).
- [ ] Verify no new `_common-*.md` placement type was introduced under `subroutines/units/`.
- [ ] Verify the existing Step 9a `structure/paragraph-validation` invocation remains intact in all 16 files.
- [ ] Verify Step 9b "Output Metadata Delimiter" numbering survived in all 16 files.

## Workstream 5 — Batch writer

- [ ] Update `subroutines/batch/batch-writer.md` Step 4 `batch_summary` YAML block (line 184-196) to include `humanizer_contract_version: "2.5.1"` sourced from `humanizer-contract/SKILL.md` frontmatter.
- [ ] Update Step 5 markdown log block (line 204-225) to include `- Humanizer contract version: 2.5.1` in the Summary block.
- [ ] Update the Validation block to add: `[ ] Batch summary records humanizer-contract version observed`.
- [ ] Verify no `seo_conversion_blueprint_version` field is added (planning decision: out of scope this issue).

## Workstream 6 — Reference index

- [ ] Update `.claude/docs/reference-index.md` line 62 row for `.claude/skills/write-content/`: extend `Related Docs` cell to include `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md; libraries/humanizer-seo-reconciliation.md` after the existing `apply-change.md` entry, separator-consistent with sibling rows.
- [ ] Update the row for `.claude/skills/_principles/principles-write.md`: extend `Related Docs` to include `.claude/skills/_shared/libraries/humanizer-contract/`.
- [ ] Verify no new row is added under "Shared" for the reconciliation file (it stays catalogued via the `write-content/` row per the planning decision).

## Verification and regression

- [ ] Run `bun run hooks:verify` (full hook verification) post-edit and confirm green.
- [ ] Run `bun run hooks:typecheck` to confirm no TypeScript drift from hook source.
- [ ] Manual smoke: read `service-page.md` end-to-end and confirm Step 3 → Step 9a → Step 9b → Step 10 reads coherent.
- [ ] Manual smoke: read the merged `principles-write.md` end-to-end and confirm the new section composes cleanly with the five existing principles.
- [ ] Manual smoke: read `humanizer-seo-reconciliation.md` end-to-end and confirm every carve-out has an unambiguous resolution rule.
- [ ] Verify `_shared/libraries/humanizer-contract/SKILL.md` is unchanged.
- [ ] Verify `_shared/libraries/humanizer-contract/INDEX.md` is unchanged.
- [ ] Verify `write-content/libraries/seo-conversion-blueprint.md` is unchanged.
- [ ] Verify `admin-design-mini-blueprint/` is unchanged.
- [ ] Verify `structure/paragraph-validation.md` is unchanged.
- [ ] Verify no sibling writing skill (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`) was touched.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/units/service-page.md` (representative unit)
- `.claude/skills/write-content/subroutines/batch/batch-writer.md`
- `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` (version source for batch log)

### Documentation

- `.claude/docs/reference-index.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-write.md`

### Root Artifacts

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (resolver behavior verification)
- `.claude/schemas/skill.schema.yaml` (`libraries.required` schema)

## Rebuttal Addendum

Codex's independent implementation position converges with mine on the structural shape: one atomic commit, six file groups, dependency-ordered execution, the new reconciliation library, the SKILL.md frontmatter extension with `default_load: true` on all three entries, the additive principles section, the batch-log field, and the reference-index row placement under `write-content/` (not "Shared"). Both positions also independently arrived at the same finding that `humanizer-contract/INDEX.md` has no frontmatter and that the version source must therefore be `humanizer-contract/SKILL.md` — a non-trivial detail Codex framed as "observed contract version" and I framed as a one-line correction to the planning brief. The rebuttal narrows to two places where Codex's live-surface grounding is stronger than mine and four places where my exact-text commitments should survive Codex's looser framing.

### Concession 1: unit files are NOT uniform

Codex did the live audit I should have done. "Twelve unit files have `### Step 3: Apply Kit Context`, but `core-about.md`, `core-contact.md`, `core-homepage.md`, and `legal-page.md` use compact direct-writing steps instead. Paragraph validation also appears under local numbering (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`)." I extrapolated from `service-page.md` and committed Workstream 4 to a rigid `Step 3` / `Step 9a` shape. That assumption is wrong (`.claude/skills/write-content/subroutines/units/`).

The implementation must pattern-match by heading, not by step number. The host anchor for the contract-context line is the existing `Apply Kit Context` heading where present, or the equivalent earliest draft-context surface otherwise. The host anchor for the mechanical-check line is the existing `Paragraph Validation Pass` heading regardless of its local step number (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`). My Grep fixture in Workstream 4 needs to drop the `Step 9a` literal and search instead for the verbatim contract-context sentence and the verbatim mechanical-check sentence, both of which I committed in `# Position`. The Grep returns one match per file across the 16 files, anchored to text-presence not step-number.

### Concession 2: preserve local step numbering

Codex's rule "add the mechanical-check line to the existing Paragraph Validation Pass regardless of its step number" is right. My implementation must not renumber existing steps. Each unit file keeps its own local `Step Na: Paragraph Validation Pass` numbering. The mechanical-check line lands inside that step in each file, immediately after the existing `Apply structure/paragraph-validation with fix_mode: true` instruction, and inherits whatever local numbering the host file already uses.

### Pushback 1: the exact text for both lines stands

Codex's position commits to "add the same two obligations everywhere" but does not commit to specific wording. That invites drift across 16 implementations of the same instruction. My `# Position` commits to one exact Step-3-host sentence and three exact Step-9a-host sentences. Those exact strings should land verbatim in every unit file regardless of which heading hosts them. The Grep fixture verifies the exact strings, not the structural intent. Codex's wording flexibility is a maintenance liability; the synthesis should keep the exact-text commitment.

### Pushback 2: resolver-path verification BEFORE the frontmatter edit, not after

Codex's verification approach is "targeted `rg` checks before running the heavier hook verification" — applied after each pass. My approach is `bun run hooks:verify` BEFORE the second-and-later edits land, gated on the SKILL.md frontmatter edit (the load-bearing one). The difference is fail-closed-first vs fix-forward.

`library-injection.ts` is a fail-closed hook (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` lines 253-260 for `library-injection-missing`, lines 155-163 for `library-default-load-required`). If the relative-escape path or the `default_load` shape is wrong, the hook blocks `Task` spawns at runtime — every future `write-content` execution fails until fixed. Verifying the frontmatter shape against the hook before the rest of the edits land catches this in seconds. Running targeted `rg` checks after each pass verifies the text strings landed but does not verify the resolver actually injects the library. The hook is the right witness.

Recommended sequencing: edit SKILL.md frontmatter first (just the `libraries.required` block), run `bun run hooks:verify`, confirm `library-injected` notice names all three libraries; only then proceed to the body-of-SKILL.md edits, the unit subroutines, the batch-writer, and the reference-index. `rg` checks remain useful for the text-presence verification in Workstream 4, but they are not a substitute for the hook check on the frontmatter shape.

### Pushback 3: contract-context line goes BEFORE first writing step, not under brand-voice

Codex's adaptation rule for the four compact unit files reads "add the same informational obligation immediately before the first writing step or under the brand-voice step if that is the existing draft-context surface." The brand-voice alternative is unsafe.

`service-page.md` Step 3.5 "Apply Brand Voice (If Present)" is conditional on `inputs.voice` being non-null (`.claude/skills/write-content/subroutines/units/service-page.md` lines 126-130: "If `inputs.voice` is null, use professional neutral tone."). If the contract-context line is hosted under the brand-voice step, the writer reads it only when `inputs.voice` is populated. Brand-voice-absent runs lose the in-flow reinforcement. That defeats the purpose of the at-draft binding — humanizer composition is unconditional, not contingent on whether a brand voice file was provided.

For the four compact files (`core-about.md`, `core-contact.md`, `core-homepage.md`, `legal-page.md`), the contract-context line goes immediately before the first writing step, never under a conditional brand-voice step. The synthesis should make this explicit so the implementation does not silently couple humanizer composition to brand-voice presence.

### Pushback 4: Step 4 split must be explicit

Codex's plan says "Then update Step 2, Step 4, Validation Checklist, and Quality Criteria so SEO and humanizer are co-equal write-time contracts." That leaves the Step 4 shape open — it could be a renamed-but-unsplit Step 4 that conflates twelve SEO principles with eleven humanizer rule_ids into one section. The conflation dilutes both contracts.

My `# Position` commits to splitting Step 4 into "4a: Apply SEO Blueprint" and "4b: Apply Humanizer Contract" with one preceding paragraph naming the reconciliation file. The split keeps each contract's enumeration intact and gives the writer two clear sequential hooks during drafting. The synthesis should commit to the split, not leave the shape open. If a future framework change adds a third contract, the split scales; a conflated Step 4 does not.

### Convergence on version source ambiguity

Both positions independently flagged that `humanizer-contract/INDEX.md` has no frontmatter and that the version string `2.5.1` lives in `humanizer-contract/SKILL.md` frontmatter (`.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`). Codex's framing ("observed contract version") is acceptable but slightly looser than mine ("sourced from `humanizer-contract/SKILL.md` frontmatter `version` field"). The synthesis should adopt my framing for verifiability — a verifier reading the batch log needs to know which file to consult for the version pin, and "observed contract version" leaves that ambiguous. Otherwise both positions agree on the substance.

### Convergence on the simpler alternative

Codex's simpler alternative is "skip any attempt to normalize unit file headings. Add two short standard sentences to every unit file using local anchors." After Concession 1 above, this is no longer a simpler alternative — it IS the full plan. The uniformity-discovery erases the imagined choice of "normalize headings vs preserve locally"; preserving local headings is the only safe path. Codex's simpler alternative therefore collapses into the merged plan.

My simpler alternative remains a real fork: skip the principles edit and skip the Step 3 informational line. I do not recommend taking it (both surfaces are needed for the at-draft binding to land cleanly), but it stays as an honest fallback if implementation budget shrinks.

### Net merged shape after Round 1

Bring both positions together:

- Pattern-match by heading not by step number across all 16 unit files (Codex). Preserve each file's local numbering (Codex).
- Commit to the exact Step-3-host sentence and the exact Step-9a-host sentences from `# Position` (Claude). Grep fixture verifies text presence, not step number (Claude/merged).
- For the four compact files, host the contract-context line before the first writing step, never under a conditional brand-voice step (Claude).
- Edit SKILL.md frontmatter first, run `bun run hooks:verify`, confirm the library-injection notice; only then proceed to body edits, unit edits, batch-writer, and reference-index (Claude).
- Split Step 4 into 4a SEO / 4b Humanizer with one preceding paragraph naming the reconciliation file (Claude).
- Version source for the batch log is `humanizer-contract/SKILL.md` frontmatter `version` field; INDEX.md remains the bound contract surface for at-draft composition (Claude/Codex convergence, Claude's framing).
- All other Codex points stand as common ground.

## Addendum Log

- Independent implementation position written from `implementation/plan.md` scaffold plus inherited `planning/plan.md` decision context plus live framework files (`write-content/SKILL.md`, `subroutines/units/service-page.md`, `subroutines/batch/batch-writer.md`, `_principles/principles-write.md`, `humanizer-contract/INDEX.md`, `humanizer-contract/SKILL.md` v2.5.1, `library-injection.ts`, `skill.schema.yaml`, `reference-index.md` line 62). Codex's position not read.
- Rebuttal addendum written against Codex's independent implementation position only. Codex's rebuttal addendum not read.
