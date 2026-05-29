# Position

The seed is correct that all four misbehaviors are framework-owned and that the root cause is a single pattern: the `test-content-quality` gate's rules are calibrated against a narrower set of conventions than the framework actually uses to author evidence and content. After reading the live code, I hold three convictions:

1. **Defects 1 and 2 (loader + extractor) are unambiguous bugs and produced essentially the entire ~450-finding flood.** They are the priority and the lowest-risk to fix, because they live in one file (`test-content-quality/scripts/proper-noun-core.ts`) and have rich existing fixture coverage.
2. **Defect 3 (table-as-paragraph) is real but is the one architecturally consequential fork**, because the fix lives in a *shared* primitive (`_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`) that the proper-noun extractor *also* consumes. The naive fix ("skip tables") trades a paragraph-structure false-positive for a proper-noun false-*negative*. This must be resolved deliberately, not incidentally.
3. **Defect 4 (taxonomy-particle on conventional titles) is a policy decision, not a clear bug**, and my live read narrows the seed's claim: the rule only fires when an H1 *begins with* its route's first slug segment and adds trailing tokens — an H1 that *exactly equals* its slug already passes. I lean toward keeping the detector strict with a documented exempt-set, but I expect this fork to escalate to the operator at synthesis.

The deepest framework-intent point: a deterministic verification phase exists to check upstream deliverables against the framework's *own* conventions (`.claude/docs/reference-index.md` routes `test-content-quality` to the validation and phase-lifecycle docs and to `principles-write`/`principles-test`). A gate calibrated against conventions the producing skills do not follow inverts that intent. The fix is not "loosen the gate" — it is "teach the gate the framework's real authored shapes," which must be done without weakening its protective value.

# Recommended Direction

## Fork A — table detection belongs in the shared splitter, but segment-once / decide-per-rule

`splitParagraphs` (`paragraph-splitter.ts`) already special-cases three block kinds: fenced code (`inFence`, fully skipped), list lines (`isListLine`, each emitted as its own single-sentence unit), and `<!-- pv-skip: -->` markers. A markdown table row (`|`-delimited) matches none of these, so consecutive rows accumulate in `pendingLines` and join into one oversized paragraph that trips the 45-word `paragraph-structure` limit. The bug is fundamentally a *segmentation* bug: a table is not a paragraph. The right altitude is therefore the splitter, mirroring the existing fence/list handling rather than bolting table logic onto each rule (DRY lens).

But the proper-noun extractor (`proper-noun-core.ts` line 86) consumes the **same** `splitParagraphs` output and today scans table text (as part of the collapsed paragraph). A wholesale "skip tables like a fence" would silently stop proper-noun candidate extraction from content-page tables — converting a paragraph-structure false-positive into a proper-noun false-negative. That is the opposite calibration error and is unacceptable on the Intent/Security lens.

Recommendation: **detect a contiguous markdown-table block in the splitter and represent it as a distinct, labeled unit** (a `Paragraph` carrying an explicit designed-block kind, analogous to how list lines are emitted as bounded units), then let each rule apply its own policy:

- `paragraph-structure` exempts the designed-block table from the word-count limit (honoring the documented designed-block exception).
- proper-noun extraction continues to read the table's cell text (no coverage regression).

This segments once and decides per rule, instead of forcing one skip decision to serve two rules with opposite needs.

## Fork B — pin the canonical evidence-format contract before the loader hard-codes keys

Defect 1's fix in `recordsFromMarkdown`/`fieldBlocks` must teach the loader two new shapes: YAML frontmatter (the business name) and markdown-table rosters (team/collaborators). The hazard: the loader currently reads a hand-authored `# Heading` + `- display_name:`/`- credentials:`/`- affiliations:` block (live example: `proper-noun-pass/business-data/team/overview.md`). If we invent *new* frontmatter key names and table header columns, we re-create the same divergence in the opposite direction — the loader would read a format the producer still does not emit.

Recommendation: **derive the frontmatter key set and table header → field mapping from the actual Phase 0/1 business-evidence producer**, then document that contract in `proper-noun-source.md` (the loader's advertised contract surface) so it is auditable. `_shared/business-data-discovery.md` pins the *paths* (`business/info.md`, `team/overview.md`) but not their internal shape; pinning the shape is a planning decision gate that must close before implementation, otherwise Workstream 1 is guessing. I am explicitly flagging that I have *not* confirmed the exact canonical frontmatter key (`business_name` vs `name`) or roster columns from a real artifact this turn — that confirmation is a planning prerequisite.

## Fork C — tighten the extractor by sentence-boundary-aware post-match normalization

The cleanest low-risk fix for defect 2 keeps the existing `TITLE_PATTERN`/`CREDENTIAL_PATTERN`/`AFFILIATION_PATTERN` positive matches intact and normalizes the matched surface in `matches()`/`affiliationMatches()`:

- strip a trailing possessive `'s`,
- strip a trailing sentence-final `.` **only when it is not part of a known credential suffix**, and
- prevent a token from absorbing a preceding sentence's terminal period so a match cannot start across a sentence boundary.

The trap (QA lens): `CREDENTIAL_SUFFIXES` includes `Esq.`, which legitimately ends in a period. A blanket "trim trailing period" corrupts `…, Esq.` and would regress `proper-noun-esq-pass`. The trim must be credential-aware. I prefer post-match normalization over widening/narrowing the `[A-Za-z.'-]+` token class blindly, because the class change has a wider, harder-to-reason-about blast radius across all three patterns.

## Fork D — keep the taxonomy-particle detector strict, add a documented exempt-set

The rule exists to catch a real leak: a route-slug *taxonomy particle* surfacing as a render-ready label. Loosening the detector risks letting real leaks through (Security/Intent lens). My lean is to **keep it strict and maintain a small, documented exempt-set of conventional/legal title patterns** recorded in the render-ready rule contract surface (and, if needed, the `_shared/constants/render-ready-prohibitions.json` companion), rather than weakening the fire condition. Because the evidence is weak either way and the consequence (a real taxonomy leak slipping through vs. an annoying false-positive on legal pages) is non-obvious, I expect this fork to end at **User choice required** during synthesis. Either way, the decision must be recorded in the contract per the acceptance criteria.

## Fork E — per-defect fixtures plus one end-to-end integration fixture

Extend the established `test/fixtures/proper-noun-*` and `render-ready-*` family (host-fit; that is the existing pattern) with per-defect cases, and add one integration fixture combining frontmatter+table evidence with content carrying all four shapes (a comparison table, a possessive, a sentence-boundary name, a source-backed business name in frontmatter). Wire it through the existing `test/run-fixtures.ts` harness with an `expected.json` asserting zero false-positives. This is the acceptance gate that "would have caught the original flood."

# Risks

- **Shared-splitter blast radius (high).** `paragraph-splitter.ts` is consumed beyond the gate (write-content authoring validation via the `paragraph-structure` rule whose `contract_source` is `write-content/subroutines/structure/paragraph-validation.md`). Any table-segmentation change must be regression-tested across *all* humanizer-validator consumers, not just `test-content-quality`.
- **Proper-noun coverage narrowing (high).** If Fork A is resolved as "skip tables," content-page tables silently leave proper-noun scope. My recommendation avoids this, but if the consultants/operator decide content-table proper-noun scanning is out of scope, that must be an explicit, recorded decision — not a side effect.
- **Loader over-permissiveness (medium).** A mis-mapped table column (e.g., treating a free-text "Notes" column as `affiliations`) could admit junk surface forms into the allowlist and create *false-negatives* — a fabricated proper noun passing because the loader over-generated allowed forms. The evidence-format contract (Fork B) must be precise to preserve the gate's protective intent.
- **`Esq.` trailing-period regression (medium).** See Fork C; the extractor trim must be credential-aware.
- **Contract-wording tension (low).** `paragraph-validation.md` Step 4 names "cards/callouts/accordions" but not tables; honoring "the documented exception for tables" requires reconciling that wording, not just the code.

# Simpler Alternative

If the only goal is to unblock the gate fast, the minimal viable fix is **defects 1 + 2 alone** — they produced essentially the entire ~450-finding flood and are confined to `proper-noun-core.ts` with existing fixture coverage. Defect 3 could be handled with the *existing* documented `pv-skip` marker plus a one-line contract clarification (no splitter change, no blast radius), and defect 4 could be recorded purely as a policy note with no code change.

Trade-off: this leaves the table and taxonomy convention gaps structurally unsolved — they recur on every future run and still require manual suppression, so acceptance criterion 5 ("an end-to-end fixture that would have caught the flood") would only be partially met. I would accept this *only* as a phased rollout (ship 1+2 first, then 3+4), not as the final scope.

# Checklist

Decision gates to close in planning (before `I-ready`):

- [ ] **Fork A:** confirm shared-splitter + segment-once/decide-per-rule, or fall back to gate-local skip with an explicit recorded decision on content-table proper-noun scope.
- [ ] **Fork B:** pin the canonical frontmatter keys and table header→field mapping from the real Phase 0/1 producer; document in `proper-noun-source.md`.
- [ ] **Fork C:** confirm credential-aware post-match normalization over token-class edits.
- [ ] **Fork D:** strict + documented exempt-set vs loosen detector — likely escalate to operator.
- [ ] **Fork E:** per-defect + one integration fixture via `test/run-fixtures.ts`.

Grounding/regression guardrails carried into implementation:

- [ ] No regression in `proper-noun-*`, `render-ready-*`, `paragraph-violations` fixtures.
- [ ] `bun run hooks:typecheck` and the content-quality fixture harness pass.
- [ ] Reuse `EvidenceRecord`/`recordFromFields`; no parallel record type.
- [ ] Reconcile `paragraph-validation.md` Step 4 wording to name tables explicitly.
- [ ] Record the defect-4 decision in the render-ready contract regardless of outcome.

## Rebuttal Addendum

Pending Codex's independent planning position. To be written after `planning/codex.md` contains a substantive independent position; this addendum will respond to that position only, not to any Codex rebuttal.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and a live-code grounding pass over `proper-noun-core.ts`, `render-ready-core.ts`, `content-quality-core.ts`, the shared `paragraph-splitter.ts`/`skip-marker.ts`/`markdown-body.ts`, `paragraph-structure.yaml`, and the proper-noun evidence convention. Did not read `codex.md` (independent pass).
