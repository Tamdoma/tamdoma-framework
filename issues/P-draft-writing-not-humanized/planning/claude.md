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

Pending Codex's independent planning position. To be written without reading Codex's rebuttal addendum.

## Addendum Log

- Independent planning position written from `planning/plan.md` plus live framework files. Codex's position not read.
