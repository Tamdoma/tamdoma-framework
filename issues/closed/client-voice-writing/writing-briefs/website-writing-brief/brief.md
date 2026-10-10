# Brief: website-writing-brief

## What
Website writers (write-content, write-batch, and mockup-refine when it writes copy back) work from one short brief instead of a rule library:
- Write in the client's voice. Owner-approved copy comes first, then `brand/voice.md`, both passed whole.
- Use the customers' own words where sourced quotes exist (Joanna Wiebe's voice-of-customer method, stated as a short method, not a formula list).
- Do the page's job from the spec, state only facts a record backs, and keep sentences clear.

All sentence-mechanics rule text leaves writer context and the reference files: the SEO conversion blueprint, the humanizer reconciliation, the humanizer INDEX in write-batch, quickref and contracts mechanics, template bracket prompts, the paragraph pass and evidence table in all 16 unit files, principles-write auto-injection for writing lanes, and the six style and research subroutines on the default route. Journey reference files lose their page-copy mechanics. Shared whole files reach batch workers through a new `source_paths` list. The SEO title guidance becomes one sentence.

Structural contracts other code reads keep working, including the hero structural fields from hero-role-fields, which this leaf waits for because its locked ranges hold mechanics to remove. (B,C)

## Why
#187: rules written for older models outrank the client's voice and produce formula copy. Each ban became avoidance of a whole form, voice reaches the writer last and cut to 5 phrases and 10 words, and batch workers cannot read the voice at all.

## Done-criteria
1. The context of a real write-content dispatch and of a real write-batch worker, built by the real injector (`inject-context.ts`), contains none of the deleted files and none of the retired principle names (SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, "45 words", "21+ words", vectorized, the 12 principles). Checked on the spawned context, not by a file grep alone.
2. The website writer brief states, without counts, bans or formulas: voice order (approved copy, then voice.md) wins on tone, customer words come only from sourced quotes, the Wiebe method in a few sentences, the page's job from its spec, facts only from records, clear sentences, and the structural outputs listed in criterion 6.
3. Prep run on the website fixture puts the voice into each unit spec unchanged (no phrase or word caps, no "professional neutral tone"), and lists the whole shared files (voice.md, approved copy) in `source_paths` in `work.items` and `batch.reads`. A batch worker reads exactly those, `check-batch-reads.ts` passes, and a worker naming a business-folder path outside `source_paths` is refused.
4. With no approved copy and no voice.md, prep stops for the operator before writing. A neutral draft runs only when the operator's approval is recorded in the handoff.
5. The SEO title guidance in meta-tag generation (local, national, ecommerce) is one sentence: the title names the page's main concepts and entities, not necessarily exact match, and is persuasive. The template table and the 50-60 length line are gone.
6. Pages written by the new brief still pass content-writing-verify: frontmatter page_type/slug/route, section markers, heading roles, METADATA delimiter, manifest and batch assignments, the hero hook, value proposition and CTA line, real links, proper-noun evidence, verbatim legal source.
7. `seo-conversion-manual.md`, `usability-readability.md` and `r1-r7-execution-method.md` hold no page-copy mechanics and no claim to govern page copy. A file left with only mechanics is deleted and every reference to it repaired.
8. A client-approved replacement written back by mockup-refine lands word for word with the approved marker.
9. A write-batch repair whose item flags an approved passage leaves it byte-identical and reports the conflict to the operator, using the same approval source as review. (B)
10. Spine stages 3 (prep voice and `source_paths`) and 4 (website write) are recorded from one real run on the website fixture at claude-sonnet-5-5/high, with the child's model and effort proven from its transcript, and replayed in `bun run hooks:selftest`. (C) The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
