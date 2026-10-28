# Final-shape check, Slot B

Autopilot round 1. Checked 2026-10-27.

## Q1: clarify absence versus resolution failure

The marked correction says “with none resolvable” the UsageError stays. That leaves the implementer to choose whether an invalid explicit flag or environment base falls through to `origin/HEAD`. Precedence must depend on whether the input was supplied, not whether its reference resolves.

Specify: select `--base` when supplied, otherwise nonempty `AKROGON_BASE`, otherwise the remote-default symbolic reference. Once selected, an invalid supplied reference fails with its existing `GitCommandError` and full context. Do not try another base. Missing default with no supplied input gets the stated UsageError. Malformed arguments remain a UsageError. Add invalid-flag and invalid-env cases while a valid remote-default reference exists.

Evidence (`better-than-training`, 2026-10-27): focused CLI probes with `--base slot-b-unresolvable-base` and, separately, `AKROGON_BASE=slot-b-unresolvable-base` both exit 1 with `GitCommandError`, Git status 128, the selected reference, argv and stderr. In this checkout, `refs/remotes/origin/HEAD` exists and points to `refs/remotes/origin/main`. The current resolver in `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:164` selects by input presence; `captureProducerSnapshot` at line 112 resolves that selected input through `schema-version-check.ts`'s `resolveCommit`/`runGit`. The final shape should preserve this failure behavior explicitly.

## Q2–Q5

none
