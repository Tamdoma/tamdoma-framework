# Brief: design-attempt-identity

## What

design-prep gives every new design generation its own handoff id and log path: site ids carry cycle and revision, and the plan id carries a generation number stored in the network-plan spec. Repeated prep for outstanding work keeps the same id. The pretool log-collision guard is unchanged.

## Why

The plan id is the constant `plan-1` and legacy-to-package site work restarts at revision 1, so a new design cycle reuses ids whose logs are already DONE and pretool blocks the dispatch with `log-collision` (#433). The only workaround is moving old logs, which destroys evidence.

## Done-criteria

1. On a fixture network whose `design-logs/` hold DONE logs for `...-plan-1` and legacy `...-<site>-1` dispatches: a design-prep run that admits a plan emits a plan handoff whose log path matches no existing log and pretool admission accepts it; then, with valid directions supplied, a design-prep run that admits site designs emits site handoffs whose log paths match no existing log and pretool admission accepts them.
2. Running design-prep twice with no change in between emits the same handoff ids and log paths both times.
3. A plan admitted after a completed plan generation (its DONE log present) gets the next generation number; a plan still outstanding keeps its number.
4. A site redesign and a site repair each get ids that differ from every earlier id of that site.
5. Dispatching a handoff whose declared log path already holds a DONE log from a completed dispatch is still blocked with `log-collision`.
