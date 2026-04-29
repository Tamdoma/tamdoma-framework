# Planning Plan — 02 backlink-audit-patent-kit

## User Intent Snapshot

**Requested change.** Ship the citeable primary-source kit at `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/` and `.claude/skills/test-audit-backlink-portfolio/kit/data-studies/`, plus a runtime `kit/INDEX.md` that the source-citation validator and the patent detectors will read at runtime to resolve citation keys.

**Outcome sought.** Every analytical claim the blueprint will eventually emit can resolve to a kit entry: a USPTO patent number with mechanism summary and detection-pattern hooks, or a named published study with sample size and verbatim summary table. No SEO-blog folklore is admissible. The kit is the only reference the analysis and validation subroutines may cite.

**Why this matters now.** The Buffalo Exterminators run leaked an unverified blog-sourced "Branded 35-55%, Naked URL 15-25%" benchmark on its first pass and had to retract it. The kit is the structural fix. Without it, [08] (patent detectors), [12] (report render), and [13] (source-citation validator) cannot bind to anything stable.

**Constraints and exclusions.**
- Each patent gets its own file — do not collapse five patents into one PATENTS.md.
- Citation strings match the official USPTO format. Mechanism summaries paraphrase but stay grounded in the patent's actual claims.
- The Ahrefs n = 384,614 study is the only data-study entry in the initial kit. Adding more requires a separate seed.
- No blog citations in the kit, even as commentary. Blogs are admissible only when they themselves cite a patent or a published study with sample size, and even then only inside the bibliography of `kit/humanizer-contract/` (which is [03]'s territory, not this sub-issue's).

**Decision trigger.** Both consultants agree the kit entry schema (frontmatter shape, mechanism summary length, detection-pattern hook format) and the INDEX.md lookup shape. User approves before I-draft.

## Scope

In scope:

- `kit/patent-reference/us-6285999.md` — Method for node ranking in a linked database (PageRank).
- `kit/patent-reference/us-7603345.md` — Detecting spam documents in a phrase based information retrieval system.
- `kit/patent-reference/us-8407231.md` — Document scoring based on link-based criteria.
- `kit/patent-reference/us-8577893.md` — Ranking based on reference contexts (Patterson, Haahr).
- `kit/patent-reference/us-10235423.md` — Ranking search results.
- `kit/data-studies/ahrefs-anchor-study-2020-04-03.md` — n = 384,614, with the verbatim Spearman correlation table.
- `kit/INDEX.md` — runtime lookup index that maps citation keys to kit entries.

Out of scope:

- The humanizer-contract kit ([03]).
- The disavow-rules kit ([11]).
- The fixtures and test-corpus kits ([05], [13]).
- Any subroutine that consumes the kit (those land in [08], [12], [13]).

## Non-goals

- Do not interpret patents beyond what the patent text supports. If a detection-pattern hook is speculative, mark it speculative.
- Do not invent percentage targets. The Ahrefs study reports correlations, not prescriptions.
- Do not add patents that are not in the seed's list. New patents require a separate seed.

## Deliverables

Five patent files, one data-study file, one INDEX. Each patent file follows a fixed schema:

```yaml
---
patent_number: US 6,285,999 B1
title: Method for node ranking in a linked database
inventors: Lawrence Page
assignee: The Board of Trustees of the Leland Stanford Junior University
filed: 1998-01-09
issued: 2001-09-04
citation_key: us-6285999
binds_to_subroutines:
  - analysis/patent-branded-share
---
```

Body sections:

- `## Mechanism summary` — plain-English summary of the patent's actual claims, 150-300 words.
- `## Detection-pattern hooks` — bulleted list of the specific signals subroutines should look for, derived from the patent's claims.
- `## Caveats` — what the patent does *not* say, so subroutines do not over-claim.
- `## Citation string` — the exact string subroutines and the renderer will use when emitting findings.
- `## Source` — USPTO link, plus filing/issue dates verbatim.

The data-study file uses the same skeleton, with `study_name`, `sample_size`, `published`, `citation_key` in frontmatter and a `## Findings` section that contains the Spearman correlation table verbatim.

INDEX.md maps citation keys to file paths and lists which subroutines bind to each entry. The validator subroutine reads INDEX.md at runtime to resolve citation keys.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- USPTO records for each patent (planner must verify citation strings before adoption).
- Ahrefs anchor study (April 3, 2020) source page.

## Findings (initial)

- The seed lists five patents and one data study. Their citation keys (`us-6285999`, `us-7603345`, `us-8407231`, `us-8577893`, `us-10235423`, `ahrefs-anchor-study-2020-04-03`) are stable identifiers we can use across [08], [12], [13].
- The seed binds detectors to patents one-to-one for [08]: surge to `us-8577893 + us-8407231`, context fingerprint to `us-8577893`, source topicality to `us-7603345 + us-10235423`, branded share to `us-6285999`. The kit's `binds_to_subroutines` frontmatter must reflect this fan-out faithfully.

## Decision framing

Three real decisions to lock down here:

1. **One file per patent vs single PATENTS.md.** Recommend one-per-file because each detector binds to one or two specific patents and the validator needs to resolve each citation key independently. A single PATENTS.md would force string matching on patent numbers inside one file, which is a fragility we do not need.

2. **Mechanism summary length.** Recommend 150-300 words. Long enough to capture the claim, short enough that maintainers will actually read it before binding new subroutines.

3. **Speculative vs grounded detection-pattern hooks.** A patent's claims do not always map cleanly to a detection algorithm. When the mapping is interpretive, the kit entry must mark the hook speculative, so the validator can still cite the patent but the renderer does not over-claim. This is more conservative than the seed's framing but consistent with the seed's "refuse SEO-blog folklore as a primary source" rule.

## Detailed checklist

**Workstream A — Verify each patent.**
- [ ] Pull each patent text from USPTO.
- [ ] Confirm citation string format, inventors, assignee, filing date, issue date.
- [ ] Read the claims section to ground the mechanism summary.

**Workstream B — Author each patent kit entry.**
- [ ] `kit/patent-reference/us-6285999.md` — PageRank, branded-share binding.
- [ ] `kit/patent-reference/us-7603345.md` — phrase-based spam, source-topicality binding.
- [ ] `kit/patent-reference/us-8407231.md` — link-based criteria, surge binding.
- [ ] `kit/patent-reference/us-8577893.md` — reference contexts, surge + context-fingerprint binding.
- [ ] `kit/patent-reference/us-10235423.md` — ranking, source-topicality binding.
- [ ] Each entry validated against schema.

**Workstream C — Author the data study entry.**
- [ ] `kit/data-studies/ahrefs-anchor-study-2020-04-03.md` with verbatim Spearman correlation table.
- [ ] Confirm n = 384,614 in source.
- [ ] Confirm publication date.

**Workstream D — Build INDEX.**
- [ ] `kit/INDEX.md` mapping citation keys to file paths.
- [ ] List subroutine bindings per entry.
- [ ] Document the runtime lookup contract: how the validator resolves citation keys, what error to emit on a miss.

**Workstream E — Verification.**
- [ ] Every kit entry has a frontmatter `citation_key`.
- [ ] Every `citation_key` is unique.
- [ ] INDEX.md resolves every citation key to an existing file.
- [ ] No blog citations in any kit entry.

## Acceptance criteria

This sub-issue lands when:

1. Five patent files exist under `kit/patent-reference/` with the schema above.
2. One data-study file exists under `kit/data-studies/` with the verbatim Spearman correlation table.
3. `kit/INDEX.md` exists, maps citation keys to file paths, and lists subroutine bindings.
4. Every citation string is verified against USPTO or the original publication.
5. No SEO-blog source appears in any kit entry.
6. The kit is consumable by [08], [12], [13] without further structural changes.

## Done means

A subroutine in [08] can read `kit/INDEX.md`, resolve a citation key, open the patent file, and use the citation string verbatim in its emitted finding. The validator in [13] can iterate every analytical claim in a rendered report and confirm each maps to an INDEX.md entry. If a kit entry is missing, validation fails closed.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
