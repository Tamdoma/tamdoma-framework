# Section content authority

## Question
Q1: Keep one writer source per section, or an explicit authority union (ordered sources array, props-only marker)?

### Carries
- L05: issues/closed/website-build-contracts/compositions-rules/brief.md:4,10-12.

## Findings
- A D4/D5; B C11-Q1: a merged_sources annotation beside content_source creates two truths.
- Round 12 exchange (2026-10-06): A view slots/authority-A.md, B blind round slots/authority-B.md, merged slots/authority-merged.md (B rebuttal F1-F6 applied), rebuttal slots/authority-rebuttal-B.md. Open between A and B: Q1 syntax (A existing fields with a list, B one authority object). Agreed: props-only gets a normal entry (2a), stable consumer ID per section (3a).

## Taken
Operator 2026-10-06 Round 12 verbatim: "q1 a | q2 a | q3 a |".

Reason (operator): recommended options. Smaller change for existing plans, one render path, data keys that never move.

- Q1 (1a): `content_source` (custom) and `content_mapping` (template) accept one ID or an ordered nonempty list of writer section IDs. A props-only marker is a third exclusive branch beside `dataSource`. Empty list is invalid. Writer and canonical never mix.
- One shared normalizer turns each declaration into one internal union (writer sources | props-only | canonical). Every reader uses it: rules 13 and 19, Gate 11, validateOrphan, vocabulary emission, composition-slot-audit (test-audit-design-impeccable composition-slot-audit.md:64-65,75, telling missing from conflicting), extraction, coverage, assembly.
- Extraction parses each listed source separately, keeps heading and unit boundaries, then projects the ordered groups into one component entry. Scalar conflicts need an approved framing value or a named projection. Shape-acceptance decides valid projections.
- Consumer counts are per writer-source edge. Props-only counts zero. A shared source inside a combined consumer needs a resolved slice binding, ambiguity reported before projection. Real N:1 checks stay.
- Conditional combined section with one source present and one missing is a named problem, never a silent skip.
- Q2 (2a): a props-only section gets a normal component entry (consumer key, component, resolved props, blocks may be empty). Gate 8 Props check (composition-validator.md:215-221) is extended to props-only inputs with item fields and count. Related-links and service-area framing ownership rules still apply (:222,233).
- Q3 (3a): each local writer or props-only composition section gets a stable consumer ID, unique per page or template. Extraction, coverage, vocabulary and assembly store and read by it. Sources and H3 slices are input bindings. Existing simple keys are kept as IDs at migration. Canonical sections keep their shared dataset identity. Media assignments join on the consumer ID.
- Done-criteria: two-source component renders both bodies in order, reversed order flips them, unknown or duplicate source fails, removed assignment exposes the orphan, props-only stats band beside a real consumer leaves one consumer, empty stats payload fails Props validation, writer-plus-override stays a writer consumer, combined consumer sharing a source with another consumer, two instances of one component, stale vocabulary mapping fails.

Foreclosed: one source per section; merged_sources annotation; props-only inferred from required_fields; separate authority object (1b); props-only rendered without an entry (2b); source-derived keys (3b).
