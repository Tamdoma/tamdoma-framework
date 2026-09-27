# Design: hero-subheadline

## Binding decisions, verbatim

### Chart destination (template-family-hero CHART.md)
extract-template-family.ts projects the hero's first post-H1 paragraph into subheadline and the rest into body, as section-shape-contract.ts requires, so every template family with a hero extracts. verify-extract-template-family-fixtures.ts passes on unmodified code, including fail-shape-mismatch/services, and runs in framework:verify:core.

### Operator constraints
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- Pitfall recorded at intake (B): a negative fixture must satisfy earlier fields to reach its intended failure. fail-shape-mismatch/services halts on eyebrow first.

### Excluded here
- Website path contracts (#57): website-path-contracts.
- No change to the hero contract in section-shape-contract.ts. The extractor follows it. `eyebrow` stays a composition prop, per the contract text.
- (A) Composition props keep overriding extracted fields for every role, as today (extract-template-family.ts:451-454). This leaf does not add a writer-only rule for `subheadline`.
- Held disagreement (B): B asked for a boundary that stops a composition `subheadline` prop from masking a missing writer paragraph, with a negative and a stale-prop fixture. A kept the uniform prop rule because the contract does not forbid a hero prop, and a per-field exception is a second rule for one field. The implementer does not add the boundary. The operator can reopen it.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow. Tests are real extractor runs on fixture writer pages and compositions through the existing runner. The negative cases are criterion 3 (no paragraph) and criterion 4 (shape mismatch reached). Verification is a real invocation of `test:extract-template-family`.

## Leaf architecture
- Owned: the `hero` case in `applyRoleProjection` and (B) the hero `blocks` built before it (extract-template-family.ts:435-446), the extract-template-family fixtures (fail-shape-mismatch composition, a new no-subheadline fixture, pass-three-families expected output), and the `framework:verify:core` script list in package.json.
- Paragraph splitting reuses whatever the extractor already uses to split lead text into paragraphs. If nothing exists, split the lead body on blank lines in one local expression.
- Dependencies: none.
