# Position

The patent kit is the single most important deliverable in the entire 14-issue tree. Every analytical claim in every future client report has to resolve to one of these files. If the schema is wrong, the validator can't enforce the source-citation contract; if the mechanism summaries are sloppy, the renderer will paraphrase them sloppy in client-facing prose. This sub-issue is where the framework's "primary-source contract for analytical deliverables" goes from aspiration to mechanism.

I take three positions:

1. **One file per patent, with frontmatter that names which subroutines consume it.** A single PATENTS.md fails the runtime resolution contract — the validator at [13] has to look up citation keys, not grep a wall of text. The frontmatter `binds_to_subroutines` field is the audit trail: when a subroutine in [08] cites this patent, that binding is declarative, not emergent.

2. **Mechanism summaries paraphrase the patent's claims, not the patent's marketing.** Patents often have a layperson abstract that overpromises; the actual claims are narrower. The kit entry must summarise from the claims section, not from the abstract or the title. This is the difference between "PageRank measures link authority" (abstract framing) and "PageRank assigns each node a score proportional to the weighted sum of its inbound link scores, where the weight is the source node's outdegree-normalised score" (claim framing). Subroutines bind to claim mechanisms, not marketing.

3. **Detection-pattern hooks are explicitly speculative when the patent doesn't algorithmically map.** US 8,577,893 talks about "ranking based on reference contexts" — the hop from there to "rare-word context collapse fingerprinting" is interpretive. The kit entry has to mark that hook speculative so the renderer can still cite the patent without claiming "the patent specifies our exact algorithm." This is the integrity move that prevents the kit from becoming the same kind of folklore the seed is trying to prevent.

The trap on this sub-issue is making the kit feel impressive instead of making it correct. Five patent files with verbose flowery mechanism summaries look authoritative; five patent files with grounded summaries and honest "speculative" labels are actually authoritative. Pick the second.

# Recommended Direction

**Schema** (frontmatter + four sections):

```yaml
---
citation_key: us-8577893
patent_number: US 8,577,893
title: Ranking based on reference contexts
inventors: [Anna L. Patterson, Paul Haahr]
assignee: Google Inc.
filed: 2009-12-04
issued: 2013-11-05
binds_to_subroutines:
  - analysis/patent-surge-detection
  - analysis/patent-context-fingerprint
status: primary-source
---
```

```markdown
## Mechanism summary
[150-300 words paraphrased from the claims section, not the abstract.]

## Detection-pattern hooks
- [hook 1] (grounded | speculative)
- [hook 2] (grounded | speculative)

## Caveats
[What the patent does NOT say. Bound subroutines must respect these.]

## Citation string
US 8,577,893 — Ranking based on reference contexts (Patterson, Haahr, 2013).

## Source
USPTO: [link]
Filed [date], issued [date].
```

**INDEX.md shape:**

```markdown
# Patent and Data Study Index

| citation_key | type | file | binds_to_subroutines |
|---|---|---|---|
| us-6285999 | patent | patent-reference/us-6285999.md | analysis/patent-branded-share |
| us-7603345 | patent | patent-reference/us-7603345.md | analysis/patent-source-topicality |
| us-8407231 | patent | patent-reference/us-8407231.md | analysis/patent-surge-detection |
| us-8577893 | patent | patent-reference/us-8577893.md | analysis/patent-surge-detection, analysis/patent-context-fingerprint |
| us-10235423 | patent | patent-reference/us-10235423.md | analysis/patent-source-topicality |
| ahrefs-anchor-study-2020-04-03 | data-study | data-studies/ahrefs-anchor-study-2020-04-03.md | analysis/patent-branded-share, report/* |

## Runtime lookup contract
Validators and renderers resolve citation keys against this index. A missing key is a hard fail — the validator must refuse the report.
```

**Authoring sequence:**

1. Pull each patent text from USPTO before writing anything.
2. Read the claims section first, the abstract second.
3. Write the mechanism summary, then go back and shorten until 150-300 words.
4. List detection-pattern hooks with explicit grounded/speculative labels.
5. Write the caveats section before considering the entry done.
6. Verify the citation string format against the existing `buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` file, since it already cites these patents and the kit must match what the report shape expects.

# Risks

- **USPTO format drift.** The seed gives "US 6,285,999 B1" with the kind code suffix, but only one of the five patents in the seed has that suffix shown. If we apply the suffix inconsistently, the validator's string matching breaks. Mitigation: verify each patent on USPTO and use whatever kind code USPTO publishes for that grant. Document the canonical format choice in INDEX.md so future maintainers are consistent.

- **Mechanism summary drift toward marketing.** It's easy to write summaries that read like SEO blog posts about how PageRank works. The kit's value depends on summaries that read like patent claims. Mitigation: peer review pass — the rebuttal round explicitly checks for this.

- **Speculative hooks not labelled.** If [08]'s detectors implement an interpretive algorithm and the kit entry calls it "grounded," the kit is lying to the renderer. Every speculative hook must be marked. Mitigation: review every hook in the rebuttal round.

- **Spearman table transcription error.** The Ahrefs study's correlation table is small but specific; one wrong digit in the kit entry propagates into every future report. Mitigation: copy the table verbatim from the source, then diff against the source twice. Cite the source URL and version pin the page.

- **Caveats omitted.** A kit entry without a caveats section is a kit entry begging to be over-cited. The "what this patent does NOT say" content is the integrity layer. Mitigation: refuse to consider an entry done without a caveats section.

# Simpler Alternative

Single PATENTS.md with each patent as a section. Rejected because:

- Runtime resolution becomes string-matching against headings rather than file lookup. Fragile under any heading rename.
- `binds_to_subroutines` becomes a per-section comment instead of structured metadata. Subagents and validators can't iterate it.
- Adding a sixth patent later means appending to one big file, which produces messier diffs and merge conflicts than adding a new file.
- The data-study entry would not fit cleanly in PATENTS.md anyway, so we'd have a two-file split for one logical kit. One file per entry is the only consistent shape.

# Checklist

**Patent verification**
- [ ] US 6,285,999 — pull USPTO record, confirm Page as inventor, Stanford as assignee, filing 1998-01-09, issue 2001-09-04.
- [ ] US 7,603,345 — pull USPTO record, confirm citation string format.
- [ ] US 8,407,231 — pull USPTO record, confirm citation string format.
- [ ] US 8,577,893 — pull USPTO record, confirm Patterson and Haahr as inventors, Google as assignee.
- [ ] US 10,235,423 — pull USPTO record, confirm citation string format.

**Patent kit entries**
- [ ] `kit/patent-reference/us-6285999.md` — PageRank, branded-share binding. Mechanism from claims, not abstract.
- [ ] `kit/patent-reference/us-7603345.md` — phrase-based spam, source-topicality binding.
- [ ] `kit/patent-reference/us-8407231.md` — link-based criteria, surge binding.
- [ ] `kit/patent-reference/us-8577893.md` — reference contexts, surge + context-fingerprint binding. Both hooks marked speculative.
- [ ] `kit/patent-reference/us-10235423.md` — ranking, source-topicality binding.

**Data study entry**
- [ ] `kit/data-studies/ahrefs-anchor-study-2020-04-03.md`. Verbatim Spearman correlation table. n = 384,614 confirmed in source.
- [ ] Source URL pinned. Publication date 2020-04-03 confirmed.

**INDEX**
- [ ] `kit/INDEX.md` lists all six entries with citation keys and subroutine bindings.
- [ ] Runtime lookup contract documented: missing key is hard-fail at validation time.

**Verification**
- [ ] Every entry has unique `citation_key`.
- [ ] Every `citation_key` is referenced from INDEX.md.
- [ ] No blog source appears in any entry.
- [ ] Every speculative detection-pattern hook is marked.
- [ ] Caveats section present in every entry.
- [ ] The existing Buffalo Exterminators report's citation strings match the kit entries' citation strings byte-for-byte.

**Sign-off prerequisites**
- [ ] Both consultants agree the schema and the speculative-hook policy.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
