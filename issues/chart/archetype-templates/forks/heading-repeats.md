# Heading repeats after seed #505

## Question

### Q1 · How do sites of one archetype stop sharing identical heading text without widening the copy-judgment loop that #505 shows does not converge?

Round 1 of forks/archetype-templates.md picked 2a: delete the authored-heading exemption from `cross-site-copy-rule.md` and `subroutines/phases/verify.md` step 2 so the model judge reports repeated headings. Seed #505 (Tamdoma/tamdoma-framework#505, pulled 2026-10-29 after that pick, unverified intake, release 985ab996, 10 sites, 284 pages) reports the judge already flagging heading shapes ("Reading on <topic>", "Questions to ask about …", "Back to <topic>") and repair entries rising 39, 96, 101 over three judged runs, because each judge pass reads the whole network afresh with no memory or round bound and `_shared/scripts/batch-lane.ts repair` groups repairs per site so parallel writers cannot see each other. Today headings never reach the deterministic mechanical floor: `verify-network.ts` `rawPageSentences` reads paragraph tokens only, and `collectPageCopy` adds headings to the exempt set. Options to settle: keep 2a as picked; move identical heading text to the deterministic floor (a normalized heading carried by two or more sites becomes a floor finding, section-root display titles exempt) and leave shapes to the judge; drop heading work from this chart and leave it to whatever settles #505; or a generation-side change (part presentation, per-site heading guidance) that lowers repeats before any check. Also settle: whether this chart can hand off without #505's outcome.

### Carries

- Locks: none from the operator. Autopilot values: simplicity, function over form, removing over adding, systems thinking, speed and price.
- forks/archetype-templates.md Taken (Q1 client-first kept, Q3 page-level Source line removed from writer instructions with recognition kept, Q4 and Q5 no code) and its corrections K1-K4 stand; this fork reopens only Q2 and K1/K3, which depend on it.
- Round-1 positions on Q2: A first deterministic repeat check, withdrawn after B,C (false flags on short conventional headings, #400 work rejected it, exact match misses paraphrases); C rule-text only; B rule text plus loosening "heading plus prose" and the write-review-copy restore-as-section rule.
- Seed #505 is outside the handed list: under autopilot it is recorded only unless this chart cannot hand off without it, in which case A parks with the fixed proposal question.
- Merged notes of round 1: slots/archetype-templates-merged.md, rebuttals slots/archetype-templates-rebuttal-{B,C}.md.

## Findings

Merged notes: slots/heading-repeats-merged.md (A, B, C blind notes in slots/heading-repeats-{A,B,C}.md; rebuttals slots/heading-repeats-rebuttal-{B,C}.md).

- better-than-training · verify-network.ts rawPageSentences (paragraph tokens only), normalizeSentence, repeatFindings (recomputed each run from current text, two or more distinct sites, items to affected sites only, peers contribute), routeCopyVerdict, `_shared/scripts/batch-lane.ts` repair (per-site groups), 2026-10-29 (A,B,C).
- better-than-training · the verdict binds body hashes, so every repair stales it and verify.md step 2 rejudges, true of today's sentence floor too (B F3, C R3). The written HALT Protocol (`_shared/common-boilerplate.md`) caps repair rounds at two per check per artifact; #465 removed per-page repair memory (B F4).
- seed · #505 (unverified, 2026-10-29): judged runs 39, 96, 101 repair entries; floor-only runs 49 then 2; the judge already flags heading shapes under today's rule text.
- measured · `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/` 4 sites, 75 pages, 335 heading occurrences, 13 texts shared across sites on 62 pages, "Why this site exists" 4/4 (A,B); `homepage-chain/seed/sites/` 2 sites, 7 shared texts (B). Floor convergence and total repair cost for headings unmeasured (B R2); a first run is dozens of new repair units (C R5).
- better-than-training · `_shared/libraries/ranked-list.ts` isRankedListHeading needs only the "ranked list" ending, so the prefix can vary (B R3).
- Disagreements carried: B prefers deferral to #505; C kept rule texts unchanged (adopted).

## Taken

A's pick under autopilot, 2026-10-29 (not operator words): 1a.

- Floor for identical heading text. In `write-satellite-content/scripts/verify-network.ts`, a body heading (H2-H6, as `collectPageCopy` collects them) whose text normalized by `normalizeSentence` is carried by pages on two or more distinct sites is a deterministic `cross_site_heading_repeat` finding on each affected site's carrying page, with read-only peers contributing occurrences and never receiving items, exactly as `repeatFindings` treats sentences. A heading equal (normalized) to a section-root display title of its own site is exempt. The finding detail names the heading text and the other sites carrying it. The code maps to `paragraphs`, so it travels the existing repair route. `subroutines/targeted/repair-paragraphs.md` gains one resolving line: rewrite the named heading in the site's own voice so it no longer matches the listed sites, and a ranked-list heading keeps its required "ranked list" ending. `subroutines/phases/verify.md` step 2's description of what the floor emits names the new code. `cross-site-copy-rule.md` and the verify.md exempt bullet stay unchanged, so the judge's scope does not grow. Acceptance is deterministic detection and routing; whether repeats stop network-wide and repair cost are unmeasured and belong to #505. Reason: #504's defect is identical text, the floor re-flags only exact current collisions and converged on the #505 network, and the judge is not widened. Rejected: round-1 2a (widens the non-converging judge, A,B,C); deferral to #505 with a narrowed destination (B; leaves #504's clearest defect without an owner while a floor does not depend on the judge); generation-side change alone (no convergence guarantee, B,C); exempting whole ranked-list headings (B R3; only the ending is required).
- This chart hands off without #505's outcome; #505 is recorded only (outside the handed list, partial overlap).
- Standing dissent: B prefers deferral to #505.

Corrections after the final-shape check (A under autopilot, 2026-10-29; slots/heading-repeats-final-shape.md, slots/heading-repeats-final-check-{B,C}.md), binding over the entry above where they differ; data threading and proof restatements with no new mechanism, so no further check:

- K5 (B F1, C F1): `collectPageCopy` keeps each page's normalized section-root display-title set on `CollectedPage`, distinct from the page's own `display_title`, at both call sites (`collectAffectedCopy`, `collectPeerCopy`), reusing the titles they already compute. The floor drops headings in that set before grouping, so an exempt heading is not a carrier, mirroring the sentence floor's skip of exempt occurrences.
- K6 (C F2): the floor groups by normalized text with one item per carrying page (a slug set per norm, as `repeatFindings` does) and skips headings whose normalized text is empty.
- K7 (B F2): "clears on the next run" means on recomputation with the normal verdict-refresh protocol unchanged: the proof produces the heading items, edits one page's heading, sees the old bound verdict go stale, binds a fresh hand-written verdict to the new evidence, and then finds no heading item on either page.

Correction after the leaf review (A under autopilot, 2026-10-29; slots/leaf-review-B.md F1), binding over the pick's reason: K9: the #505 seed reports the existing sentence floor's repair entries falling 49 to 2; the heading floor's convergence and total repair cost are unmeasured. The pick rests on reproducible detection and the existing paragraphs routing.
