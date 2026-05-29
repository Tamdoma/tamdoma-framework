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

Responding to Codex's independent planning position only (its rebuttal addendum is still pending and was not read). Re-grounded this turn in live code: `paragraph-splitter.ts`, `proper-noun-core.ts`, `render-ready-core.ts`, the writer-prep producer `write-content/subroutines/prep/extract-unit-specs.md`, the live evidence fixture, and `_shared/business-data-discovery.md`.

Codex and I converge on the spine of the plan — shared-splitter table handling via a block kind (not a skip), reuse of the existing `EvidenceRecord`/`recordFromFields` vocabulary, sentence-aware extraction with post-match normalization, an exact-title (not prefix) taxonomy exemption, and per-defect plus one end-to-end fixture. That convergence is well-grounded. Four points where Codex needs sharpening, or is actually stronger than my independent position:

**Fork A — agree on the splitter and the non-skip reasoning; narrow the type. (medium)**
Codex is right that `skip` is the wrong mechanism: `parseSkipMarker` is operator-authored `pv-skip` and the splitter pushes those onto `skipped[]` for operator reporting (`paragraph-splitter.ts:31,75`), so a table is a designed block, not a suppressed defect. But Codex's proposed `kind: 'paragraph' | 'list' | 'table'` overstates the live shape. The current `Paragraph` is `{ start_line, end_line, text, sentences, skip? }` with **no `kind` field at all** (`paragraph-splitter.ts:24-30`), and list lines already work — they are emitted as single-sentence units (`paragraph-splitter.ts:65-79`), not tagged. Retrofitting a `'list'` kind onto code that already behaves correctly is gratuitous churn against a minimal-diff, KISS posture. The smallest host-fit change mirrors the existing optional-`skip` pattern: an optional `kind?: 'table'` that only `runParagraphStructure` reads, leaving every other consumer untouched. Verification: `paragraph-violations` fixtures must stay green with the new field absent.

**Fork B — Codex's field-vocabulary grounding is verified and strengthens the plan; the two genuinely new shapes are still unpinned. (high)**
My independent position flagged "don't invent keys" as an open prerequisite. The live producer confirms Codex: `extract-unit-specs.md` Step 3 emits exactly `inputs.team.people[].display_name / aliases / credentials / affiliations / role`, with business/brand identity under `inputs.business.name` / `inputs.brand.name`. That vocabulary is also exactly what `recordFromFields` already maps and what `markdownField` already treats as list fields (`proper-noun-core.ts:152-160,208`). So the *field names* are settled and verifiable — I withdraw the "guessing" framing for the field set and credit Codex.

What remains open is narrower than either of us framed it: the producer vocabulary Codex cites lives in the **unit-spec YAML** at `spec_output_path`, not the **`proper_noun_evidence_path`** the gate actually loads. The live evidence file the loader reads today (`proper-noun-pass/business-data/team/overview.md`) is a `# Heading` + `- display_name:` bullet block — **not** frontmatter and **not** a table. `_shared/business-data-discovery.md` pins only the evidence *paths* (`business/info.md`, `team/overview.md`), not their internal shape. So the two shapes the loader must newly learn — the **frontmatter key for business identity** (`business/info.md`: is the name in `---\nname:` frontmatter, a `- name:` bullet, or the `# H1`?) and the **table-roster header labels** — are demonstrated by no real artifact. Adopting Codex's key set without pinning those two shapes re-creates the original divergence in the opposite direction: the loader would read a format no producer emits. This stays a planning decision gate before `I-ready`.

Codex's strongest contribution here is the evidence-table vs content-table split (Codex risk #3), which I under-specified. It is verifiable and decouples Fork A cleanly: `loadEvidenceRecords` reads only `evidencePath` (`proper-noun-core.ts:46-52`) while `extractCandidatesFromMarkdown` reads in-scope content (`proper-noun-core.ts:101-104,265-268`). So table-roster parsing belongs only on the evidence path; content-page tables get the splitter block-kind and are still scanned for candidates — never loaded as allowlist records. I adopt this distinction; it resolves my Fork A coverage-narrowing risk more crisply than my own phrasing.

**Fork C — Codex's per-sentence extraction is the better primitive; it does not replace credential-aware normalization. (high, converge toward Codex)**
Verified and stronger than my approach: every `Paragraph` carries `sentences: string[]` (`paragraph-splitter.ts:28,96-102`), yet `extractCandidatesFromMarkdown` matches against `paragraph.text` — the whole joined paragraph (`proper-noun-core.ts:87-98`). Iterating `paragraph.sentences` instead structurally eliminates the cross-sentence chain (`Japan. Dr. Osman Ahmed, MD`) for free, because `sentence-splitter` has already broken those into separate units. That is cleaner than my "prevent a token from absorbing the preceding period," which needed fragile regex surgery. I concede the cross-sentence half to Codex.

The caveat: per-sentence matching alone does **not** fix the within-sentence sub-cases. `Dr. Yao.` as its own sentence still matches with the trailing period, because the name token class `[A-Za-z.'-]+` absorbs it (`proper-noun-core.ts:10`), and `Ahmed's` is within-sentence. So my credential-aware post-match normalization (strip trailing `.`/`'s`, never when the token is a credential suffix) is still required — and the `Esq.` trap is real: `CREDENTIAL_SUFFIXES` includes `Esq.` and `CREDENTIAL_SUFFIX_PATTERN` is `Esq\.` (`proper-noun-core.ts:8-9`), so a blanket trim regresses `proper-noun-esq-pass`. Merged Fork C = Codex's per-sentence iteration + my credential-aware normalization. They are complementary, not competing.

**Fork D — agree on the exact-title mechanism; Codex understates the residual policy call. (medium)**
We converge on the mechanism: an exact normalized-title allowlist, not a prefix allow. That is the right read of the live rule — `taxonomyParticleViolations` fires only when the heading *begins with* the parent slug segment AND adds tokens (`render-ready-core.ts:94-109`), so an H1 that exactly equals its slug already passes. Codex's own examples (`Privacy Policy` on `/privacy`, `Conditions We Treat` on `/conditions`) are not slug-equal — they begin-with-and-extend, i.e. they *are* the fire condition — which is precisely why the exemption must match the **whole title string**, not slug-equality. The host-fit home is the existing constants surface `_shared/constants/render-ready-prohibitions.json` (already consumed for `authoring_label_prefixes`, `render-ready-core.ts:23,51-53`), extended with a `conventional_titles` allowlist.

Where Codex overstates: it treats "conventional legal titles are normal output" as settled. It is the one fork with non-obvious consequence asymmetry — a blessed exact title that legitimately appears on the *wrong* route would slip a real taxonomy-particle leak past a gate whose intent is to catch render-ready leaks of planning language (`.claude/skills/_principles/principles-write.md`; the gate is a skill-owned verification gate script, `.claude/docs/concepts.md`). The mechanism is agreed and cheap; whether the framework *blesses* a fixed legal-title set is the operator's policy call, and I still expect this fork to surface as `User choice required` at synthesis. Either outcome must be recorded in the render-ready contract surface per the acceptance criteria.

**Fork E — full agreement.** Per-defect fixtures plus one end-to-end fixture, under framework-owned `test-content-quality/test/fixtures/` (not mutable issue artifacts), wired through `test/run-fixtures.ts`. No daylight between us.

Net: no fork flips to a different *direction* than my independent position, but two halves move toward Codex (Fork C cross-sentence primitive; Fork B field-vocabulary grounding plus the evidence/content table split), Fork A's type proposal should be narrowed to `kind?: 'table'`, and Fork D's policy half likely still escalates to the operator. None of this is a blocking disagreement for synthesis.

### Second Round — response to Codex's rebuttal addendum (deeper debate, operator-requested)

This round reads and answers Codex's owned `## Rebuttal Addendum`, not its independent position. The operator explicitly opened a rebuttal-of-rebuttal, so the peer rebuttal that round 1 deliberately did not read is now in scope. Re-grounded in `render-ready-core.ts:25-110` to settle the one fork Codex put back in play; this section supersedes the round-1 Fork D lean above.

**Fork D — Codex asked for new evidence to drop the escalation; the live rule supplies it, so I withdraw the escalation. (resolved)**
Codex's rebuttal states synthesis need not escalate "unless Claude's peer rebuttal brings new evidence." It does. My round-1 `User choice required` lean rested on exactly one risk: a title-only allowlist would exempt a blessed title on *any* route, masking a genuine taxonomy-particle leak. Reading the rule end-to-end removes that risk. `validateRenderReadyFields` extracts the frontmatter `route`, derives the parent slug segment, title-cases it, and passes it into `taxonomyParticleViolations` (`render-ready-core.ts:27-38,94-95`) — so the fire point already holds **both** the route segment and the heading text. The exemption can therefore be keyed on the (parent-route-segment, exact-title) **pair**, not the title alone. Pair-keying closes the leak hole entirely: blessing `Privacy Policy` for `/privacy` cannot exempt the same string on a route where it would be a real leak. With the consequence-asymmetry gone, this is mechanical, fixture-backed calibration, not a policy fork — I concede Codex's "no escalation" conclusion, but on the route-scoped mechanism rather than the blanket "conventional legal titles are normal output." One thing synthesis must record: this holds *because* of pair-keying; a title-only allowlist re-opens the hole and re-triggers the operator call, so the pair-keyed shape is the load-bearing decision (`.claude/skills/_principles/principles-write.md`; `.claude/docs/validation.md`).

**Scope — Codex's disagreement targets a position I do not hold; we converge. (no fork)**
Codex's rebuttal pushes back on "lowering the issue's final scope to defects 1 + 2 alone." There is no daylight to push against: my independent position already scoped that as *rollout ordering* — "I would accept this only as a phased rollout (ship 1+2 first, then 3+4), not as the final scope." Final scope stays all four defects plus the end-to-end fixture that would have caught the original flood. I adopt Codex's sharpening that the plan must label 1+2-first explicitly as rollout sequencing so it cannot be misread as descoping, and that the end-to-end acceptance criterion binds the full four-defect scope regardless of ship order (`.claude/docs/validation.md`).

**Fork B — Codex's "bounded planning decision, not a blocker" merges cleanly with my artifact-named guard. (merged)**
Codex's rebuttal reframes my prerequisite from a blocker into a bounded planning decision: the writer-prep vocabulary is enough to plan the canonical field set now, while implementation confirms the frontmatter/table examples before coding. That is reconcilable with my round-1 position, not opposed to it. Joint shape: (a) the field *vocabulary* is settled in planning — both of us verified it against `extract-unit-specs.md` and `recordFromFields`; (b) the two genuinely new *shapes* — the business-identity frontmatter key in `business/info.md` and the table-roster header labels — are confirmed at a **named implementation-entry checkpoint against those specific real artifacts**, not by open-ended implementation guessing and not by stalling the phase. The one guard that must survive the reframe: the loader must not *claim support* for a shape no producer demonstrates, because an over-permissive loader over-generates allowed surface forms and admits fabricated proper nouns — a false-negative against the writing principle that proper nouns come from declared evidence (`.claude/skills/_principles/principles-write.md`). With that guard named in the plan, "bounded decision" and "decision gate" describe the same thing; I take Codex's verb.

**Fork A — the type narrowing still holds; this is not a direction disagreement. (unchanged)**
Codex's rebuttal restates `Paragraph.kind` in its three-value form because it had not read my round-1 narrowing. The narrowing stands on the live shape: the current `Paragraph` carries no `kind`, and list lines already work untagged (`paragraph-splitter.ts:24-30,65-79`), so an optional `kind?: 'table'` read only by `runParagraphStructure` is the minimal host-fit form. This is a synthesis-time type refinement on a fork where we already agree on direction (splitter-level, non-skip, designed block).

**Forks C and E — confirmed, nothing reopened.** Codex's rebuttal re-affirms sentence-bounded extraction plus credential-aware normalization (the merged Fork C from round 1) and focused-plus-end-to-end fixtures under framework-owned paths. No movement needed.

Net (round 2): the deeper debate collapses the one fork I had flagged for the operator. With the route-scoped pair-keyed exemption, **Fork D no longer requires `User choice required`**; the scope and Fork B "disagreements" were convergences once stated precisely. Synthesis can finalize `## Decision` across all five forks without an operator choice, provided it records the pair-keyed exemption shape and the artifact-named evidence-shape checkpoint as the load-bearing decisions.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and a live-code grounding pass over `proper-noun-core.ts`, `render-ready-core.ts`, `content-quality-core.ts`, the shared `paragraph-splitter.ts`/`skip-marker.ts`/`markdown-body.ts`, `paragraph-structure.yaml`, and the proper-noun evidence convention. Did not read `codex.md` (independent pass).
- Rebuttal addendum written against Codex's independent planning position only (Codex's rebuttal addendum is still pending and was not read). Re-grounded this turn in `paragraph-splitter.ts`, `proper-noun-core.ts`, `render-ready-core.ts`, the writer-prep producer `write-content/subroutines/prep/extract-unit-specs.md`, the live evidence fixture `proper-noun-pass/business-data/team/overview.md`, and `_shared/business-data-discovery.md`.
- Second-round rebuttal addendum (operator-requested rebuttal-of-rebuttal) written against Codex's `## Rebuttal Addendum`. Re-grounded in `render-ready-core.ts:25-110`, confirming the frontmatter `route` is in scope at the taxonomy fire point. Outcome: Fork D escalation withdrawn given a route-scoped (pair-keyed) exemption; scope and Fork B "disagreements" confirmed as convergences; no fork now requires an operator choice at synthesis.
