# Design: copy-repair-directions

## Binding decisions, verbatim

### judgment-bound (issues/chart/copy-judgment-convergence/forks/judgment-bound.md), A's autopilot pick, 2026-10-30

A's autopilot pick 2026-10-30: 1a 2a, as corrected by the final-shape checks (slots/judgment-bound-final-shape-3.md, checked none by B and C).

Q1 (1a):
- The first judged verdict of a cycle is a full whole-network judgment, as today.
- Recorded findings of the latest judged verdict stay stateable and routable on all their original affected pages whether or not those pages changed; a recheck keeps or closes each recorded finding (B F12, C F1).
- A recheck verdict references each kept recorded finding by its position in the stored latest verdict; a kept recorded finding names a subset of that finding's original pages. A finding without such a reference, or naming a page outside the referenced subset, is new. An identical returning finding is the same reference with the same pages and passages, which feeds the HALT Protocol early end (C R2-F1).
- "Changed" is measured against the evidence of the latest judged verdict, the baseline advancing on every judged pass (C F2), per page over the page's judged evidence entry (headings, opening_paragraph, client_mentions, heading_sequence, exempt_sentences: the serialized entry without body_sha256), not the body hash; a page absent from the baseline counts as changed (B F13, C F3).
- A new finding in a recheck must name at least one changed page, else COPY_VERDICT_INVALID; it routes repairs to its changed affected pages only.
- A valid finding that routes to no affected page is a residual for the operator decision, never a silent drop or pass (C F4).
- The script counts copy repair rounds in stored cycle state, bound 2 (HALT Protocol). At the bound with findings left, the gate writes no copy repairs and stops for an explicit operator decision per residual finding; exhaustion is never acceptance. Floor findings (`cross_site_sentence_repeat`, `cross_site_heading_repeat`) stay fresh and blocking every run.

Q2 (2a):
- One writer per page as today. The verdict carries a direction per routed page: a concrete structure to use and the shapes to avoid, rewritten each round against current passages. Direction presence is checked only over repairs actually routed in that run; residual and bound-stopped findings require none (C F5, R2-F2). Quality shown with recorded known-acceptable and known-unacceptable cases; the script checks presence only.

Reason: removes both named causes at the lowest price. Unchanged, already-judged copy is never re-read under a stricter lens (criteria drift), new collisions a rewrite creates are still caught, the bound is counted in code, and writers get distinct targets without giving up page ownership, site voice or evidence binding.

Rejected: 1b frozen set only (misses rewrite-created collisions, B F8); 1c fresh judgment with a counted budget (keeps drift; the operator gets the largest, mostly unrepaired list, A,C); 1d advisory judge (drops the framing rule, A,B,C); per-page cap or prose bound only (B,C); 2b exact replacement passages (judge lacks bodies and bindings and would write the copy it rechecks, C); 2c one owner per finding (conflicts with page units and batch fit, B,C); per-site writers unchanged (A,B,C).

Standing dissent: B on Q1 (fresh judgment, F8) and Q2 (exact replacements, F9).

Proof direction (binding for the leaf): verify-network.ts driven by recorded verdict and evidence files through its existing tests: an unrepaired recorded finding kept by reference stays routed, also as a page subset; a reference naming a page outside its recorded pages is treated as new; a new recheck finding naming only unchanged pages fails; a new finding on a changed page routes only to that page; a body-only change outside the judged fields does not open a page; the third repair round yields the operator stop instead of repairs.

Open, next forks: what marks a cycle and where its state lives (cycle-boundary); the operator decision route through the real gate (residual-decision).

Correction 2026-10-30 (A's autopilot pick, from leaf review B F26): the Q2 proof is direction presence and propagation with hand-written verdicts; the quality of real judge directions stays unproven and is stated in the implementation report. Reason: recorded known-acceptable and known-unacceptable cases need a paid judge launch under an operator-approved grant, which would park the chart for a proof of one model sample; standing design's model-judged rule names group-size-dependent checks, which this is not. Supersedes only the sentence "Quality shown with recorded known-acceptable and known-unacceptable cases" in Q2. (A, from B)

Exclusion: everything in Q1 (scoped rechecks, references, round count, operator stop) belongs to leaf copy-judgment-bound. This leaf owns only the Q2 (2a) direction contract: presence checked over the pages a copy repair routes to in that run, directions written against the current passages each judged pass, one writer per page.

### cycle-and-decision (issues/chart/copy-judgment-convergence/forks/cycle-and-decision.md)

Excluded entirely: cycle state and the operator decision belong to copy-judgment-bound. Carried fact this leaf relies on: residual and bound-stopped findings route no repair, so they need no direction.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, current interpretation: new behavior, so each script criterion is shown red by one deliberate break (direction check removed, direction not copied into the item) and green after. Tests go into the existing `write-satellite-content/test/verify-network.test.ts` fixture with hand-written verdicts; no runner or replay layer. Writer and checker share one rule definition: directions are per-finding data in the verdict, not a second copy of `cross-site-copy-rule.md`, which stays the single rule source; the verify and repair prose point at it rather than restating it. The quality of real judge directions and whether writers follow them stay unproven, and the implementation report says so. `checks.cheap` does not run `test:satellite-content`; the implementer runs it directly and merge verify runs it again. No live run, grant or outside call.

## Leaf architecture

- Owned surfaces: `write-satellite-content/scripts/verify-network.ts` (CopyVerdict page shape, loadCopyVerdict validation, routeCopyVerdict item detail); `subroutines/phases/verify.md` Verdict step; `subroutines/targeted/repair-paragraphs.md` (how a writer uses the direction); the test file above.
- Verdict shape: each `pages` entry may carry `direction`; required non-empty exactly for members that receive a repair in that run. The set of routed members is whatever routeCopyVerdict routes at merge time (today every affected member; after copy-judgment-bound, its changed and recorded routing). Open for the plan: validate presence after routing is computed, so the check follows the routing rule without restating it.
- Item detail: the routed page's direction is added to its `cross_site_copy_review` item text beside the colliding passages; consumer is the paragraphs repair worker (`write-satellite-batch` reading `repair-paragraphs.md`), which reads item text already, so no envelope field changes.
- Exclusions: cycle state, references, round count, operator decisions, `gate-repairs.ts` (copy-judgment-bound); `batch-lane.ts` grouping and page ownership unchanged; the floor.
- Dependencies: none. Runs side by side with copy-judgment-bound; both touch loadCopyVerdict and routeCopyVerdict, and the second to merge rebases onto the first.
