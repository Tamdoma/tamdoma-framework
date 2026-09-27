# Fable: design tokens, quality proof, anonymizer retirement

Repo at HEAD 58f525efb, read only. Codes: T (tokens), P (proof), R (retirement), Q (new questions).

## T1 Design tokens: script from the persona seed

Position: script. The closed set is 3 surfaces x 5 text roles (semantic-carrier-contract.ts:7,9), each pair checked at 4.5:1 with opaque surfaces (contrast-core.ts:201-214). A 15-pair grid is a search problem, not a design problem: pick hue and chroma from the seed, solve lightness until every pair clears 4.5 with margin, emit tokens.yaml in the template shape (pattern-tokens-template.yaml:123-144). Deterministic, replayable in the fixture, and the parse-time halt class (#59, #60 blocker A) cannot occur because the producer and the consumer share one constant. An agent choosing 15 colours adds a session per site and the two impeccable audits that exist only to check it.

T1.1 What the token grid does not prove, and must stay on rendered pages:
- Text over images, gradients, or under ancestor opacity. The rendered check already refuses these as unresolved (contrast-core.ts:229-230,242). The renderer must therefore never place text on an image without an opaque carrier surface between them, and never set opacity on a text ancestor. Enforce that as a renderer invariant, verified on the fixture, so per-site rendered results are proof of the renderer, not per-site design luck.
- Large-text threshold 3:1 (contrast-core.ts:284) is consumed, not produced. Fine as is.
- Interaction states and non-text contrast are checked by nothing today. WCAG 2.2 SC 1.4.11 requires 3:1 for UI component states, focus indicators and meaningful graphics (W3C, https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, read 2026-09-25). The template already carries border.default, brand.accent, accentHover, onAccent (pattern-tokens-template.yaml:133-139). Add those pairs to the script's constructed set (accent vs surface 3:1, onAccent vs accent 4.5:1, accentHover vs surface 3:1, border vs surface 3:1). Cheap, closed, and it removes a class of visual defect no gate sees.

T1.2 #59 old-token compatibility: new networks never carry `tint` because the script emits the closed set. For networks finishing on the recorded contract the parse halt is the only blocker left (#60 is obsolete for them by the chart). Point fix: `surface` may be a superset of the role set, `surface_foreground` stays exact (contrast-core.ts:92-93). The rendered check still rejects text on any non-carrier surface (#60 regex), so a fill-only `tint` is safe by the existing rule. One-line change, no new vocabulary.

## P1 Proof of quality and variety: variants produce it, one network review proves it

P1.1 Both, with different jobs. Seeded structural variants are the mechanism (no seed, no variety, whatever the review says). A rendered review is the only evidence a human would accept, because the metric in P2 measures tag shapes, not looks.

P1.2 Review shape: one network-level session, not one per site. B's per-site review "that sees peer sites" repeats the peer comparison N times. A script renders home plus one depth-2 page per site to screenshots (the audit already drives a browser, audit-core.ts:747 runLighthouse) and one session reviews all sites side by side, writing a per-site verdict list that the status report carries to the human gate. Failed sites get a targeted per-site repair session. Sessions for N=10: 1 review plus 0-N repairs, versus B's 10. Network total moves from ~17-20 (machinery-merged.md:39-42) to ~18-21.

P1.3 Impeccable audits leaving the route: both. per-site-design-system-impeccable-audit (satellite-network.md:32-33) and per-site-image-bootstrap-impeccable-audit (:47-48) call a skill whose contract is mockups and component libraries with browser evidence (test-audit-design-impeccable SKILL.md:6). The blueprint feeds it a tokens.yaml and SVG placeholders. Neither sees a rendered page, and under a script token generator there is no design judgment left to audit. That removes 2N sessions today (20 at N=10) and PCC-SAT-004/005/008/009/018-020 (satellite-network.md:135-140,150-152).

## P2 Structural similarity: replace the metric, keep the "stays as is" decision reopened only on the metric

P2.1 Yes, replace. structuralHash is one sha256 over the whole tag sequence (audit-core.ts:642-645) and structuralSimilarity is Jaccard over per-page hash sets (:1299-1302). It is an identity test: one extra `<li>` on a page defeats a match, so a network built from one template scores 0.04 (#63). layout-plan-fate.md:13 kept it "until something replaces it" because no consumer existed. The renderer's seeded variants are that consumer.

P2.2 Replacement: k-shingles over the same tag sequence (k=8, the size #63 measured with), per page pair, containment normalised by the smaller set, network value = max over page pairs. That is the content metric's own shape (audit-core.ts:1290-1296), so one helper serves both. Shingle-and-Jaccard is the standard near-duplicate method (Manning, Raghavan, Schutze, IR book 19.6, https://nlp.stanford.edu/IR-book/html/htmledition/near-duplicates-and-shingling-1.html, read 2026-09-25); its usual 0.9 threshold is for duplicates and does not transfer to "same family", hence calibration. Tag shingles ignore class names, so per-site class hashing does not fake distinctness.

P2.3 Calibration, not a borrowed number: two labelled sets checked in with the fixture. Known-similar: the fixture rendered with variance disabled (reproduces #63 in-repo: median 0.70, max 0.87). Known-different: the fixture with seeds on, plus two unrelated real pages. Set the threshold at the midpoint between the highest known-different and the lowest known-similar pair, fail if the gap is under 0.15, and let framework:verify:core re-run the calibration so a renderer change that collapses variety fails the framework, not a client network. #63 closes when the calibrated metric fails the #63-shaped fixture and the P1 review passes the seeded one.

## R1 dev-anonymize-dom retirement and #53

R1.1 Dependencies at HEAD: blueprint phase (satellite-network.md:59-60), runbook, deploy preflight (preflight/index.ts:44-49 reads anonymizer-summary status and requires a completed per-site-dom-anonymize ledger entry, ledger.ts:13), audit-core.ts:488,572 (summary file required), test-satellite-network-blueprint.ts, two hook tests. The updater deletes framework-owned paths absent from the incoming tree (#45, run-factory-update.ts ~393 `--no-overlay`), so deleting the skill folder removes it from every consumer on the next update, including one mid-network on the old contract.

R1.2 Two steps. Step 1, in the renderer leaf: the new blueprint drops the phase; the evidence contract becomes a renderer-written `07-build/build-summary.json` (status, dist hash), and preflight reads the baseline hash from the phase named in the ledger's recorded contract (per-site-dom-anonymize for old networks, build for new). No fake anonymizer-summary (B D6). The skill stays on disk, uncalled by any new network. Step 2, one release later: SKILL.md becomes a superseded stub (the admin-apply-framework-update pattern, SKILL.md:1-13) and the scripts leave, after the operator confirms no network is between build and deploy on the old contract. Since the consumer set is the operator's own, ask now: if nothing is in flight, collapse to step 1 with the stub.

R1.3 #53 is a bug in a skill with no remaining caller (only satellite-network.md references it). It closes with the stub, not with a fix. Old networks that still run it use the seed's own workaround (scopedStyleStrategy class) and the audit's data-astro halt (audit-core.ts:739) already catches the residue. Fixing selector rewriting in a retiring skill is work with no beneficiary.

## Q New material questions

Q1 Carrier classes versus class hashing. The anonymizer hashed every class (#60 blocker B); the rendered contrast check needs literal bg-surface-* and text-role-* tokens. The renderer must choose: emit literal carriers (fingerprint risk is nil, they are generic names) or hash and give the check a per-site map. Recommend literal carriers, decided in the renderer leaf.

Q2 Who owns non-text contrast (T1.1). No gate has it; adding it to the script's constructed set is the cheapest owner, but it needs the operator's yes because it widens the closed role set that DCC-SAT-001 names.

Q3 Review context budget. One session reviewing 20 screenshots at N=10 is fine; at N=30 it is not. Fix a cap (review batches of 10 sites) or accept a per-network cap. Needs a number from the operator.

Q4 Calibration ownership. The known-similar set must be reproducible in-repo (fixture with variance off), not the #63 client network. Confirm the fixture can render both modes from one config flag.
