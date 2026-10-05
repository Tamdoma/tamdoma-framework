# Slot A: K4 contradictions (blind)

Read 2026-10-05 at main `852bf22ef`. Paths are under `.claude/skills/` unless stated.

## 1. Finding and count

- A1 Sample (A, delegated read of two whole skills, spot-checked): write-content 22 true contradictions in 419,722 characters, test-audit-technical-seo 14 in 253,930. Both about 5 per 100K. Look-alikes were 12 and 9.
- A2 Spot checks hold: batch size 5 vs 8 inside one file (`write-content/subroutines/prep/extract-unit-specs.md:729` vs `:949`, `SKILL.md:175`). Meta description 150-160 (`test-audit-technical-seo/libraries/on-page-elements-guide.md:46,52`) vs 140-155 (`subroutines/planning/national-meta-tag-generation.md:162`).
- A3 Projection: about 4 MB of in-scope skill markdown at 5 per 100K is about 200 true contradictions, plus cross-skill ones. Matches the map's fog range.
- A4 Evidence that picks a side existed for fewer than a quarter: 5 of 22 and 3 of 14. Examples: `_shared/scripts/repairs-envelope.ts:42-50` defaults batch size to 8. `test-verify/scripts/meta-plan-summary.js:8` caps descriptions at 160. `hooks/tests/validate-paragraph-rhythm.test.ts:77` decides the long-sentence rule. `_shared/scripts/context-build.ts:224` decides preload vs on-demand.
- A5 Cross-skill example (C10 grows): arch-create-ia says HOME pageType is CUSTOM (`arch-create-ia/kit/contracts.md:135-142`). write-content maps IA page types `homepage`, `about`, `service-*`, `location-*` (`write-content/subroutines/prep/extract-unit-specs.md:602-620`). The templates' `location-page` form is closest to what the consumer reads. The consumer is a model reading a table, not code, so nothing fails today.
- Options: O1a the rewriter finds them while rewriting. O1b the independent auditor runs a contradiction pass per skill before the rewrite, covering the skill, the `_shared`/`_principles` files it loads, and every value it hands to another skill. O1c a whole-corpus scan up front.
- Recommended O1b. Reason: the rewriter already holds every proposition (1a), so it will also flag some, but finding them is a second job that competes with no-loss. O1c finds cross-skill ones but most of its list goes stale before its skill is reached. Cross-skill ones are found at the handoff boundary only: values one skill writes and another reads.
- Pitfall: look-alikes "fixed" into one value break a real distinction (standard vs maximum, per-type stricter rule). Removed by requiring each line to say why the two statements apply to the same situation. A look-alike gets a clarifying word in the rewrite instead, which 1a already allows.

## 2. Deciding

- Evidence order, highest first: (1) code that reads or enforces the value, (2) a test that asserts it, (3) a downstream skill that consumes it, (4) the blueprint, (5) a dated outside source, (6) none.
- Options: O2a the operator decides every one. O2b the auditor proposes a side with evidence. Lines with evidence 1-2 are approved as a block, lines with 3-6 are decided by the operator line by line. O2c the agent decides all.
- Recommended O2b. About 200 lines, three quarters with no evidence. The operator sees one list per skill, can skim the block of evidence-backed lines and spends time only where a choice is real.
- Pitfall: an agent "picking the more common value" when no evidence exists. Removed: evidence 6 never gets a proposed side. The operator decides.
- Research: practitioner, Shihipar, claude.dev blog, 2026-07-24, read 2026-10-05: Anthropic found contradictory instructions inside single requests in its own transcripts, and the model must "think more carefully" before deciding. Supports fixing them. It gives no method for picking a side.

## 3. Commit shape

- Recommended: one commit per skill holding all its approved fixes, before that skill's rewrite. The commit body lists each fix with its evidence. A cross-skill fix is one commit touching every file. The rewrite baseline is taken after the fix commit, so the 4a audit compares the fixed text with the rewrite and never sees a fix as a loss.
- Pitfall: one commit per contradiction gives about 200 commits and 200 baselines. Per-skill keeps one baseline per skill.

## 4. Test-pinned

- A6 Tests anchor on exact prose. `test-verify/test/spec-contracts.test.ts:42-45` replaces `'both sections 3 and 4 carry'` to prove rewording passes. If the rewrite changes that sentence, `.replace` matches nothing and the test passes without testing anything. This is a K3 hazard: prose-anchored tests go silently vacuous.
- Recommended: when a fix picks the side a test rejects, the same commit changes the test, and the line says so. "Passes all existing tests" binds the rewrite (operator, INTAKE.md). A fix the operator approved is not the rewrite.

## 5. Stale facts

- Recommended: one list per skill, two kinds of line (contradiction, stale fact), one approval flow. A stale fact is text contradicting a dated outside source, evidence level 5. Scope 5a's "each line one fact with every occurrence" applies to both kinds.

## 6. Pilot order and C10

- Recommended order: (1) contradiction and stale-fact list for arch-create-ia, (2) operator approves, (3) fix commit, (4) base commit, IA checker built against it, before-runs, (5) rewrite, audit loop, after-runs.
- C10: the evidence is level 3 (write-content's table), and it reads a fourth form (`homepage`, `about`). This is the operator's call: align arch-create-ia to what write-content reads, or change write-content's table. Both change two skills.

## 7. Missed

- A7 Count cost. About 200 decisions at 30 seconds each is under 2 hours of operator time, spread over skills. The list must be readable at that speed: one line, both quotes, evidence, proposed side.
- A8 The 5 per 100K rate came from one model pass with no second reader. The independent pass will find more or fewer. Treat the number as an estimate.
