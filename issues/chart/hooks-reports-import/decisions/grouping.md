# How is the live work split?

## Question
Five live reports remain after the map. Independent issues with one leaf each except where two outcomes are separately checkable, or one epic.

### Carries
- Shapes: two or more grouped issues use an epic only when they belong together; independent issues run side by side.

## Findings
- (both) No dependency exists between the five: shell-command scan (H03), workspace bootstrap (H11, two leaves: activation order, template write procedure), rule-load integrity (H08), Skill completion (H10), browser CDP setup (H12, two leaves: launch policy, live discovery). File overlap is not a dependency.
- (both) H01 is owned by the open leaf retire-issue-scripts; H02, H06, H07, H13 fixed; H04, H05 moot; H09 not hooks.

## Resolution
Operator 2026-09-13: "7a". Five independent issues: bash scanner (1 leaf), skill completion (1), rule-load integrity (1), workspace bootstrap (2 leaves), browser CDP setup (2 leaves: browser-core launch, live discovery). Foreclosed: one epic.
