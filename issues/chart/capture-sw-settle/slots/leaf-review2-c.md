# Clock-proofs rebuttal and leaf re-review (slot C): capture-sw-settle

## Part 1: `clock-proofs` rebuttal

no finding

## Part 2: `capture-sw-settle` leaf re-review

All six defects from `leaf-review-c.md` are resolved. One minor factual correction remains:

1. **Width count typo in `design.md` (`### registration-signal`) and `forks/registration-signal.md` (`## Taken`).**
   - **Fact:** Both files say *"Node keeps its own record by URL across the three widths"*, whereas `WIDTHS` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` holds **two** widths (`[390, 1440]`).
   - **Fix:** Change *"the three widths"* to *"the widths"* (or *"the two widths"*) in `design.md` and `forks/registration-signal.md` so the implementer does not search for a nonexistent third width.

No other finding.
