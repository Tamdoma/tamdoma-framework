# Sub-brief 7: runbook + liveness doc (plan W3.U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u7

## 1. Goal

Plan decision D12: docs name the pre-deploy dilutor-swap route so operators know the opener exists and that `network-build`'s `DILUTOR_LIVENESS_*` halt on a never-deployed network is resolved by it, not by publish cadence.

## 2. Numbered acceptance criteria

1. `grep -l "predeploy-dilutor-swap" .claude/workspaces/seo/satellite-network/runbook.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` matches both files (exits 0).
2. Content is accurate against the shipped behavior: the opener command `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <failed_url>` opens/extends an update cycle covering never-deployed sites (`baseline:'none'`), the network re-enters at `--at content-review` (declared `entry_phases`), entries close at first deploy, and a human-gate reject halts no-baseline sites instead of discarding. Deployed networks keep publish cadence as their only swap path.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/runbook.md` — command table ~line 30-43, cadence paragraph ~line 49, update-loop section ~line 90+.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — halt conditions block at file end.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `runbook.md`: one command-table row for the opener (it is a script, not a `/command` — put a short paragraph after the table or beside the cadence paragraph: name the script invocation, intent `predeploy_dilutor_swap`, preconditions `never-deployed network + failed URL bound in dilutor-eligibility.json`, writes `update_cycles entry`). Two or three sentences; match the file's existing prose density.
- `check-dilutor-liveness.md`: under `## Halt Conditions`, one bullet or sentence — on a never-deployed network a `DILUTOR_LIVENESS_FAILED`/`DILUTOR_LIVENESS_UNVERIFIED` URL is swapped via `predeploy-dilutor-swap.ts <network_id> <failed_url>` then `--at content-review` re-entry; `run-drip-cadence` covers deployed networks only.
- Owned paths: the two docs only.

## 5. Do-not, reasons and exceptions

- Do not write prose for behavior that isn't shipping in this leaf (no new lanes, no cadence changes).
- Do not duplicate design.md content — point at behavior, keep it terse.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. These exclusions stand because docs must describe only the shipped surface.

## 6. Ordered steps

1. Write both edits (criteria 1-2).
2. Run the grep.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `grep -l "predeploy-dilutor-swap" .claude/workspaces/seo/satellite-network/runbook.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` (expect exit 0, two paths printed)

## 8. Done-when, evidence and report

Done when the grep matches both files and the wording matches shipped behavior. Commit both files together; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
