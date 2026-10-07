# Brief: deliverable-obligations

## What
Deliverable verification checks the resolved output obligations of the dispatched route and its units, plus the existing `handoff.outputs` checks:
- route `outputs_written`, through `validate-handoff-schema.ts:259-298` and `subroutine-registry.ts:67-97`
- `work.items[].output_path`
- the handoff checks at `deliverable-verification.ts:195-214` and `posttool-core.ts:201`

The rules for what counts:
- A directory obligation proves the directory, not its contents.
- Dynamic outputs come from the producer's unit outcomes and structured inventory, read through log-facts-reader's `readLogFacts`.
- Every skill owes its log plus every declared obligation, whatever its output-type label.
- Bullet parsing (`deliverable-verification.ts:36-89`) and the 20-file scan (`:25,107-109`) retire.

A failed or unknown check is saved, with origin, phase/dispatch and evidence revision, into the phase-outcomes triage disposition that residue-triage provides. The singleton pending gate (`hook-state-tracking.ts:900-911`) is not reused for this.

What the operator sees:
- The background completion notice says verification failed. It names the phase, skill and failed paths, and points to evidence. This replaces the "complete" notice at `skill-completion.ts:350-355`.
- Typing A while a failure is unresolved gets a plain reply naming the phase and the failed check, and the phase does not advance.
- The notice drain no longer swallows A (`userprompt-controls.ts:288-292`).
- Direct mode gets the same notice.
- A failure clears only on rechecked current evidence or a scoped acceptance.

Consumes:
- from log-facts-reader: `readLogFacts(logPath, context)` unit outcomes (`units[].outputs`) and `inventory[]`, with the context built from the dispatched handoff (B)
- from residue-triage: the per-finding triage disposition store and its scope-aware clear rule

## Why
- #130: a completed checkpoint phase silently skips its gate when the log lists deliverables as `path`. A blocked verification only prints a background WARN (`skill-completion.ts:399-400,437-439`), so the operator advances past missing files.
- #182 (operator 2026-10-07): `extractDeliverablePathFromListItem` in `deliverable-verification.ts` takes a bare backticked file name under `## Deliverables Created` as a repo-root path, so a log listing `client-side-tracking.md` blocks phase advance even after every gate passes. Retiring bullet parsing (criterion 5) removes this.
- The files a run owes come from its declared obligations, not from how its log lists them.

## Done-criteria
1. Verification decides from declared obligations, so the deliverable bullet format changes nothing. With the exact #130 log (deliverables written as `path`), a run missing a declared output fails verification and names that path. A log-only batch run with unit outputs passes only when every unit output exists. Nested declared outputs and a directory obligation each resolve as stated in What. Proven by the leaf's own tests in `bun run hooks:selftest`.
2. A failed verification produces a completion notice that says it failed, names phase, skill and failed paths, and gives the evidence path. Never "complete". This happens in blueprint mode and in direct mode.
3. Typing A with an unresolved verification failure returns a plain reply naming the phase and the failed check, and the workspace phase is unchanged. Typing A with no armed checkpoint behaves as today.
4. Two failed attempts leave two triage records, each with its own origin and evidence revision. A scoped repair that rechecks current evidence clears only its own failure, and the other stays.
5. Nothing in `.claude/hooks/` parses deliverable bullets or scans a 20-file window any longer (`git grep` of the retired functions is empty).
