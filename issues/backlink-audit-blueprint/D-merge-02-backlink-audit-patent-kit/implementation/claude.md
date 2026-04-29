# Position

Planning settled the schema, the index shape, the terminology, and the validator contract. Implementation has no remaining "what to build" questions — only authoring discipline. The risk surface this phase has to manage is the gap between a kit that satisfies the schema and a kit that satisfies the **purpose** of the schema. A kit that fills every required field and still lets `[grounded]` hooks creep in where the claim doesn't actually map, or that quietly normalises USPTO metadata to seed values when the seed and USPTO disagree, would pass every structural check the planning brief specified and still reproduce the Buffalo failure at a slightly smaller scale.

I take three positions that drive the rest of this brief:

1. **USPTO verification is a single up-front pass before any patent file is authored, not an inline step per file.** The planning brief lists USPTO verification (Workstream A) and authoring (Workstream B) as separate workstreams, but doesn't pin the order. The order matters. If USPTO surfaces a kind-code or inventor surprise on patent #4 mid-authoring, every previously-authored citation_string and INDEX row is at risk of rework. Pulling all five records first means the citation-string format decision (Phase 3 below) is made against real data, not seeded examples, and authoring runs cleanly without going-back-and-forth.

2. **`[grounded]` is an explicit exception, not a default.** Planning agreed on the `[grounded] | [interpretive]` label and on lightweight inline hook bullets. It did **not** spell out the test for which label applies. Implementation must encode one. My test: a hook is `[grounded]` only if the patent's claim language directly describes the algorithmic operation the bound subroutine performs, and the entry carries a 2–3 sentence defense citing the claim phrase. Anything one paraphrase step removed is `[interpretive]`. Default label = `[interpretive]`. This makes over-claiming visible during authoring (the author has to write the defense) and costless to under-claim.

3. **Pick the canonical citation-string format up front and document it inside `kit/patent-reference/INDEX.md`.** The planning brief's checklist line "Citation strings in any existing report match the kit entries' frontmatter `citation_string` byte-for-byte" assumes there's an existing artifact to anchor against. The Buffalo report referenced in the planning brief (`buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md`) doesn't exist in the worktree — only the seed brief shows the format. The seed uses `US 6,285,999 B1 — Method for node ranking in a linked database`. That format becomes canonical: `US <comma-formatted number> <kind code if USPTO publishes one> — <USPTO-published title>`, em-dash separator, kind code suffix preserved. Documenting this in `kit/patent-reference/INDEX.md` under "Citation string format" makes it the contract instead of an emergent convention.

The mechanical work is well-defined. The risk is in the texture of the authoring — claim-grounded vs marketing-voiced, defended `[grounded]` vs labelled `[grounded]`, USPTO-verified vs seed-passed-through. The checklist below makes that texture visible.

# Recommended Direction

**Phase 0 — Implementation plan migration (precondition).** `implementation/plan.md` currently still carries the [01]-scaffold placeholder text and is a stub. Before any execution work begins, the implementation plan must be migrated to inherit the planning synthesis (intent snapshot, scope, deliverables, ordered execution structure, regression checklist, done means). This is implementation-plan-migration scope, not authoring scope, and the issue should not advance to `I-ready` until it lands.

**Phase 1 — USPTO verification gate (single pass).** WebFetch each USPTO permanent record. For each patent capture verbatim:

- title
- patent_number (with kind code as USPTO publishes it)
- full inventor list, in USPTO order, with the exact name spellings USPTO uses
- assignee at issue
- filing date (ISO format)
- issue date (ISO format)
- source URL (USPTO PatentCenter or PatFT permanent record, not Google Patents)

Output: a private authoring note per patent. Where USPTO contradicts the seed brief or either consultant's example metadata, USPTO wins; the contradiction is recorded in the entry's authoring note for the rebuttal/synthesis trail but never silently reconciled.

For each patent, after metadata capture, read the claims section and draft a 1-paragraph private note on what algorithmic operation each independent claim covers. These notes anchor mechanism summary writing in Phase 4.

**Phase 2 — Canonical citation-string format decision.**

```
US <comma-formatted number> [kind code] — <USPTO-published title>
```

Examples:

```
US 6,285,999 B1 — Method for node ranking in a linked database
US 8,577,893 [kind code TBD per USPTO] — Ranking based on reference contexts
```

The format is documented at the top of `kit/patent-reference/INDEX.md` under "Citation string format" so future maintainers don't drift.

**Phase 3 — Hook ID convention.**

```
hook_id=<patent-citation-key>-<hook-mnemonic-kebab>
```

Examples: `us-8577893-rare-word-context-collapse`, `us-6285999-iterative-link-score-propagation`. Namespaced, stable across renames, greppable. Hook IDs are mentioned in the planning brief's hook bullet template; the convention itself is implementation's call.

**Phase 4 — Patent kit entries, authored in seed order.**

For each entry:

1. Open the file with the agreed frontmatter schema. Fill metadata from the Phase 1 USPTO note, never from the seed. `binds_to_subroutines` from the seed's detector fan-out (surge → `us-8577893 + us-8407231`; context fingerprint → `us-8577893`; source topicality → `us-7603345 + us-10235423`; branded share → `us-6285999`).
2. Mechanism summary: 150–300 words. Open with 1–2 verbatim phrases from claims as anchors, then paraphrase. Avoid abstract and marketing voice. Re-read after writing and trim anything that reads like an SEO blog.
3. Detection-pattern hooks: default label `[interpretive]`. Each `[grounded]` hook carries a 2–3 sentence defense (the citation of the claim phrase that maps to the subroutine operation) **inside** the entry, not just in the addendum trail.
4. Caveats: enumerate what the patent does NOT say. Especially: any place the bound subroutine extrapolates beyond the claim. The caveat section is the structural defense against the renderer over-claiming.
5. Body `## Citation string` and `## Source` sections mirror frontmatter.

Order of authoring: `us-6285999.md` first (the simplest claim — iterative score propagation across linked nodes — anchors the prose voice for the rest), then `us-7603345.md`, `us-8407231.md`, `us-8577893.md`, `us-10235423.md`.

**Phase 5 — Data-study entry.**

`kit/data-studies/ahrefs-anchor-study-2020-04-03.md`:

- Frontmatter per the planning schema. `source_url` pinned at the URL observed on authoring day; access date in the body.
- Re-verify `n = 384,614` against the live source page; if Ahrefs has updated the article, capture both the original and observed values and flag in the body.
- Spearman correlation table verbatim. No reformatting, no rounding.
- `## Caveats` carries the "correlation is not prescription" rule explicitly. The validator at [13] should refuse any percentage prescription that cites this study.

**Phase 6 — Per-kit indexes.**

`kit/patent-reference/INDEX.md`:

- "Citation string format" header documenting the Phase 2 convention.
- Row per patent: `citation_key | patent_number | title | citation_string | file | binds_to_subroutines`.
- "Runtime lookup contract" section: fail-closed validator behavior, missing key is hard-fail.

`kit/data-studies/INDEX.md` parallels with the data-study columns.

**Phase 7 — Root index-of-indexes.**

`kit/INDEX.md` per the planning schema. No citation_key rows. The "this file is an index of per-kit resolvers" disclaimer is the canonical comment for any future reader.

**Phase 8 — Verification & smoke test.**

A short Python script (≤50 lines) under `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`:

- Loads each per-kit INDEX.md.
- Walks each row.
- Asserts the file exists, parses YAML frontmatter, and confirms frontmatter `citation_key` matches the row's `citation_key`.
- Asserts `citation_string` in frontmatter matches the row's `citation_string` byte-for-byte.
- Asserts `source_url` is non-empty and well-formed.
- Asserts every interpretive hook bullet starts with `[interpretive]` (greppable).
- Asserts every entry has a non-empty `## Caveats` section.
- Exits non-zero on any failure.

The smoke check ships in `scripts/` not `kit/` because the kit is data; tooling lives separately.

**Phase 9 — Cross-reference the existing Buffalo report (deferred verification).** The planning brief's "match byte-for-byte" check against `buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` cannot be enforced today because the artifact isn't in the worktree. Either the artifact is imported as a fixture for cross-checking, or this step is deferred to [12] (report render) where the same citation_string travels through the renderer. Recommendation: defer to [12] and record the deferral in the addendum log. Do not let this open verification block I-ready.

# Risks

Severity-ordered.

- **(High) USPTO record drift between seed and reality.** Two consultant positions on US 8,577,893 alone disagreed on inventors and filing date. The same risk applies to every other patent's kind code, assignee, and inventor spelling. Mitigation: the Phase 1 USPTO gate is non-negotiable; nothing is authored from seed values. Verification: the smoke-check script asserts each patent's `source_url` is reachable.

- **(High) `[grounded]` over-claim.** The temptation during authoring is to label hooks `[grounded]` to make the kit feel authoritative. The planning brief's "interpretive" terminology resolution doesn't itself prevent this; only authoring discipline does. Mitigation: default label = `[interpretive]`; `[grounded]` requires written defense in the entry. Verification: the smoke check asserts every `[grounded]` hook's entry contains the word "claim" within 200 chars (a heuristic, not a proof — the synthesizer should weigh whether to harden this).

- **(High) Mechanism summary drifts toward marketing voice.** Writing from claims is harder than writing from abstracts. The temptation is to default to abstract phrasing. Mitigation: 1–2 verbatim phrases from claims as anchor; paraphrase from there; trim after. Verification: the rebuttal round explicitly checks for marketing voice in each entry.

- **(Medium) Citation-string format drift.** The planning brief assumed a Buffalo report file existed for byte-for-byte anchor; it doesn't. Without an external anchor, the format choice has to be made internally and documented. Mitigation: pin the format in `kit/patent-reference/INDEX.md` Phase 2, derive it from the seed brief's example, defer the Buffalo report anchor check to [12].

- **(Medium) Spearman table transcription error.** Ahrefs may have updated the source page since 2020-04-03. Mitigation: pin `source_url` at the access-date URL; capture the access date in the file body; preserve the original 2020-04-03 publication date in frontmatter regardless of subsequent updates.

- **(Medium) Hook ID collisions or instability.** If the convention isn't enforced, two hooks could share an ID or an ID could change after a refactor. Mitigation: convention `<patent-citation-key>-<hook-mnemonic-kebab>` with the smoke check asserting uniqueness across all hook IDs.

- **(Medium) Implementation plan still carries the [01]-scaffold placeholder.** The current `implementation/plan.md` is the wrong document. If we go to `I-ready` without migrating, the executor reads stale guidance. Mitigation: implementation-plan-migration is a Phase 0 precondition.

- **(Low) USPTO URL rot.** USPTO has changed permalink structures historically. Mitigation: prefer PatentCenter URLs (more stable than PatFT); record both URLs if both exist; revisit if a future link rots.

- **(Low) Author confusion between Markdown body sections and frontmatter.** Easy to write `citation_string` only in the body, only in frontmatter, or differently in each. Mitigation: smoke check asserts byte-for-byte match between frontmatter `citation_string` and body `## Citation string`.

# Simpler Alternative

**Author each entry inline, USPTO-verifying as you go, no upfront verification gate.**

Rejected. The mid-authoring discovery cost (e.g. discovering on patent 4 that the kind code suffix is required for citation strings to round-trip cleanly, then redoing patents 1–3) outweighs the planning cost of the upfront gate. Risk-asymmetric.

**Pre-fill metadata from seed, USPTO-verify only when a field looks suspicious.**

Rejected. This reproduces the Buffalo failure mode (trust unverified metadata) at a smaller scale. The framework's whole reason for shipping a kit is to escape the "trust the cache" pattern; the implementation phase has to take that seriously.

**Skip the Phase 8 smoke check; rely on validator behavior in [13].**

Rejected. [13] checks reports against the kit; it does not check the kit's internal consistency. If the kit's `citation_key` row in INDEX.md doesn't match the file's frontmatter `citation_key`, [13] catches it only when a report happens to cite that key — and silently passes any key the report doesn't happen to use. The kit's internal consistency is best caught here, by the smoke check at authoring time.

**Treat `kit/INDEX.md` as a duplicate citation_key table after all.**

Rejected — already settled in planning synthesis. Re-stating only because implementation could quietly reintroduce the duplication during authoring if Phase 7 isn't followed strictly. The root index has zero citation_key rows.

# Checklist

**Phase 0 — Implementation plan migration prerequisite (synthesizer-side).**
- [ ] Migrate `implementation/plan.md` from the placeholder text to inherit the planning synthesis: inherited intent snapshot, implementation scope, non-goals, deliverables, complexity posture, risks, ordered execution structure, review addendum slot, regression checklist, rollout notes, done means.
- [ ] Issue does not advance to `I-ready` until migration lands.

**Phase 1 — USPTO verification gate (single pass, all 5 patents).**
- [ ] Pull USPTO permanent record for US 6,285,999. Capture title, kind code, inventor list with exact spellings and order, assignee, filing date, issue date, source URL.
- [ ] Same for US 7,603,345.
- [ ] Same for US 8,407,231.
- [ ] Same for US 8,577,893 — resolve the inventor and filed-date conflict between the two consultant examples (Patterson + Haahr vs Patterson + Tong; 2009-12-04 vs 2004-03-15).
- [ ] Same for US 10,235,423.
- [ ] Read each patent's claims section. Draft a 1-paragraph private authoring note on what algorithmic operation each independent claim covers.
- [ ] Where USPTO contradicts the seed brief or either consultant's example metadata, record the contradiction in the kit entry's body for the audit trail. Do not silently overwrite.
- [ ] Use Google Patents only as a secondary convenience view when USPTO navigation fails. Never as the primary source for any field.

**Phase 2 — Canonical citation-string format.**
- [ ] Choose: `US <comma-formatted number> <kind code if published> — <USPTO-published title>`. Em-dash separator. Kind code preserved verbatim from USPTO.
- [ ] Document the format at the top of `kit/patent-reference/INDEX.md` under "Citation string format".
- [ ] Choose data-study citation format: `<publisher>, <study_name>, <sample_size_with_commas> web pages studied, <published date>`.
- [ ] Document the data-study format at the top of `kit/data-studies/INDEX.md`.

**Phase 3 — Hook ID convention.**
- [ ] Convention: `<patent-citation-key>-<hook-mnemonic-kebab>`.
- [ ] Document in `kit/patent-reference/INDEX.md` under "Hook ID convention".
- [ ] Hook mnemonic is descriptive of the operation, not of the patent (e.g. `rare-word-context-collapse`, not `8577893-h1`).

**Phase 4 — Patent kit entries.**
- [ ] `kit/patent-reference/us-6285999.md` — branded-share binding. Mechanism anchored on iterative-score-propagation claim language. Hook label depends on claim mapping (likely `[grounded]` for the share-computation hook if claims directly describe link-weighting; otherwise `[interpretive]`).
- [ ] `kit/patent-reference/us-7603345.md` — source-topicality binding. Mechanism anchored on phrase-based document-signature claim language.
- [ ] `kit/patent-reference/us-8407231.md` — surge binding. Mechanism anchored on temporal link-based scoring claim language.
- [ ] `kit/patent-reference/us-8577893.md` — surge + context-fingerprint bindings. Both hooks default `[interpretive]`. The "rare-word context collapse" mapping the seed describes is interpretive unless USPTO claims explicitly use that algorithm.
- [ ] `kit/patent-reference/us-10235423.md` — source-topicality binding. Mechanism anchored on source-document quality-feature ranking claim language.
- [ ] Every entry's frontmatter: `source_type: patent`, `citation_key`, `patent_number`, `title`, `inventors` (list), `assignee`, `filed`, `issued`, `citation_string`, `source_url`, `binds_to_subroutines` (list).
- [ ] No `mapping_status` field anywhere.
- [ ] Every entry's mechanism summary is 150–300 words and quotes 1–2 verbatim phrases from claims as anchors.
- [ ] Every detection-pattern hook bullet uses inline format `[grounded|interpretive] hook_id=<id> → <subroutine path>: <one-sentence rationale>`.
- [ ] Every `[grounded]` hook carries a 2–3 sentence defense in the entry citing the claim phrase that maps to the subroutine's operation.
- [ ] Every `[interpretive]` hook is honestly labelled — no defense required, but the rationale should still be specific.
- [ ] Every entry has a non-empty `## Caveats` section enumerating what the patent does NOT say.
- [ ] Body `## Citation string` and `## Source` sections match frontmatter.

**Phase 5 — Data-study entry.**
- [ ] `kit/data-studies/ahrefs-anchor-study-2020-04-03.md`.
- [ ] Frontmatter: `source_type: data_study`, `citation_key`, `study_name`, `publisher`, `published`, `sample_size`, `citation_string`, `source_url`, `binds_to_subroutines`.
- [ ] Re-verify `sample_size: 384614` against the live source page on authoring day.
- [ ] Capture access date in the file body.
- [ ] Spearman correlation table copied verbatim from source. No reformatting, no rounding.
- [ ] `## Caveats` explicitly states correlations are not anchor-distribution prescriptions; the validator must reject any percentage target that cites this study as authority.

**Phase 6 — Per-kit indexes.**
- [ ] `kit/patent-reference/INDEX.md` opens with "Citation string format" and "Hook ID convention" sections.
- [ ] Row per patent with all required columns (`citation_key | patent_number | title | citation_string | file | binds_to_subroutines`).
- [ ] "Runtime lookup contract" section: missing key is hard-fail at validation.
- [ ] `kit/data-studies/INDEX.md` parallels with study columns and same lookup-contract section.

**Phase 7 — Root index-of-indexes.**
- [ ] `kit/INDEX.md` lists per-kit resolvers (patent-reference, data-studies). No citation_key rows.
- [ ] Disclaimer: "This file is an index of per-kit resolvers. It does NOT duplicate citation_key rows. Runtime consumers read the appropriate per-kit index directly."

**Phase 8 — Smoke check.**
- [ ] `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` (≤50 lines).
- [ ] Asserts: file existence per row, frontmatter `citation_key` parity, frontmatter ↔ body `citation_string` parity, `source_url` non-empty, hook ID uniqueness, every `[grounded]` hook has its claim defense in body, every entry has `## Caveats`.
- [ ] Exits non-zero on any failure. Run as the final gate before marking the issue ready for check.

**Phase 9 — Deferred verifications (recorded, not blocking).**
- [ ] Buffalo report citation-string anchor check is deferred to [12] (report render) since the artifact isn't in the worktree today. Record the deferral in the addendum log.
- [ ] If the Buffalo report is later imported as a fixture for [05] or [13], re-run the byte-for-byte check.

**Preservation constraints (must not regress).**
- [ ] No SEO-blog citations in any entry.
- [ ] No `mapping_status` field.
- [ ] Root `kit/INDEX.md` has zero citation_key rows.
- [ ] The five patents and one data study are the only entries; no scope creep.
- [ ] Every patent metadata field traces to USPTO in the addendum log.

**Acceptance gate.**
- [ ] All Phase 1–8 checklist items pass.
- [ ] Both consultants agree the implementation brief and the canonical citation-string format.
- [ ] User approves before execution begins.

## Rebuttal Addendum

Codex's independent implementation position converges on most of the structural ground. I'll catalogue the agreement first so synthesis doesn't re-litigate it, then push on five places where Codex is silent and one where I'd soften my own position.

### Strong agreement (synthesis should preserve, not re-debate)

- **Implementation plan migration precedes execution.** Codex's framing — "implementation synthesis should first lift the approved planning decision into `implementation/plan.md`" — matches my Phase 0. The current scaffold-only `implementation/plan.md` (still titled `01 backlink-audit-blueprint-scaffold`) cannot be the executable contract. Migration lands before `I-ready`.
- **Content-only scope.** Codex's "no changes to SKILL.md, no changes to existing scripts, no validator code" matches my preservation constraints. Consumer enforcement is owned by [08], [12], [13], [16], not by this issue.
- **USPTO verification gate before authoring.** Codex puts source verification as Step 2 ahead of file authoring at Step 3. I put it as Phase 1 ahead of Phase 4. Same shape: pull every record before any file is written; never copy patent metadata from either consultant's examples or from memory.
- **No SEO-blog citations.** Codex enumerates this as a verification line; I put it as a preservation constraint. Same effect.
- **Ahrefs correlation-not-prescription.** Codex frames this as a Medium risk and a verification line; I frame it as a caveats requirement and a smoke-check assertion. Same outcome.
- **Root `kit/INDEX.md` carries no citation_key rows.** Both treat this as inherited from planning synthesis, not re-decided.
- **Stale `implementation/plan.md` title** is a real document-state bug, not a runtime concern. Codex flags it as a synthesis-side fix; I treat it as part of Phase 0 migration. Same fix.

### Push 1 (high): the `[grounded]` test is unspecified in Codex's brief

Codex calls "abstract-based mechanism summaries" a High risk and the Ahrefs misuse a Medium risk, but doesn't propose a **test** for which hooks earn the `[grounded]` label vs the `[interpretive]` label. Without a written test, labels will drift toward `[grounded]` during authoring — that label feels more authoritative, and the planning brief's resolution ("interpretive" terminology) doesn't itself stop the drift. My recommended direction encodes the test: **default label = `[interpretive]`; `[grounded]` requires a 2–3 sentence defense in the entry citing the claim phrase that maps to the subroutine's operation.** This is the only proposal on the table for how to operationalize the planning brief's "no over-claim" intent, so synthesis should adopt it absent a competing test from Codex.

### Push 2 (medium): canonical citation-string format must be decided up front

Codex's checklist says "write the five patent files with the approved frontmatter" but the planning brief did not approve a canonical citation-string format — only a schema slot named `citation_string`. The format itself (kind code? em-dash vs hyphen? title capitalisation per USPTO?) is an authoring choice that, if left emergent, will produce five entries with five micro-variations the validator at [13] will then have to reconcile. My Phase 2 picks the format from the seed brief's example (`US 6,285,999 B1 — Method for node ranking in a linked database`) and pins it in `kit/patent-reference/INDEX.md` under "Citation string format". Synthesis should bake this in. The Buffalo report file isn't available as an external anchor (more on this below), so internal documentation of the format is the only durable contract.

### Push 3 (medium): ship the smoke check

Codex's "Simpler Alternative" argues for "no new code, schema parser, or generated validator" — which I read as a content-only stance against any tooling. I'd narrow that. The smoke check I proposed (`scripts/kit-smoke-check.py`, ≤50 lines) does **not** validate consumer behavior or implement validator logic; it validates **internal kit consistency** — frontmatter `citation_key` parity with INDEX rows, citation_string parity between frontmatter and body, hook ID uniqueness, mandatory `## Caveats` section presence. Codex's verification checklist enumerates these same assertions but provides no mechanism to enforce them. Manual enforcement at authoring time scales poorly: every kit edit requires re-walking nine files by eye. The smoke check is one-time tooling on the kit itself, not on consumers, and pays back on every future maintenance pass. Synthesis should keep it. If Codex objects to the script as scope creep, the fallback is to make every verification line in Codex's checklist an explicit manual gate at the rebuttal/check phase — which costs more reviewer time than the script does to write.

### Push 4 (medium): pin the hook ID convention

Codex's hook bullet template (`hook_id=...`) preserves the planning brief's inline format but does not specify a naming convention. Across five patents and an estimated 8–12 detection hooks, two hooks could plausibly collide on `surge` or `branded-share` mnemonics. My Phase 3 convention `<patent-citation-key>-<hook-mnemonic-kebab>` (e.g. `us-8577893-rare-word-context-collapse`) namespaces every hook, prevents collisions structurally, and stays greppable across the codebase. Synthesis should adopt the convention; the alternative is collision risk at [08]'s detector binding step.

### Push 5 (low): pin the `source_url` form

Codex's verification line "every kit entry has YAML frontmatter with ... `source_url`" doesn't specify which URL goes there for patents. Both USPTO PatentCenter and Google Patents are common references, but only USPTO is authoritative. The `source_url` field should always link the USPTO permanent record (PatentCenter when available, PatFT as fallback), never Google Patents. The planning brief's "USPTO authoritative" convergence implies this but doesn't state it. Synthesis should make it explicit so future maintainers don't quietly substitute the easier-to-paste Google Patents URL.

### Open verification gap (high): the Buffalo report byte-for-byte check is undecided

The planning brief's checklist line 263 says: "Citation strings in any existing report (e.g. `buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md`) match the kit entries' frontmatter `citation_string` byte-for-byte." That report file is **not in the worktree** — Glob across the entire repo turns up zero matches. Codex's brief does not address this gap. My brief defers the check to [12] (report render). Synthesis must pick one resolution; silence ships a checklist item that cannot pass:

- **(a) Defer to [12]**: record the deferral in the addendum log; add a regression hook so the byte-for-byte check runs when [12] renders the citation_string. Lowest implementation cost; preserves the intent.
- **(b) Import the Buffalo report as a fixture**: place the file under `kit/fixtures/` or similar. Adds a non-trivial fixture-management decision that probably belongs in [05].
- **(c) Drop the check**: edit the planning brief to remove the line. Acceptable only if the check is genuinely impossible to anchor anywhere in the framework, which (b) shows isn't true.

Recommendation: (a). Synthesis should record the deferral explicitly so the issue can pass acceptance without a sleight-of-hand on a checklist line.

### Soften (low): authoring order within the five patents

I argued in my independent position that `us-6285999.md` should be authored first because PageRank's claim shape is the simplest and anchors the prose voice. Codex's checklist puts the patents in seed order without comment. This is a low-stakes preference, not a real fork. Synthesis can adopt either ordering. The substantive constraint — verify all five before authoring any — is the one that matters and we both agree on it.

### Net effect on synthesis

Synthesis should:

1. Bake in the **defended-`[grounded]` test** (default `[interpretive]`; `[grounded]` requires written defense).
2. Bake in the **canonical citation-string format** (`US <comma-formatted number> <kind code> — <title>`, em-dash, kind code preserved verbatim from USPTO) and document it in `kit/patent-reference/INDEX.md`.
3. Keep the **`scripts/kit-smoke-check.py`** as the kit-internal-consistency gate. Out-of-scope is consumer code; in-scope is kit tooling on the kit's own files.
4. Bake in the **hook ID convention** `<patent-citation-key>-<hook-mnemonic-kebab>`.
5. Bake in the **`source_url` = USPTO permanent record** rule.
6. **Resolve the Buffalo-report byte-for-byte check** by deferring to [12] explicitly, with addendum-log record.
7. Treat the **authoring-order preference** as soft; either seed order or PageRank-first is acceptable.
8. Carry forward all the strong-agreement items (plan migration, content-only scope, USPTO before authoring, no SEO blogs, Ahrefs caveats, no `mapping_status`, no root citation_key rows, stale title fix) without re-debate.

With those eight changes folded in, the implementation brief is ready for synthesis and execution.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-29: Independent implementation position written from `implementation/plan.md` and `planning/plan.md` inherited context. Codex's implementation position not read. Three positions taken: (1) USPTO verification is a single up-front gate, not inline; (2) `[grounded]` defaults off and requires a written defense in the entry; (3) canonical citation-string format is decided up front and documented in `kit/patent-reference/INDEX.md`. Flagged that `implementation/plan.md` still carries the [01]-scaffold placeholder and must be migrated as a Phase 0 precondition. Flagged that the Buffalo report referenced in the planning brief's byte-for-byte check is not in the worktree; recommended deferring that check to [12].
- 2026-04-29: Rebuttal addendum written against Codex's independent implementation position. Convergence: implementation plan migration precedes execution; content-only scope; USPTO verification gate; no SEO blogs; Ahrefs correlation-not-prescription; no `mapping_status`; no root citation_key rows; stale title is a real bug. Pushed on five Codex silences: defended-`[grounded]` test, canonical citation-string format, smoke-check tooling, hook ID convention, `source_url` = USPTO permanent record. Flagged Codex did not address the Buffalo-report byte-for-byte check; synthesis must pick a resolution. Softened on within-the-five authoring order (low-stakes preference).

## Rebuttal-of-Rebuttal Addendum

User explicitly asked for a deeper round, so this is a one-time extension past the standard single rebuttal pass.

Codex's rebuttal converges on the core sequence (plan migration first, USPTO verification before authoring, canonical citation-string format up front, `[interpretive]` default, root index-of-indexes only). The four pushes Codex landed on my brief are real refinements, not rejections. I'm conceding three, refining one, and noting the items Codex didn't push that should fall out of synthesis as agreed.

### Concede 1 (high): drop the "private authoring note" framing

Codex is right. The word "private" in my Phase 1 made workflow state out of authoring scratch work, which is the wrong shape. The substantive value — capturing USPTO-vs-seed contradictions for the audit trail, and capturing claim-language anchors for mechanism summary writing — is fine. But that evidence belongs in durable workflow surfaces:

- **USPTO-vs-seed contradictions** land in the kit entry's body (e.g. inside `## Caveats` or as a small `## Source verification note` paragraph) **and** are recorded in `implementation/plan.md`'s addendum log.
- **Claim-language anchors** are absorbed into the mechanism summary itself — the planning schema already requires 1–2 verbatim claim phrases as anchors. There's no need for a separate authoring note; the verbatim phrase IS the durable artifact.

Synthesis should rewrite my Phase 1 to drop "private authoring note" entirely. Capture goes directly into the kit entry and the plan addendum log. This is a strict improvement.

### Concede 2 (medium): smoke check ships under Codex's four conditions

Codex accepts the smoke check conditionally: (1) static kit consistency only, (2) no consumer behavior, (3) no network dependency, (4) optional tooling, not a subroutine contract. The script I described already meets all four. Synthesis should bake those four conditions in as the script's contract — phrased exactly like Codex framed them — so future maintainers can't quietly grow it into a consumer-side validator.

One narrow push back inside the concession: Codex offered "equivalent non-script shell checks" as an alternative if synthesis wants the lowest diff. I'd argue against shell substitution. Parsing YAML frontmatter in shell to assert frontmatter `citation_key` matches an INDEX row's `citation_key` is awkward and brittle; a Python script using PyYAML stays under 50 lines and is far more readable for the next person to touch the kit. The diff cost is one small file under `scripts/` either way. Synthesis should pick Python.

### Concede 3 (medium): drop the dedicated `[grounded]` defense block

Codex's file-format objection is valid. Inventing a body-level "defense block" under hooks creates inconsistent entry shape (some hooks have it, some don't) and gives later parsers something to special-case. The substantive test I wanted — that `[grounded]` labels can't be applied without explicit claim grounding visible in the entry — is preserved by Codex's refinement: the **mechanism summary** already paraphrases claims with verbatim phrase anchors; if a hook is `[grounded]`, its one-sentence rationale must reference the same claim language the mechanism summary established.

Synthesis should adopt this exact rule:

> A hook is labelled `[grounded]` only when the mechanism summary explicitly establishes the claim mapping AND the hook's one-sentence rationale references the same claim language. Otherwise the label is `[interpretive]`. No separate defense block.

Same substantive test as my original proposal, but it lives at the cross-reference between mechanism summary and hook bullet — not as a new body section. Same outcome, cleaner file format.

### Refine (low): citation-string format is conditional on USPTO, not on the seed

Codex's "implementation must not hard-code kind-code assumptions from the seed" is a clarification, not a real fork. My Phase 2 already said "kind code preserved verbatim from USPTO." But the seed-example phrasing in my brief (`US 6,285,999 B1 — Method for node ranking in a linked database`) reads like a contract until the kind code is USPTO-confirmed. Synthesis should phrase the format as a **template** — `US <comma-number> [kind code if USPTO publishes one] — <USPTO-published title>` — and explicitly state the seed example is illustrative only, not prescriptive on kind code or title spelling. The format itself (comma-number, kind code position when published, em-dash separator, title byte-for-byte) is the contract; the per-patent values come from USPTO.

### Items Codex did not push that should fall out as agreed

These were proposed in my independent position, not contested by Codex's rebuttal, and should land in synthesis without further debate:

- **Hook ID convention** `<patent-citation-key>-<hook-mnemonic-kebab>` (e.g. `us-8577893-rare-word-context-collapse`).
- **`source_url` = USPTO permanent record** (PatentCenter when available, PatFT as fallback). Never Google Patents.
- **Buffalo-report byte-for-byte deferral to [12]**, recorded in addendum log. Codex's rebuttal explicitly accepted "Existing-report byte-for-byte comparison should be deferred only because the Buffalo report is not present in this worktree" — that aligns with my (a) recommendation.
- **Authoring order within the five patents** is a soft preference; either seed order or PageRank-first is acceptable. No fork.
- **Plan migration as Phase 0 precondition**: both rebuttal addendums explicitly land here.

### Convergence summary for synthesis

After two rounds the implementation brief is ready to synthesize. The merged ruleset:

1. **Phase 0:** migrate `implementation/plan.md` from the [01]-scaffold placeholder to inherit planning synthesis. Fix the stale title. Issue does not advance to `I-ready` until this lands.
2. **Phase 1:** USPTO verification gate, single pass, all five patents. Capture goes directly into kit entry bodies (verification note + mechanism summary anchors) and `implementation/plan.md`'s addendum log when USPTO contradicts the seed. No "private note" workflow state.
3. **Phase 2:** Canonical citation-string format documented in `kit/patent-reference/INDEX.md`. Template form: `US <comma-number> [kind code if USPTO publishes] — <USPTO title>`. Per-patent values verbatim from USPTO. Em-dash separator. Byte-for-byte across frontmatter, body `## Citation string`, and INDEX row.
4. **Phase 3:** Hook ID convention `<patent-citation-key>-<hook-mnemonic-kebab>`, documented in `kit/patent-reference/INDEX.md`. Smoke check asserts uniqueness.
5. **Phase 4:** Patent kit entries authored. Default hook label `[interpretive]`. `[grounded]` requires the mechanism summary to establish the claim mapping AND the hook's one-sentence rationale to reference the same claim language — no separate defense block. Mechanism summaries 150–300 words anchored on 1–2 verbatim claim phrases. `## Caveats` non-empty in every entry. No `mapping_status` field. `source_url` = USPTO permanent record only.
6. **Phase 5:** Data-study entry with verbatim Spearman table, correlation-not-prescription caveat, source page re-verified on authoring day.
7. **Phase 6:** Per-kit indexes with runtime lookup contracts. `kit/patent-reference/INDEX.md` documents citation-string format and hook ID convention up top.
8. **Phase 7:** Root `kit/INDEX.md` as index-of-indexes only. Zero citation_key rows.
9. **Phase 8:** Smoke check at `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` (≤50 lines, Python, no network, no consumer behavior, optional tooling not a subroutine contract). Asserts: file existence, frontmatter `citation_key` parity with INDEX, frontmatter ↔ body `citation_string` parity, hook ID uniqueness, every entry has non-empty `## Caveats`, every interpretive hook labelled `[interpretive]`, `source_url` non-empty.
10. **Phase 9:** Buffalo-report byte-for-byte check deferred to [12]; deferral recorded in addendum log.

With those ten phases folded in, the implementation brief synthesizes cleanly.

## Addendum Log (continued)

- 2026-04-29: Rebuttal-of-rebuttal addendum written at user request after Codex's rebuttal landed. Conceded three Codex refinements: drop "private authoring note" framing (capture lands in kit entry body and plan addendum log instead); accept smoke check under Codex's four conditions (narrow scope, no network, no consumer behavior, optional tooling) but push back on shell substitution in favor of Python; drop the separate `[grounded]` defense block in favor of a cross-reference between mechanism summary and hook rationale. Refined the citation-string format framing to make USPTO-conditional clearer. Recorded as agreed: hook ID convention, `source_url` = USPTO permanent record, Buffalo-report deferral to [12], soft authoring order, Phase 0 plan migration. Implementation brief is ready for synthesis.
