# Intended rule: merged notes

Merged 2026-11-11 by A from slots/intended-rule-A.md and slots/intended-rule-B.md. Tags name the slots that wrote the line. Skill paths are under `.claude/skills/`.

## Q1 Label word count

- 1a delete the word rule (A,B). The 22-character cap protects the measured header, and four short words fit inside it. Cost: no fixed word-count preference (B). No script changes behavior (A).
- 1b refuse more than 3 words: rejected (A,B). A new refusal with no visitor benefit shown.
- 1c keep as advice: rejected (A,B). A second size rule nobody needs. "The label still describes its page" is the advice that stays.
- Evidence: `_shared/libraries/chrome-copy.ts` `requireLabel` measures characters only (A,B). `verify-network.ts` `repairBrief` writes `min_words` and `max_words`, no code reads them, one test asserts the object (A). The cap's reader is `dev-render-satellite/scripts/measure-header-offsets.ts` with fixture labels sized to `MAX_LABEL_LENGTH` (B). Nothing measured depends on words (B).
- Authority: the cap is A's autopilot correction of 2026-10-24 (satellite-check-latitude, content-caps), kept by the operator in this chart's scope Taken on 2026-11-10 (B).
- Pitfall: the word fields leave `repairBrief`, the instruction and the repair wording together, with the test assertion (A,B).

## Q2 Draft slug

- 2a assembly owns the slug (A,B). `assemble-page.ts` `assemble` writes `slug` from the brief after `...rawDraft` (B). The draft comparison goes. Cost: a copied stale draft slug no longer signals a mix-up, while body hash, judgment matching and binding resolution still check their joins (B).
- 2b tell the writer: rejected (A,B). The writer repeats an identity the invocation already supplies.
- Readers of the slug (B, two lines spot-checked by A at `finalize-network.ts:164,403`):
  - `assemble` compares, spreads and validates against `data/page-evidence.schema.json`, which requires `slug`.
  - `finalize-network.ts` `main` reads an unassembled draft's `doc.slug ?? filename` before assembly to pick the brief and body paths.
  - `finalize-network.ts` `loadSite` keys saved evidence by `doc.slug ?? filename`.
  - `verify-network.ts` `checkPage` compares saved `evidence.slug` with the manifest slug. This check and its remedy stay (A,B).
- New in B: changing only `assemble` leaves `main` depending on the authored slug. The leaf selects that draft's brief from its file name.
- In-flight networks: a saved draft that carries a matching slug still assembles, no migration (A,B). B's free probe on a temp copy of the assembler: legacy draft passes, omitted slug fails before and passes after, stale slug is overwritten, stale judgment hash still fails. The finalize route was inspected, not run.
- Authority: no earlier decision assigns the draft slug (B). It removes an assembly finding, so it is a change to what blocks and the operator's (A).

## Q3 Hub children

- 3a every child linked, count and words free (A,B). Cost: a clumsy repeat or weak link text is a writing judgment (B).
- 3b refuse repeats and non-title text: rejected (A,B). No reader of count or text.
- Evidence: `verify-network.ts` `checkPage` compares a set of body target paths with the sitemap children (A,B). The renderer builds its own title-labelled child list from the sitemap (`site-package-render.ts` `packageItemsHtml`) and child schema from the sitemap (`site-dist.ts` `fillSchemaPayload`), separate from body links (B). The audit reads reachability, and counts client links only (B). So a body-only count rule would not even give one rendered link per child (B).
- Authority: `issues/closed/satellite-plan-fit/hub-child-links/` requires coverage, A under autopilot 2026-10-17. Neither file requires a count or the title text (B).
- Pitfall: `hub_child_link_missing`, the brief's `children[]` and the repair remedy stay. The text keeps naming `children[]` so the writer uses the given urls (A,B).

## Citation credit carry

Settled, not asked (A,B). The decision is A's autopilot pick of 2026-11-05 in `issues/closed/claim-gate-scope/inline-claim-credit/design.md`, not operator words (A,B). B's limits for P6's text: Google-form bindings need profile credit, other bindings name their source host, heading figures need a resolved binding and a matching credit in the section, name masking is no general exemption, and page-level Source stays accepted without being offered as new guidance.

## Points where the slots differ

None on the picks. Additions by one slot only:

- B: the finalize route (`main`) in Q2.
- B, unasked: should the renderer's generated child list alone satisfy hub coverage? That retires `hub_child_link_missing`. A's position: not proposed here, a named candidate for framework-check-review.
- A, unasked: `dilutor_link_duplicate` ("exactly once" in five page-kind documents) is enforced. A's position: not in this round, asked by name only if a leaf proposes it.
