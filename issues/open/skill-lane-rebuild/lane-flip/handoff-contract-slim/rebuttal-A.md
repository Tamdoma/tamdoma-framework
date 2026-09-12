# Rebuttal A: handoff-contract-slim

## Where B is stronger

- **C1 — Parity without shape.** B's equals-or-inside `deliverable_dir` rule removes the file-vs-dir problem entirely; my reading invented a shape discriminator the data does not support. Equality covers the directory-declared case (`brand-tokens`), containment covers multi-file. Concede: drop `declaredOutputShape` from the parity path; shape survives only in the in-phase provenance excuse, where an `outputs` entry keyed `deliverable_dir` marks a directory.
- **C2 — `exitBlock` carries the full list.** B's fix (pass `formatResult(result)` to `exitBlock`, keep `emit` truncation for the log stream) is better than my untruncated BLOCK lines: the tool result gets the complete error list while the log stream stays compact. Concede.
- **C3 — Missing `routes:` map is a skill defect.** B's skip-the-check reading is right: `inject-context.ts` already fails on `subroutines/`-without-`routes:` at dispatch, and a handoff cannot fix a skill's missing map. `phase-route-unknown` should fire only when a named route is absent from a declared map. Concede — my `phase-route-unknown`-with-empty-list conflated two defect classes.
- **C4 — `phase-sequence` cleanup.** B correctly identifies `request.subroutine`/`warnUnknownSubroutine` as dead once the handoff carries no list; dropping both is cleaner than repointing the warning at route entries.

## Where B is weaker

- **D1 — Scope leniency.** B lets a handoff omitting `scope` resolve to a unique name match. The design says "`scope` must match the phase record" — a scoped phase record vs an absent handoff scope is a mismatch, and silently resolving it re-creates the ambiguity scope exists to kill (same-name phases). Keep strict equality with nulls normalized: `phase.scope !== (handoff.scope ?? null)` → `phase-scope-mismatch`. B's own multi-match case already lands on the same error, so strictness costs nothing.
- **D2 — Consumer list omits the connector rule.** B's switch list names `parallel-execution`, `manifest-enforcement`, `context-embed`, `phase-sequence`, `shared-promotion` but not `integration-write-non-canonical.ts` — the highest-risk consumer, since direct-mode connector handoffs resolve `default` and non-default-route commands (`pull`, `resolve`, `register-site-host`, `open-site-round`, `verify-closures`) lose authorization until a blueprint phase names their route. The plan must name it explicitly and record the authorization loss, or the checker will find it as an unflagged behavior change.
- **D3 — `blueprint.schema.yaml` should move with `ParsedPhase`.** B leaves blueprint files untouched (correct — `blueprint-phase-split` owns the `subroutines:` → `route:` conversion), but the schema file is the validator-facing contract for phase keys: it must gain `route` and drop `subroutines` in this leaf, or converted blueprints fail schema validation the moment the sibling leaf lands. One-field change, same blast radius as the `ParsedPhase` edit B already owns.

## Uncontested

Both positions agree on: the shared `resolveRouteEntries` resolver, envelope rejection of `subroutines`/`libraries`/`deliverable_path`, `handoff-resolver.ts` as a forced deviation from the owned-surfaces list, `handoff_output_mode` deletion with `validate-subroutine-output-posture.ts`, dispatch-time dir creation before `runEnforcement`, the new preflight script, and the stale `.claude/workflow/handoff-schema.md` path (only `orchestrator/handoff-schema.md` exists).
