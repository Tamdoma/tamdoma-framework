# Slot B: disagreement-only map rebuttal

All evidence read 2026-10-21. References to my position use the earlier B map already held in this session, not another read.

## N1 Q1: distinctness

**F1 — Do not treat “exactly one word differs” as settled.** It can reject a meaningful city change while missing insertion/deletion variants of the same brand. My position was to settle positive and negative examples before choosing the deterministic rule. Model/operator judgment was a costed option, not something I rejected categorically: operator judgment is appropriate for settling those examples, though I recommend deterministic allocation afterward. Evidence: **operator**, merged map N1 Q1 and #322 example quoted there. **better-than-training**, `generate-persona.ts:548` `renderBusinessName` includes geography, topic and publication suffixes as meaningful name parts. The proposed word rule needs examples that distinguish cosmetic adjectives from meaningful changes.

## N1 Q2: shared preview

**No disagreement with moving allocation into `previewSiteDraws`.** This is a better location once pool parity is included. It must consume one pure name-selection implementation shared with standalone persona generation, rather than duplicate the rendering/retry rules. Preserve the current first candidate when it does not collide, and pass the accepted final name to persona generation without changing cell or voice seeds.

**F2 — The preview move needs the complete reservation boundary.** Reserve both unaffected peer names and configured overrides for later affected sites before automatic draws. Otherwise an earlier automatic draw can steal a later explicit name, forcing avoidable refusal. `effectivePreviewSite` currently omits the override and `peerDrawState` omits business name. Extend those inputs deliberately. Keep pool-check behavior read-only and report allocation failure through the preview’s existing failure result.

Evidence for acceptance and F2: **better-than-training**, `.claude/skills/_shared/scripts/site-draws.ts:145` `effectivePreviewSite`, `:176` `peerDrawState`, `:451` `previewSiteDraws`, `:579` reservation setup and `:615` cell draw. `.claude/skills/arch-discover-providers/scripts/build-pools.ts:790` `parityGate` consumes the preview and `:802` refuses uncertified results. `generate-persona.ts:548` `renderBusinessName` returns explicit overrides directly. This supports the parity argument without requiring a second allocator.

## N2 Q1: neutral records

**No disagreement.** Rewrite the records at reader-question/evidence-method level, preserving IDs and seeded selection.

## N2 Q2: proof

**No disagreement with all-record, three-niche judgment and showing the old pool fail.** A standing fixture is useful only if its acceptance still includes semantic judgment. A fixture that merely executes or checks identity IDs cannot establish niche fit.

**F3 — Frozen preservation is a lock, not an implemented compatibility mechanism.** The merged evidence says “Frozen personas stay,” but the leaf must resolve the affected deployed-site update case. Unaffected peer reservation alone does not do this. After a pool text edit, `generatePersona` copies the new record into an affected site’s newly drawn persona. `checkDrift` then compares that staged persona with its snapshot and can halt. Require a pre-change snapshot update regression, or explicitly record the operator’s existing replan restriction and resulting limit. Do not weaken drift protection.

Evidence: **better-than-training**, `generate-persona.ts:418`–`:430` `generatePersona`; `network-plan.ts:295` `checkDrift`, `:988` persona staging and `:998` snapshot check. These sources show why a data-only change can affect update behavior.

## Split, dependency and off route

**No disagreement** with two parallel leaves under one issue, no technical dependency, and the listed off-route scope. If identity work later changes a shared interface, coordinate the edit. File overlap alone does not create an outcome dependency.
