# Brand override

## Question
Q-brand (#280): site brand names do not match their domains. Where does the brand come from?
- (a) An optional site `business_name_override` config field, validated at the config boundary and forwarded.
- (b) Forward `working_title` as the override.

## Findings
The generator supports `business_name_override` (`generate-persona.ts:301`, `:549`). network-plan never forwards it (`network-plan.ts:862-870`). `working_title` is required by the schema and read by nothing (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md).

1. Option (a) (B, A adopts). A site without the field keeps its generated name.
2. Rejected: (b) (B: reading `working_title` renames every network that never chose a brand).
3. `working_title` stays unread. Removing it is a seed offer, not this chart.
