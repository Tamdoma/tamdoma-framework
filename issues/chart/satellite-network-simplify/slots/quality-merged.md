# Tokens, quality proof, anonymizer retirement: merged (A, B, F) at HEAD 58f525efb

## T1 Tokens
- Agreed (all): a versioned script in plan generates tokens from the frozen persona seed; it solves the closed pairs (semantic-carrier-contract.ts:7,9; contrast-core.ts:98-119,201-214) with margin; tested for repeatability and adverse seeds (B). Token generation stays before image generation (B).
- Renderer invariant (F, B): no text directly on images, gradients or under ancestor opacity without an opaque carrier; the rendered check refuses these as unresolved (contrast-core.ts:225-242). Never convert unresolved to pass.
- Rendered checks stay on final bytes (all): computed colors, schemes, mobile/desktop, hover/focus states (B F3; W3C WCAG 2.2 Contrast Minimum and Non-text Contrast, read 2026-09-25).
- Non-text contrast (F; B names the W3C rule): nothing checks UI state, focus or border contrast today. F: add accent/onAccent/accentHover/border pairs to the constructed set, which widens the closed role set DCC-SAT-001 names. Operator question.
- Bug (B F8, verified by A): isLargeText uses 18px / 14px bold (contrast-core.ts:217-218), WCAG large text is 18pt / 14pt bold = 24px / ~18.7px; normal text passes at 3:1 (:284). Point fix with boundary tests in the contrast owner.
- #59 old networks (all agree it needs a fix while they run): F: `surface` may be a superset of the role set, `surface_foreground` stays exact (contrast-core.ts:92-93), text on a non-carrier surface stays rejected. B: selected by recorded contract, plus a legacy `tint` fixture with real hero text proving rendered verification. Merged: F's fix plus B's fixture. A dropped its "old checker only" line.
- Carrier classes (F): renderer emits literal carrier classes (bg-surface-*, text-role-*) rather than hashing them; they are generic names. Decided in the renderer leaf.

## P1 Quality proof
- Agreed (all): seeded structural variants in the renderer produce variety (header/nav, hero, hierarchy, columns, footer; B), and a rendered review is the proof. Variants are not proof by themselves.
- Agreed (all): both impeccable audits leave the new route with their wiring (satellite-network.md:32-33,47-48,135-140,150-152), saving 2N sessions; the shared skill stays for other consumers; applicable design rules carry into the rendered review (B). B: they do capture browser evidence, but never of the shipped pages.
- Disagreement, review shape:
  - (A, F) one network-level review session: a script captures home plus one depth-2 page per site at fixed desktop/mobile sizes; one session reviews all side by side and writes per-site verdicts to the status report for the human gate; failed sites get targeted repair. ~1 session + repairs. Cap per session (F Q3), e.g. 10 sites.
  - (B) one independent review per site with a peer contact sheet, every emitted page kind including depth-2 and error pages: N sessions + rechecks. Still N fewer than today's 2N audits.
- Practitioner (B): Anthropic, "Demystifying evals for AI agents" (read 2026-09-25): model graders handle pairwise judgments but need calibration against human labels. Applies to either shape.

## P2 Structural check
- Fact (A correction): the "byte-identical check" layout-plan-fate.md:13 kept "as is" is dom_structural_similarity itself: Jaccard over whole-page tag-sequence hashes (audit-core.ts:642-645,1299-1302). One extra tag defeats a match; #63 network scores 0.04.
- Agreed (all): add a near-similarity metric: 8-gram tag shingles per comparable page pair, containment normalised by the smaller set, max over pairs, chrome (header/nav/footer) reported separately from main (B), same shape as the content metric (audit-core.ts:1290-1296) so one helper serves both (F). Sources: Manning, Raghavan, Schütze, IR book "Near-duplicates and shingling" (B, F); Agirre et al., arXiv 2608.16158 (Aug 2026): structural DOM features alone identify shared templates (A).
- Agreed (all): calibrate, never borrow 0.7 or 0.9.
- Disagreement, authority:
  - (A, F) blocking gate once calibrated in-repo: known-similar = fixture rendered with variance off (reproduces #63), known-different = fixture with seeds on plus two unrelated real pages; threshold at the midpoint; fail calibration if the gap is under 0.15; framework:verify:core re-runs it so a renderer change that collapses variety fails the framework. F: replace the exact check; A: keep it beside (lock).
  - (B) keep the exact check unchanged; new diagnostic advisory to the review until operator-labelled held-out sets show acceptable error; blocking needs a later decision.

## R1 Anonymizer retirement
- Agreed (all): the new route drops the phase now. Renderer writes an honest versioned build record with the dist hash; audit, approval and deploy bind to it; readers select legacy anonymizer-summary vs build record by the ledger's recorded contract (deploy preflight/index.ts:4,41-52; ledger.ts:13; audit-core.ts:488,572). Shared hash code (treeHash) moves to its shared owner first (B). No fake summary.
- Agreed (all): the skill stays until no network on the old contract is between build and deploy; the updater deletes absent framework-owned paths from consumers (F: #45 run-factory-update.ts), so early deletion breaks in-flight networks.
- Disagreement, #53: (B) while legacy runs, name a repair owner and a scoped-style fixture. (F, A) close with the retirement; old runs use the seed's scopedStyleStrategy class workaround and audit-core.ts:739 catches residue. Depends on whether any old-contract network is in flight: an operator fact.

## New material questions
- Non-text contrast widening of the role set (T1).
- Review shape and per-session cap (P1).
- Similarity metric authority (P2).
- Networks in flight on the old contract (R1): if none, retire in one step and #53 closes with it.
- Fixture must render variance on and off from one config flag (F Q4): implementation requirement, no question.

## After B rebuttal (accepted by A)
- D1: #59 stays scoped to legacy networks by recorded contract; the legacy tint hero must pass parsing, carrier admission and rendered contrast; if carriers still halt, name that repair. Superset parse alone does not close #59.
- D2: Jaccard vs containment is a calibration choice, not agreed; compare like page kinds; no promised shared helper.
- D3: seeds-on output cannot label itself "different"; calibration needs labelled pairs independent of seed/config, split calibration vs held-out families, report false positives/negatives before any blocking authority. Fixture controls explicit variant assignments; no production renderer flag. A moves to B's advisory-first position.
- D4: retirement condition is every resumable old-contract network accounted for, in any phase, with its compatible release available.
- D5: #53 stays open for supported legacy runs until a verified repair (class-strategy clean rebuild with scoped styles and audited hashes checked) or complete retirement.
- D6: opaque carriers isolate image/gradient backgrounds only; text/ancestor opacity is prohibited separately in the renderer contract.
