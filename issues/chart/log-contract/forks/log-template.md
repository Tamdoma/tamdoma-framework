# Where the log contract lives

## Question
Q1: Which facts do scripts read from a skill log, and how does every skill learn to write them so templates cannot drift from the hook?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- LESSONS 2026-09-18 stale authoring guidance regenerates defects.

## Findings
- A: injection removes the class. B: no fork, use existing shared mechanism; never weaken coverage validation.
- Round 22 exchange (2026-10-06, taken together with the sibling fork): A view slots/log-facts-A.md, B blind round slots/log-facts-B.md, merged slots/log-facts-merged.md (B rebuttal F1-F3 applied), rebuttal slots/log-facts-rebuttal-B.md. A moved to B's frontmatter facts (1a). Recommend 1a facts in log frontmatter with one shared reader and injected contract, 2a verify declared obligations, visible blocked verification (A,B).

## Taken
Operator 2026-10-06: Round 22 "1a | 2a".

Reason (recommended, A,B): scripts read machine facts from one structured place, never from prose layout.

- Machine facts live in the existing log frontmatter (skill-log-template.md:1-11): coverage (complete, or residue with named obligations), per-unit results where phase-outcomes requires them, actual local-plan references. Requested route comes from the handoff. Body is free prose.
- One shared reader feeds completion (skill-completion.ts:152, log-coverage.ts) and phase sequence (validate-phase-sequence.ts:321,372). validate-log-route.ts drops the ## Summary heading, Coverage-last and Route-before-Summary rules (:81-129,158-168). It keeps function checks: skill resolves, referenced route and subroutines exist (:147-153,187-215), outcome valid, residue names obligations. Missing or contradictory facts are unresolved with a visible repair request, never treated as complete.
- One facts contract is injected through buildContext (context-build.ts:203-238,278-281,337-345, slot rendering included) and delivered to positional skills and script writers through their own paths (invoke-contract.md:129,133). Templates stop restating it: design-shape-extraction-batch SKILL.md:67-84, composition-slot-audit.md:126-134, the six batch skills and the impeccable phase subroutines in the intake, the skill authoring template.
- In-flight logs in the old format get an explicit conversion boundary.
- Composes with phase-outcomes close-rule, review-outcome, accepted-residue: accepted residue is not complete, no parallel acceptance store.

Foreclosed: body-line facts with a tolerant parser (1b); template-only fixes keeping form HALTs.
