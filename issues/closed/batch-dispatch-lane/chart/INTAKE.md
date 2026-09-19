# Intake: batch-dispatch-lane

## Scope
One bounded-batch dispatch (write-batch, arch-template-build-batch, design-compose-batch) starts, its workers read the spec they are assigned, its log lands on a lane the hooks accept, and the pending-log gate always clears. Grouping: seeds 24, 26, 27 and 25 share the batch handoff script and the batch skills; 25 is downstream of 24.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#24
- GitHub: Tamdoma/tamdoma-framework#26
- GitHub: Tamdoma/tamdoma-framework#27
- GitHub: Tamdoma/tamdoma-framework#25
- Operator: 2026-09-18 "go" after verification report

## Source: Tamdoma/tamdoma-framework#24
# make-batch-handoffs.sh writes log paths the log-lane hook rejects

Source: Tamdoma/tamdoma-framework#24
URL: https://github.com/Tamdoma/tamdoma-framework/issues/24

Unverified intake.

## Observation
`make-batch-handoffs.sh` names each batch log `<id-prefix>-r<N>-b<N>.md`. When the id-prefix does not start with a date, the emitted `outputs.log_path` fails the `.spec/workspaces/[workspace]/logs/[category]/[skill]/[YYYY-MM-DD]-[task].md` lane and the PreToolUse Write hook blocks it:

```
BLOCKED: Malformed structured logs path: .spec/workspaces/website/logs/writing/write-batch/pg-2026-09-18-001-r1-b1.md
```

The worker had already written all five page deliverables, so the batch returned HALT with its outputs on disk but no execution log. Two batches (10 pages) ended in that state.

## Location
`.claude/skills/_shared/scripts/make-batch-handoffs.sh`, consumed by the write-batch dispatch lane in the local-business-website blueprint (phase content-writing).

## Reproduction
Run `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> pg-2026-09-18-001 1 <objective-file> <log-dir> content-writing write-batch`, then dispatch the emitted handoff through the Skill lane. The worker writes its deliverables and halts on the log write. Reproduced on every batch whose id-prefix lacked a leading date; using the id-prefix `2026-09-18-content-quality-repair` produced accepted paths.

## Expected behavior
The script emits a log_path that satisfies the log-lane pattern regardless of id-prefix, for example by prefixing the run date itself, or it validates the prefix and fails before any worker is dispatched rather than after deliverables are written.

## Urgency
Blocks batch phases mid-flight and leaves the phase without an audit log while deliverables exist. Workaround: start the id-prefix with `YYYY-MM-DD`, or rewrite `outputs.log_path` in each emitted handoff before dispatch.

## Source: Tamdoma/tamdoma-framework#26
# Batch handoff work.items carry no spec_path, so batch workers guess or fail

Source: Tamdoma/tamdoma-framework#26
URL: https://github.com/Tamdoma/tamdoma-framework/issues/26

Unverified intake.

## Observation
`make-batch-handoffs.sh` emits `work.items[]` entries holding `unit_id`, `unit_type`, `path`, `route`, `title`, `batch_id`, `batch_sequence` and `output_path`, but no `spec_path`. The unit subroutines require a `unit_spec_path`, and batch workers may not read outside their `work.items`. Two workers given the same handoff shape behaved differently:

- Batch 3 resolved the specs by convention at `context/writing/<project>/unit-specs/<unit_id>.yaml` and reported spending two extra turns discovering that path.
- Batch 5 refused all three units, citing the same missing field, and wrote a failure log with no pages.

Adding `spec_path` per item by hand made the same batch succeed on the next dispatch.

## Location
`.claude/skills/_shared/scripts/make-batch-handoffs.sh`; consumed by `write-batch` and the `units/*` subroutines of `write-content`.

## Reproduction
Generate batch handoffs for a write-content unit inventory and dispatch them. Observed on 2026-09-18 across five batches in the clinique-la-roya workspace: inconsistent between workers on identical input.

## Expected behavior
Prep emits `spec_path` for every unit, so batch workers read the spec they are assigned without guessing, and identical handoffs produce identical behavior.

## Urgency
Costs turns at best, fails whole batches at worst, and the outcome varies per worker. Workaround: edit each emitted handoff to add `spec_path` before dispatch.

## Source: Tamdoma/tamdoma-framework#27
# Batch skills declare allowed-tools without Bash but their startup ! line runs bun

Source: Tamdoma/tamdoma-framework#27
URL: https://github.com/Tamdoma/tamdoma-framework/issues/27

Unverified intake.

## Observation
`write-batch`, `arch-template-build-batch` and `design-compose-batch` all declare `allowed-tools: [Read, Write]` while their SKILL.md startup lines run shell commands:

```
!`cat "$(git rev-parse --show-toplevel)/$ARGUMENTS"`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS"`
```

Every dispatch of `write-batch` failed before the fork started:

```
Shell command permission check failed for pattern "!`bun ... inject-context.ts write-batch ...`":
This Bash command contains multiple operations. The following part requires approval: bun ...
```

Parent skills that declare Bash in `allowed-tools` (write-content, arch-create-ia, test-verify) dispatch normally on the same harness. Adding `Bash` to write-batch's `allowed-tools` made it dispatch immediately.

## Location
`.claude/skills/write-batch/SKILL.md` line 9, `.claude/skills/arch-template-build-batch/SKILL.md` line 9, `.claude/skills/design-compose-batch/SKILL.md` line 9. Claude Code 2.1.273.

## Reproduction
Invoke `write-batch` with any valid handoff path. Failed on every attempt, single and paired, until `allowed-tools` included Bash.

## Expected behavior
A skill whose startup lines run shell commands declares the tool those lines need, so the fork can start. The three batch skills all carry the same startup shape and should be consistent.

## Urgency
Blocks every bounded-batch phase: content writing, wireframe template batches and composition batches. The two unpatched skills will block mockups and compositions later in the same blueprint. Workaround: add `Bash` to the skill's `allowed-tools`.

## Source: Tamdoma/tamdoma-framework#25
# Pending log entries can become unclearable and block every later Skill dispatch

Source: Tamdoma/tamdoma-framework#25
URL: https://github.com/Tamdoma/tamdoma-framework/issues/25

Unverified intake.

## Observation
`pretool-skill` refuses every Skill dispatch while `pending_log_reads` is non-empty. Two situations left entries that no read could clear:

1. A batch whose `outputs.log_path` was rejected by the log-lane hook never wrote its log, but `setPendingLogRead` had already registered that path. The file does not exist, so it can never be read.
2. Batch execution logs carry no YAML frontmatter. `posttool-read` only clears a pending entry when the read "covers the frontmatter block"; for a file without frontmatter, `splitFrontmatter` returns null and any bounded Read is kept as a partial read. An unbounded Read clears it, unless the harness answers "file unchanged since your last Read" and skips the tool, in which case the PostToolUse hook never fires and the entry stays forever.

Five entries accumulated and blocked all further skills in the workspace, including the gate re-run needed to clear the phase.

## Location
`.claude/hooks/posttool/posttool-read.ts` (`readCoversLogFrontmatter`), `.claude/hooks/posttool/posttool-skill.ts` (`setPendingLogRead`), `.claude/hooks/infrastructure/hook-state-core.ts` (`pending_log_reads`), enforced by `.claude/hooks/pretool/pretool-skill.ts`.

## Reproduction
Dispatch a batch skill whose handoff log_path violates the log lane; the worker halts and the pending entry remains with no file behind it. Separately, read a frontmatter-less batch log twice: the second read is skipped by the harness and the entry is never cleared. Observed repeatedly on 2026-09-18 in the clinique-la-roya workspace.

## Expected behavior
A pending entry clears, or is never registered, when its log cannot exist; a frontmatter-less log clears on a full read; and there is a supported way to drop a stale entry without hand-editing `.hook-state.json`.

## Urgency
Hard stop for the whole workspace: no skill can run, so no phase can advance or be verified. Workaround used: clear `pending_log_reads` directly via `clearPendingLogRead`, which is exactly the hand-editing the hook exists to prevent.

## Agent findings
- 24: make-batch-handoffs.sh:90-109 still names the log `$P-r$R-b$bid.md` under `$l_rel`; nothing guarantees a leading date.
- 26: the same script emits no spec_path in work.items; units/legal-page.md and sibling unit subroutines require unit_spec_path.
- 27: write-batch, arch-template-build-batch, design-compose-batch SKILL.md line 9 all declare allowed-tools [Read, Write]; write-batch:50 runs bun inject-context.ts on a startup line.
- 25 case 1: pretool-skill.ts:65-80 checks only for a DONE log collision at the declared log_path, never the lane, so a rejected path still registers a pending read. Case 2: posttool-read.ts:51-53 returns false for a bounded read of a file without frontmatter. The async launch branch the seed mentions was removed (commit 1865e8bd3); SubagentStop completes dispatch.
