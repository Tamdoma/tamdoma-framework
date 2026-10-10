# Chart: analytics-apply-declined

## Destination
Analytics apply runs end to end on both branches, including no Google OAuth: the operator's apply/decline election and existing IDs are recorded through an allowed path, execute needs only values that exist at dispatch, and gates that take output paths read the real repo files.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Election home](forks/election-home.md): Where does the operator's apply-or-decline election live: a handoff input, a declared output, or a widened write gate?
- [Execute inputs](forks/execute-inputs.md): Does execute read its inputs from the deliverable directory, or is the route split so produced values are checked only once they exist?
- [Gate arg binding](forks/gate-arg-binding.md): Are gate argument paths resolved when they are bound?

## Fog
None.

## Off route
None.
