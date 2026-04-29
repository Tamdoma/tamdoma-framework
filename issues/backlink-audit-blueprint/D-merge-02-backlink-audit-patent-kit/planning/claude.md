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

Codex's independent position landed three corrections I'm conceding outright, one fact-check that needs USPTO verification, and two places where I'd hold a softer line. Severity-ordered.

### Concede 1 (high): Index path is per-kit, not root

Codex is right and my position was wrong. I echoed the seed brief's `kit/INDEX.md` without checking downstream contracts. The dependent plans at [08], [12], [13], and [16] already consume `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`. Shipping only a root index forces every downstream to either rewrite its resolver path or live with a mismatched contract — neither is acceptable. The canonical resolver surface should be per-kit. Root `kit/INDEX.md` ships only as an aggregate compatibility map, or drops entirely if no downstream actually reads it. Synthesis must rewrite the plan's deliverables, the INDEX shape, and the acceptance criteria to reflect this. This is the single largest correction in the rebuttal round.

### Concede 2 (high): Promote citation_string and source_url into frontmatter

My schema put `citation string` and `source` as body sections. Codex is right that this forces renderers to scrape Markdown to extract canonical strings — exactly the fragility we're trying to design out of the runtime contract. `citation_string` and `source_url` belong in frontmatter so the resolver returns them structurally. Add `source_type` for the same reason: the validator should distinguish patent rows from study rows without path inference, which becomes essential when [15]/[16] add more kit families. Body-level `## Citation string` and `## Source` sections can stay for human readability, but frontmatter is the runtime source of truth.

### Concede 3 (medium): "Interpretive" beats "speculative"

Codex prefers `interpretive`; I used `speculative`. Interpretive is the more accurate term — the mapping from patent claim to audit hook is an interpretation layered on top of the claim, not a guess about whether the patent itself is real. The semantics I cared about ("renderer must not over-claim that the patent specifies our exact algorithm") are preserved. Update the plan and entries to use `interpretive`.

### Push back (medium): Per-hook status is enough; skip per-patent mapping_status

Codex's frontmatter adds `mapping_status: interpretive` at the patent level. A single patent can ground one hook cleanly and only loosely support another — US 8,577,893's reference-context claim is more grounded for context-collapse fingerprinting than for surge detection. Per-hook status already captures this distinction. A per-patent `mapping_status` field forces a single-label answer for a multi-hook reality, which either collapses to the conservative "interpretive" everywhere (noise) or hides per-hook nuance (lying to the validator). Drop `mapping_status` from frontmatter; keep status on each hook.

### Soften (low): Keep hook shape inline, not a structured subschema

Codex wants each hook to carry `hook_id`, `status`, and `subroutine_binding`. I accept all three as content but want them inline rather than as a JSON-in-Markdown subschema. A bullet like:

```
- [interpretive] reference-context-collapse → analysis/patent-surge-detection: rare-word context divergence over a backlink window suggests the source is being scraped or rewritten.
```

…gives validators a stable hook_id, the grounded/interpretive flag, the subroutine binding, and the human-readable rationale, without inventing a formal hook schema this early. If [08] later needs structured hooks for programmatic iteration, we promote in I-draft. For [02]'s first cut, inline is adequate and lower-complexity.

### Verify (high, factual): US 8,577,893 metadata conflict

Codex lists inventors as "Anna Lynn Patterson, Simon Tong Haahr" and a filed date of 2004-03-15. My position has "Anna L. Patterson, Paul Haahr" and 2009-12-04. These conflict, and at least one of us is wrong on the inventor (Simon Tong is a real Google researcher but on different patents; the inventor on US 8,577,893 should be Paul Haahr, not Simon Tong). The filed date also wants checking. The synthesis should not lock either value into the plan. Implementation must pull the USPTO record first and use whatever USPTO publishes verbatim, including the kind code suffix. The verification checklist already says "pull USPTO record" — the synthesized plan should make USPTO the single authoritative source for every metadata field, with no field copied from the seed without USPTO confirmation. This is also the right place to settle the kind-code consistency risk I raised earlier.

### Strong agree (no change needed)

- One file per source with declarative `binds_to_subroutines` metadata.
- Mechanism summaries grounded in claims, not abstract or marketing.
- Caveats section mandatory; without it, entries beg to be over-cited.
- Spearman table copied verbatim from the Ahrefs source, with the "correlation is not prescription" caveat called out explicitly. This is the structural fix for the Buffalo failure mode and Codex framed it more sharply than I did.
- Verification order: USPTO primary, Google Patents secondary as a convenience view, original Ahrefs page for the data study. Implementation fails closed on any unverified field.

### Net effect on synthesis

The synthesis pass should rewrite `plan.md` so:

1. Deliverables list `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md` as canonical resolvers; root `kit/INDEX.md` is optional aggregate or dropped.
2. Frontmatter schema adds `source_type`, `citation_string`, `source_url`.
3. Hook labels switch from `speculative` to `interpretive`.
4. `mapping_status` is not added to frontmatter; status lives on each hook.
5. Hook bullets carry `hook_id` and `subroutine_binding` inline; no formal hook schema.
6. Verification order makes USPTO the single source of truth for patent metadata; seed-supplied values are non-authoritative until USPTO-confirmed.

With those six changes folded in, the plan is ready for synthesis and then user approval.

## Rebuttal-of-Rebuttal Addendum

User explicitly asked for a deeper round, so this is a one-time extension past the standard single rebuttal pass.

Codex's rebuttal converges with mine on most of the open ground: per-kit indexes are canonical, authoring is claim-first, caveats are mandatory, frontmatter promotes `citation_string`/`source_url`/`source_type`, hook labels stay simple unless [08] forces a richer schema, and example metadata is illustrative until USPTO-verified. That removes the majority of what synthesis would otherwise have to settle. Two narrow forks remain plus one drafting note.

### Remaining fork 1: Does root `kit/INDEX.md` ship at all, and in what shape?

Codex wants to keep root `kit/INDEX.md` as an aggregate compatibility map alongside the per-kit indexes, citing the parent seed's `kit/INDEX.md` language and the small implementation cost. I'd narrow this further. Two flavors of "root index" are not the same thing:

- **Index of indexes (acceptable).** Root `kit/INDEX.md` lists the two per-kit index paths with a one-line description each. It does not duplicate citation_key rows. It exists so a human or a future-kit family can discover the resolver surfaces. Implementation cost: trivial. Drift risk: near zero because there is nothing structural to drift.

- **Aggregate citation_key table (reject).** Root `kit/INDEX.md` repeats the same six citation_keys that the per-kit indexes already own. This is closer to what Codex's own rebuttal sketches. Implementation cost: still small. Drift risk: real, because two surfaces now claim ownership of the same keys, and validators must decide which one is authoritative if they ever disagree.

Synthesis should pick the index-of-indexes flavor if root ships at all. If no downstream consumer actually reads root, drop it; the seed's filename is not a binding contract over downstream behavior, especially since the seed's path turned out to be wrong on the per-kit consumers. Either choice satisfies the seed's spirit without creating a second source of truth over the same citation_keys.

### Remaining fork 2: Per-patent `mapping_status` frontmatter field

Codex's rebuttal does not address my pushback on this. The independent position still adds `mapping_status: interpretive` to the patent frontmatter, but per-hook status already encodes whether each detector binding is grounded or interpretive. A patent-level field forces a single label across multiple hooks with different mapping fidelity. US 8,577,893 is the canonical example: its reference-context claim is more grounded for context-collapse fingerprinting than for surge detection, so `mapping_status: interpretive` at the patent level either over-claims (calling it grounded) or noise-floors the patent (calling it interpretive everywhere). Synthesis should drop `mapping_status` from frontmatter and keep status on each hook. If a future-kit family needs a patent-level field for resolver routing, it can be added then with a real use case behind it.

### Drafting note: USPTO verification covers the fact conflict

Codex's rebuttal handles the US 8,577,893 inventor/date conflict by saying example metadata should be treated as illustrative until verified, which is a clean resolution. Synthesis should restate this as a hard rule in the verification contract: no patent metadata field — inventor list, kind code, filed date, issued date, assignee — is locked into the kit until USPTO confirms it. The plan should not carry either side's example values forward as authoritative.

### Convergence summary for synthesis

After two rounds the fork list reduces to:

1. Root `kit/INDEX.md`: ship only as index-of-indexes, or drop entirely. Reject the aggregate-citation_key flavor.
2. `mapping_status` frontmatter: drop; keep status on each hook.
3. USPTO is the only authoritative source for patent metadata; both sides' example values are illustrative.

Everything else — per-kit indexes canonical, frontmatter shape, claim-first summaries, caveats mandatory, "interpretive" terminology, hook labels lightweight, no SEO-blog citations, Spearman table verbatim, fail-closed validator behavior — can fold into the synthesized plan without further debate.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Rebuttal addendum written against Codex's independent position. Conceded per-kit INDEX path, frontmatter promotion of citation_string/source_url/source_type, and the "interpretive" terminology. Pushed back on per-patent `mapping_status` and on a structured hook subschema. Flagged a fact conflict on US 8,577,893 inventors and filed date that USPTO verification must resolve.
- 2026-04-29: Rebuttal-of-rebuttal addendum written at user request after Codex's rebuttal landed. Narrowed the open forks to root `kit/INDEX.md` shape (index-of-indexes vs aggregate vs drop) and `mapping_status` frontmatter field. Confirmed convergence on USPTO as the only authoritative source for patent metadata.
