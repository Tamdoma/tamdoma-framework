# Planning Plan — 02 backlink-audit-patent-kit

## User Intent Snapshot

**Requested change.** Ship the citeable primary-source kit at `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/` and `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/`, with **per-kit `INDEX.md` files as the canonical runtime resolvers** and a root `kit/INDEX.md` as an **index-of-indexes only** (no duplicated citation_key rows).

**Outcome sought.** Every analytical claim the blueprint will eventually emit can resolve to a kit entry: a USPTO patent number with a claim-grounded mechanism summary and detection-pattern hooks, or a named published study with sample size and verbatim summary table. No SEO-blog folklore is admissible. The kit is the only reference the analysis and validation subroutines may cite.

**Why this matters now.** The Buffalo Exterminators run leaked an unverified blog-sourced "Branded 35–55%, Naked URL 15–25%" benchmark on its first pass and had to retract it. The kit is the structural fix. Without it, [08] (patent detectors), [12] (report render), and [13] (source-citation validator) cannot bind to anything stable. The dependent plans for those issues already consume `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`, so this sub-issue must own those exact paths or the downstream contracts drift.

**Constraints and exclusions.**
- Each patent gets its own file — do not collapse five patents into one PATENTS.md.
- Every patent metadata field (inventors, assignee, kind code, filed, issued, title) must come from the official USPTO record. Neither the seed brief nor either consultant's example values are authoritative.
- Mechanism summaries paraphrase from the claims section, not from the abstract or the title.
- The Ahrefs n = 384,614 study is the only data-study entry in the initial kit. Adding more requires a separate seed.
- No blog citations in the kit, even as commentary. Blogs are admissible only inside `kit/humanizer-contract/` (which is [03]'s territory, not this sub-issue's).
- Root `kit/INDEX.md` does not duplicate citation_key rows from the per-kit indexes.

**Decision trigger.** Synthesis is complete; user approves before I-draft.

## Scope

In scope:

- `kit/patent-reference/us-6285999.md` — Method for node ranking in a linked database (PageRank).
- `kit/patent-reference/us-7603345.md` — Detecting spam documents in a phrase-based information retrieval system.
- `kit/patent-reference/us-8407231.md` — Document scoring based on link-based criteria.
- `kit/patent-reference/us-8577893.md` — Ranking based on reference contexts.
- `kit/patent-reference/us-10235423.md` — Ranking search results.
- `kit/data-studies/ahrefs-anchor-study-2020-04-03.md` — n = 384,614, Spearman correlation table verbatim.
- `kit/patent-reference/INDEX.md` — canonical patent resolver consumed by [08], [12], [13], [16].
- `kit/data-studies/INDEX.md` — canonical data-study resolver consumed by [12], [13].
- `kit/INDEX.md` — index-of-indexes only; lists the two per-kit resolver paths with one-line descriptions, no citation_key rows.

Out of scope:

- The humanizer-contract kit ([03]).
- The disavow-rules kit ([11]).
- The fixtures and test-corpus kits ([05], [13]).
- Any subroutine that consumes the kit (those land in [08], [12], [13]).

## Non-goals

- Do not interpret patents beyond what the patent text supports. If a detection-pattern hook is interpretive, mark it `interpretive`.
- Do not invent percentage targets. The Ahrefs study reports correlations, not prescriptions.
- Do not add patents that are not in the seed's list. New patents require a separate seed.
- Do not duplicate citation_key rows in root `kit/INDEX.md`. The per-kit indexes are the only source of truth for citation_key resolution.
- Do not add a per-patent `mapping_status` frontmatter field. Mapping status lives on each detection hook so a single patent can carry one grounded hook and one interpretive hook honestly.

## Deliverables

Five patent files, one data-study file, two per-kit indexes, one root index-of-indexes.

### Patent file frontmatter schema

```yaml
---
source_type: patent
citation_key: us-8577893
patent_number: <USPTO-published, with kind code>
title: <USPTO-published>
inventors:
  - <USPTO-published>
assignee: <USPTO-published>
filed: <USPTO-published>
issued: <USPTO-published>
citation_string: "<USPTO-published patent number> — <USPTO-published title>"
source_url: "<official USPTO record URL>"
binds_to_subroutines:
  - analysis/patent-surge-detection
  - analysis/patent-context-fingerprint
---
```

Frontmatter is the runtime source of truth. No `mapping_status` field at the patent level.

### Patent file body sections

```markdown
## Mechanism summary
[150–300 words paraphrased from the claims section, not the abstract.]

## Detection-pattern hooks
- [grounded] hook_id=<stable-id> → <subroutine path>: <one-sentence rationale>
- [interpretive] hook_id=<stable-id> → <subroutine path>: <one-sentence rationale>

## Caveats
[What the patent does NOT say. Bound subroutines must respect these.]

## Citation string
<USPTO-published patent number> — <USPTO-published title>.

## Source
USPTO: <link>
Filed <date>, issued <date>.
```

Body-level `## Citation string` and `## Source` sections exist for human readers; frontmatter is the runtime contract.

### Data-study file frontmatter schema

```yaml
---
source_type: data_study
citation_key: ahrefs-anchor-study-2020-04-03
study_name: "Anchor Text: A Data-Driven Guide"
publisher: Ahrefs
published: 2020-04-03
sample_size: 384614
citation_string: "Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03"
source_url: "https://ahrefs.com/blog/anchor-text/"
binds_to_subroutines:
  - report/render-team-report
  - report/render-client-report
---
```

### Data-study file body sections

```markdown
## Study summary
[brief description grounded in the source page]

## Findings
[Spearman correlation table verbatim from source. Surrounding text must explicitly state correlation is not prescription.]

## Caveats
[Specifically: this study reports observed correlations, not anchor-distribution prescriptions. The validator must reject any percentage target range that quotes this study as authority.]

## Citation string
Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03.

## Source
<URL pinned at the version observed during authoring>
```

### Per-kit INDEX shape

`kit/patent-reference/INDEX.md`:

```markdown
# Patent Reference Index

| citation_key | patent_number | title | citation_string | file | binds_to_subroutines |
|---|---|---|---|---|---|
| us-6285999 | ... | ... | ... | us-6285999.md | analysis/patent-branded-share |
| ...                                                                                  |

## Runtime lookup contract
Validators and renderers resolve patent citation_keys against this index. A missing key is a hard fail — the validator must refuse the report.
```

`kit/data-studies/INDEX.md` follows the parallel shape with `study_name`, `published`, `sample_size`, `citation_string`, `file`, `binds_to_subroutines`.

### Root INDEX shape — index-of-indexes only

`kit/INDEX.md`:

```markdown
# Kit Resolver Index

This file is an index of per-kit resolvers. It does NOT duplicate citation_key rows. Runtime consumers read the appropriate per-kit index directly.

| kit | resolver | source_types |
|---|---|---|
| patent-reference | patent-reference/INDEX.md | patent |
| data-studies     | data-studies/INDEX.md     | data_study |
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Dependent planning briefs at [08], [12], [13], [16] for per-kit INDEX path expectations.
- USPTO records for each patent (verified during implementation, not at planning time).
- Ahrefs anchor study (April 3, 2020) source page.
- `planning/claude.md` and `planning/codex.md` independent positions plus rebuttal rounds.

## Findings

- The seed lists five patents and one data study with citation_keys (`us-6285999`, `us-7603345`, `us-8407231`, `us-8577893`, `us-10235423`, `ahrefs-anchor-study-2020-04-03`) that are stable identifiers across [08], [12], [13].
- Detector-to-patent fan-out from the seed: surge → `us-8577893 + us-8407231`; context fingerprint → `us-8577893`; source topicality → `us-7603345 + us-10235423`; branded share → `us-6285999`. The kit's `binds_to_subroutines` frontmatter must reflect this faithfully.
- Dependent plans at [08], [12], [13], [16] consume `kit/patent-reference/INDEX.md` (and [12]/[13] also `kit/data-studies/INDEX.md`). The seed's `kit/INDEX.md` filename is nomenclature only; the per-kit indexes are the canonical runtime resolvers.
- Two consultant example metadata sets disagreed on US 8,577,893 inventors and filed date. Both are illustrative only; USPTO is the single authoritative source. The implementation pass must reject any field carried over from either consultant's examples without USPTO confirmation.

## Judge synthesis

After two rebuttal rounds, two real forks remained.

**Fork 1 — Root `kit/INDEX.md` shape.** Both consultants agreed on per-kit indexes as canonical resolvers, but disagreed on whether root `kit/INDEX.md` should also ship and what it should contain. Three flavors were on the table:

1. Drop root entirely.
2. Ship root as an aggregate citation_key table that repeats the per-kit rows.
3. Ship root as an index-of-indexes that lists the two per-kit resolver paths only.

Flavor 2 is rejected because two surfaces claiming ownership of the same citation_keys creates real drift risk — a renderer that hits root and a validator that hits the per-kit index could resolve a key differently after any maintenance pass. Flavor 1 satisfies the runtime contract but loses the seed's `kit/INDEX.md` filename. Flavor 3 satisfies both the seed's nomenclature and the per-kit-canonical resolver contract at zero drift cost — the root file contains no citation_keys, so there is nothing to fall out of sync. **Resolution: ship flavor 3.**

**Fork 2 — Per-patent `mapping_status` frontmatter field.** One consultant proposed `mapping_status: interpretive` at the patent level; the other argued status belongs on each hook because a single patent can ground one hook cleanly while only loosely supporting another. US 8,577,893 is the canonical counterexample: its reference-context claim is more grounded for context-collapse fingerprinting than for surge detection. A patent-level field forces a single-label answer that either over-claims or noise-floors the patent. **Resolution: drop `mapping_status` from frontmatter; status lives on each hook.**

All other points converged across both rounds: per-kit indexes canonical, frontmatter promotes `source_type`/`citation_string`/`source_url`/`binds_to_subroutines`, "interpretive" terminology, lightweight inline hook bullets carrying `hook_id`/status/subroutine binding, claim-first mechanism summaries, mandatory caveats, USPTO authoritative for patent metadata, fail-closed validator behavior, Ahrefs Spearman table verbatim with correlation-not-prescription caveat, no SEO-blog citations, and verification order USPTO → Google Patents (secondary) → original Ahrefs page.

## Decision

Proceed to I-draft on the synthesized plan above. The kit ships:

- Five patent Markdown files under `kit/patent-reference/` with the agreed frontmatter and body schema.
- One data-study Markdown file under `kit/data-studies/` with the parallel schema and verbatim Spearman table.
- `kit/patent-reference/INDEX.md` as the canonical patent resolver.
- `kit/data-studies/INDEX.md` as the canonical data-study resolver.
- `kit/INDEX.md` as an index-of-indexes only.

## Detailed checklist

**Workstream A — Verify each patent against USPTO.**
- [ ] Pull the USPTO record for US 6,285,999.
- [ ] Pull the USPTO record for US 7,603,345.
- [ ] Pull the USPTO record for US 8,407,231.
- [ ] Pull the USPTO record for US 8,577,893.
- [ ] Pull the USPTO record for US 10,235,423.
- [ ] For each patent, confirm citation string format including kind code, full inventor list, assignee, filing date, and issue date verbatim from USPTO.
- [ ] Read each patent's claims section to ground the mechanism summary.
- [ ] Reject any field carried over from the seed brief or either consultant's example metadata without explicit USPTO confirmation.
- [ ] Use Google Patents or patent PDFs only as secondary convenience views when USPTO navigation is awkward.

**Workstream B — Author each patent kit entry.**
- [ ] `kit/patent-reference/us-6285999.md` — PageRank, branded-share binding.
- [ ] `kit/patent-reference/us-7603345.md` — phrase-based spam, source-topicality binding.
- [ ] `kit/patent-reference/us-8407231.md` — link-based criteria, surge binding.
- [ ] `kit/patent-reference/us-8577893.md` — reference contexts, surge + context-fingerprint binding. Both hooks marked `interpretive` unless USPTO claims explicitly support the algorithmic mapping.
- [ ] `kit/patent-reference/us-10235423.md` — ranking, source-topicality binding.
- [ ] Each entry's mechanism summary is 150–300 words and paraphrases the claims section, not the abstract.
- [ ] Each entry's detection-pattern hooks use the inline format `[grounded|interpretive] hook_id=<id> → <subroutine path>: <rationale>`.
- [ ] Each entry has a non-empty `## Caveats` section enumerating what the patent does NOT say.
- [ ] Each entry's frontmatter includes `source_type`, `citation_key`, `patent_number`, `title`, `inventors`, `assignee`, `filed`, `issued`, `citation_string`, `source_url`, `binds_to_subroutines`.
- [ ] No `mapping_status` field anywhere in the frontmatter.

**Workstream C — Author the data-study entry.**
- [ ] `kit/data-studies/ahrefs-anchor-study-2020-04-03.md` with the verbatim Spearman correlation table.
- [ ] Confirm `n = 384,614` in source.
- [ ] Confirm publication date `2020-04-03` in source.
- [ ] Pin `source_url` at the version observed during authoring.
- [ ] Frontmatter includes `source_type: data_study`, `citation_key`, `study_name`, `publisher`, `published`, `sample_size`, `citation_string`, `source_url`, `binds_to_subroutines`.
- [ ] `## Caveats` explicitly states correlations are not anchor-distribution prescriptions.

**Workstream D — Build the per-kit indexes.**
- [ ] `kit/patent-reference/INDEX.md` mapping each patent citation_key to file path, citation_string, and binds_to_subroutines.
- [ ] `kit/data-studies/INDEX.md` mapping the data-study citation_key to file path, citation_string, and binds_to_subroutines.
- [ ] Each per-kit index documents the runtime lookup contract: missing key is hard-fail at validation time.
- [ ] Each per-kit index documents the canonical citation-string format choice (kind-code policy, en-dash vs hyphen) so future maintainers stay consistent.

**Workstream E — Build the root index-of-indexes.**
- [ ] `kit/INDEX.md` listing the two per-kit resolver paths with one-line descriptions.
- [ ] Root index does NOT contain any citation_key rows.
- [ ] Root index explicitly notes that runtime consumers read per-kit indexes directly, not the root file.

**Workstream F — Verification.**
- [ ] Every kit entry has a frontmatter `citation_key`.
- [ ] Every `citation_key` is unique across both per-kit indexes.
- [ ] Each per-kit INDEX row resolves to an existing file.
- [ ] Each indexed file's frontmatter `citation_key` matches its index row.
- [ ] No blog citations in any kit entry.
- [ ] Every interpretive detection hook is labelled `[interpretive]`.
- [ ] `## Caveats` section present in every entry.
- [ ] Citation strings in any existing report (e.g. `buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md`) match the kit entries' frontmatter `citation_string` byte-for-byte.
- [ ] A resolver smoke check demonstrates `us-8577893` resolves from `kit/patent-reference/INDEX.md` and `ahrefs-anchor-study-2020-04-03` resolves from `kit/data-studies/INDEX.md`.
- [ ] A grep or equivalent check confirms no SEO-blog domains appear in `kit/patent-reference/` or `kit/data-studies/` entries.

## Acceptance criteria

This sub-issue lands when:

1. Five patent files exist under `kit/patent-reference/` with frontmatter and body matching the synthesized schema.
2. One data-study file exists under `kit/data-studies/` with the verbatim Spearman correlation table.
3. `kit/patent-reference/INDEX.md` exists as the canonical patent resolver and lists subroutine bindings.
4. `kit/data-studies/INDEX.md` exists as the canonical data-study resolver.
5. `kit/INDEX.md` exists as an index-of-indexes only, with no citation_key rows.
6. Every patent metadata field is verified verbatim against the official USPTO record.
7. The Ahrefs sample size and Spearman table are verified against the original Ahrefs article.
8. No SEO-blog source appears in any kit entry.
9. Every interpretive hook is labelled.
10. The kit is consumable by [08], [12], [13] without further structural changes.

## Done means

A subroutine in [08] can read `kit/patent-reference/INDEX.md`, resolve a citation_key, open the patent file, and use the frontmatter `citation_string` verbatim in its emitted finding. The validator in [13] can iterate every analytical claim in a rendered report and confirm each maps to a per-kit INDEX entry. If a kit entry is missing, validation fails closed.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Synthesis pass complete after one rebuttal round plus a user-requested rebuttal-of-rebuttal round. Two real forks resolved — root `kit/INDEX.md` ships as index-of-indexes only (no duplicated citation_key rows); per-patent `mapping_status` is dropped, with status carried on each hook. All other schema, terminology, verification, and validator-behavior points converged.
- 2026-04-29: User approved the synthesized plan. Issue root advanced from `P-synth-` to `I-draft-` in both the worktree and the main checkout via `git mv`. Implementation consult cycle is next: Codex writes its independent implementation position against `implementation/plan.md` first, then Claude, then rebuttals, then implementation synthesis.
