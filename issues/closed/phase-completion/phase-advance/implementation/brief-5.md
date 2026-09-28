# Brief 5: advance-phase and enter-blueprint CLIs

## 1. Goal

Ship the two checked writers. Plan D9 (close categories), D10 (manifest rule), D11 (gate rule), D12 (entry).

## 2. Numbered acceptance criteria

1. `advance-phase.ts --from <phase> [--manifest <path> | --gate-handoff <path>]` runs inside `withProgression`: `<phase>` must be current (member of current slot); a phase in the slot immediately before the current slot exits 0 as already-left no-op; any other non-current phase exits non-zero naming the current phase; missing finite `phase_entered_at` stops naming the state file and `enter-blueprint.ts`.
2. Category order from `ParsedPhase`: `checkpoint:true` refused naming the approval path (wins over every flag); `repairs_with` set requires `--gate-handoff` (plus `--manifest` and the coverage rule when also `parallelizable`); `parallelizable` without `repairs_with` requires `--manifest`; any other phase refused with exactly "this phase advances from its completion".
3. Manifest rule: read handoff files named by admitted records for this blueprint and phase with `opened_at > phase_entered_at`; the passed path must equal `inputs.manifest_path` of at least one, and no generation record may name a different manifest; a record whose `inputs.manifest_path` parses via `parseRepairsEnvelope` is a repair record adding no inventory; coverage holds when every manifest unit output exists (file presence, the `batch-lane.ts sync` rule), no record for this phase is unfinished (`completed_at` undefined), and every failure-marked record is superseded (each unit its handoff names appears in a later-opened, completed, failure-free record for this phase).
4. Gate rule: `--gate-handoff` must be the latest-opened admitted record for this blueprint and phase, opened after `phase_entered_at`, completed, without `failure_evidence`; its run repairs file parses via `parseRepairsEnvelope` with `gate_handoff_id` equal to the handoff `id` and `repairs: []`.
5. Both closing categories refuse on `pending_halt`, a `pending_verification_gate` for this phase, an `effort_failures` entry for this phase, or a `deferred_progressions` entry for a dispatch of this phase, naming each one; cohort members record and advance the slot only when every member is recorded.
6. `enter-blueprint.ts <blueprint> [--bind <key>=<value> ...] [--at <phase>]` uses the brief-2 entry function: refuses on unfinished records naming each, deletes previous records, writes step 5 fields plus `blueprint_bindings`, index 0 or declared entry index, fresh time, clears gate plus pending lines in one callback; bad bindings refuse `BLUEPRINT_BINDING_INVALID`, bad `--at` refuses `ENTRY_PHASE_NOT_DECLARED`.
7. Exit codes: 0 on advance or just-left no-op with a naming line; non-zero with the named reason otherwise. Evidence is only hook state, the handoff files those records name, the passed manifest plus unit outputs, and the passed gate run repairs file: no directory scan, no log reparse, no session identity.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-checkpoint.ts` (brief-2 exports)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/phase-actor.ts` (slots, `ParsedPhase` flags)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/skills/_shared/scripts/repairs-envelope.ts` (`parseRepairsEnvelope`)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/skills/_shared/scripts/batch-lane.ts` (repair `manifestRel`, `sync` file-presence rule)
- Copy pattern: `.claude/workflow/scripts/contracts-verify.ts` header plus `defaultRoot` for a bun CLI with no build step.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/workflow/scripts/advance-phase.ts` and `.claude/workflow/scripts/enter-blueprint.ts` (shebang `#!/usr/bin/env bun`).
- Repairs file lookup per gate run: same directory rule gate-repairs declared per gate (report dir, variant-review dir, run dir, `dirname(outputs.log_path)`); resolve from the gate handoff's outputs, try `repairs.json` in that directory.
- Gate handoff `id` comes from the handoff JSON `id` field; unit lists come from handoff `work.items[].unit_id` (fall back to `unit_id` where the fixture shape differs, documented in the return).
- Reuse brief-2 `withProgression`, advance, entry; reuse `parseRepairsEnvelope` for both envelope reads.

## 5. Do-not, reasons and exceptions

- Do not change hook internals, guard, resolver, or docs; other units own them. Exception: revised brief.
- Do not scan handoff directories or reparse logs; evidence is fixed by the design. Exception: none.
- Do not add CLI session identity, takeover flags, or env dependencies. Exception: none.
- Do not run the full suite; section 7 only. Exception: none.
- Reasons restated: split ownership, fixed evidence is locked (Q27), and the full suite belongs to B. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. `advance-phase.ts` (criteria 1-5, 7): categories first, then manifest rule, then gate rule, then pending refusals plus cohort; drive each with a temp-repo probe before the next.
2. `enter-blueprint.ts` (criterion 6): thin CLI over the brief-2 entry function with arg parsing and exit codes.
3. Run section 7, paste output.
- Advisory size: about 2 files and under 12 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, temp-repo probe outputs for manifest close, gate close, just-left no-op, and wrong-phase refusal are pasted, and section 7 output is pasted. Record exact CLI usage lines for the docs and test units.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
