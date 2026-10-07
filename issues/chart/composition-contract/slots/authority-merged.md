# authority: merged A + B

Sources: slots/authority-A.md, slots/authority-B.md. HEAD 09f8b8047, 2026-10-06.

## Agreed (A,B)
- Keeping one writer source per section cannot meet #139 under the locks. merged_sources beside content_source is two truths. Implicit props-only from required_fields fails because most roles have required_fields [] and writer sections also carry legit prop overrides (section-shape-contract.ts:3-116, content-extraction.md:202-211).
- One shared normalizer turns a section's declaration into one internal union (writer sources | props-only | canonical). Every reader uses it: orphan rule 19, Gate 11, validateOrphan, vocabulary emission, extraction, coverage, assembly.
- An empty writer source list is invalid, never another spelling of props-only. Writer and canonical never mix on one section.
- Extraction parses each listed source separately, keeps heading and unit boundaries, then projects the ordered groups into one component entry. Scalar conflicts need an approved framing value or a named projection, never first or last wins (extract-template-family.ts:315-365,438-468). Shape-acceptance decides which projections are valid. (B, A accepts over A's per-source-entries idea, because a carried component takes one props set.)
- Consumer counts are per writer-source edge. Props-only counts zero. Real N:1 slicing checks stay.

## Q1 · How sections declare authority (open between A and B)
- O-A (A recommends): keep `content_source` / `content_mapping`, allow a string or an ordered array, add an explicit props-only marker as a third exclusive branch beside `dataSource`. Reason: legacy compositions must still be read either way, so B's object syntax still needs the same normalizer plus a second syntax. Fewer moving parts and no repo-wide migration.
- O-B (B recommends): one `authority` object per section `{kind: writer, sources: [...]} | {kind: props} | {kind: canonical, ...}`, with a schema/version boundary. Reason: one field model for custom and template, mutual-exclusion checks disappear.

## Q2 · Props-only output (B, A accepts)
- 2a recommended: a props-only section still gets a normal component entry (consumer key, component, resolved props, blocks may be empty). Keeps page-assembly's "every resolved-composition section has an entry" (page-assembly.md:203) and one render path. Validated against the component Props via Gate 8 (composition-validator.md:221), not required_fields.
- 2b: render straight from composition props with no entry. Second render path that later readers can skip. (A originally proposed this.)

## Q3 · Data entry key (B, A accepts)
- 3a recommended: each composition section gets a stable consumer ID, unique per page or template. Extraction, coverage and assembly store and read by it. Sources and H3 slices become input bindings, not key names. Existing simple keys are kept as IDs at migration. Media assignments join on the same ID (media-copy Taken).
- 3b: keep source-derived keys, first source anchors a multi-source key, props-only gets an explicit key. Reordering sources renames the entry.

## Done-criteria (pending, A,B)
Two-source carried component renders both bodies in order, reversed order flips them, unknown or duplicate source fails, removing an assignment exposes the orphan, props-only stats band beside a real consumer leaves one consumer, empty stats payload fails Props validation, writer-plus-override sections stay writer consumers, two instances of one component, stale vocabulary mapping fails. Old fixture suite passing proves nothing about the new mechanism (verify-composition-rules-fixtures.js:126-145,177-185).

## Rebuttal applied (slots/authority-rebuttal-B.md)
- F1: O-A's gain is fewer changes to existing producer declarations, not unchanged downstream readers. Both options change extraction, coverage, vocabulary and assembly. O-B still rejects bad branch combinations at the boundary. Q1 stays an operator choice. A keeps O-A, B keeps O-B.
- F2: the composition slot audit (test-audit-design-impeccable composition-slot-audit.md:64-65,75) also reads the normalized authority and tells missing from conflicting.
- F3: A withdraws the array-plus-N:1 ban. A shared source inside a combined consumer needs a resolved slice binding, ambiguity reported before projection. Done-criterion added: a combined consumer sharing one source with another real consumer.
- F4: Gate 8 today checks only dataSource projections (composition-validator.md:215-221). The leaf extends that Props check to props-only inputs, plus item fields and count. Props-only cannot bypass the related-links and service-area framing ownership rules (:222,233).
- F5: consumer IDs apply to local writer and props-only entries. Canonical sections keep their shared dataset identity, and the consumer ID only names the render obligation and media joins.
- F6: in a conditional combined section, one source present and one missing is a named problem, never a silent skip. Family-membership must give one resolved page set to extraction, orphan checks and coverage.
