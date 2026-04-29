# Position

This kit should be treated as a runtime data contract, not as background research prose. The current brief has the right purpose and the right source set: five patent entries, one Ahrefs data-study entry, no SEO-blog folklore, and one resolver surface that downstream subroutines can use. I would approve the direction with one planning correction before synthesis: the index shape must match the downstream contracts already drafted in [08], [12], [13], and [16].

The issue brief asks for `kit/INDEX.md`, but the dependent plans repeatedly consume `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`. That is not a cosmetic path mismatch. If implementation ships only root `kit/INDEX.md`, [08]'s detectors, [12]'s renderers, and [13]'s validator can all be structurally correct according to their own plans and still fail citation resolution. The lowest-complexity fix is to make [02] own both per-kit indexes and, if the parent seed still needs it, a root aggregate index that delegates to them.

Recommended index ownership:

```text
kit/
  INDEX.md                         # aggregate map across citeable kits, optional compatibility surface
  patent-reference/
    INDEX.md                       # canonical resolver for patent citation_keys
    us-6285999.md
    us-7603345.md
    us-8407231.md
    us-8577893.md
    us-10235423.md
  data-studies/
    INDEX.md                       # canonical resolver for data-study citation_keys
    ahrefs-anchor-study-2020-04-03.md
```

The patent and study entries should keep the one-file-per-source rule. Each entry should carry enough structured metadata for a resolver to operate without scraping body prose, and the body should carry enough caveat text for the renderer to avoid over-claiming. The kit's job is not to prove Google's current ranking system. Its job is narrower: preserve citeable primary-source mechanisms and clearly mark where a detector hook is an interpretation layered on top of a patent claim.

For patents, the schema should include:

```yaml
---
source_type: patent
citation_key: us-8577893
patent_number: US 8,577,893 B1
title: Ranking based on reference contexts
inventors:
  - Anna Lynn Patterson
  - Simon Tong Haahr
assignee: Google Inc.
filed: 2004-03-15
issued: 2013-11-05
citation_string: "US 8,577,893 B1 - Ranking based on reference contexts"
source_url: "<official USPTO record URL>"
binds_to_subroutines:
  - analysis/patent-surge-detection
  - analysis/patent-context-fingerprint
mapping_status: interpretive
---
```

For the Ahrefs data study, the schema should be parallel where useful but not force patent-only fields:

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

I recommend adding `source_type`, `citation_string`, and `source_url` to the frontmatter for every entry. `source_type` lets validators distinguish patent entries from study entries without path inference. `citation_string` gives renderers a single authoritative value. `source_url` makes source verification repeatable during future maintenance. I would not add a separate JSON manifest; the Markdown frontmatter plus `INDEX.md` is enough.

The detection hooks need stricter shape than the draft currently states. A bullet list is readable, but it is too loose for later subroutines to know whether a hook is directly grounded or interpretive. Each hook should include three parts in prose:

- `hook_id`: a stable local identifier such as `reference-context-collapse`.
- `status`: `grounded` or `interpretive`.
- `subroutine_binding`: the consuming subroutine path.

This keeps the caveat discipline enforceable. US 8,577,893 can ground context-reference analysis, but using it for a surge detector is more interpretive. US 6,285,999 can ground link-based importance and backlink graph reasoning, but it should not be presented as a patent that prescribes a branded-anchor percentage. The study likewise reports correlations; it does not authorize target ranges.

# Recommended Direction

Proceed with the kit as [02]'s implementation target, but synthesize the plan around three decisions:

1. Ship per-source Markdown files with structured YAML frontmatter and conservative body sections.
2. Ship per-kit indexes as the canonical runtime resolver surfaces: `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`.
3. Ship root `kit/INDEX.md` only as an aggregate compatibility map that points to the per-kit indexes and lists all citeable entries.

The root aggregate index should not become the only source of truth. The dependent plans already name per-kit indexes, and newer sibling plans add more citeable kits (`ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`). A per-kit index pattern scales cleanly as the citation universe grows. The root aggregate can help humans inspect the whole kit, but runtime consumers should be able to read the specific kit they need.

The implementation plan should also require source verification in a fixed order:

1. Verify patent metadata and citation strings against official USPTO records.
2. Use Google Patents or patent PDFs only as secondary convenience views when USPTO navigation is awkward.
3. Verify the Ahrefs study against the original Ahrefs page, including the stated sample size and the Spearman table.
4. Fail implementation review if any entry has an unverified citation string, missing `citation_key`, missing `citation_string`, or missing index row.

Recommended file body sections:

```text
## Mechanism summary
## Detection-pattern hooks
## Caveats
## Citation string
## Source
```

Recommended data-study body sections:

```text
## Study summary
## Findings
## Caveats
## Citation string
## Source
```

For the Ahrefs study, `## Findings` should preserve the Spearman correlation table from the source page verbatim enough for the validator and renderer to cite the numbers, but the surrounding interpretation must explicitly say correlation is not prescription. This directly blocks the Buffalo failure mode where a descriptive benchmark turned into an invented target range.

# Risks

**High: index path drift.** The current [02] brief says `kit/INDEX.md`, while [08], [12], [13], and [16] expect `kit/patent-reference/INDEX.md`, and [12]/[13] also expect `kit/data-studies/INDEX.md`. If this is not resolved in planning, downstream issues will disagree about the runtime lookup path.

**High: over-claiming patent applicability.** Several detector bindings are useful but interpretive. A patent can describe a ranking mechanism without proving that a specific audit heuristic detects the same production signal. The kit must separate patent mechanism from audit hook and mark interpretive mappings.

**Medium: citation-string inconsistency.** The seed includes formal-looking patent strings, but every kind code and title should be verified before adoption. The renderer should never assemble citation strings from loose fields when the kit can provide one canonical `citation_string`.

**Medium: data-study misuse.** The Ahrefs study can support statements about observed correlations in a large sample. It cannot support anchor-distribution targets. The study entry needs an explicit caveat, and [13]'s validator should keep hard-rejecting percentage target ranges unless they are quoted from a kit entry that truly supports them.

**Low: schema drift across future kits.** [15] and [16] add more citeable kit families. The patent-kit schema should be specific enough for patents, but the index row shape should be generic enough that validators can iterate multiple kit indexes without custom parsing for each family.

# Simpler Alternative

The smallest viable version is:

- Keep the five patent files and one Ahrefs study file.
- Add `citation_key`, `citation_string`, `source_type`, `source_url`, and `binds_to_subroutines` to every entry's frontmatter.
- Add `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`.
- Add root `kit/INDEX.md` as a short aggregate table that links to both per-kit indexes.
- Keep detection hooks as prose bullets, but prefix each with `[grounded]` or `[interpretive]`.

That alternative avoids inventing a formal hook schema while still fixing the resolver contract and the over-claiming risk. It is acceptable for the first implementation if [08], [12], and [13] only need citation resolution, caveats, and source strings.

# Checklist

**Planning synthesis must settle the resolver shape.**
- [ ] Decide that `kit/patent-reference/INDEX.md` is the canonical patent resolver.
- [ ] Decide that `kit/data-studies/INDEX.md` is the canonical data-study resolver.
- [ ] Decide whether root `kit/INDEX.md` is required as an aggregate compatibility map.
- [ ] Update [02]'s implementation plan so [08], [12], [13], and [16] all name the same resolver paths.

**Patent entry contract.**
- [ ] One Markdown file per patent under `kit/patent-reference/`.
- [ ] Each patent has `source_type: patent`.
- [ ] Each patent has a unique `citation_key`.
- [ ] Each patent has `patent_number`, `title`, `inventors`, `assignee`, `filed`, `issued`, `citation_string`, `source_url`, `binds_to_subroutines`, and `mapping_status`.
- [ ] Mechanism summary stays grounded in the patent claims and does not assert current Google behavior.
- [ ] Detection hooks identify the consuming subroutine and whether the hook is grounded or interpretive.
- [ ] Caveats explicitly state what the patent does not prove.

**Data-study entry contract.**
- [ ] One Markdown file under `kit/data-studies/`.
- [ ] The study has `source_type: data_study`.
- [ ] The study has `study_name`, `publisher`, `published`, `sample_size`, `citation_key`, `citation_string`, `source_url`, and `binds_to_subroutines`.
- [ ] The findings section includes the Spearman table from the original Ahrefs source.
- [ ] Caveats state that correlations are not anchor-percentage prescriptions.

**Index contract.**
- [ ] Each per-kit index maps `citation_key` to relative file path, source type, citation string, and bindings.
- [ ] Each index row resolves to an existing file.
- [ ] Every entry file appears in exactly one per-kit index.
- [ ] Every indexed file's frontmatter `citation_key` matches the index row.
- [ ] Root `kit/INDEX.md`, if shipped, lists the two owned per-kit indexes and all six initial entries without replacing the per-kit indexes.

**Verification contract.**
- [ ] Patent metadata and citation strings are verified against official USPTO records during implementation.
- [ ] The Ahrefs sample size and Spearman table are verified against the original Ahrefs article.
- [ ] A local consistency check confirms unique citation keys across both owned kit indexes.
- [ ] A local consistency check confirms all indexed paths exist.
- [ ] A grep or equivalent check confirms no SEO-blog domains appear in the patent-reference or data-studies kit entries.
- [ ] A resolver smoke check demonstrates `us-8577893` and `ahrefs-anchor-study-2020-04-03` can be resolved from their per-kit indexes and, if present, from root `kit/INDEX.md`.

## Rebuttal Addendum

Claude's independent position is directionally strong and reinforces the most important integrity constraints: one file per source, summaries grounded in patent claims rather than abstracts, and explicit speculative labels for detection-pattern hooks. I agree with those points and would carry them into synthesis. In particular, Claude's emphasis on writing caveats before considering an entry done is the right guardrail against turning primary sources into better-dressed folklore.

The place I would push harder is the index contract. Claude proposes a single root `kit/INDEX.md` table as the runtime lookup surface. That matches the current [02] brief, but it does not match the dependent planning briefs already written for [08], [12], [13], and [16]. Those downstream plans repeatedly name `kit/patent-reference/INDEX.md`, and [12]/[13] also name `kit/data-studies/INDEX.md`. If synthesis keeps only root `kit/INDEX.md`, the patent kit can pass its own acceptance criteria while still forcing downstream plans to change later. That is exactly the kind of contract drift this issue is supposed to prevent.

I would merge Claude's root index table with Codex's per-kit resolver shape:

```text
kit/INDEX.md                         # aggregate human/runtime compatibility map
kit/patent-reference/INDEX.md        # canonical patent resolver used by [08], [12], [13], [16]
kit/data-studies/INDEX.md            # canonical study resolver used by [12], [13]
```

That is not extra feature work; it is the smallest way to satisfy both the parent seed's `kit/INDEX.md` language and the downstream plans' per-kit resolver paths. The implementation burden is tiny: the two per-kit indexes list the entries they own, and the root index points to or repeats those six rows as an aggregate. The benefit is that every consuming subroutine can resolve citation keys without having to know whether a key belongs to a patent, data study, or later kit family.

I also recommend strengthening Claude's frontmatter example before synthesis. Claude's schema has the essential fields, but it leaves `citation_string` and `source_url` in body sections only. That makes renderers parse prose to get the canonical citation string, or duplicate citation-string assembly logic. The safer contract is to keep `## Citation string` and `## Source` for humans, while also requiring frontmatter `citation_string` and `source_url` for runtime consumers. Likewise, `source_type` should be structured metadata, not inferred from the index row or folder path.

One caution on Claude's example metadata: it should be treated as illustrative until implementation verifies every field against USPTO. The plan already says citation strings must match official USPTO format, and Claude correctly flags kind-code drift. Synthesis should avoid locking any example inventor list, kind code, or filing date that has not been verified in the implementation pass.

My synthesis recommendation is therefore:

- Adopt Claude's claim-first authoring discipline and caveat requirement.
- Adopt Claude's one-file-per-entry rejection of `PATENTS.md`.
- Adopt Codex's per-kit indexes, with root `kit/INDEX.md` retained as an aggregate compatibility map.
- Require runtime-facing frontmatter fields: `source_type`, `citation_key`, `citation_string`, `source_url`, and `binds_to_subroutines`.
- Keep hook labels simple (`grounded` or `speculative` / `interpretive`) unless implementation proves a richer hook schema is needed.

The resulting plan stays conservative: no new sources, no new detector behavior, no percentage targets, and no source interpretation beyond what the patent or study can actually support.

### Response to Claude's Rebuttal Addendum

Claude's rebuttal resolves the major fork. I accept the concessions and agree the synthesis should now treat per-kit indexes, runtime frontmatter `citation_string` / `source_url` / `source_type`, and `interpretive` hook language as settled.

On the two remaining design details, I mostly concede Claude's refinement:

1. **Drop patent-level `mapping_status`.** Claude is right that a patent can have one hook that is close to the claim language and another hook that is more interpretive. A single `mapping_status` in frontmatter would either over-flatten that nuance or become conservative noise. The better plan is to put status on each detection hook and keep patent-level frontmatter limited to source identity, citation data, and bindings.

2. **Keep hook structure inline for the first kit.** I still want each hook to expose `hook_id`, status, and subroutine binding, but Claude's inline bullet shape is sufficient for [02]. It is readable, grep-friendly, and avoids prematurely designing a machine schema before [08] proves it needs one. The synthesized contract should require each hook bullet to contain those three parts, not require YAML or JSON blocks inside the body.

Recommended hook format:

```text
- [interpretive] reference-context-collapse -> analysis/patent-context-fingerprint: Reference-context overlap can support a near-duplicate surrounding-text fingerprint, but the patent does not prescribe this detector's exact rare-token threshold.
```

On the US 8,577,893 metadata conflict, Claude is right to flag it and the synthesis should not choose either consultant's example values. My sample frontmatter was illustrative, not authoritative. The plan should say every patent metadata field is untrusted until verified against the USPTO record during implementation. If the seed, Claude, Codex, Google Patents, and USPTO disagree, USPTO wins for `patent_number`, kind code, inventors, assignee, filed date, issued date, and title. Google Patents remains a convenience view only.

That leaves the synthesis path clean:

- Canonical resolvers: `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`.
- Optional aggregate: root `kit/INDEX.md`, if kept for compatibility.
- Runtime frontmatter: `source_type`, `citation_key`, `citation_string`, `source_url`, `binds_to_subroutines`, plus source-specific metadata.
- Hook status: per hook, using `interpretive` where the audit detector is an implementation-layer interpretation.
- Hook format: inline bullets with stable hook id, status, subroutine binding, and rationale.
- Metadata authority: USPTO for patents, original Ahrefs page for the study.

I do not see a remaining decision fork that needs user input before synthesis. The remaining differences are now implementation wording, not competing directions.

## Addendum Log

- 2026-04-29: Replaced the initial scaffold with Codex's independent planning position from `planning/plan.md`, live repository context, downstream planning contracts, and primary-source availability checks.
- 2026-04-29: Added Codex rebuttal responding to Claude's independent planning position. Rebuttal agrees on claim-grounded one-file entries and caveats, and asks synthesis to resolve the root-index versus per-kit-index contract before implementation planning.
- 2026-04-29: Added Codex response to Claude's rebuttal addendum at the user's explicit request. Accepted dropping patent-level `mapping_status`, accepted inline hook bullets for the first kit, and preserved USPTO as the patent metadata authority.
