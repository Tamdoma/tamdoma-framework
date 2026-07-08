# Position

The grounding mechanism is well-designed in shape but weak in *enforcement*: every guarantee it makes is self-attested, and the contract text has drifted into five near-copies with framework-specific vocabulary baked in. The 15–20% improvement the operator wants is not a redesign — it is closing the gap between "the contract says ground yourself" and "the contract makes ungrounded work visibly non-compliant." I support all ten settled forks (A–J). My independent judgment is that the highest-leverage moves are the ones that convert *soft guidance into a checkable artifact*: intent-bearing anchors, evidence on `(confirmed)`, grounded absence claims, and the named ungrounded-assertion defect. The de-drift to a byte-identical block is a prerequisite that makes all the others maintainable; without it, we would be improving five diverging copies and guaranteeing future rot.

The single most important design constraint is **minimalism under a mirror rule**. Every word added to the shared block is paid for ten times (five skills × two runtimes) and re-read on every issue turn. So the improvement must be dense: each added sentence has to change model behavior, not just document intent. I reject any change that adds prose without a forcing function.

# Recommended Direction

Author one canonical shared grounding block and layer thin per-skill deltas. Concretely:

**1. Minimum-grounding floor (the biggest accuracy lever).** Add to `## Codebase Grounding`: *before asserting any codebase contract in a pass, the live surface that carries that contract must have been opened in this pass; a `grounding.index` row is a pointer, not grounding.* This is one sentence and it directly kills the "assert from the index row alone" failure mode. It pairs with the existing no-broad-scan ceiling to bound reads from both sides — which is exactly the "grounding wins, but read the *right* surfaces" resolution the operator chose (Fork C). Live text today states only the ceiling (`consult-issue/SKILL.md` L12).

**2. Intent-bearing anchors (the biggest re-use lever).** Change `## Grounding Anchors` from "a flat list of paths" to `path — <minimal reason it grounds>` (`consult-issue/SKILL.md` L43). The reason must be minimal — a few words naming the contract or vocabulary the file anchors, not a sentence. This is the one place I would push back on over-minimalism: a bare path is *cheaper to write but more expensive to consume*, because seed-import re-resolution (`Portable Seed Report Import Flow` step 13) and the merge index audit both re-derive intent from nothing. A four-word reason repays itself at every downstream read.

**3. Evidence on the footer verdicts (the biggest trust lever).** Require `(confirmed)` and `(diverged)` to append a symbol or line-range to the path (`path:L120-138 (confirmed)`); leave `(read)` bare (`consult-issue/SKILL.md` L32). This is the minimal change that makes the trail spot-auditable: a reader can jump to the cited span and check. Without it, `(confirmed)` is an unfalsifiable claim. No footer prose — the anchor *is* the evidence.

**4. Ground the negative (the highest-value hallucination guard).** Absence claims are where the model is most likely to confabulate, and `## Standard Review Sequence` (L160) already *requires* an absence-of-primitive reason before new code — it just does not require the reason to be grounded. Add to `## Anchor Capture Format`: an absence claim must name the surfaces actually searched as anchors (`searched <dirs/index sections/grep terms> — none found`). This turns "I need new code" from an assertion into a checkable search record.

**5. Named ungrounded-assertion defect + detection (trust + detection).** One sentence in `## Anchor Capture Format`: a codebase-contract assertion in a consultant file with no inline anchor citation is a grounding defect. Then add a matching findings row in check-issue (its findings list, ~L43–L48) so the defect is actually *caught*, not just declared. A rule with no detector degrades to decoration.

**6. Split precedence, stated once (accuracy + detection).** In the shared vocabulary paragraph (L14): live code is ground truth for contracts/behavior; configured docs are ground truth for vocabulary/naming; record the mismatch in `## Doc/Code Tensions` either way. This resolves a real ambiguity — today "resolve against configured docs" reads as *docs win*, which is wrong for code contracts.

**7. Selective index read + mid-lifecycle freshness (efficiency + detection).** Read the relevant index section, not all 537 lines; and any pass that touches an indexed file spot-checks that file's index row against live reality, recording drift in `## Doc/Code Tensions`. This is the one place efficiency and grounding *align* rather than trade: a scoped read is both cheaper and more accurate, and it pulls drift-detection out of merge-only into every pass.

**8. Pre-edit anchor recheck (implement-only).** In implement-issue's `## Anchor Capture Format`: before editing a target surface, re-confirm its cited anchor against live code; a divergence routes to `## Doc/Code Tensions` before the edit lands. implement-issue is the only skill that mutates code, so it is the only place a stale plan-vs-reality anchor causes a bad edit. This is the last safe checkpoint.

**9. Delete baked-in vocab (consistency).** Remove merge-issue's Tamdoma vocab list (L15) and implement-issue's Tamdoma example paths (L41); defer to `grounding.docs` and `grounding.indexed_scopes`. These contradict the skills' own "does not carry hardcoded document paths" claim (`## Per-Skill Anchor Map`) and are a drift source.

**10. Byte-identical de-drift + mirror (the enabling prerequisite).** Collapse the four core skills' grounding block to one canonical text (merge-issue's compressed variant gets replaced; its merge-only audit references move into merge-issue's *own* sections, not the shared block), then mirror every change to `.codex`. Verify by diff. This is what makes drift a build-time-visible event instead of a silent one.

# Risks

- **Sequencing risk (highest).** If per-skill deltas are written before the canonical block is frozen, the "byte-identical" acceptance criterion will fail and the copies re-diverge. Mitigation: freeze the canonical block in a scratch file first (Workstream 1), apply verbatim, then layer deltas that live *outside* the shared block.
- **Merge-only content leaking into the shared block.** merge-issue's grounding section references the index-drift audit helper and `indexed_scopes`. If that leaks into the canonical shared block, consult/check/implement inherit merge-only wording. Mitigation: the shared block contains only grounding *methodology*; merge's audit stays in merge-issue's own sections.
- **Over-minimal anchors defeat the point.** If "minimal reason" collapses back to bare paths in practice, deliverable 2's value evaporates. Mitigation: the contract must show a concrete example line so the expected density is unambiguous.
- **Footer line-range rot.** Line ranges drift as files change; a `(confirmed) path:L120-138` can point at moved code later. Mitigation: prefer symbol/anchor names over raw line ranges where a stable symbol exists; line ranges are the fallback, and the footer is a per-turn trail, not a durable index.
- **Mirror desync.** Ten files with a byte-identity invariant is easy to half-apply. Mitigation: the verification diff (Workstream 4) is a hard acceptance gate, not optional.
- **`grounding: none` regression.** Every added rule must preserve its `grounding: none` deferral clause, or a repo that opted out starts emitting footers/anchors. Mitigation: each new clause is written inside the existing active-grounding scope, and the deferral clause is checked per skill.

# Simpler Alternative

If the operator later wants the smallest possible change that still moves the needle: ship only deliverables 1–4 (floor, intent-bearing anchors, footer evidence, grounded absence) in `consult-issue` alone, and skip the de-drift, per-skill deltas, and mirror. This captures most of the accuracy/trust gain in one file. I do **not** recommend it here, because the operator explicitly chose all four axes and the byte-identical de-drift (Forks A, F), and because shipping the accuracy rules into only one of five diverging copies would widen drift rather than reduce it — making the next change harder. The full plan is the right scope; this alternative exists only as a fallback if implementation cost has to be cut.

# Checklist

- [ ] Freeze the canonical shared grounding block in a scratch file (floor + split precedence + selective index read + footer-evidence + freshness spot-check).
- [ ] Confirm the block is framework-neutral (no Tamdoma paths/vocab inside it) and self-consistent.
- [ ] Enrich `## Anchor Capture Format`: intent-bearing anchors (with a concrete example line), grounded-absence rule, ungrounded-assertion defect; preserve `grounding: none` deferral.
- [ ] Apply the canonical block byte-identically to consult/check/implement/merge (`.claude`).
- [ ] Layer per-skill deltas: check-issue findings row; implement-issue pre-edit recheck + vocab-path deletion; merge-issue vocab-list deletion + audit references kept in merge's own sections; consult-issue absence-of-primitive bullet points at the grounded-absence rule.
- [ ] Mirror all edits to `.codex`, role-swaps aside.
- [ ] Diff the shared block across all copies to prove byte-identity; confirm no frontmatter/other-section/lifecycle wording changed.
- [ ] Eyeball on `wire-lens-review`: new footer/anchors read richer without ballooning per-turn reading.

## Rebuttal Addendum

Pending — to be written against Codex's independent planning position once it exists.

## Addendum Log

- 2026-07-08 — Independent planning position written after the operator grill settled all ten forks; no peer file read (independent pass).
