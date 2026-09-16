# Design: selftest-skill-return

## Binding decisions, verbatim

### Diagnose before fixing, or fix the six named sites now?
Operator 2026-09-15: "5a".
- Diagnosis first on clean HEAD, three parallel diagnostic leaves, fixes assigned from verdicts. Reason: the baseline is from a different environment and the source already contains the cleanup the tests expect. Foreclosed: patching the six sites from the report.

### Prior binding decision, `issues/chart/hooks-reports-import/forks/skill-async-completion.md` (B)
Operator 2026-09-13: "2a". Remove the async receipt branch from posttool-skill.ts and its fixture; every Skill return is terminal: window closes, gates, progression and halt handling run. The 60-minute TTL stays as backstop. Docs check recorded above supports it. Foreclosed: building a completion path for an async Skill receipt.

Excluded: fixture isolation, the shell-runtime and batch cases, and any argument-kind change to `posttool-skill.ts:480-489` (that is the skill-lane fixer's scope, chart `issues/chart/skill-lane-argument-kind`).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: no vanity tests; a traced path is the evidence. No secrets, no user-visible flow.

## Leaf architecture
Owned surfaces: `posttool-skill.test.ts` cases :113/:125, `declared-output-window.test.ts:710`, and `posttool-skill.ts` lifecycle lines :420/:440 and the call path to them only on a product-defect verdict.

Exclusions: `posttool-skill.ts:480-489` argument parsing is not touched here; no deferred or next-pass cleanup semantics (B).

Dependencies: blocked-by fixture-isolation.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R17, R18), A merged.
