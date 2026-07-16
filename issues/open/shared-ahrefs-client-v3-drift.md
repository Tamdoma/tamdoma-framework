# Seeded Issue

## User Intent Snapshot

The shared Ahrefs client (`.claude/skills/_shared/libraries/ahrefs/`) is the framework's single lane for live Ahrefs pulls; workers expect its request builders and row extractors to match the live Ahrefs v3 API so pulls succeed first time and stay inside budget.

## Observed Symptom

During the tamdoma diffusion-curve phase (2026-07-16, 56-entry pull log), three upstream API drifts forced re-pulls and a workaround:

1. Matching-terms style responses are now keyed `keywords` where the client's extractors expect the previous key — first-attempt extraction returned empty and the pull had to be re-issued after inspection.
2. The default ordering of matching-terms results changed upstream, so unsorted pulls no longer return the rows the client's consumers assume.
3. `serp-overview` rejects the client's `domain` select column outright — the request 400s until a valid select list is substituted (the worker worked around it with a hand-built select).

The duplicate-call cost of the re-pulls landed inside the run's actual unit spend (13,468 units; still under target, but pure waste).

## Expected Behavior

The shared client's select lists, response-key extractors, and ordering assumptions match the live v3 API; a pull either succeeds with correct rows or fails loudly with the API's own error, never silently returns empty rows from a drifted response shape.

## Violated Intent

The client is presented as the maintained, budget-aware lane — but its wire contract has drifted, so every consumer pays double-pull costs or writes ad-hoc workarounds, and silent empty extractions can masquerade as "no data" in analytical runs.

## Why This Is Systemic

- The client is shared framework infrastructure; every skill that pulls Ahrefs (R0 producers, diffusion-curve phase, calibration refresh) inherits the drift in every consumer repo.
- Response-shape drift produces silently-empty rows, which is worse than an error in evidence-labeled analytical pipelines.
- There is no contract test pinning the client against the live API, so drift is only discovered mid-run, at unit cost.

## Broken Systemic Contract

The client's `serpOverview` select list and the matching-terms row extractors are stale against Ahrefs v3 as of 2026-07-16. Repair: update select lists and extractors (accept the `keywords` response key), make ordering explicit in requests instead of relying on the upstream default, and fail loudly on unrecognized response shapes.

## Scope Of The Problem

- `.claude/skills/_shared/libraries/ahrefs/` request builders + extractors (`serpOverview`, matching-terms family).
- Evidence: per-pull rows in `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/pull-log.json` (drifted first attempts and their re-pulls recorded).
