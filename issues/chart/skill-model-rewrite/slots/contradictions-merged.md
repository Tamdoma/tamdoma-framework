# Merged: K4 contradictions

Sources: `contradictions-A.md`, `contradictions-B.md`, `contradictions-C.md`. Main `852bf22ef`. Tags show which slots hold each point.

## 1. Facts

- N1 Count. Samples: A two skills (write-content 22, test-audit-technical-seo 14, about 5 per 100K). C three skills (22 in 201K, about 11 per 100K). B three skills chosen for review (4 confirmed, 2 unsure), too small to scale. Range across the in-scope skills: about 200 to 600 true contradictions (A,C). Look-alikes are about as common as true ones (A,C).
- N2 Evidence share differs. A: fewer than a quarter of true rows have code or test evidence. C: about two thirds have repo evidence, counting consumers in other skills and the contract-over-example rule. Operator load: about 100 to 200 no-evidence rows before grouping (A,C).
- N3 Scan cost: about 120K-140K tokens and 4-5 minutes per mid-size skill (C). Scanning and fixing is a workload of the same order as the rewrite (C).
- N4 Cross-boundary mismatches are common: 3-6 per sampled skill when asked for (C). Examples: blueprint wireframe file name vs skill (C), large-text 18px vs 24px in shared code (C), sequence-before-trust order in write-draft-landing-copy (B).
- N5 Tests that pin a side exist. `design-create-components` local verifier hardcodes pageType `homepage` (`scripts/verify-local-business-coverage.ts:141-143`), its ecommerce fixture uses `CUSTOM`, arch-create-ia writes `CUSTOM`, so the local contract never triggers (C T1, B TP1). `test-verify` fixture pins FAIL where the text says HALT (C T2). Prose-anchored tests go vacuous when the anchored sentence is reworded (`test-verify/test/spec-contracts.test.ts:42-45`, A).
- N6 New kinds (C): wrong facts against arithmetic (`design-create-design-system/libraries/wcag-contrast.md:34` says 4.5:1, computes to 3.30:1) and dead text (`design-create-design-system/SKILL.md:319` serves a phase a test says must be absent). Contradictions can sit in kit YAML and JSON templates.

## 2. Agreed

- G1 Finding: a read-only scan before each rewrite by an agent that is not the rewriter. It covers the skill's markdown and kit YAML/JSON, injected `_shared`/`_principles` files, blueprints that dispatch it, and every producer or consumer joined by a handoff key or deliverable path. Each row quotes both sides and is classed true, look-alike or unsure. The rewriter and the 4a auditor catch late ones, which stop that hunk and become their own row (A,B,C).
- G2 Only rows classed true are fixed. Look-alikes and unsure rows change nothing in a fix commit (A,B,C).
- G3 Cited lines are checked by script: the file exists and the line holds the quote (C, A,B accept).
- G4 The arch-create-ia scan doubles as a miss-rate test: count how many known items (C1-C10, the extra tensions) it finds before trusting it elsewhere (C, A accepts).
- G5 Evidence order: code that enforces or consumes the value, a test or fixture, a consumer in another skill or a blueprint or the handoff schema, the contract file over an example inside the skill, a dated outside source for domain facts, none (A,B,C). An exact-text test proves a pin exists, not that its sentence is right (B). If text looks right and code looks wrong, the row is filed as a code issue, not closed (C, B agrees).
- G6 One commit per row, holding every occurrence including other skills, blueprint lines and affected tests, before the owning skill's base commit. A changed position from per-skill: per-row matches scope 5a and lets one row be reverted (B,C, A).
- G7 The rewrite baseline, sizes and before-runs are taken after the fix commits. Fix commits get their own small independent check (touches only the approved lines, states the approved side) and the skill's tests (A,B,C).
- G8 A rewrite commit contains no test, fixture or code file, checked by a path filter. "Passes all existing tests" means the tests at the base commit (C, A,B agree).
- G9 One register with a kind column: contradiction, stale fact, wrong fact. One shared list for rows touching two skills or a blueprint, referenced by id from skill lists, so it is approved once (A,B,C). Each kind sets its required evidence (B,C).
- G10 C10 side: `kit/contracts.md:135-137` form, CUSTOM, SECONDARY or the row's TYPE in uppercase. The 31 lowercase template rows change. Reader: `design-create-compositions/subroutines/prep/page-planner.md:51-65`. `design-create-components/kit/contracts.md:83` says treat IA tokens as uppercase. The lowercase names are write-content's `unit_type`, a different field (B,C). A changed position: A's write-content evidence was that other field.
- G11 Pilot order: scan arch-create-ia, build the list (C1-C10, tensions, S1, S2), approval, fix commits with tests, IA checker with the pageType rule, base commit and sizes, before-runs, rewrite, audit loop, after-runs (A,B,C). The 15.1% figure is measured again after fixes (C).
- G12 Step-number pointers (C5 class) are fixed one by one here. Naming steps instead of numbering them is a style change for K5 and the authoring leaf (C).

## 3. Disagreements for the operator

- D1 Delegation. All agree an agent proposes and a second agent confirms the cite. Open: may evidence-backed rows be fixed with an operator veto only, while the operator answers no-evidence rows grouped by concept (A,B,C recommend), instead of approving every row?
- D2 Unanswered no-evidence row. (C) The skill may be rewritten with both sentences kept and the row open, fixed later. (B) The skill's affected work waits until answered, other skills continue. (A) sides with B: a later fix resets the baseline and repeats the before-runs, and the answers arrive in the same review as the list.
- D3 Test pins the wrong side. (A,B,C) the fix commit changes the text and the test or fixture together, with its own operator approval, naming the old expectation, the evidence and the coverage kept. Operator must confirm this reading of "passes all existing tests".
- D4 Wrong facts and dead text. (C) Both go on the list. Wrong facts use a computation as evidence. Dead text is removed in a fix commit with evidence that nothing reaches it. Under 1a the rewrite itself must keep dead text. (A,B) no position yet.
- D5 T1 (`design-create-components` local verifier `homepage`): a cross-skill row on that skill's list, not blocking the pilot (B,C).

## 4. Rebuttal outcomes (contradictions-rebuttal-B.md, -C.md)

- D1 Consensus: evidence-backed rows are fixed unless the operator vetoes. Veto-only tiers: code, test, or a consumer the second agent confirms is the same field and value (C, A changes position, B's F3 is such a consumer). The second agent confirms both rules apply to the same case and the evidence selects the side, not only the cite (B). Contract-over-example and weaker go to the operator row by row (B,C).
- D2 Consensus: the affected skill waits for its answers. Other skills continue. The scan runs two or three skills ahead so lists wait for the operator, not the reverse (C changed position, A,B).
- D3 Consensus. Added: prose-anchored tests (`test-verify/test/spec-contracts.test.ts:40-46`) go vacuous without any test file changing. Each leaf greps its tests for quoted skill prose and adds those strings to the protected list (C, A's K3 hazard). Carried to K3.
- D4 Wrong facts by computation: a kind on the list, evidence is the formula source plus inputs (B,C). B reproduced 3.2957:1 and 3.7443:1 with `contrast-core.ts:186-198`. Dead text: own operator approval, never veto-only, because consumer projects may still run a dropped phase (C). C's example is a stale phase-name candidate, not proven dead (`design-create-design-system/SKILL.md:104-105` still routes it) (B).
- D5 Larger than one row. Three consumers read an "IA page type" that is not the G10 form: `design-create-components/scripts/verify-local-business-coverage.ts:141-143` (`homepage`, `service-detail`), `dev-build-astro/subroutines/phases/page-assembly.md:131-136` (`HOME`), `write-content/subroutines/prep/extract-unit-specs.md:602-620` (`homepage`, `about`, `service-*`) (C). Question: one field or two (C Q1). Does not block the pilot (B,C). Whether the verifier repair is in this chart or a code leaf is open (B).
- New (B): a row whose fix changes byte-stable client text (scope 3a) needs explicit approval for that, like a test change.
- Corrections: N5 "B TP1" mis-tagged, TP1 is `page-assembly-fidelity-carrier.test.ts` (B,C). C T2 (HALT vs FAIL) unconfirmed: verdict FAIL with HALT diagnostic can coexist (B). G3 cite script is C's (B did not agree). G4 measures recall against confirmed known conflicts only (B).
- Count: C revises to about 250-500 (rate falls with skill size). Evidence share: A's code-or-test definition, about one in four on prose skills. No-evidence rows about 150-250 after counting confirmed consumers (C). B: treat all totals as model estimates, not forecasts.
