# Position

The seed's "looser + loud" direction is correct and should ship as two changes in one file. My independent grounding adds two load-bearing refinements the seed states only at a high level:

1. **Loosening `markdownField` is a strip problem, not an admit problem.** `normalizeFieldKey` (`proper-noun-core.ts:293`) lowercases and underscores the captured key, so admitting `*` into the key class would yield `**name**`, not `name`. The emphasis wrapper must be removed before normalization, or the change accomplishes nothing. This is the difference between a fix that passes the fixture and one that silently still fails.
2. **The fallback at `:159-160` is provably junk-only, so removing it carries no extraction loss.** I traced the only path that reaches it (`recordsFromMarkdown` → `markdownSections` → `fieldBlocks`) and confirmed it fires solely for files with zero parseable field lines. In that state the fallback's own `fieldMap(body)` finds nothing and fabricates a heading-keyed shell. Returning `[]` there cannot drop a real record; it can only stop fabricating a fake one.

These two facts make the change low-risk: the looser reader is confined to a named cosmetic wrapper, and the loud halt removes a code path that never produced anything valid.

# Recommended Direction

Keep the inner key class strict and tolerate only a cosmetic emphasis wrapper plus whitespace around the key (plan Fork A1). Hold the `key:` separator literal — do not admit em-dash as a separator (plan Fork B). Reshape `:159-160` to return `[]` and enrich the `:68` halt to name the expected format (plan Fork C). Pin the tolerated cosmetic set with a PASS fixture so the contract is test-defined.

Concretely:

- `markdownField` (`:286`): allow an optional emphasis run (`**` | `__` | `*` | `_`) and whitespace immediately inside the bullet and immediately before the colon, capturing the inner key with the existing `[A-Za-z_ -]+` class; strip the wrapper before it reaches `normalizeFieldKey`.
- `recordsFromMarkdown` (`:159-160`): replace the fabricated-record return with `return []`.
- `loadEvidenceRecords` (`:68`): extend the `MISSING_INPUT` message to name the evidence path and the three accepted record shapes (heading + bullet fields, frontmatter business/brand name, roster table). Keep exit 2.
- Two fixtures: one bold/whitespace PASS, one zero-usable-records HALT asserting exit 2 and no fabricated `display_name = heading`.

# Risks

- **Fail-open from over-loosening (highest).** Any widening of the *separator* or the inner key class risks reading prose lines as fields and admitting unapproved names — the dangerous direction for a gate. Mitigation: wrap-and-strip only (Fork A1), separator stays `:`, contract pinned by fixture.
- **Uniform application surprise.** `markdownField` feeds both `fieldMap` (`:175`) and `fieldBlocks` (`:216`); the loosening changes both. This is desirable (consistent reader) but must be verified, not assumed — the HALT fixture and existing PASS fixtures together cover it.
- **Directory-path diagnostic precision.** When `proper_noun_evidence_path` is a directory, the halt can name only the directory, not the one offending file. Acceptable: the incident was single-file, and naming the expected format already resolves the operator's ambiguity. Worth a one-line note in the message, not a per-file scan.
- **Em-dash acceptance-criterion literalism.** The seed lists "em-dash-tolerant" parsing; reading that as separator-tolerance would breach the structural constraint. Resolve by pinning em-dash handling to value-internal/cosmetic only in the fixture (Fork B), and flag for synthesis if the operator meant separator tolerance.

# Simpler Alternative

Ship only Workstream 1 (loosen the reader) and defer the fallback/halt change. The loosening alone prevents the actual incident, since the bold-marker case would now parse. But this leaves the silent-degradation failure mode intact for any *other* unreadable shape — the gate would still fabricate a junk allowlist and flag everything. The operator's stated intent is explicitly "looser + loud," and the loud half is the part that converts a future silent failure into an obvious one. I recommend against this shortcut: the two changes are complementary and the loud half is the cheaper of the two to implement.

# Checklist

- [ ] Rewrite `markdownField` (`:286`) to strip a cosmetic emphasis wrapper + whitespace around the key; inner class unchanged; separator stays `:`.
- [ ] Verify `**Name**`, `*Display Name*`, `_label_`, and surrounding whitespace all normalize to the expected strict keys.
- [ ] `recordsFromMarkdown` (`:159-160`) returns `[]` for zero-record files; confirm no legitimate record is dropped (Finding 2 trace).
- [ ] Enrich `:68` `MISSING_INPUT` message to name path + the three accepted record shapes; keep exit 2.
- [ ] Add bold/whitespace PASS fixture under `test/fixtures/proper-noun-*`; assert page passes.
- [ ] Add zero-usable-records HALT fixture; assert exit 2 and no fabricated heading record.
- [ ] Wire fixtures into `test/run-fixtures.ts`; confirm existing `proper-noun-pass/` and `proper-noun-frontmatter-table-pass/` still pass.
- [ ] `bun run hooks:typecheck` green.

## Rebuttal Addendum

Codex's independent position and mine converge on the load-bearing shape: wrap-and-strip inside `markdownField`, hold the separator at `:`, stop the fallback from fabricating a record, enrich the existing `MISSING_INPUT` halt, and register the fixtures in the existing content-quality harness rather than a parallel runner. I support that convergence; the rebuttal below is where Codex's independent position sharpens mine, where mine should hold a tighter line than Codex's, and one live-code reason that strengthens Codex's own recommendation.

**1. Codex's wrapper-asymmetry point sharpens Fork A1 — concede and adopt.** My independent position described A1 as "an optional emphasis run around the key," which is underspecified: it does not say the leading and trailing run must match. Codex is right that admitting `**Name*` or `__Name_` would blur cosmetic tolerance into malformed-markup tolerance. The fix is a *complete-wrapper* strip — either require the same marker on both sides or normalize through a small helper that only removes balanced wrappers — so an unbalanced run fails to parse rather than parsing to a half-stripped key. This belongs at `markdownField` (`:286`), the single bullet-field reader, and it tightens rather than widens the contract. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**2. Codex's table-header caution is accurate against live code — accept as the scope boundary, with one placement note.** I confirmed it this turn: `tableFieldBlocks` (`:238`) normalizes header cells directly through `normalizeFieldKey` (`:243`) and never routes through `markdownField` (`:286`), so a wrap-and-strip confined to `markdownField` leaves bolded table headers (`| **Name** |`) unsupported. That is the correct boundary — the incident and this issue are scoped to bullet fields, and widening to tables is out of scope. My only addition: implement the strip as a named helper rather than inline regex, so a future bolded-table-header fix is a one-line reuse at `:243`. Do not make that reuse now; just do not foreclose it. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**3. Where I hold a tighter line than Codex: the fallback.** Codex writes the fallback "should be removed or reshaped to return no records." "Reshaped" leaves room for some salvage branch to survive. My Finding 2 trace establishes the branch at `recordsFromMarkdown` (`:159-160`) is reached only when the file has zero parseable field lines, so there is nothing legitimate to salvage. The precise instruction is `return []` and nothing else — no residual `fieldMap(body)` attempt — because any retained salvage logic re-creates the exact junk-allowlist path the issue exists to remove. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**4. A live-code reason that strengthens Codex's rejection of its own simpler alternative.** Codex lists the A2 path (add `*`/`_` to the key class and strip inside `normalizeFieldKey`) as a simpler alternative it does not recommend. I agree, and the deciding evidence is the shared normalizer: `normalizeFieldKey` (`:293`) is also called by `tableFieldBlocks` (`:243`), so stripping emphasis there would silently change table-header normalization as a side effect — a scope leak into table parsing that A1's `markdownField`-local strip avoids entirely. That makes A1 not just lower fail-open risk but lower blast radius, on live-code grounds. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

**5. Diagnostic assertions — full agreement.** Codex's point that the HALT fixture should assert the `MISSING_INPUT` code and key substrings (the path, a format phrase) rather than the entire message is correct and matches how `loadEvidenceRecords` (`:68`) and the existing harness behave; it keeps the enriched message editable without making the test brittle. (`.claude/skills/test-content-quality/test/run-fixtures.ts`)

Net: no real fork remains open between the two independent positions. Both land on A1 (complete-wrapper strip), separator held at `:`, `return []` at the fallback, an enriched exit-2 `MISSING_INPUT` halt, and two fixtures in the existing harness. Synthesis can finalize without escalation.

**Deeper round (operator-requested rebuttal-of-rebuttal — answering Codex's rebuttal addendum directly).** Codex's rebuttal raises one named code path against my "no extraction loss" claim: it asks implementation to preserve the `isEvidenceHeading(section.heading)` branch in section parsing so a heading-shaped person/credential record survives while a generic `# Team` title does not become a fake allowlist entry. I traced it this turn, and the distinction is real but does not land as a correction — here is the precise reconciliation.

1. **The two paths are mutually exclusive branches, so the recommended change cannot touch Codex's named path.** The evidence-heading record is produced at `recordsFromMarkdown` (`:155`): `if (blocks.length === 0 && isEvidenceHeading(section.heading)) return [recordFromFields(..., section.heading, new Map())]`. That record flows into `records`. My recommended change is `return []` at `:159-160` **only**, and that fallback executes solely when `frontmatterRecords.length + records.length === 0` (`:158`). When the `:155` branch fires, `records.length > 0`, `:158` returns, and `:159-160` never runs. The change is physically incapable of dropping a `:155` record. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

2. **My "no extraction loss" claim was already anchored to `:159-160`, so Codex's "it is true for the specific fallback, but…" is additive, not corrective.** I scoped the claim to the final fallback by line number, and the `:155` evidence-heading path was never inside it. So there is no loosening to walk back. Codex's contribution is better read as naming a preservation constraint the implementer must not violate while removing the fallback, which I accept and adopt.

3. **The actionable payload the deeper round surfaces — a fixture-design constraint neither first-round position stated.** Because `:155` produces a record whenever the heading itself satisfies `isEvidenceHeading` (`:309-310`: a `TITLE_PREFIXES` prefix such as `Dr. `, or a `CREDENTIAL_SUFFIXES` match like `, MD`), the zero-usable-records HALT fixture must use a heading that **fails** `isEvidenceHeading` — e.g. `# Team`, not `# Dr. Jane Smith`. If the HALT fixture's heading is itself a title/credential, the `:155` branch fabricates a record, `records.length > 0`, the file does **not** halt, and the fixture silently exercises the wrong path. This converts Codex's abstract preservation note into two concrete synthesis constraints: (a) implementation edits `:159-160` only and leaves `:155` intact; (b) the HALT fixture heading must be a plain non-evidence title so the halt actually fires. (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`)

Deeper-round net: still no decision fork — Codex's named path and mine are compatible, the recommended change already preserves `:155` by construction, and the only new output is two sharper constraints for the synthesis checklist (touch `:159-160` only; HALT fixture heading must fail `isEvidenceHeading`). Synthesis remains ready to finalize without escalation.

## Addendum Log

- 2026-06-30 — Initial independent planning position from imported seed. Grounded in a full re-read of `proper-noun-core.ts`; emphasizes the strip-not-admit nuance and the provably-junk-only fallback.
- 2026-06-30 — Claude planning rebuttal against Codex's independent position only (not its rebuttal). Confirmed `tableFieldBlocks:238` → `normalizeFieldKey:243` bypasses `markdownField` against live code; conceded the complete-wrapper-strip refinement, held `return []` over "reshaped," and added the shared-normalizer scope-leak argument for A1.
- 2026-06-30 — Operator-requested rebuttal-of-rebuttal (deeper round) answering Codex's rebuttal addendum. Traced `recordsFromMarkdown:155` (isEvidenceHeading branch) vs `:159-160` (fallback) as mutually exclusive at `:158`; established the change preserves `:155` by construction and surfaced the HALT-fixture heading constraint (must fail `isEvidenceHeading`, `:309-310`). No new fork.
