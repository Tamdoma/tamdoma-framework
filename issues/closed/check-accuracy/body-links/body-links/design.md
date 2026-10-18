# Design: body-links

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Body links (#289, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "parser-backed `bodyLinks` on the existing `markdown-it`, keeping footer links and order, and leaving pool URLs unchanged."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded satellite writer run `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` (`meta.json`: capture command, revision a2ae6a68, 2026-10-08, session), replaying a recorded body with its matching brief and evidence through assembly, finalization and network verification (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F13).
- The fixture-network site pages are generated from a fixed prose bank (`tools/record-model-artifacts.ts:36`) and stay synthetic.
- Synthetic, labelled: a body with the reported parenthesized Wikipedia URL, a removed link, a different parenthesized URL and an image.
- Proof runs the real assembly entry, extending `assemble-page.test.ts` and `content-weaver-contract.test.ts`.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`bodyLinks`) and its tests.

Literal interfaces: the `markdown-it` dependency in the root `package.json`, the finding `dilutor_link_missing`.

States and their consumers: the ordered link list. Consumers: `assemble-page.ts`, `prepare-briefs.ts`, `finalize-network.ts`, `verify-network.ts` and the judgment matching in `content-weaver-contract.ts`.

Exclusions: the citation pool and its picker.

Dependencies: none.

Open for the plan: none.
