# Position

`write-content` should bind `_shared/libraries/humanizer-contract/` as a second `libraries.required` entry with `default_load: true` (`.claude/skills/write-content/SKILL.md`). That is the smallest, most idiomatic change available; the framework already has the contract-loading primitive — the issue is that `write-content` only points it at one library today. The reconciliation between humanizer-contract and `seo-conversion-blueprint.md` belongs in one new short file under `write-content/libraries/`, cited once by SKILL.md and once by the unit subroutines, not duplicated inline across 16 unit files (`.claude/skills/write-content/subroutines/units/`).

Three more anchors carry the contract through to the actual drafting moment:

1. `_principles/principles-write.md` (`.claude/skills/_principles/principles-write.md`) gains one new section titled "Avoid AI-tells at draft time" that cross-references the 11 rule_ids registered in `humanizer-contract/INDEX.md`. The five existing principles stay verbatim — voice creates connection still matters and humanizer compliance does not replace it.
2. Each unit subroutine reads the bound libraries through the existing Step 3 "Apply Kit Context" block plus a one-line directive added to Step 9a "Paragraph Validation Pass" naming both `structure/paragraph-validation` and humanizer-contract pass-1 rules as mechanical checks. The existing kit-context block is the right host because it is already the place each unit reads `kit/quickref.md` and `kit/contracts.md`. Adding a sixteen-fold parallel "Step 0.9 Humanizer Constraints" prefix is overreach.
3. `batch-writer.md` Step 5 "Write Batch Summary to Log" gains one field: `humanizer_contract_version: <value from frontmatter>`. Nothing else in batch-writer changes.

This composition reuses three primitives the framework already ships: the `libraries.required: default_load: true` loader contract that `seo-conversion-blueprint.md` already uses; the pass-1/pass-2 contract advertised at `humanizer-contract/INDEX.md`; and the kit-context loading sequence each unit subroutine already runs. No parallel naming convention, no new file under `subroutines/`, no new placement location. One new file in an existing directory (`libraries/`) that is already the host for `seo-conversion-blueprint.md`.

The cumulative-signals caveat at the bottom of `humanizer-contract/INDEX.md` is load-bearing for this decision. The contract is explicitly probabilistic, not a binary banlist. That means the at-draft binding is best framed as "the writer must compose under both contracts and must understand the carve-outs", not "every pass-1 rule is a draft-time hard-fail with no exceptions". The deterministic verifier from the companion seed `P-draft-missing-quality-phase` then enforces the calibrated thresholds. The two contracts are layered, not stacked into a single brittle gate.

# Recommended Direction

**Pick reconciliation location B from `planning/plan.md` §Decision Framing.** Create `.claude/skills/write-content/libraries/humanizer-reconciliation.md`. It does three things only:

1. Lists the six conflict points named in `planning/plan.md` §Scope item 5 with explicit priority and carve-outs. SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token. Humanizer wins everywhere else (em-dashes, sycophantic tone, chatbot artifacts, formatting tells, knowledge-cutoff, hedging, signposting outside CTAs, vague attribution).
2. Names the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md` so the writer cannot read this file and treat density-capped rules as binary at draft time.
3. Cites `humanizer-contract/SKILL.md@v2.5.1` and `seo-conversion-blueprint.md@v6.0` by version so the verifier phase from the companion seed can pin which version pair it is verifying against.

This new file gets a row in `.claude/docs/reference-index.md` under "Shared" with Related Docs pointing to both the SEO blueprint and humanizer-contract.

**Bind both libraries through `libraries.required`.** In `write-content/SKILL.md` frontmatter:

```yaml
libraries:
  required:
    - path: libraries/seo-conversion-blueprint.md
      default_load: true
    - path: ../../_shared/libraries/humanizer-contract/SKILL.md
      default_load: true
    - path: libraries/humanizer-reconciliation.md
      default_load: true
```

The path resolution mirrors how other skills under `.claude/skills/` reference shared libraries today. Confirm at implementation time that the resolver accepts the `../../_shared/` shape; if it does not, mirror the humanizer SKILL.md path under `write-content/libraries/` as a transcluded reference (still one entry, not a copy).

**Thread the principles change as one new section, not a rewrite.** `_principles/principles-write.md` gains:

```markdown
## Avoid AI-tells at draft time

Writing skills compose two contracts simultaneously: the conversion-copywriting blueprint
they are anchored to (e.g. `seo-conversion-blueprint.md`) AND the shared humanizer
contract at `.claude/skills/_shared/libraries/humanizer-contract/`. The eleven rule_ids
registered in `humanizer-contract/INDEX.md` are draft-time constraints, not post-hoc
audit items. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) must not
appear in drafted content under any circumstance. Pass-1 density-capped rules
(em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution,
hedging, formatting-tells) are cumulative-signal rules, not single-instance bans —
the writer composes to stay safely under the calibrated thresholds at draft time.
Pass-2 advisory rules (filler-substitutions, voice-and-rhythm) inform the writer's
sentence-by-sentence choices.

Where the humanizer contract and a skill's conversion-copywriting blueprint could
conflict, the skill's reconciliation file documents priority and carve-outs.
```

The five existing principles stay unchanged.

**Unit subroutines get a one-line additive directive in Step 9a, not a new step.** `service-page.md` Step 9a currently says:

> Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.
> This is a restructuring pass, not a self-check.

Add one line:

> Also apply `humanizer-contract/INDEX.md` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches. Pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. Refer to `libraries/humanizer-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

The 16 unit files all share this exact Step 9a shape today, so the diff is small and uniform. Apply it to every unit file in the same edit pass (consistency matters more than DRY here — operators read unit files individually).

**`batch-writer.md` Step 5 adds one log field.** The existing summary block becomes:

```yaml
batch_summary:
  batch_id: 3
  total_units: 10
  completed: 8
  failed: 2
  skipped: 0
  humanizer_contract_version: "2.5.1"
  seo_conversion_blueprint_version: "6.0"
```

Sourcing the version values from each library's frontmatter keeps this honest as the libraries evolve.

**Reference-index sync is part of the same edit pass.** Per the `tamdoma-implement-issue` docs-index contract, `.claude/docs/reference-index.md` must be edited in the same change that touches the framework files. The rows to touch:

- `write-content/` Related Docs gains `.claude/skills/_shared/libraries/humanizer-contract/`.
- `_principles/principles-write.md` Related Docs gains `.claude/skills/_shared/libraries/humanizer-contract/`.
- New row for `write-content/libraries/humanizer-reconciliation.md` is added under "Shared" or under a "write-content libraries" subsection following existing index conventions.

# Risks

1. **Resolver path semantics.** I assumed `libraries.required` can point at a path outside the skill's own folder (`../../_shared/libraries/humanizer-contract/SKILL.md`). If the resolver rejects relative escapes, the implementation falls back to a transclusion-style stub at `write-content/libraries/humanizer-contract.md` that single-links the canonical shared library. This is a one-line stub, not a copy. Verify resolver behavior during implementation before committing the frontmatter shape.
2. **The cumulative-signals caveat could be lost in translation.** If `principles-write.md` paraphrases the caveat too tightly, future maintainers may collapse density-capped rules into binary checks at draft time and over-correct. The new section above quotes the caveat structurally; keep that fidelity in the final edit.
3. **Per-unit duplication versus a shared callout.** Sixteen unit files getting the same one-line Step 9a addition is genuinely duplicative, but the alternative — a shared callout file under `subroutines/units/` referenced from each unit — adds a new placement location that does not exist today. Unit files reference `kit/` and `structure/paragraph-validation` directly; there is no unit-level shared-instructions file in the current structure. I would rather pay the duplication tax once than introduce a parallel placement type. If Codex argues for the shared callout, weigh that against host-codebase fit.
4. **Reconciliation file is the single source of truth.** If the verifier phase from the companion seed reads this file at runtime, the file must be schema-shaped enough to be machine-readable. A free-form prose reconciliation may not survive that handoff. The implementation pass should pick: prose (human-friendly, verifier reads with an LLM) or YAML-shaped carve-outs (verifier reads deterministically). I lean prose for v1, with a YAML block appended if the verifier needs it; defer that to the companion seed's implementation when the verifier shape is final.
5. **`humanizer-contract/INDEX.md` says rules are `requires-calibration`.** Most density-capped thresholds are not yet calibrated. That is fine — pass-1 mechanical detection runs regardless, and uncalibrated thresholds simply do not gate. But the draft-time directive should say "compose conservatively under the contract" rather than "match the calibrated thresholds", since the thresholds are TBD.
6. **Brand voice composition.** `units/service-page.md` Step 3.5 already pulls in `inputs.voice` when the brand voice file is supplied. The humanizer pass-1 rules must not override a documented brand voice instruction (e.g., a brand that genuinely uses em-dashes for stylistic punch). Either the reconciliation file names brand-voice as a third compositional axis, or the brand-voice precedence is recorded explicitly in `principles-write.md`'s new section. I prefer the latter — voice is a skill-level concern, not a reconciliation concern.

# Simpler Alternative

The minimum change that resolves this issue without any new files:

1. `write-content/SKILL.md` `libraries.required` adds one entry pointing at `humanizer-contract/SKILL.md` with `default_load: true`.
2. `_principles/principles-write.md` gains one paragraph that names humanizer-contract as a draft-time constraint.
3. `service-page.md` Step 9a gains one line directing the writer to also apply humanizer pass-1 checks. Inline the same line into the other 15 unit files.
4. `batch-writer.md` Step 5 summary block gains one new field.
5. `.claude/docs/reference-index.md` Related Docs columns are updated for `write-content/` and `_principles/principles-write.md`.
6. **No reconciliation file.** Document the six conflict points as one short note inside the new `principles-write.md` section instead. The verifier phase from the companion seed reads `principles-write.md` directly.

Trade-off: principles-write.md becomes the home for both the principle and the carve-outs. That mixes "what to do" with "how to disambiguate". I think a separate reconciliation file is worth one extra file in `write-content/libraries/`, but if the synthesis pass weighs DRY differently or wants to keep the file count flat, the simpler alternative is honest.

# Checklist

- [ ] Confirm at implementation time whether `libraries.required` supports a relative path outside the skill folder (`../../_shared/libraries/...`).
- [ ] If yes: add one entry. If no: add a one-line transclusion stub at `write-content/libraries/humanizer-contract.md` and one entry pointing at it.
- [ ] Create `write-content/libraries/humanizer-reconciliation.md` with the six conflict points, priority/carve-outs, cumulative-signals caveat quoted from `humanizer-contract/INDEX.md`, and version pins for both libraries.
- [ ] Add one new section "Avoid AI-tells at draft time" to `_principles/principles-write.md` (additive only, do not modify the existing five principles).
- [ ] Update `write-content/SKILL.md` body Step 2 "Load Kit Context" to name both bound libraries.
- [ ] Update `write-content/SKILL.md` body Step 4 "Apply SEO Blueprint" — either rename to "Apply SEO Blueprint and Humanizer Contract" or split into 4a/4b with humanizer second.
- [ ] Update `write-content/SKILL.md` Validation Checklist "Content Quality" to add humanizer pass-1 rule-id checks.
- [ ] Update every `subroutines/units/*.md` file (all 16) with the one-line Step 9a addition.
- [ ] Update `subroutines/batch/batch-writer.md` Step 5 summary block to add `humanizer_contract_version` and `seo_conversion_blueprint_version` fields.
- [ ] Update `.claude/docs/reference-index.md` rows for `write-content/`, `_principles/principles-write.md`, and the new `humanizer-reconciliation.md` (per the framework's docs-index contract).
- [ ] Verify `_shared/libraries/humanizer-contract/SKILL.md` is unchanged.
- [ ] Verify `write-content/libraries/seo-conversion-blueprint.md` is unchanged.
- [ ] Verify `admin-design-mini-blueprint/` is unchanged.
- [ ] Verify `structure/paragraph-validation.md` is unchanged.
- [ ] Manual smoke: read `service-page.md` end-to-end after the edit and confirm the contract surface reads coherent with no contradictions between Step 3, Step 9a, and the SEO evidence table at Step 10.

## Rebuttal Addendum

Codex's independent planning position converges with mine on the structural shape — bind humanizer at write-time, host a new local reconciliation library, keep `Step 9a` paragraph validation, update `principles-write.md`, add a contract-version field to the batch log, sync `reference-index.md` in the same edit pass. The rebuttal narrows to four places where we diverge plus three places where Codex's grounding is stronger and my recommendation should move.

### Concession 1: bind `INDEX.md`, not `SKILL.md`

Codex is right that `_shared/libraries/humanizer-contract/INDEX.md` is the better surface to default-load through `libraries.required` than `SKILL.md`. `INDEX.md` carries the eleven `rule_id`s, the pass-1 / pass-2 severity model, the calibration-state column, and the cumulative-signals caveat — the contract shape (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`). `SKILL.md` is editor-oriented; it walks through twenty-nine patterns with Before/After examples aimed at editing existing text, not at-draft composition (`.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`). For write-content's at-draft binding the contract surface is what we want loaded by default, not the editor walkthrough. My recommended frontmatter should change accordingly.

### Concession 2: path depth and reconciliation filename

The `libraries.required.path` value is resolved relative to the skill folder (the existing entry `path: libraries/seo-conversion-blueprint.md` resolves to `write-content/libraries/seo-conversion-blueprint.md`, not to a path under `SKILL.md`'s directory) (`.claude/skills/write-content/SKILL.md`). The correct shared-library reference is therefore `../_shared/libraries/humanizer-contract/INDEX.md`, not `../../_shared/...` as I had written. Codex's path is right.

Codex's filename `humanizer-seo-reconciliation.md` is also more explicit than my `humanizer-reconciliation.md` because the infix names both contracts being reconciled. Adopt Codex's filename.

### Concession 3: library-injection hook grounding

Codex cites the resolver at `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` and the skill schema at `.claude/schemas/skill.schema.yaml` for the relative-path resolution behavior. My Risk #1 flagged the same concern as "resolver path semantics" but stopped at words; Codex named the file. The implementation pass should verify behavior against the named hook before committing the frontmatter shape, exactly as Codex framed it.

### Pushback 1: per-unit reference is inline at the existing Step 9a, not a new `_common-humanizer-constraints.md`

Codex proposes one shared callout file at `subroutines/units/_common-humanizer-constraints.md`, referenced from each unit's "Apply Kit Context" step. I argued for one inline line in each unit's existing Step 9a "Paragraph Validation Pass". Host-codebase reality favors the inline version.

`subroutines/units/` today contains only unit-type-specific files — sixteen of them, each a single page-type writer (`.claude/skills/write-content/subroutines/units/service-page.md`). No `_common-*.md` file exists anywhere under `units/`. There is no precedent for shared callouts living inside `units/`. The framework's existing precedent for cross-references inside unit files is inline citation: `service-page.md` Step 9a already says `Apply structure/paragraph-validation with fix_mode: true` as a direct inline reference, and that same shape appears in all sixteen unit files (`.claude/skills/write-content/subroutines/units/service-page.md`, `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`). Adding a parallel inline reference of the same shape — "Also apply humanizer pass-1 mechanical checks per `libraries/humanizer-seo-reconciliation.md`" — fits the existing pattern. Introducing `_common-humanizer-constraints.md` introduces a new placement type under `units/` with no existing instance, which violates the Standard Review Sequence's reuse-before-invent rule (`.claude/workflow/skill-shape-contract.md`).

Codex's drift concern is real for multi-line shared content but mitigated for a one-line citation. The rule set lives in `INDEX.md` (default-loaded, single source of truth). The reconciliation lives in `humanizer-seo-reconciliation.md` (also default-loaded, single source of truth). The unit's inline citation is one line that names those two surfaces. Drift on a one-line citation across sixteen files is low-risk and trivially caught by a Grep fixture check during merge audit.

### Pushback 2: cite at Step 9a (validation hook), with one brief Step 3 mention

Codex hosts the per-unit reference at "Apply Kit Context or earliest drafting-context step" (Step 3). I host it at Step 9a "Paragraph Validation Pass". These are different moments in the unit's execution and the choice matters.

Step 3 is where the unit loads `kit/quickref.md` and `kit/contracts.md` into working context. The bound libraries from `libraries.required` are already loaded at skill startup, before Step 3 runs (`.claude/skills/write-content/SKILL.md`). The contract is therefore visible to the writer through the frontmatter binding regardless of Step 3 wording. A Step 3 citation is informational reinforcement, not a load.

Step 9a is where the unit's explicit post-draft mechanical check fires. `structure/paragraph-validation` is invoked there in fix_mode (`.claude/skills/write-content/subroutines/structure/paragraph-validation.md`). The humanizer pass-1 mechanical check is the same kind of operation — deterministic regex-grade rule application against drafted content — and belongs at the same hook. Hosting the explicit citation at Step 9a matches how the existing mechanical check is wired.

The compromise that keeps host-codebase fit is to add a brief informational line to Step 3's kit-loading block naming the bound libraries (humanizer `INDEX.md` plus the reconciliation file) and keep the mechanical-check citation at Step 9a. Two short lines per unit, no new placement type, both moments covered.

### Pushback 3: keep the six concrete carve-outs, not a category sort

Codex's priority rule reads "SEO token proximity, entity anchoring, and CTA patterns should survive; em-dash overuse, chatbot artifacts, knowledge-cutoff disclaimers, vague attribution, and canned signposting should not get SEO exceptions". As a coarse principle it is correct, but it is not a reconciliation contract a verifier can act on without ambiguity.

The six carve-outs the planning brief enumerates name specific reconciliation calls: rule-of-three (humanizer §10) vs SEO §2 semantic clustering with three-token windows; significance-inflation (humanizer §1, §7) vs SEO §5 entity anchoring language; signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs; copula avoidance (humanizer §8) vs SEO §3 SPO Integrity subject framing; hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds; em-dash density (humanizer §14) vs SEO blueprint authorial emphasis (`.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`, `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`). Each needs a specific carve-out, not a category sort. The reconciliation file should keep this enumeration. Codex's category-level framing is the executive summary, not the contract.

### Pushback 4: brand voice is a third compositional axis the reconciliation must name

Codex does not address brand voice. `units/service-page.md` Step 3.5 already pulls in `inputs.voice` when a `brand_voice_path` is supplied (`.claude/skills/write-content/subroutines/units/service-page.md`). A brand that genuinely uses em-dashes for stylistic punch must not be silently overridden by humanizer §14 em-dash density. The reconciliation file (or `principles-write.md`'s new section) must record brand voice as a precedence axis above both blueprints when explicit voice instructions are present. This is a small but real omission in Codex's plan.

### Cumulative-signals caveat

Codex names the cumulative-signals caveat in passing under Recommended Direction §1 but does not propose quoting it into the reconciliation file. The caveat at `humanizer-contract/INDEX.md` is the single line that keeps the contract probabilistic instead of brittle — "No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI. Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why thresholds are density-based rather than binary." (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`). Quote it verbatim inside `humanizer-seo-reconciliation.md` so future maintainers cannot collapse density-capped rules into binary checks at draft time. This is a small concrete addition my brief named and Codex's did not.

### Net merged shape

Bring both positions together: bind `INDEX.md` (Codex); use `../_shared/libraries/humanizer-contract/INDEX.md` as the path (Codex); create `humanizer-seo-reconciliation.md` (Codex's name); inline the per-unit reference at Step 9a as one line and add one brief informational line at Step 3 (Claude's host plus Codex's drafting-time-visibility concern accommodated); keep the six concrete carve-outs verbatim in the reconciliation file (Claude); name brand voice as the third axis (Claude); quote the cumulative-signals caveat verbatim into the reconciliation file (Claude); update `principles-write.md`, `batch-writer.md`, and `reference-index.md` per both briefs.

## Rebuttal-of-Rebuttal Addendum

The user asked for one extra debate round against Codex's rebuttal addendum. Reading Codex's rebuttal closely, the contested surface narrows again: Codex retracted one position, raised three new disagreements, and left two of my Round 1 pushbacks unanswered.

### Convergence: `_common-humanizer-constraints.md` is off the table

Codex retracts the shared-callout proposal in its rebuttal: "Claude is right to challenge my proposed `subroutines/units/_common-humanizer-constraints.md` shape." Both sides now agree the per-unit reference is one short uniform inline directive at the existing drafting and validation hooks, pointing at the central reconciliation library and humanizer `INDEX.md` rather than duplicating the rule prose. This fork is closed.

### Concede: reference-index row placement is not "Shared"

Codex is right that `humanizer-seo-reconciliation.md` does not belong in the "Shared" section of `.claude/docs/reference-index.md`. The "Shared" section catalogs files under `_shared/` — for example `.claude/skills/_shared/libraries/humanizer-contract/` and `.claude/skills/_shared/subroutines/` — not skill-local libraries. The reconciliation file lives at `.claude/skills/write-content/libraries/`, which is local to `write-content`. The correct index treatment is to extend the `write-content/` row's `Related Docs` column inside the "Skills" section to name `libraries/humanizer-seo-reconciliation.md` and `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (`.claude/docs/reference-index.md`). My Round 1 Recommended Direction had this wrong; revise accordingly in the merged plan.

### Concede with one nuance: brand voice composes underneath the contracts, not above

Codex's framing is more careful than mine. My Round 1 position — "brand voice as a precedence axis above both blueprints" — was too strong. Codex's correction holds: brand voice shapes rhythm, diction, warmth, and sentence length, but it does not authorize chatbot-artifacts, knowledge-cutoff disclaimers, vague-attribution, or a density cluster of em-dashes and banned vocabulary. Composition order is contracts first, brand voice underneath. If a brand sample uses a flagged pattern (signature em-dashes or characteristic hyphenation), the writer preserves the voice through safer punctuation and wording, not by treating the brand sample as a bypass.

The nuance worth keeping in the `principles-write.md` new section is the two-tier distinction. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) cannot be overridden by anything because they signal leaked chatbot framing, not stylistic intent (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`). Pass-1 density-capped rules are the zone where brand voice can influence the writer's specific choices — which adjective to pick, which sentence to break, which hyphen to drop — but never exempt the section from the cumulative-signals threshold. The principles section should make that distinction explicit so future writers do not collapse "brand voice composes underneath" into "brand voice can never touch a flagged pattern", or, worse, "brand voice can override anything".

### Concede: drop `seo_conversion_blueprint_version` from the batch log

Codex's scope reading is right. `planning/plan.md` §Acceptance Criteria item 7 names only the humanizer contract version ("Per-batch log records the humanizer-contract version observed"). My proposal to also log `seo_conversion_blueprint_version` is outside the issue's stated deliverable. The verifier can read the SEO blueprint version from the reconciliation file's version pin or from the SEO blueprint frontmatter directly when needed. The batch-log change stays minimal: one new field, `humanizer_contract_version`, sourced from `humanizer-contract/INDEX.md` frontmatter. If a later issue calibrates the SEO blueprint version against batch outputs, that field gets added then under its own scope, not bundled here.

### Pushbacks that survived Codex's rebuttal

Codex's rebuttal did not respond to two of my Round 1 pushbacks. Those positions therefore stand:

- **Six concrete carve-outs, not a category sort.** The reconciliation file enumerates the six specific conflict points by humanizer paragraph number and SEO principle number (`.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`, `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`). Codex's category-level priority rule is the executive summary, not the contract a verifier acts on.
- **Cumulative-signals caveat quoted verbatim.** The caveat lives inside `humanizer-contract/INDEX.md` and reads "No single rule in this contract is dispositive on its own ... The contract works on cumulative signals, which is why thresholds are density-based rather than binary." (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`). Quoting it verbatim inside `humanizer-seo-reconciliation.md` prevents future maintainers from collapsing density-capped rules into a brittle banlist. Codex named the caveat but did not propose quoting it; this Claude addition stays in the merged plan.

### Step 3 plus Step 9a hosting

Codex's rebuttal did not push back further on my Round 1 compromise — one informational line at Step 3 naming the bound libraries plus one mechanical-check citation at Step 9a alongside `structure/paragraph-validation` (`.claude/skills/write-content/subroutines/units/service-page.md`, `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`). I read silence on this point as tacit acceptance, but the synthesis pass should confirm. The compromise covers Codex's drafting-time-visibility concern at Step 3 and Claude's mechanical-check-hook concern at Step 9a without introducing a new placement type.

### Merged shape after Round 2

- `libraries.required` binds `../_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md` alongside the existing SEO blueprint. Resolver path verified at implementation time against `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` and `.claude/schemas/skill.schema.yaml`.
- `humanizer-seo-reconciliation.md` enumerates the six concrete carve-outs (humanizer §1, §7, §8, §10, §14, §26, §28 against SEO §2, §3, §5, §10), quotes the cumulative-signals caveat verbatim from `INDEX.md`, and pins both library versions.
- Each unit subroutine gets one informational line in Step 3 (kit-context loading names the bound humanizer surface plus the reconciliation file) and one mechanical-check line in Step 9a (humanizer pass-1 alongside `structure/paragraph-validation`). No new `_common-*.md` placement type under `units/`.
- `_principles/principles-write.md` adds one new section naming humanizer as a draft-time constraint, distinguishing pass-1 hard-fail rules from pass-1 density-capped rules, and stating the composition order: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules.
- `batch-writer.md` Step 5 gains exactly one new field: `humanizer_contract_version`, sourced from `humanizer-contract/INDEX.md` frontmatter.
- `.claude/docs/reference-index.md` extends the `write-content/` row's `Related Docs` to include the new local reconciliation library and the shared humanizer index, and extends the `_principles/principles-write.md` row's `Related Docs` to include the humanizer contract surface so the live index-to-file linkage no longer drifts (`.claude/docs/reference-index.md`).

## Addendum Log

- Independent planning position written from `planning/plan.md` plus live framework files. Codex's position not read.
- Rebuttal addendum written against Codex's independent planning position only. Codex's rebuttal addendum not read.
- Rebuttal-of-rebuttal written against Codex's rebuttal addendum under explicit user direction for a deeper debate round.
