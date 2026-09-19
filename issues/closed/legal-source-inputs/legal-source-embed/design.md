# Design: legal-source-embed

## Binding decisions, verbatim

### Legal source delivery (issues/chart/legal-source-inputs/forks/legal-source-delivery.md)
Q2 · How does operator-supplied legal text reach the legal-page writer?
Operator 2026-09-19: "let's do it" accepting the recommended A.
Add a legal discovery category; prep copies the source text into the unit spec verbatim; the unit writes it verbatim when present and keeps standard content when absent; an empty source fails the unit. Debate: no. Foreclosed: a declared batch.reads key (B).

### Carried locks
- Chart batch-dispatch-lane, leaf batch-read-inputs: a worker reads exactly the declared `batch.reads` keys and nothing else. This leaf adds no key; the source travels inside the spec that `spec_path` already names.
- Chart batch-dispatch-lane R5: the leaf owns any injected subroutine text it changes.
- Off route (chart): inventing legal or SMS/A2P terms when no source exists is not permitted; with no source the unit keeps today's standard-content path, which composes generic policy text from business fields and adds no program-specific terms.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or secrets. The negative cases are the blank source file and the absent file. The flow is agent prose, so end-to-end verification is the recorded dry run in brief criterion 5 with the produced unit spec as the artifact.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/business-data-discovery.md` discovery table: new row `Legal text | <business_data_path>/legal/<unit_id>.md | Read` and the zero-hit rule (absent file means standard content).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: the legal-page row of the unit-type table (line 599 area) and Step 3 spec template gain the two fields; a Step 2.x reads the file per legal unit and fails the unit with `LEGAL_SOURCE_EMPTY` when the file is whitespace-only.
- `.claude/skills/write-content/subroutines/units/legal-page.md`: Input lists `inputs.legal_source` (optional) and `inputs.legal_source_path` (optional); Step 2 becomes "Step 2a: verbatim source" when present, "Step 2b: standard content" otherwise; Step 3a paragraph validation and humanizer restructuring apply only to Step 2b output.
- `.claude/skills/write-content/kit/contracts.md` unit-spec contract (line 351 area) and `kit/quickref.md` legal row.

Literal spec shape:
```yaml
unit_id: privacy
unit_type: legal-page
inputs:
  legal_source_path: .spec/shared/business/legal/privacy.md   # repo-rooted, present only with legal_source
  legal_source: |
    <file text, byte-identical>
```

Exclusions:
- `write-batch/SKILL.md` `batch.reads` and `make-batch-handoffs.sh` unchanged.
- No new humanizer rule; source text is exempt from restructuring by definition.
- No change to non-legal unit types.

Dependencies: none.
